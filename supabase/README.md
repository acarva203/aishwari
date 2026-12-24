# Visitor stars

The portfolio calls its own `/api/stars` endpoint. The Python handler sends a hash of a random receipt and, when available, an ISO country code to a Supabase Postgres function. Only the service role can call that function. The public endpoint returns the total number of stars and the number of distinct countries.

## What counts

- A first visit creates a random receipt in a first-party IndexedDB transaction shared by tabs. If the request fails, the browser retries the same receipt.
- One transaction inserts the receipt hash into a private table. Only a new receipt can add a country to a separate set. No table links a browser to a country. Unknown countries earn a star without changing the country count.
- After confirmation the browser keeps only a yes/no marker. Repeat visits fetch the totals. If persistent storage is blocked, the browser only reads the pile.
- The count represents browser profiles. A different device, cleared site data or a new private browsing session can count again. IP-based country estimates can reflect a VPN or proxy.
- The counter tables have no IP addresses, user agents or location history. The hosting providers have their own operational logs.

## Local checks

Run `python3 -m unittest discover -s tests` from the repository root to test the request limits and production origin checks offline.

Start the services as described in the [portfolio README](../README.md). Run `supabase test db` against the local development stack to check permissions, repeat visits and missing or changing countries. The SQL fixtures run inside a transaction that rolls back. The sample page does not call the API.

## Production

Vercel connects the `aishwari` production environment to the dedicated `aishwari-stars` Supabase project. Preview deployments have no database credentials. Keep the private schema out of the exposed API schemas. The Vercel Python function expects these server-side settings.

- `STARS_ORIGIN` is the exact HTTPS origin of the site, such as `https://aishwari.vercel.app`, without a trailing slash.
- `SUPABASE_URL` is the project's API URL.
- `SUPABASE_SECRET_KEY` is a [server secret key](https://supabase.com/docs/guides/getting-started/api-keys). Keep it out of public files and browser scripts.

The function reads the [country header](https://vercel.com/docs/headers/request-headers#x-vercel-ip-country) on Vercel. It ignores browser-supplied location fields. Vercel Analytics is unnecessary.

Each running function instance allows 60 valid write attempts per network address in a one-minute window. It keeps a keyed digest in memory and discards all buckets and the key when the window rolls over. This slows bursts but cannot prevent a determined caller from issuing new receipts. Reads are independent of this limit.

For a new database, apply the migration in this directory once. The initial production setup used the Supabase SQL editor. Before deploying future changes with the CLI, check the linked project's migration history. If version `20261224000100` is missing and its objects are already present, [record it as applied](https://supabase.com/docs/reference/cli/supabase-migration-repair) with `supabase migration repair 20261224000100 --status applied --remote`.
