# Step 3: run one named operation

You'll write two functions in `runner/operations.py`. `parse_operations` splits the learner's `operations.sql` into named pieces. `run_operation` runs one of them with values and returns its rows.

## Problem

In the app, a learner writes operations like this:

```sql
-- add_student
INSERT INTO student (name, email)
VALUES (:name, :email);

-- find_student
SELECT id, name FROM student WHERE email = :email;
```

To check their work, the runner has to say "run `add_student` with this name and this email". So it needs to find an operation by name, then fill in `:name` and `:email`.

Filling them in is the dangerous part. The short way is to paste the value into the SQL text. Then a student called O'Brien breaks the query, and somebody less friendly can rewrite it.

## Concept

**Send values beside the SQL, never inside it.** This is what goes wrong when you paste. The query is `WHERE name = '...'`, and somebody types:

```
nobody' OR 'a' = 'a
```

The pasted result is `WHERE name = 'nobody' OR 'a' = 'a'`. The typed quote ended the text early, and the rest became part of your query. It now matches every row. This is **SQL injection**.

When you send the value separately, Postgres reads the SQL first. The value arrives as data, so nothing in it can change the query.

**psycopg spells names differently.** The learner writes `:email`. psycopg wants `%(email)s`:

```python
conn.execute("SELECT name FROM student WHERE email = %(email)s", {"email": "rina@example.com"})
```

You rewrite the *names* in the SQL. You never touch the *values*. There are no quotes around `%(email)s`, because it isn't text being pasted in.

**Two details in that rewrite:**

| The learner writes | What to watch for |
| --- | --- |
| `LIKE 'Mis%'` | `%` is now special to psycopg, so a plain one must become `%%` |
| `:title::text` | `::text` is a Postgres cast, not a value. A name has one colon before it, not two |

**Not every statement returns rows.** After a plain `INSERT` there is nothing to fetch, and asking for rows raises an error. `cursor.description` is `None` when there are no rows to read.

## Worked example: a guest book

[`examples/named_queries.py`](../../examples/named_queries.py) reads a file of named queries, then runs one with a hostile value. Run it:

```sh
uv run python examples/named_queries.py
# Glued into the SQL: [(1, 'Rina'), (2, 'Karim')]
# Sent beside it:     []
```

It's the same typed text both times. Pasted in, it returned every guest. Sent beside the query, it's only a strange name that nobody has.

The part that splits the file:

```python
HEADING = re.compile(r"\[(\w+)\]")

for line in text.splitlines():
    if heading := HEADING.fullmatch(line.strip()):
        current = queries.setdefault(heading[1], [])
    elif current is not None and not line.startswith("#"):
        current.append(line)
```

| Decision | Why |
| --- | --- |
| `fullmatch`, not `match` | The whole line must be a heading. `match` only looks at the start |
| `current` starts as `None` | Anything before the first heading belongs to no query |
| Notes are skipped | A name written in a note must not be mistaken for a value |

Your file differs in one way: headings and notes both start with `--`. A heading is a comment holding **one word and nothing else**.

The example uses SQLite, which understands `:name` by itself. psycopg doesn't, so the rewrite is your job.

## Warm-up

Answer these before you write code. Send me your answers if you want them checked.

1. Which of these is a heading: `-- add_book`, `-- uses :title`, `-- The first one is done for you.`?
2. You rewrite `:title` first, then double every `%`. What happens to `%(title)s`?
3. The value is `Misery'); DROP TABLE book; --` and you send it beside the SQL. What ends up in the table?

## Task

**Part 1.** Finish `parse_operations(text)`. It needs no database, so these checks are quick:

```sh
uv run python -m pytest tests/test_operations.py -v -k "finds or keeps or unwritten"
```

- Return the operations by name, in the order they appear.
- Leave out notes and blank edges. An operation with no SQL yet is `""`.

**Part 2.** Finish `run_operation(dsn, sql, values)`:

- Rewrite the names, send the values separately, and keep the result.
- Return rows as dictionaries, such as `{"id": 1, "title": "Misery"}`. Return `[]` when there are none.
- Let psycopg's errors through unchanged. In step 4, "Postgres refused this" will often be the right answer.

```sh
uv run python -m pytest tests/test_operations.py -v
```

You're done when all nine checks pass.

## Hints

Open one at a time, and only when you're stuck.

<details><summary>1. Part 1: where to look</summary>

Change two things in the worked example: the pattern for a heading, and what a note starts with. Check for a heading first, because a heading also starts with `--`.

</details>

<details><summary>2. Part 2: dictionaries instead of tuples</summary>

`from psycopg.rows import dict_row`, then pass `row_factory=dict_row` to `psycopg.connect`.

</details>

<details><summary>3. Part 2: finding the names</summary>

`re.sub` replaces every match of a pattern. In the replacement, `\1` is whatever the first pair of brackets matched. To say "not after another colon", start the pattern with `(?<!:)`.

</details>

<details><summary>4. Part 2: the approach</summary>

Double each `%`. Then replace each `:name` with `%(name)s`. Connect with `dict_row`, execute the query with the values, and return `fetchall()` if `cursor.description` is set, or `[]` if it isn't.

</details>

## Reflect

Your rewrite doesn't know what's inside quotes. What happens to `WHERE note = 'ratio a:b'`? You could fix that by reading SQL properly, or by telling learners not to write it. Which would you choose, and why?

## Checked against

- [psycopg: passing parameters](https://www.psycopg.org/psycopg3/docs/basic/params.html), for named values, `%%` and why values are never pasted in
- [PostgreSQL: type casts](https://www.postgresql.org/docs/current/sql-expressions.html#SQL-SYNTAX-TYPE-CASTS), for `::`
- A real run: the worked example's output, and a finished version of the task against all nine checks
