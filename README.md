# Aishwari Sirur

My portfolio brings together my work in product management, AI engineering and research. A small character pushes my name off the screen, waves and lifts a sign about my Summer 2027 internship search. He spins the sign during a one-handed freeze, then holds it steady. The character also appears as a reader, a programmer, a workshop leader and a presenter.

![Four stick figures turning a page, typing, leading a workshop and presenting a chart](previews/figures.gif)

## Explore the site

Open [index.html](index.html) locally in a browser. The site uses HTML, CSS and JavaScript with no package installation or build step. To serve it locally, run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory and open [localhost](http://127.0.0.1:8000/).

- The [intro animation](previews/intro.mp4) replays every three minutes when visible. You can pause it or replay it manually. Select the sign to go to Contact. With reduced motion enabled, the character starts with the sign raised.
- Expand an Experience entry to see the details. Hover over a figure, tap it or focus it and press Enter to play its gesture.
- The site follows the system theme until you choose one. Reduced motion keeps the illustrations still.
- The GitHub section checks for recent public repositories every three minutes while the tab is visible. It keeps saved links available offline.

## Preview the visitor stars

Run `python3 preview.py` with Python 3.9 or newer and open the [local portfolio](http://127.0.0.1:4173/). The most recent stars tumble through the margins and land when the footer comes into view. With reduced motion, the pile appears immediately.

The [sample pile](http://127.0.0.1:4173/stars-demo) starts with 64 simulated visitors. Add a visitor, replay the fall or switch themes. This demo never touches the counter.

The local preview counts a browser profile once per origin. A first visit creates a random receipt in an IndexedDB transaction shared by tabs. SQLite accepts each receipt digest once, even after a retry. The browser replaces the receipt with a yes/no marker after confirmation. Subsequent loads fetch only the total. Browsers that block storage can see the pile without adding a star. Clearing site data, switching browsers or using another device can count again.

The server listens on loopback and keeps its database in the ignored `build/visitors.sqlite3` file. Only the local preview enables registration. The static site and exported HTML files do not create visitor records.

## Edit and export

Edit the portfolio content in `index.html` and the layout and theme colors in `portfolio.css`. The Canvas renderer lives in `figure.js`. The character poses and intro timeline live in `pose.js` and `intro.js`. The miniatures, theme switch, GitHub feed and contact form live in `portfolio.js`.

Run `python3 export.py` to produce `build/Aishwari-portfolio.html` and `build/Aishwari-stars-preview.html` with the styles, scripts, typeface and waving favicon embedded. The live GitHub feed and Web3Forms contact form need an internet connection. If you adapt the site, change the GitHub account, links and Web3Forms form ID to your own before accepting submissions.

Philosopher Bold is included under the [SIL Open Font License](OFL.txt).
