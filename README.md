# Stackyard

A personal, local-first platform for learning backend, database and system design by doing. Every unit teaches a concept with a worked example, then sets a task that runs on real infrastructure.

![The map: ten units on a pixel art island](docs/screens/0-map.png)

**Status:** early build. The map and units 1 to 7 work in the web app. The runner that checks your SQL isn't built yet, so the task page shows sample results and says so.

## Get started

You need [Node.js](https://nodejs.org) 22 or newer and [pnpm](https://pnpm.io/installation). You don't need Postgres.

```sh
git clone https://github.com/JaberHPranto/stackyard.git
cd stackyard/web
pnpm install
pnpm dev
```

Open <http://127.0.0.1:3000>. Press Ctrl+C in the terminal to stop.

### Or use Docker

With [Docker](https://docs.docker.com/get-docker/) you don't need Node or pnpm. From the `stackyard` folder:

```sh
docker compose up --build -d
```

Open <http://127.0.0.1:3000>. Run the same command after `git pull` or after editing `labs/`, because lessons are built into the image. To stop it, run `docker compose down`. Your progress is in the browser, so it's kept.

Use `pnpm dev` when you're changing the app, since it reloads as you edit.

### Update

To get the latest version later, run `git pull`, then `pnpm install` again in `web/`.

## Use it

Pick a unit on the map, or choose **List** at the top to see the whole course in order. Units 1 to 7 are written so far. Each has six stages, and you can move between them in any order from the bar at the top:

| Stage | What you do |
| --- | --- |
| Problem | Try the obvious fixes and see how each one breaks |
| Concept | Learn the idea by playing with it |
| Example | Edit working SQL, run it, and try to break it |
| Warm-up | Answer three questions, with an explanation for each answer |
| Task | Write your own tables and queries for a new problem |
| Reflect | Explain one of your choices to Chip |

- **The example runs real Postgres** inside the browser. The first run takes a few seconds to start. Reset brings back the original SQL.
- **Chip's hints** on the task page go from a question, to a pointer, to the approach. Opening one before you pass costs the no-hints star.
- **Avoid opening `labs/.../task.yaml`** before you finish a unit. All its hints are inside.

Each unit has three stars: one for passing the checks, one for passing without hints, and one for explaining a choice.

### What doesn't work yet

- **Run checks shows sample results.** Your SQL is saved but not run, so only the explaining star can be earned.
- **Chip's replies in Reflect are scripted.** They don't depend on what you write.
- **Units 8 to 10** appear on the map but have no lessons.

### Your progress

Progress and SQL drafts are saved in the browser you use. They don't move between computers or browsers, and clearing site data deletes them. Always use the same address, because the browser treats `localhost:3000`, `127.0.0.1:3000` and `127.0.0.1:3001` as different sites.

To start again, run this in the browser console, then reload:

```js
localStorage.removeItem("stackyard-progress")
```

### If something goes wrong

| Problem | Fix |
| --- | --- |
| Port 3000 is in use | `pnpm dev -p 3001`, then open that port. Progress there is separate |
| "Postgres didn't start in this browser" | Reload the page and run it again |
| A page fails with "is not valid" | A file in `labs/` has a mistake. The message names the file and field |

## Add or change a unit

Units are plain files, so you don't need to touch the app:

1. Find the unit's `slug` in `labs/course-platform/lab.yaml`, such as `01-entities`.
2. Create `labs/course-platform/units/<slug>/` with `lesson.yaml`, `example.sql` and `task.yaml`. Use an existing unit as the model.
   Base the facts on a source you trust, and list it under `sources` in `lesson.yaml`. Write in your own words: this repository is public, so don't paste text from books, blogs or videos.
3. Run `pnpm test` in `web/`. It checks the format and runs the example against Postgres.

The unit opens on the map as soon as its folder exists.

## Work on the app

Run these in `web/`:

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the app and reloads as you edit |
| `pnpm test` | Runs the tests, including the lesson content |
| `pnpm typecheck` | Checks the types |
| `pnpm lint` | Checks style. `pnpm format` fixes what it can |
| `pnpm build`, then `pnpm start` | Runs the faster production version |

## What's here

| Path | Contents |
| --- | --- |
| [`web/`](web) | Next.js app |
| [`labs/`](labs) | Lessons and tasks, one folder per unit |
| [`docs/PATH.md`](docs/PATH.md) | The learning path, with the source of every unit |
| [`runner/`](runner) | Runs your SQL in a throwaway Postgres. In progress |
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

The runner. It already starts a throwaway Postgres, and [step 2](docs/build/02-apply-schema.md) applies a schema to it. Next is [step 3](docs/build/03-named-operations.md), which runs one operation. The later steps are in the [learning path](docs/PATH.md). The task page talks to it through one type, `Runner` in `web/src/features/task/runner.ts`. See the build order in the SRS.
