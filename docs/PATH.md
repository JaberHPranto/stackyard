# Learning path

What you learn, in what order, and where each unit's facts come from.

## Where the content comes from

| Part | Source |
| --- | --- |
| The order of units | Chosen for this project. Each unit needs only what came before it |
| Facts about Postgres | The official PostgreSQL documentation, named in each unit |
| Stories, examples, questions and tasks | Written by AI for this project, and not copied from anywhere |
| Results shown in lessons | Run against Postgres by the tests |
| Design advice | Judgement. It can't be tested, so units say when a different choice is better |

A unit is **Ready** when it's in the app and its sources have been read. **Planned** units list the pages they will be written from.

## Lab 1: course platform database

Do these in order.

### Part 1: model the data

| Unit | You can... | Needs | Based on | Status |
| --- | --- | --- | --- | --- |
| 1. Entities and attributes | decide what gets a table and what gets a column | – | Docs [5.1](https://www.postgresql.org/docs/current/ddl-basics.html), [5.5](https://www.postgresql.org/docs/current/ddl-constraints.html), [8.1](https://www.postgresql.org/docs/current/datatype-numeric.html) | Ready |
| 2. Keys and one-to-many | point one table at another, and keep children in order | 1 | Docs [3.3](https://www.postgresql.org/docs/current/tutorial-fk.html), [5.1](https://www.postgresql.org/docs/current/ddl-basics.html), [5.5](https://www.postgresql.org/docs/current/ddl-constraints.html) | Ready |
| 3. Many-to-many | link two tables that can each have many of the other | 2 | Docs [5.5](https://www.postgresql.org/docs/current/ddl-constraints.html), [11.3](https://www.postgresql.org/docs/17/indexes-multicolumn.html) | Ready |

### Part 2: keep it correct

| Unit | You can... | Needs | Based on | Status |
| --- | --- | --- | --- | --- |
| 4. Constraints on a relationship | make the database refuse a duplicate enrolment | 3 | Docs [5.5](https://www.postgresql.org/docs/current/ddl-constraints.html), [11.8](https://www.postgresql.org/docs/current/indexes-partial.html) | Ready |
| 5. Keeping historical values | stop today's price from changing last year's order | 3 | [Shopify: line items](https://shopify.dev/docs/apps/data-warehouse/reference/schema/line_items), [*Applying UML and Patterns*, 27.3](https://www.oreilly.com/library/view/applying-uml-and/0130925691/0130925691_ch27lev1sec4.html), [Oracle Academy slides](https://www.cs.utahtech.edu/it/4310/Design/Historical-3.pdf) | Ready |
| 6. Upserts | insert or update in one safe statement | 4 | Docs [INSERT, ON CONFLICT](https://www.postgresql.org/docs/current/sql-insert.html), [5.5](https://www.postgresql.org/docs/current/ddl-constraints.html) | Ready |
| 7. Joins and aggregates | answer a question that spans several tables | 3 | Docs [2.6](https://www.postgresql.org/docs/current/tutorial-join.html), [7.2](https://www.postgresql.org/docs/current/queries-table-expressions.html), [9.19](https://www.postgresql.org/docs/current/functions-conditional.html), [9.22](https://www.postgresql.org/docs/current/functions-aggregate.html) | Ready |

### Part 3: make it fast

| Unit | You can... | Needs | Based on | Status |
| --- | --- | --- | --- | --- |
| 8. Indexes and query plans | read a plan, find the slow step and fix it | 7 | Docs [14.1](https://www.postgresql.org/docs/current/using-explain.html), [11.3](https://www.postgresql.org/docs/17/indexes-multicolumn.html), [11.4](https://www.postgresql.org/docs/current/indexes-ordering.html), [11.7](https://www.postgresql.org/docs/current/indexes-expressional.html) | Ready |
| 9. Write load and batching | handle more writes, and say what you risk | 6, 8 | Docs [14.4](https://www.postgresql.org/docs/current/populate.html), [28.4](https://www.postgresql.org/docs/current/wal-async-commit.html), [66.7](https://www.postgresql.org/docs/current/storage-hot.html), [INSERT](https://www.postgresql.org/docs/current/sql-insert.html), [SELECT, DISTINCT ON](https://www.postgresql.org/docs/current/sql-select.html) | Ready |

**Extra depth for units 8 and 9:** [*The Internals of PostgreSQL*](https://www.interdb.jp/pg/) by Hironobu Suzuki. Chapter 3 covers query processing, and chapter 9 covers write-ahead logging. It's free to read, but all rights are reserved, so units link to it and never copy its text or figures.

### Part 4: on your own

| Unit | You can... | Needs | Based on | Status |
| --- | --- | --- | --- | --- |
| 10. Review | design a database from a blank page | 1 to 9 | Units 1 to 9 | Ready |

### Lectures to go with it

From [CMU 15-445, Fall 2025](https://15445.courses.cs.cmu.edu/fall2025/schedule.html), a university course on how databases work inside. They go further than the units, so watch one after finishing the units beside it.

| After | Lecture |
| --- | --- |
| Unit 1 | 1. Relational Model & Algebra |
| Unit 7 | 2. Modern SQL |
| Unit 8 | 8 and 9. Indexes & Filters, then 15. Query Planning & Optimization |
| Unit 9 | 21. Database Logging |

## Backend practice

Optional. The app doesn't need these, because it checks your SQL in the browser.

| Exercise | You learn |
| --- | --- |
| `runner/sandbox.py` | Containers, readiness, clean-up. |
| [`runner/schema.py`](build/02-apply-schema.md) | Translating errors, transactions |

SQL injection and job queues are worth learning too. They'll be lessons with examples, not parts of Stackyard to build.

## More to explore

[awesome-database-learning](https://github.com/pingcap/awesome-database-learning) lists courses, books and papers on how databases are built. Most of it goes deeper than Stackyard, so treat it as a library to visit after lab 1. Some of its links are to older versions of a course, so check for a newer one.

## After lab 1

| Lab | Main lessons |
| --- | --- |
| 2. URL shortener | Caching, generating ids, read-heavy load |
| 3. Ticket booking | Transactions, locking, race conditions |
| 4. Payments | Idempotency, retries, the outbox pattern |
| 5. Chat | WebSockets, ordering, delivery |
| 6. Photo feed | Queues, fan-out, denormalization |

The main book for these is [*Designing Data-Intensive Applications*, 2nd edition](https://www.oreilly.com/library/view/designing-data-intensive/9781098119058/) (2026, paid). Buy it when you start lab 2.
