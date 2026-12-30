"""Local static server and USDA FoodData Central adapter."""
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode, urlsplit
from urllib.request import Request, urlopen

ROOT = os.path.dirname(os.path.abspath(__file__))
BASE = "https://api.nal.usda.gov/fdc/v1"
TYPES = ["Foundation", "SR Legacy", "Survey (FNDDS)", "Branded"]


def usda_request(path, payload=None):
    key = os.environ.get("USDA_API_KEY", "").strip()
    if not key:
        return 503, {"error": "key_missing"}
    url = BASE + path + "?" + urlencode({"api_key": key})
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = Request(url, data=data, headers={"Content-Type": "application/json", "Accept": "application/json"})
    try:
        with urlopen(req, timeout=20) as response:
            return 200, json.load(response)
    except HTTPError as exc:
        return 502, {"error": "upstream_http", "status": exc.code}
    except (URLError, TimeoutError, ValueError, OSError):
        return 502, {"error": "upstream_request"}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if urlsplit(self.path).path != "/api/usda/search":
            return self.reply(404, {"error": "not_found"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 4096:
                raise ValueError()
            query = json.loads(self.rfile.read(size)).get("query", "").strip()
            if not query or len(query) > 200:
                raise ValueError()
        except (ValueError, AttributeError, TypeError):
            return self.reply(400, {"error": "invalid_query"})
        status, data = usda_request("/foods/search", {"query": query, "dataType": TYPES, "pageSize": 12})
        self.reply(status, data)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/usda/status":
            return self.reply(200, {"configured": bool(os.environ.get("USDA_API_KEY", "").strip())})
        if path.startswith("/api/usda/food/"):
            food_id = path.rsplit("/", 1)[-1]
            if not food_id.isdigit():
                return self.reply(400, {"error": "invalid_id"})
            status, data = usda_request("/food/" + food_id)
            return self.reply(status, data)
        return super().do_GET()

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    print(f"Fridge server: http://localhost:{port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
