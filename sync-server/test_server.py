import json
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import server
import tunnel_manager


class LocalServerTests(unittest.TestCase):
    def setUp(self):
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.directory = Path(self.temporary_directory.name)
        self.database_path = self.directory / "test.sqlite3"
        self.access_key = "test-key-that-is-at-least-32-characters-long"
        self.project_root = self.directory / "public"
        self.project_root.mkdir()
        (self.project_root / "index.html").write_text("app", encoding="utf-8")
        (self.directory / "config.json").write_text("secret", encoding="utf-8")
        self.tunnel_url_path = self.directory / "tunnel-url.txt"
        server.initialize_database(self.database_path)
        self.http_server = ThreadingHTTPServer(
            ("127.0.0.1", 0),
            server.make_handler(
                self.database_path,
                self.access_key,
                self.project_root,
                self.tunnel_url_path,
            ),
        )
        self.thread = threading.Thread(target=self.http_server.serve_forever, daemon=True)
        self.thread.start()
        self.base_url = f"http://127.0.0.1:{self.http_server.server_port}"

    def tearDown(self):
        self.http_server.shutdown()
        self.http_server.server_close()
        self.thread.join()
        self.temporary_directory.cleanup()

    def request(self, path, method="GET", body=None, key=None, origin=None):
        headers = {}
        if key is not None:
            headers["Authorization"] = f"Bearer {key}"
        if origin is not None:
            headers["Origin"] = origin
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        request = Request(f"{self.base_url}{path}", data=data, headers=headers, method=method)
        return urlopen(request)

    def test_requires_access_key_and_returns_empty_state(self):
        with self.assertRaises(HTTPError) as error:
            self.request("/data")
        self.assertEqual(error.exception.code, 401)
        error.exception.close()
        with self.request("/data", key=self.access_key) as response:
            self.assertEqual(json.load(response), {"state": None, "revision": None})

    def test_compare_and_swap_persists_state_and_rejects_stale_revision(self):
        state = {"registros": [{"id": "registro-1"}]}
        with self.request(
            "/data",
            method="PUT",
            body={"state": state, "expectedRevision": None},
            key=self.access_key,
        ) as response:
            revision = json.load(response)["revision"]
        self.assertTrue(revision)

        with self.request("/data", key=self.access_key) as response:
            self.assertEqual(json.load(response), {"state": state, "revision": revision})

        with self.assertRaises(HTTPError) as error:
            self.request(
                "/data",
                method="PUT",
                body={"state": {"registros": []}, "expectedRevision": None},
                key=self.access_key,
            )
        self.assertEqual(error.exception.code, 409)
        error.exception.close()

    def test_static_files_are_allowlisted_and_api_checks_origin(self):
        with self.request("/") as response:
            self.assertEqual(response.read(), b"app")
        with self.assertRaises(HTTPError) as error:
            self.request("/config.json")
        self.assertEqual(error.exception.code, 404)
        error.exception.close()
        with self.assertRaises(HTTPError) as error:
            self.request(
                "/data",
                key=self.access_key,
                origin="http://other-device:8080",
            )
        self.assertEqual(error.exception.code, 403)
        error.exception.close()

    def test_tunnel_status_and_origin_use_current_temporary_url(self):
        tunnel_url = "https://random-quick-link.trycloudflare.com"
        with self.request("/tunnel-status") as response:
            self.assertEqual(json.load(response), {"url": None})

        self.tunnel_url_path.write_text(tunnel_url, encoding="utf-8")
        with self.request("/tunnel-status") as response:
            self.assertEqual(json.load(response), {"url": tunnel_url})
        with self.request("/data", key=self.access_key, origin=tunnel_url) as response:
            self.assertEqual(json.load(response), {"state": None, "revision": None})

        with self.assertRaises(HTTPError) as error:
            self.request(
                "/data",
                key=self.access_key,
                origin="https://another-site.example",
            )
        self.assertEqual(error.exception.code, 403)
        error.exception.close()

    def test_rejects_invalid_state(self):
        with self.assertRaises(HTTPError) as error:
            self.request(
                "/data",
                method="PUT",
                body={"state": {"registros": "invalid"}, "expectedRevision": None},
                key=self.access_key,
            )
        self.assertEqual(error.exception.code, 400)
        error.exception.close()


class TunnelManagerTests(unittest.TestCase):
    def test_extracts_and_publishes_only_temporary_cloudflare_urls(self):
        tunnel_url = "https://random-quick-link.trycloudflare.com"
        line = f"INF Your quick Tunnel has been created! Visit it at: {tunnel_url}"
        self.assertEqual(tunnel_manager.parse_tunnel_url(line), tunnel_url)
        self.assertIsNone(tunnel_manager.parse_tunnel_url("https://example.com"))

        with tempfile.TemporaryDirectory() as temporary_directory:
            url_path = Path(temporary_directory) / "tunnel-url.txt"
            tunnel_manager.publish_tunnel_url(url_path, tunnel_url)
            self.assertEqual(server.read_tunnel_url(url_path), tunnel_url)
            tunnel_manager.clear_tunnel_url(url_path)
            self.assertIsNone(server.read_tunnel_url(url_path))

        with self.assertRaises(ValueError):
            tunnel_manager.publish_tunnel_url(Path("invalid-url.txt"), "https://example.com")


if __name__ == "__main__":
    unittest.main()
