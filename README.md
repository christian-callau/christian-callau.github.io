# christian-callau.github.io

My personal website: small games, tools and experiments, each on its own page.

It runs at https://christian-callau.github.io/.

## What is here

- `index.html`, `home.js`: the landing page, with a wireframe that turns into each project
- `wireframe.js`, `wireframe.css`, `wireframe-narrow.css`: the frame and its moving lines, shared by the pages that have one
- `length`, `time`: converters, with a shape for each unit; both use `converter.js` and `converter.css`
- `launch`: how long until the next rocket launch, in digits made of sticks
- `lightsout`, `game-of-life`, `maze-generator`, `snake`: games on a board that fills the frame (`board.js`, `board.css`)
- `calc`: calculators for board games: 7 Wonders (`7w`), Clans of Caledonia (`cc`), Kingdomino (`kd`), Terra Mystica (`tm`) and LicantroGIE (`ww`)
- `code`: the password generator, built in its own repo. Never edit it here.

Mandelbrot and Minesweeper have their own repos.

## Run locally

There is nothing to install or build. Serve the folder and open http://localhost:8000:

```bash
python3 -m http.server 8000
```

Pushing to `main` publishes the site.
