"""Exercise the Vercel handler without a network connection or real credentials."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4

from api import stars


class TestStarEndpoint(TestCase):
    def setUp(self):
        for guard in (
            patch.dict(stars.os.environ, {
                "VERCEL": "1", "STARS_ORIGIN": "https://portfolio.test",
                "SUPABASE_URL": "https://example.test", "SUPABASE_SECRET_KEY": "test",
            }, clear=True),
            patch.object(stars, "writes", stars.WriteLimit()),
        ):
            guard.start()
            self.addCleanup(guard.stop)
        rpc = patch.object(stars, "star_totals", return_value={"count": 1, "countries": 1})
        self.rpc = rpc.start()
        self.addCleanup(rpc.stop)

    def request(self, *, host="portfolio.test", method="POST", origin="https://portfolio.test",
                address="192.0.2.1", **extra):
        body = json.dumps({"receipt": str(uuid4()), **extra}).encode() if method == "POST" else b""
        request = (
            f"{method} /api/stars HTTP/1.1\r\nHost: {host}\r\nOrigin: {origin}\r\n"
            f"X-Vercel-Forwarded-For: {address}\r\nX-Vercel-IP-Country: CA\r\n"
            f"Content-Type: application/json\r\nContent-Length: {len(body)}\r\n\r\n"
        ).encode()
        output = BytesIO()
        class Connection:
            def makefile(self, *args):
                return BytesIO(request + body)

            def sendall(self, data):
                output.write(data)

        stars.handler(Connection(), ("127.0.0.1", 8000), None)
        return int(output.getvalue().split()[1])

    def test_isolation(self):
        self.assertEqual(self.request(host="preview.test", method="GET"), 403)
        self.assertEqual(self.request(origin="https://other.test"), 403)
        self.assertEqual(self.request(country="IN"), 400)
        self.rpc.assert_not_called()
        self.assertEqual(self.request(), 200)
        self.assertEqual(self.rpc.call_args.args[-1], "CA")

    @patch("api.stars.monotonic", return_value=100)
    def test_write_limit(self, clock):
        with ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(lambda _: self.request(), range(65)))
        self.assertEqual(results.count(200), 60)
        self.assertEqual(results.count(429), 5)
        self.assertEqual(self.rpc.call_count, 60)
        self.assertEqual(self.request(method="GET"), 200)
        self.assertEqual(self.request(address="192.0.2.2"), 200)
        old = set(stars.writes.buckets)
        clock.return_value += 60
        self.assertEqual(self.request(), 200)
        self.assertTrue(old.isdisjoint(stars.writes.buckets))
