# Stackyard: SRS

Dec 22, 2026 · @Pranto

Stackyard is a personal, local-first platform for learning backend, database and system design. Every unit teaches a concept with a worked example, then sets a task that runs on real infrastructure.

## Scope

Version 1 is one complete lab, the course platform database, used by one person on their own machine.

**In version 1**

- 10 units that go from finding entities to surviving write load
- A lesson with a worked example before every task
- Real Postgres in Docker for running, checking and loading designs
- Chip, a beaver who acts as the AI coach for hints and critique

**Not in version 1**

- Accounts, payments or public hosting
- A drag-and-drop canvas
- Labs beyond the first one

## How a unit teaches

The task comes fifth, after the concept has been explained, shown and practised.

1. **Problem.** A short situation where the obvious approach fails.
2. **Concept.** A plain explanation of the idea that solves it, with a small diagram.
3. **Worked example.** A full solution in a different domain, with the reason for each decision. Its SQL can be run and edited on the page.
4. **Warm-up.** Two or three quick questions, or a nearly finished solution to complete. Answers are explained straight away.
5. **Task.** The same concept applied to the lab, with no solution shown.
6. **Break and fix.** Units with a performance lesson load the design until it slows down, then ask for a fix.
7. **Reflection.** One or two sentences on the tradeoff, which the AI coach challenges.

Every unit names the pages its facts were checked against, and ends with one page to read and, where a good one exists, one video.

Three rules keep this fair:

- **Nothing untaught.** A task uses only concepts from its own lesson or earlier units. Anything beyond that is marked as an optional stretch.
- **Different domain.** The worked example never uses the lab’s own tables, so it teaches the idea without giving away the answer.
- **Less help over time.** Early units offer partly finished solutions. The last unit starts from a blank page.

## Sample unit: many-to-many relationships

This is unit 3 of the first lab, written at the depth every unit should have.

### Problem

A library stores books. Each book row has an `author_id`, which works until a book has two authors. Adding `author_id_2` only delays the problem, and finding every book by one author now means checking two columns.

### Concept

A book can have many authors, and an author can write many books. Neither table can hold that link in a single column. The link needs its own table, called a **join table**, with one row per book and author pair.

### Worked example

```sql
CREATE TABLE book (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);

CREATE TABLE author (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE book_author (
  book_id   bigint   NOT NULL REFERENCES book (id) ON DELETE CASCADE,
  author_id bigint   NOT NULL REFERENCES author (id) ON DELETE RESTRICT,
  position  smallint NOT NULL,
  PRIMARY KEY (book_id, author_id)
);

CREATE INDEX book_author_author_idx ON book_author (author_id);
```

| Decision | Why |
| --- | --- |
| Primary key on both columns | The same author can’t be added to a book twice |
| `position` on the join table | Author order belongs to the pair, not to the book or the author |
| `CASCADE` for books | Deleting a book should remove its links |
| `RESTRICT` for authors | Deleting an author who still has books is probably a mistake |
| Extra index on `author_id` | The primary key starts with `book_id`, so it doesn’t help find one author’s books |

To list a book’s authors in order:

```sql
SELECT a.name
FROM book_author ba
JOIN author a ON a.id = ba.author_id
WHERE ba.book_id = 1
ORDER BY ba.position;
```

### Warm-up

1. What happens if you insert the same book and author pair twice?
2. Where would you store “wrote the foreword” for one author of one book?
3. Which query gets slower if you drop the extra index?

### Task

A course can have several instructors, and an instructor can teach several courses. The course page shows instructors in an order the course owner chooses. Write the tables, then write these operations:

- `add_instructor(course_id, instructor_id, position)`
- `list_course_instructors(course_id)`
- `list_instructor_courses(instructor_id)`

### Checks

- A course accepts two instructors and returns them in the chosen order.
- Adding the same instructor twice is rejected.
- An instructor who doesn’t exist is rejected.
- Deleting a course leaves no orphaned links.
- Finding one instructor’s courses uses an index.

## Game layer

