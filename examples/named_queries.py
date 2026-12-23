"""Worked example for step 3: a file of named queries, and values that stay values.

Uses SQLite, which comes with Python and understands `:name` by itself.
"""

import re
import sqlite3

FILE = """\
# Everything the guest book can do.

[add_guest]
INSERT INTO guest (name) VALUES (:name)

[find_guest]
# Names are not unique, so this can return several rows.
SELECT id, name FROM guest WHERE name = :name
"""

HEADING = re.compile(r"\[(\w+)\]")


def read_queries(text: str) -> dict[str, str]:
    """Split the file at its headings. Skip notes, and anything before the first one."""
    queries: dict[str, list[str]] = {}
    current = None
    for line in text.splitlines():
        if heading := HEADING.fullmatch(line.strip()):
            current = queries.setdefault(heading[1], [])
        elif current is not None and not line.startswith("#"):
            current.append(line)
    return {name: "\n".join(lines).strip() for name, lines in queries.items()}


if __name__ == "__main__":
    queries = read_queries(FILE)
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE guest (id INTEGER PRIMARY KEY, name TEXT)")
    db.execute(queries["add_guest"], {"name": "Rina"})
    db.execute(queries["add_guest"], {"name": "Karim"})

    # Somebody types this into the search box.
    typed = "nobody' OR 'a' = 'a"

    glued = f"SELECT id, name FROM guest WHERE name = '{typed}'"
    print("Glued into the SQL:", db.execute(glued).fetchall())
    print("Sent beside it:    ", db.execute(queries["find_guest"], {"name": typed}).fetchall())
