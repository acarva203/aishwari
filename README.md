# Aishwari Sirur

My portfolio brings together my work in product management, AI engineering and research. A small character pushes my name off the screen, waves and lifts a sign about my Summer 2027 internship search. He spins the sign during a one-handed freeze, then holds it steady. The character also appears as a reader, a programmer, a workshop leader and a presenter.

![Four stick figures turning a page, typing, leading a workshop and presenting a chart](previews/figures.gif)

## Explore the site

Open [index.html](index.html) locally in a browser. The site uses HTML, CSS and JavaScript with no package installation or build step. To serve it locally, run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory and open [localhost](http://127.0.0.1:8000/).

- The [intro animation](previews/intro.mp4) replays every three minutes when visible. You can pause it or replay it manually. Select the sign to go to Contact. With reduced motion enabled, the character starts with the sign raised.
- Expand an Experience entry to see the details. Hover over a figure, tap it or focus it and press Enter to play its gesture.
- The site follows the system theme until you choose one. Reduced motion keeps the illustrations still.
- The GitHub section checks for recent public repositories every three minutes while the tab is visible. It keeps saved links available offline.

## Edit and export

Edit the portfolio content in `index.html` and the layout and theme colors in `portfolio.css`. The Canvas renderer lives in `figure.js`. The character poses and intro timeline live in `pose.js` and `intro.js`. The miniatures, theme switch, GitHub feed and contact form live in `portfolio.js`.

Run `python3 export.py` to produce `build/Aishwari-portfolio.html` with the styles, scripts and typeface embedded. The live GitHub feed and Web3Forms contact form need an internet connection. If you adapt the site, change the GitHub account, links and Web3Forms form ID to your own before accepting submissions.

Philosopher Bold is included under the [SIL Open Font License](OFL.txt).