The app looks and plays like a pixel art game, but every reward comes from learning something. The screens are in the [app design](https://claude.ai/artifact/2ZTt56qsdPWDjkAa9zb3zq).

- **Map.** The 10 units are stops on an island with four regions: Model Meadow, Constraint Keep, Load Peaks and Solo Isle. Units can be skipped or replayed.
- **Chip.** One guide throughout. His pose shows what is happening: teaching, asking, building, bracing under load, worried, proud or asleep.
- **Gems.** One per check, so progress inside a task is visible.
- **Stars.** Up to three per unit: one for solving it, one for using no hints, one for explaining a choice to Chip.
- **Concept cards.** One earned per unit, naming the idea and when to use it.
- **Bosses.** Units 8 and 9 end in a boss fight. The health bar is a real measurement: query latency for The Full Scan, and updates still waiting for The Flood. A boss is beaten when the load test meets its target.

There are no streaks, coins or daily goals. Lesson text and SQL use normal fonts, and pixel type is kept for titles, labels and buttons.

## Functional requirements

### Version 1

| ID | Area | Requirement |
| --- | --- | --- |
| F1 | Lessons | Show the problem, concept, worked example and warm-up before the task opens |
| F2 | Lessons | Run and edit the worked example’s SQL on the page, with a reset |
| F3 | Lessons | Reopen any lesson from inside its task |
| F4 | Lessons | Allow skipping a lesson that is already familiar |
| F5 | Tasks | Write schema and operations in a SQL editor, saved automatically |
| F6 | Tasks | Apply a submission to a clean Postgres and run every check |
| F7 | Tasks | For a failed check, show what was tried, expected and returned, without the fix |
| F8 | Load | Seed large data, run a load test, and report latency and throughput |
| F9 | Load | Show the `EXPLAIN ANALYZE` plan for any operation, and compare two runs |
| F10 | Coach | Give hints in three levels: a question, a pointer to the lesson, then the approach |
| F11 | Coach | Critique the reflection. Never decide pass or fail |
| F12 | Progress | Keep every attempt, and show a sample solution only after passing or giving up |
| F13 | Progress | Export and import progress as one file, to move between machines |

### Later

- Visual schema editor and architecture canvas
- Spaced review of past concepts
- Sending lesson notes and reflections to Atlas
- More labs, listed under Curriculum

## Architecture

**Changed on 23 December 2026:** all of lab 1 is checked in the browser, by PGlite in a web worker. It needs no API, queue or Docker. Units 8 and 9 count pages and commits instead of measuring time, because a browser has no network or disk to wait for. The rest of this section is the original plan. Keep it for later labs that need real services, such as Redis or a queue.

*Diagram: Your SQL only runs inside a disposable sandbox (platform architecture · version 1)*

Web app · Next.js · Lessons, SQL editor, · check and load results\
API · FastAPI · Saves attempts, queues runs, · streams live progress\
App database · Postgres · Progress, attempts, results · and the run queue\
AI coach · External model · Hints and critique only, · never pass or fail\
Lab worker · Python · Claims a run, starts the · sandbox, records results\
Lab sandbox: Docker containers, removed after each run\
Lab Postgres · Holds the submitted schema · and the seeded data\
Load generator · pgbench for database labs, · k6 for HTTP labs later\
Later services · Redis and Kafka, only in · labs that need them

- **Worked examples run in the browser.** They use PGlite, a build of Postgres for the browser, so they need no sandbox and work offline. Task checks do the same.
- **Queue in Postgres.** The worker claims runs with `FOR UPDATE SKIP LOCKED`. This avoids another service, and it’s a pattern worth learning by hand.
- **Safe retries.** A run that dies halfway can be claimed again. Results are stored once per run and check.
- **Live progress.** The API streams run events to the page with server-sent events.

## Lab format and data model

A lab is a folder, so adding one needs no change to the app.

```
labs/course-platform/
  lab.yaml              brief, requirements, unit order
  units/
    03-many-to-many/
      lesson.yaml       goals, problem, concept, worked example, warm-up, recap, sources
      example.sql       runnable worked example
      task.yaml         instructions and required operations
      checks.py         hidden until the unit is finished
      load.yaml         seed size, traffic and targets, if any
      solution.sql      hidden until the unit is finished
```

### Checking designs with different table names

Two correct schemas can use different tables, so checks can’t query tables directly. Each task names the **operations** it needs, such as `list_course_instructors(course_id)`. The learner writes the SQL behind each one, and the checks call only those.

Bulk seeding works the same way. The platform loads raw rows into a separate `seed` schema, and the learner writes the `INSERT … SELECT` that moves them into their own tables.

### App tables

| Table | Holds |
| --- | --- |
| `unit_progress` | Current stage of each unit, and when it was finished |
| `attempt` | Submitted schema and operations, never overwritten |
| `run` | One execution of an attempt: type, status, worker, start and end |
| `check_result` | Result of one check in one run |
| `load_result` | Latency percentiles, throughput and errors for one run |
| `reflection` | The written tradeoff and the coach’s critique |
| `hint_use` | Which hint levels were opened, and on which unit |

## Non-functional requirements

The numbers below are starting targets, to adjust once the runner exists.

| Area | Requirement |
| --- | --- |
| Speed | Check results appear within 5 seconds of submitting, with a sandbox already warm |
| Platforms | Works on Linux and on Windows with Docker Desktop |
| Isolation | Submitted SQL runs as a limited user, with no access to the app database |
| Limits | Every sandbox has CPU, memory and time limits |
| Network | The app listens on localhost only |
| Fair load tests | Targets are set against a baseline measured on the same machine, not fixed numbers |
| Offline | Everything except the coach works without internet, once images are downloaded |
| Cleanup | Containers left behind by a crash are removed at the next start |

## Curriculum

### Lab 1: course platform database

| Unit | Lesson | Worked example | Task |
| --- | --- | --- | --- |
| 1 | Entities and attributes | Library | Find what the course platform must remember |
| 2 | Keys and one-to-many | Blog posts and comments | Courses, modules and ordered lessons |
| 3 | Many-to-many | Books and authors | Courses and instructors |
| 4 | Constraints on a relationship | Event registrations | Enrolments that can’t be duplicated |
| 5 | Keeping historical values | Shop orders and product prices | The price paid stays the same after a price rise |
| 6 | Upserts | Podcast playback position | Resume a lesson and mark it completed |
| 7 | Joins and aggregates | Reading challenge progress | “My courses” with percent complete |
| 8 | Indexes and query plans | Searching old orders | Make “Continue watching” fast on 200,000 rows |
| 9 | Write load and batching | Sensor readings | Handle 2,000 progress updates per second |
| 10 | Review | None | Redesign a small booking database from a blank page |

Unit 9’s number comes from the brief: 20,000 students watching at once, each saving every 10 seconds.

### Later labs

| Order | Lab | Main lessons |
| --- | --- | --- |
| 2 | URL shortener | Caching, ID generation, read-heavy load |
| 3 | Ticket booking | Transactions, locking, race conditions |
| 4 | Payments | Idempotency, retries, outbox pattern |
| 5 | Chat | WebSockets, ordering, delivery |
| 6 | Photo feed | Queues, fan-out, denormalization |

## Build order

1. **Checks.** Run a submission against Postgres and report each check. Done, in the browser.
2. **One full unit.** Unit 3 on a page: lesson, worked example, warm-up, task and live results.
3. **Units 1 to 7.** The remaining design units, with saved attempts and progress.
4. **Load.** Units 8 and 9, measured in pages and commits. Done, in the browser.
5. **Coach and review.** Hints, reflections and unit 10.

Step 2 is the decision point. If learning unit 3 this way doesn’t feel better than a video, change the format before writing more units.

### Who builds what

- **By hand:** the task in every unit, because that is the learning.
- **By a coding agent:** the app, runner, lesson drafts, checks, seed data and sample solutions. It must not describe hidden files in its summaries.
- **Before a unit is used:** a script confirms that the sample solution passes and that several deliberately wrong ones fail.

## Open questions

- [x] Which model runs the coach: Claude or one through OpenRouter? **OpenRouter.** The model is a setting, `OPENROUTER_MODEL`.
- [ ] Should lessons be in English only, or include Bangla explanations?
