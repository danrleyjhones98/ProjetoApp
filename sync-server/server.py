import argparse
import hmac
import json
import mimetypes
import re
import secrets
import sqlite3
import threading
import uuid
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


PROJECT_ROOT = Path(__file__).resolve().parent.parent
SERVER_DIR = Path(__file__).resolve().parent
DATABASE_PATH = SERVER_DIR / "projetoapp.sqlite3"
CONFIG_PATH = SERVER_DIR / "config.json"
TUNNEL_URL_PATH = SERVER_DIR / "tunnel-url.txt"
TUNNEL_URL_PATTERN = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com", re.IGNORECASE)
MAX_PAYLOAD_BYTES = 1_500_000
PUBLIC_FILES = {
    "/": "index.html",
    "/index.html": "index.html",
    "/app.js": "app.js",
    "/style.css": "style.css",
    "/manifest.json": "manifest.json",
    "/sw.js": "sw.js",
    "/icon.svg": "icon.svg",
}


def read_tunnel_url(path=TUNNEL_URL_PATH):
    try:
        url = Path(path).read_text(encoding="utf-8").strip()
    except FileNotFoundError:
        return None
    if not url:
        return None
    if not TUNNEL_URL_PATTERN.fullmatch(url):
        raise ValueError("O endereço temporário do Cloudflare é inválido.")
    return url


