# christian-callau.github.io

My personal website: small games, tools and experiments, each on its own page.

It runs at https://christian-callau.github.io/.

## What is here

- `index.html`, `home.css`, `home.js`: the landing page, with a wireframe that turns into each project
- `clock`, `countdowns`, `lightsout`, `unitconverters`: a page each
- `calc`: calculators for board games: 7 Wonders (`7w`), Clans of Caledonia (`cc`), Kingdomino (`kd`), Terra Mystica (`tm`) and LicantroGIE (`ww`)
- `code`: the password generator, built in its own repo. Never edit it here.

Game of Life, Mandelbrot, Maze Generator, Minesweeper and Snake have their own repos.

## Run locally

There is nothing to install or build. Serve the folder and open http://localhost:8000:

```bash
python3 -m http.server 8000
```

Pushing to `main` publishes the site.
