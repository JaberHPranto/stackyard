# Stackyard

A personal, local-first platform for learning backend, database and system design by doing. Every unit teaches a concept with a worked example, then sets a task that runs on real infrastructure.

![The map: ten units on a pixel art island](docs/screens/0-map.png)

**Status:** early build. The map and all of unit 3 work in the web app. The runner that checks your SQL isn't built yet, so the task page shows sample results and says so.

## Run the web app

Needs Node 22 and pnpm.

```sh
cd web
pnpm install
pnpm dev          # http://127.0.0.1:3000
```

Before committing, run `pnpm lint`, `pnpm typecheck` and `pnpm test`.

Progress is saved in the browser for now. Lessons and tasks are read from `labs/`, so changing one needs no change to the app. The app checks their format and names the file and field that is wrong.

## What's here

| Path | Contents |
| --- | --- |
| [`web/`](web) | Next.js app |
| [`labs/`](labs) | Lessons and tasks, one folder per unit |
| [`docs/SRS.md`](docs/SRS.md) | Requirements, architecture, lab format, curriculum and build order |
| [`docs/screens/`](docs/screens) | A screenshot of each main screen |
| [`design/screens/`](design/screens) | Source of every screen, plus `canvas.json` with the layout |
| [`design/assets/`](design/assets) | Pixel art used by the screens |
| [`design/art/`](design/art) | Python scripts that draw the art |

The `.dc.html` files are Claude Design sources. They need its runtime, so they don't work when opened directly in a browser. In the original canvas, images are referenced by id; `design/assets.json` maps each file name to its id.

The current design is the `Quest-*`, `Brand-Stackyard` and `Brand-Chip` screens. The others are earlier ideas, kept for reference.

## Redrawing the art

```sh
pip install pillow numpy
cd design/art
python art.py     # map, battle background, snail, stars, gems, cards
python slice.py   # Chip's poses, cut from source/chip-sheet.jpg
python flood.py   # the Flood boss (needs slice.py first)
python yard.py    # the logo scene (needs slice.py first)
```

Images are written to `design/art/out/`, which git ignores. Some names differ from `design/assets/`: `c-idle.png` there is `chip-idle.png` here, and `yard2.png` is `yard.png`.

## Next

The runner: a command that starts Postgres in Docker, applies a schema and runs the checks for unit 3. The task page talks to it through one type, `Runner` in `web/src/features/task/runner.ts`. See the build order in the SRS.