def load_access_key(config_path=CONFIG_PATH):
    config_path = Path(config_path)
    if config_path.exists():
        try:
            config = json.loads(config_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            raise RuntimeError("Não foi possível ler sync-server/config.json.") from error
        access_key = config.get("accessKey") if isinstance(config, dict) else None
        if not isinstance(access_key, str) or len(access_key) < 32:
            raise RuntimeError("A chave em sync-server/config.json é inválida.")
        return access_key, False

    access_key = secrets.token_urlsafe(32)
    config_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        config_path.write_text(
            json.dumps({"accessKey": access_key}, indent=2) + "\n",
            encoding="utf-8",
        )
    except OSError as error:
        raise RuntimeError("Não foi possível criar sync-server/config.json.") from error
    return access_key, True


def initialize_database(database_path):
    database_path = Path(database_path)
    database_path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(database_path)) as connection, connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS app_state (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                state_json TEXT NOT NULL,
                revision TEXT NOT NULL
            )
            """
        )


def make_handler(database_path, access_key, project_root=PROJECT_ROOT, tunnel_url_path=TUNNEL_URL_PATH):
    database_path = Path(database_path)
    project_root = Path(project_root)
    tunnel_url_path = Path(tunnel_url_path)

    class AppHandler(BaseHTTPRequestHandler):
        server_version = "ProjetoAppLocal/1.0"

        def _send_json(self, body, status=200):
            payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def _send_error_json(self, message, status):
            self._send_json({"error": message}, status)

        def _origin_is_same(self):
            origin = self.headers.get("Origin")
            if origin is None or origin == f"http://{self.headers.get('Host', '')}":
                return True
            try:
                return origin == read_tunnel_url(tunnel_url_path)
            except (OSError, ValueError):
                return False

        def _authorized(self):
            authorization = self.headers.get("Authorization", "")
            supplied_key = authorization[7:] if authorization.startswith("Bearer ") else ""
            return hmac.compare_digest(supplied_key.encode("utf-8"), access_key.encode("utf-8"))

        def _api_ready(self):
            if not self._origin_is_same():
                self._send_error_json("Origem não autorizada.", 403)
                return False
            if not self._authorized():
                self._send_error_json("Chave de acesso inválida.", 401)
                return False
            return True

        def do_GET(self):
            path = urlsplit(self.path).path
            if path == "/tunnel-status":
                try:
                    tunnel_url = read_tunnel_url(tunnel_url_path)
                except (OSError, ValueError):
                    self._send_error_json("Não foi possível ler o endereço do túnel.", 500)
                    return
                self._send_json({"url": tunnel_url})
                return

            if path == "/data":
                if not self._api_ready():
                    return
                try:
                    with closing(sqlite3.connect(database_path)) as connection:
                        row = connection.execute(
                            "SELECT state_json, revision FROM app_state WHERE id = 1"
                        ).fetchone()
                except (sqlite3.Error, json.JSONDecodeError):
                    self._send_error_json("Não foi possível ler o banco de dados local.", 500)
                    return
                if row is None:
                    self._send_json({"state": None, "revision": None})
                else:
                    self._send_json({
                        "state": json.loads(row[0]),
                        "revision": row[1],
                    })
                return

            relative_file = PUBLIC_FILES.get(path)
            if relative_file is None:
                self._send_error_json("Rota não encontrada.", 404)
                return
            file_path = project_root / relative_file
            try:
                payload = file_path.read_bytes()
            except OSError:
                self._send_error_json("Arquivo do aplicativo não encontrado.", 404)
                return
            content_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
            if content_type.startswith("text/") or content_type in {
                "application/javascript",
                "application/manifest+json",
                "image/svg+xml",
            }:
                content_type += "; charset=utf-8"
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def do_PUT(self):
            if urlsplit(self.path).path != "/data":
                self._send_error_json("Rota não encontrada.", 404)
                return
            if not self._api_ready():
                return
            try:
                content_length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                self._send_error_json("Tamanho da solicitação inválido.", 400)
                return
            if content_length <= 0 or content_length > MAX_PAYLOAD_BYTES:
                self._send_error_json("O arquivo de dados excede o limite permitido.", 413)
                return

            raw_payload = self.rfile.read(content_length)
            if len(raw_payload) != content_length:
                self._send_error_json("A solicitação foi recebida incompleta.", 400)
                return
            try:
                payload = json.loads(raw_payload.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                self._send_error_json("O corpo da solicitação não contém JSON válido.", 400)
                return
            if not isinstance(payload, dict):
                self._send_error_json("O estado enviado é inválido.", 400)
                return
            state = payload.get("state")
            expected_revision = payload.get("expectedRevision")
            if (not isinstance(state, dict) or
                    not isinstance(state.get("registros"), list) or
                    ("expectedRevision" not in payload) or
                    (expected_revision is not None and not isinstance(expected_revision, str))):
                self._send_error_json("O estado ou a revisão enviados são inválidos.", 400)
                return

            serialized_state = json.dumps(state, ensure_ascii=False, separators=(",", ":"))
            if len(serialized_state.encode("utf-8")) > MAX_PAYLOAD_BYTES:
                self._send_error_json("O arquivo de dados excede o limite permitido.", 413)
                return

            try:
                with closing(sqlite3.connect(database_path, timeout=10)) as connection:
                    with connection:
                        connection.execute("BEGIN IMMEDIATE")
                        row = connection.execute(
                            "SELECT revision FROM app_state WHERE id = 1"
                        ).fetchone()
                        current_revision = row[0] if row else None
                        if current_revision != expected_revision:
                            connection.rollback()
                            self._send_error_json(
                                "Os dados do servidor mudaram. Sincronize novamente para evitar sobrescrever alterações.",
                                409,
                            )
                            return
                        revision = uuid.uuid4().hex
                        connection.execute(
                            """
                            INSERT INTO app_state (id, state_json, revision)
                            VALUES (1, ?, ?)
                            ON CONFLICT(id) DO UPDATE SET
                                state_json = excluded.state_json,
                                revision = excluded.revision
                            """,
                            (serialized_state, revision),
                        )
                        connection.commit()
            except sqlite3.Error:
                self._send_error_json("Não foi possível gravar no banco de dados local.", 500)
                return
            self._send_json({"revision": revision})

        def do_OPTIONS(self):
            self._send_error_json("Solicitação de outra origem não permitida.", 403)

        def log_message(self, format_string, *args):
            print(f"{self.address_string()} - {format_string % args}")

    return AppHandler


def create_server(host, port, database_path, access_key, project_root=PROJECT_ROOT):
    initialize_database(database_path)
    handler = make_handler(database_path, access_key, project_root)
    return ThreadingHTTPServer((host, port), handler)


def main():
    parser = argparse.ArgumentParser(description="Servidor local do ProjetoApp com banco SQLite.")
    parser.add_argument("--host", default="0.0.0.0", help="Interface de rede (padrão: todas).")
    parser.add_argument("--port", type=int, default=8080, help="Porta HTTP (padrão: 8080).")
    parser.add_argument("--database", type=Path, default=DATABASE_PATH)
    args = parser.parse_args()
    access_key, created = load_access_key()
    server = create_server(args.host, args.port, args.database, access_key)

    print(f"ProjetoApp disponível em http://localhost:{args.port}")
    print("No celular, use http://IP-DO-PC:{0} na mesma rede Wi-Fi.".format(args.port))
    print(f"Banco de dados SQLite: {Path(args.database).resolve()}")
    if created:
        print("\nGuarde esta chave e informe-a no celular e no PC:")
        print(access_key)
        print("A chave também está salva em sync-server/config.json; não compartilhe esse arquivo.")
    print("\nPressione Ctrl+C para encerrar o servidor.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nEncerrando o servidor...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
