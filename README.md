# Aishwari Sirur

My portfolio brings together my work in product management, AI engineering and research. A small character pushes my name off the screen, waves and lifts a sign about my Summer 2027 internship search. He spins the sign during a one-handed freeze, then holds it steady. The character also appears as a reader, a programmer, a workshop leader and a presenter.

![Four stick figures turning a page, typing, leading a workshop and presenting a chart](previews/figures.gif)

## Explore the site

Open [index.html](index.html) locally in a browser. The site uses HTML, CSS and JavaScript with no package installation or build step. To serve it locally, run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory and open [localhost](http://127.0.0.1:8000/).

- The [intro animation](previews/intro.mp4) replays every three minutes when visible. You can pause it or replay it manually. Select the sign to go to Contact. With reduced motion enabled, the character starts with the sign raised.
- Expand an Experience entry to see the details. Hover over a figure, tap it or focus it and press Enter to play its gesture.
- Under **PAIRR at UC Davis**, select the [research poster](conference.jpg) to open it over the page. Tap a column on a phone and swipe between columns. Use the plus button for a closer look. Press Escape or select the close button to return.
- Browse **Projects** with the arrow buttons, a swipe or the left and right arrow keys. Home and End jump to the first and last projects when the carousel has focus. With JavaScript off, all four projects appear in a grid.
- Find a classroom for a study session with [Aggie Room Finder](https://aggie-room-finder.vercel.app/) or search [California Laws to Know](https://guide.california-laws-to-know.workers.dev/) for changes taking effect on January 1, 2027. Both links open live sites and need an internet connection.
- Explore the city’s role in [Reviving Downtown Davis](downtown-davis.html) or inspect the training data in [Digital Closet](digital-closet.html). The case studies share `studies.css` and `studies.js`. The clothing diagrams are illustrations, and the reported results come from the class project.
- The site follows the system theme until you choose one. Reduced motion keeps the illustrations still.
- The GitHub section checks for recent public repositories every three minutes while the tab is visible. It keeps saved links available offline.

## Visitor stars

On the [live portfolio](https://aishwari.vercel.app), the first visit from a browser adds a star to the footer. Supabase counts the distinct countries represented. Visits with no country estimate also add a star. Refreshing the page or opening another tab keeps the same star.

Open the exported `build/Aishwari-stars-preview.html` to try **Add visitor** and **New country**. The demo starts with 64 sample visitors from 14 countries and never writes to the database.

For a persistent local counter, use Python 3.9+ and the Supabase CLI. This project was tested with CLI 3.8.0 on Apple silicon. From this directory run the following commands.

```sh
supabase start --runtime native --exclude auth,realtime,storage,functions,studio,mail,analytics,pooler --eager
python3 preview.py
```

Open the [local portfolio](http://127.0.0.1:4173/) or the [sample pile](http://127.0.0.1:4173/stars-demo). The local server only uses the loopback Supabase instance. It loads local credentials from the CLI at startup. If the executable isn't on your path, set `SUPABASE_CLI` to its location. For machines without the [native runtime](https://supabase.com/docs/guides/local-development/docker-and-native-runtimes), use `--runtime docker` with Docker running. Stop the web server with Control-C and run `supabase stop` to stop the local database.

A local visit has no inferred country. To simulate one, start the preview with `python3 preview.py --country US`. Use a fresh browser profile to simulate a new visitor. The country total is available from `/api/stars`. The most recent stars tumble through the margins and land by the footer. Reduced motion shows the settled pile immediately.

See [the counter setup](supabase/README.md) for database tests, deduplication and production settings.

## Edit and export

Edit the portfolio content in `index.html` and the layout and theme colors in `portfolio.css`. The Canvas renderer lives in `figure.js`. The character poses and intro timeline live in `pose.js` and `intro.js`. The miniatures, theme switch, GitHub feed and contact form live in `portfolio.js`.

Run `python3 export.py` to produce `build/Aishwari-portfolio.html`, `build/Aishwari-stars-preview.html` and the two case study pages with their assets embedded. Keep `downtown-davis.html` and `digital-closet.html` beside the exported homepage so the links work offline. The live GitHub feed and Web3Forms contact form need an internet connection. If you adapt the site, change the GitHub account, links and Web3Forms form ID to your own before accepting submissions.

The homepage and both case studies share `aishwari-sirur.jpg` in the header. To update the portrait, replace the file with a square JPEG and rerun the export for offline copies.

The Experience section uses the [Stanford Block S with tree](https://identity.stanford.edu/visual-identity/stanford-logos/block-s/), the [OpenAI Blossom](https://openai.com/brand/) and the [PAIRR project newsletter logo](https://pairrfeedback.substack.com/p/new-pairr-packet-free-resources-for). The files in `logos/` are served locally and embedded in the offline export.

Philosopher Bold is included under the [SIL Open Font License](OFL.txt).
