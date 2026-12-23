# Step 2: apply a schema and explain what went wrong

You'll write `apply_schema` in `runner/schema.py`. It runs the learner's `schema.sql` in your sandbox. If the SQL has a mistake, it says what and where.

## Problem

A learner forgets a comma on line 3. The obvious version lets the error through, and they see 40 lines of Python traceback ending in this:

```
psycopg.errors.SyntaxError: syntax error at or near "published"
```

The useful part is buried, and it doesn't lead with a line number the app can use.

There's a second problem. If Docker stops halfway, that also raises an error. Showing it as "your SQL is wrong" sends the learner hunting for a mistake they didn't make.

## Concept

**Translate errors at the border.** Inside `runner/schema.py`, errors belong to psycopg. Outside, the app wants one thing: a `SchemaError` with a message and a line. Catch one, raise the other.

**Only translate the learner's mistakes.** psycopg's errors form a family tree:

```
psycopg.Error
├── ProgrammingError     bad syntax, unknown table
├── IntegrityError       broken constraint
├── DataError            value doesn't fit the type
└── OperationalError     lost connection, server stopped   ← not the learner's fault
```

This is a simplified tree, but the split is what matters. Let `OperationalError` pass through untouched.

**Postgres gives a position, not a line.** `error.diag` holds the details:

| Field | Example |
| --- | --- |
| `message_primary` | `syntax error at or near "published"` |
| `statement_position` | `"46"`, as text. Characters from the start, counting from 1 |

The position is sometimes `None`. A syntax error has one. "Relation book does not exist" may not. When Postgres doesn't know where, say so. Don't guess.

The position is where Postgres *noticed* the mistake. A comma missing from the end of line 3 is reported on line 4, at the next word. That's normal, and you should report line 4 too.

**A `with` block decides whether your work is kept.** `with psycopg.connect(dsn) as conn:` commits if the block ends normally, and rolls back if it raises. Without it, or a call to `conn.commit()`, your tables vanish when the connection closes.

## Worked example: a config file

[`examples/json_errors.py`](../../examples/json_errors.py) does the same job for JSON. Run it:

```sh
uv run python examples/json_errors.py
# line 3: Expecting ',' delimiter
```

The core is short:

```python
def line_at(text: str, index: int) -> int:
    return text.count("\n", 0, index) + 1

try:
    return json.loads(text)
except json.JSONDecodeError as error:
    raise ConfigError(error.msg, line_at(text, error.pos)) from error
```

| Decision | Why |
| --- | --- |
| Count line breaks before the mistake | Each one is one line further down. The `+ 1` is there because people count lines from 1 |
| Catch only `JSONDecodeError` | A missing file isn't a mistake in the JSON, so that error passes through |
| `from error` | Keeps the original error for whoever debugs the runner |
| `line` is its own field | The app can point at the line without picking apart a sentence |

## Warm-up

Answer these before you write code. Send me your answers if you want them checked.

1. The connection succeeds, `conn.execute(sql)` works, but the tables aren't there afterwards. What was forgotten?
2. Why does catching `psycopg.Error` alone blame the learner when Docker stops?
3. JSON positions start at 0 and Postgres positions start at 1. What do you change in `line_at(text, index)` when you call it?

## Task

Finish `apply_schema(dsn, sql)` in `runner/schema.py`. `SchemaError` is already written.

- Run the whole file and keep the result.
- Turn the learner's mistakes into a `SchemaError`, with a line when Postgres gives a position and `None` when it doesn't.
- Let connection problems through unchanged.

```sh
uv run python -m pytest tests/test_schema.py -v
```

You're done when all six checks pass.

## Hints

Open one at a time, and only when you're stuck.

<details><summary>1. A question</summary>

An error can match two `except` blocks. Which one does Python use?

</details>

<details><summary>2. Where to look</summary>

Compare `read_config` with what you need. One line runs something, one `except` translates. You need one more `except`, and it goes first.

</details>

<details><summary>3. The approach</summary>

Connect and execute inside one `try`. Catch `OperationalError` first and re-raise it with a bare `raise`. Then catch `psycopg.Error`, read `error.diag`, work out the line if there's a position, and raise `SchemaError` from the original error.

</details>

## Reflect

`apply_schema` stops at the first mistake, because Postgres does. If a learner has five mistakes, they find them one run at a time. Would you change that? What would it cost?

## Checked against

- [psycopg: transactions](https://www.psycopg.org/psycopg3/docs/basic/transactions.html), for what `with` does
- A real run: every error message and position described here came from executing the SQL
