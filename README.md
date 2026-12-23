# Stackyard

A personal, local-first platform for learning backend, database and system design by doing. Every unit teaches a concept with a worked example, then sets a task that runs on real infrastructure.

![The map: ten units on a pixel art island](docs/screens/0-map.png)

**Status:** early build. The first lab is complete: ten units, with your SQL checked against a real Postgres.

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

Pick a unit on the map, or choose **List** at the top to see the whole course in order. Units 1 to 9 have six stages, and you can move between them in any order from the bar at the top:

| Stage | What you do |
| --- | --- |
| Problem | Try the obvious fixes and see how each one breaks |
| Concept | Learn the idea by playing with it |
| Example | Edit working SQL, run it, and try to break it |
| Warm-up | Answer three questions, with an explanation for each answer |
| Task | Write your own tables and queries for a new problem |
| Reflect | Explain one of your choices to Chip |

- **Examples and checks run real Postgres** inside the browser, so there's nothing else to start. The first run on a page takes a few seconds.
- **Your design can differ from the lesson's.** The checks only call the operations a task lists, so your own table names are fine. Keep the tables a task gives you, because the checks use those directly.
- **SQL that never ends is stopped** after 20 seconds.
- **Units 8 and 9 are boss units.** The boss's health is measured from your SQL: pages read in unit 8, and commits in unit 9.
- **Unit 10 is a review.** It has no lesson, only recall questions, a blank page and a reflection.
- **Chip's hints** on the task page go from a question, to a pointer, to the approach. Opening one before you pass costs the no-hints star.
- **Avoid two places until you finish a unit:** `labs/.../task.yaml` has all its hints, and `web/src/features/task/checks/answers.ts` has full answers to every task.

Each unit has three stars: one for passing the checks, one for passing without hints, and one for explaining a choice.

### Work in your IDE

You can write the SQL in your own editor and run the same checks from a terminal:

```sh
cd web
pnpm install         # once
pnpm judge 1         # the first time, creates work/01-entities with the starter files
pnpm judge 1 --watch # checks again each time you save
```

- **In VS Code,** open `stackyard` as the folder and one of your `.sql` files, then press `Ctrl+Shift+B`. It checks the unit that file belongs to.
- **In Claude Code,** start it in the `stackyard` folder and type `/judge 1`. It runs the checks, then reviews your design and coaches you. `/judge 1 hint` gives the next hint, and `/judge 1 answer` explains the answer.
- **Stars are only earned in the app.** When a unit passes, paste both files into its Task stage and run the checks there.
- **Your files are in `work/`,** and git doesn't ignore them. Commit them to move between computers, but remember that this repository is public.

### What doesn't work yet

- **Chip doesn't reply in Reflect until you [connect him](#connect-chip).**
- **Units 8 and 9 measure work, not time.** Postgres in a browser has no network or disk to wait for, so they count pages and commits, which come out the same on every computer.

### Your progress

Progress and SQL drafts are saved in the browser you use, and clearing site data deletes them. Choose **Backup** at the top of the map to save everything to a file, or to load it in another browser. Always use the same address, because the browser treats `localhost:3000`, `127.0.0.1:3000` and `127.0.0.1:3001` as different sites.

To start again, run this in the browser console, then reload:

```js
localStorage.removeItem("stackyard-progress")
```

### Connect Chip

Chip can read what you write in Reflect, look at your SQL, and tell you what you missed. He uses [OpenRouter](https://openrouter.ai), so you need an account with some credit. Each reply costs a little, and everything else works without him. You can also ask him to explain a question. That doesn't count as your answer.

1. In `web/`, copy the example settings: `cp .env.example .env.local`
2. Create a key at <https://openrouter.ai/settings/keys> and paste it after `OPENROUTER_API_KEY=`. Give the key a small credit limit there.
3. Restart the app. With Docker, run `docker compose up -d` again. It needs Docker Compose 2.24 or newer.

To use another model, change `OPENROUTER_MODEL` to any id from <https://openrouter.ai/models>.

- **Your key stays on your computer.** Git ignores `.env.local`, and the key is never sent to the browser.
- **What is sent:** your answers in that unit, your SQL and the task text, each time Chip replies.
- **Chip can be wrong.** He never decides if you pass. The checks do that.

### If something goes wrong

| Problem | Fix |
| --- | --- |
| Port 3000 is in use | `pnpm dev -p 3001`, then open that port. Progress there is separate |
| "Postgres didn't start in this browser" | Reload the page and run it again |
| A page fails with "is not valid" | A file in `labs/` has a mistake. The message names the file and field |

## Add or change a unit

The lesson is plain files. The checks are a little code:

1. Find the unit's `slug` in `labs/course-platform/lab.yaml`, such as `01-entities`.
2. Create `labs/course-platform/units/<slug>/` with `lesson.yaml`, `example.sql` and `task.yaml`. Use an existing unit as the model.
   Base the facts on a source you trust, and list it under `sources` in `lesson.yaml`. Write in your own words: this repository is public, so don't paste text from books, blogs or videos.
3. Write its checks in `web/src/features/task/checks/units/<slug>.ts`, and list them in `run-submission.ts`.
4. Add right and wrong answers to `answers.ts` beside it.
5. Run `pnpm test` in `web/`. It runs the example, passes every right answer and catches every wrong one.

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
| [`runner/`](runner) | Backend practice in Python. The app doesn't use it |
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

Lab 2, a URL shortener. See [the learning path](docs/PATH.md#after-lab-1).
