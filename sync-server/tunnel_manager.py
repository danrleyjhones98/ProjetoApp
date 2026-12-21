import argparse
import logging
import logging.handlers
import os
import shutil
import subprocess
import threading
import time
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

from server import SERVER_DIR, TUNNEL_URL_PATH, TUNNEL_URL_PATTERN


LOG_PATH = SERVER_DIR / "cloudflared.log"
DEFAULT_ORIGIN = "http://127.0.0.1:8080"
RESTART_DELAY_SECONDS = 5


def parse_tunnel_url(line):
    match = TUNNEL_URL_PATTERN.search(line)
    return match.group(0) if match else None


def publish_tunnel_url(path, url):
    if not TUNNEL_URL_PATTERN.fullmatch(url):
        raise ValueError("O endereço temporário do Cloudflare é inválido.")
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = path.with_name(path.name + ".tmp")
    temporary_path.write_text(url + "\n", encoding="utf-8")
    temporary_path.replace(path)


def clear_tunnel_url(path):
    try:
        Path(path).unlink()
    except FileNotFoundError:
        pass


def resolve_cloudflared(explicit_path=None):
    if explicit_path:
        executable = Path(explicit_path)
        if executable.is_file():
            return str(executable)
        raise FileNotFoundError(f"cloudflared não encontrado em: {executable}")

    executable = shutil.which("cloudflared")
    if executable:
        return executable

    for program_files in (
        os.environ.get("ProgramFiles(x86)"),
        os.environ.get("ProgramFiles"),
    ):
        if program_files:
            candidate = Path(program_files) / "cloudflared" / "cloudflared.exe"
            if candidate.is_file():
                return str(candidate)
    raise FileNotFoundError("Instale o cloudflared para iniciar o túnel temporário.")


def wait_for_origin(origin):
    while True:
        try:
            with urlopen(origin, timeout=3) as response:
                if response.status == 200:
                    return
        except (OSError, URLError):
            time.sleep(2)


def consume_cloudflared_output(process, url_path, logger):
    if process.stdout is None:
        logger.error("A saída do cloudflared não pôde ser lida.")
        return
    for line in process.stdout:
        logger.info("%s", line.rstrip())
        tunnel_url = parse_tunnel_url(line)
        if tunnel_url:
            try:
                publish_tunnel_url(url_path, tunnel_url)
            except OSError:
                logger.exception("Não foi possível salvar o endereço temporário do túnel.")
            else:
                logger.info("Link temporário do ProjetoApp: %s", tunnel_url)


def run_tunnel(cloudflared, origin, url_path, logger, stop_event):
    while not stop_event.is_set():
        clear_tunnel_url(url_path)
        logger.info("Iniciando Cloudflare Quick Tunnel para %s", origin)
        process = subprocess.Popen(
            [
                cloudflared,
                "tunnel",
                "--no-autoupdate",
                "--url",
                origin,
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
        )
        output_thread = threading.Thread(
            target=consume_cloudflared_output,
            args=(process, url_path, logger),
            daemon=True,
        )
        output_thread.start()

        while process.poll() is None and not stop_event.wait(1):
            pass

        if process.poll() is None:
            process.terminate()
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
        output_thread.join(timeout=3)
        clear_tunnel_url(url_path)

        if not stop_event.is_set():
            logger.warning(
                "cloudflared encerrou (código %s); nova tentativa em %s segundos.",
                process.returncode,
                RESTART_DELAY_SECONDS,
            )
            stop_event.wait(RESTART_DELAY_SECONDS)


def create_logger(log_path):
    log_path = Path(log_path)
    log_path.parent.mkdir(parents=True, exist_ok=True)
    logger = logging.getLogger("projetoapp.cloudflare")
    logger.setLevel(logging.INFO)
    logger.handlers.clear()
    handler = logging.handlers.RotatingFileHandler(
        log_path,
        maxBytes=1_000_000,
        backupCount=2,
        encoding="utf-8",
    )
    handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
    logger.addHandler(handler)
    return logger


def main():
    parser = argparse.ArgumentParser(description="Cria o link temporário Cloudflare do ProjetoApp.")
    parser.add_argument("--origin", default=DEFAULT_ORIGIN)
    parser.add_argument("--cloudflared")
    parser.add_argument("--url-file", type=Path, default=TUNNEL_URL_PATH)
    parser.add_argument("--log-file", type=Path, default=LOG_PATH)
    args = parser.parse_args()
    logger = create_logger(args.log_file)
    stop_event = threading.Event()

    try:
        cloudflared = resolve_cloudflared(args.cloudflared)
        clear_tunnel_url(args.url_file)
        logger.info("Aguardando o servidor local em %s", args.origin)
        wait_for_origin(args.origin)
        run_tunnel(cloudflared, args.origin, args.url_file, logger, stop_event)
    except KeyboardInterrupt:
        stop_event.set()
        clear_tunnel_url(args.url_file)
        logger.info("Encerrando o túnel temporário.")
    except (OSError, ValueError) as error:
        clear_tunnel_url(args.url_file)
        logger.exception("Não foi possível iniciar o túnel temporário: %s", error)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
