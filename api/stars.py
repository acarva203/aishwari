"""Same-origin star counter for the portfolio and its local preview."""
from hashlib import blake2s, sha256
from http.server import BaseHTTPRequestHandler
import json
import os
from threading import Lock
from time import monotonic
from urllib.request import Request, urlopen
from uuid import UUID


# ISO 3166-1 alpha-2 codes from the IANA time zone database's iso3166.tab.
# Network placeholders and unrecognized codes still earn a star.
COUNTRIES = frozenset("""
AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL
BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV
CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD
GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM
IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK
LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW
MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR
PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS
ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY
UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW
""".split())


class WriteLimit:
    """Best-effort burst protection per warm worker, independent of deduplication."""
    def __init__(self):
        self.lock = Lock()
        self.expires = 0
        self.buckets = {}

    def allow(self, address):
        with self.lock:
            now = monotonic()
            if now >= self.expires:
                self.expires = now + 60
                self.salt = os.urandom(32)
                self.buckets.clear()
            # Shared campus networks need headroom. Keep only a short-lived
            # keyed digest, never the address, and bound memory per worker.
            bucket = blake2s(address.encode(), key=self.salt, digest_size=16).digest()
            if bucket not in self.buckets and len(self.buckets) >= 8192:
                return False
            hits = self.buckets.get(bucket, 0)
            if hits >= 60:
                return False
            self.buckets[bucket] = hits + 1
            return True


writes = WriteLimit()


def star_totals(url, key, receipt=None, country=None):
    """Only the server calls this Postgres function. It returns two integers."""
    payload = {}
    if receipt is not None:
        payload["receipt_hash"] = sha256(receipt.bytes).hexdigest()
        if country in COUNTRIES:
            payload["country_code"] = country
    request = Request(
        url.rstrip("/") + "/rest/v1/rpc/portfolio_stars",
        data=json.dumps(payload).encode(),
        headers={"apikey": key, "Content-Type": "application/json"},
    )
    with urlopen(request, timeout=6) as response:
        data = json.load(response)
    count, countries = data["count"], data["countries"]
    if (type(count) is not int or type(countries) is not int or
            not 0 <= countries <= min(count, len(COUNTRIES))):
        raise ValueError("Invalid portfolio totals")
    return {"count": count, "countries": countries}


class handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def respond(self, status, data=b"", mime="text/plain"):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def allowed(self):
        # Opt in a single deployment origin. Preview deployments stay isolated.
        origin = os.environ.get("STARS_ORIGIN", "")
        return (origin == "https://" + self.headers.get("Host", "") and
                os.environ.get("VERCEL") == "1")

    def totals(self, receipt):
        # The hosting platform derives the country. Ignore client location fields.
        return star_totals(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET_KEY"],
                           receipt, self.headers.get("X-Vercel-IP-Country"))

    def send_totals(self, receipt=None):
        try:
            data = self.totals(receipt)
        except (OSError, KeyError, TypeError, ValueError):
            # Never acknowledge a receipt on a failed or ambiguous database call.
            return self.respond(503)
        self.respond(200, json.dumps(data).encode(), "application/json")

    def do_GET(self):
        if not self.allowed():
            return self.respond(403)
        self.send_totals()

    def do_POST(self):
        if not self.allowed() or self.headers.get("Origin") != self.origin():
            return self.respond(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 100 or self.headers.get_content_type() != "application/json":
                return self.respond(400)
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict) or set(body) != {"receipt"}:
                return self.respond(400)
            receipt = UUID(body["receipt"])
            if receipt.version != 4 or str(receipt) != body["receipt"]:
                return self.respond(400)
        except (ValueError, TypeError, AttributeError):
            return self.respond(400)
        if os.environ.get("VERCEL") == "1" and not writes.allow(
                self.headers.get("X-Vercel-Forwarded-For", self.headers.get("X-Real-IP", ""))):
            return self.respond(429)
        self.send_totals(receipt)

    def origin(self):
        return os.environ.get("STARS_ORIGIN", "")
