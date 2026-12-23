"""Checks for step 3. Run with: uv run python -m pytest tests/test_operations.py -v"""

import psycopg
import pytest

from runner.operations import parse_operations, run_operation
from runner.sandbox import postgres_sandbox

FILE = """\
-- The first one is done for you. A name after a colon is a value.

-- add_book
INSERT INTO book (title)
VALUES (:title);

-- find_book
-- uses :title
SELECT id, title FROM book WHERE title = :title;

-- delete_book
-- uses :book_id

"""


@pytest.fixture(scope="module")
def server():
    with postgres_sandbox() as dsn:
        yield dsn


@pytest.fixture
def dsn(server):
    """A fresh book table for each check."""
    with psycopg.connect(server, autocommit=True) as conn:
        conn.execute("DROP TABLE IF EXISTS book")
        conn.execute(
            "CREATE TABLE book ("
            " id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,"
            " title text NOT NULL UNIQUE)"
        )
    return server


# Reading the file


def test_finds_each_operation():
    assert list(parse_operations(FILE)) == ["add_book", "find_book", "delete_book"]


def test_keeps_the_sql_and_drops_the_notes():
    operations = parse_operations(FILE)
    assert operations["add_book"] == "INSERT INTO book (title)\nVALUES (:title);"
    assert "uses" not in operations["find_book"]


def test_unwritten_operation_is_empty():
    assert parse_operations(FILE)["delete_book"] == ""


# Running one operation


def test_rows_come_back_by_column_name(dsn):
    run_operation(dsn, "INSERT INTO book (title) VALUES (:title);", {"title": "Misery"})
    rows = run_operation(
        dsn, "SELECT id, title FROM book WHERE title = :title;", {"title": "Misery"}
    )
    assert rows == [{"id": 1, "title": "Misery"}]


def test_a_statement_without_rows_returns_an_empty_list(dsn):
    sql = "INSERT INTO book (title) VALUES (:title);"
    assert run_operation(dsn, sql, {"title": "Misery"}) == []


def test_one_value_can_be_used_twice(dsn):
    sql = "SELECT :title::text AS first, :title::text AS second;"
    assert run_operation(dsn, sql, {"title": "It"}) == [{"first": "It", "second": "It"}]


def test_a_value_is_never_run_as_sql(dsn):
    nasty = "Misery'); DROP TABLE book; --"
    run_operation(dsn, "INSERT INTO book (title) VALUES (:title);", {"title": nasty})
    rows = run_operation(dsn, "SELECT title FROM book;", {})
    assert rows == [{"title": nasty}]


def test_percent_signs_are_left_alone(dsn):
    run_operation(dsn, "INSERT INTO book (title) VALUES (:title);", {"title": "Misery"})
    sql = "SELECT title FROM book WHERE title LIKE 'Mis%' AND title <> :other;"
    assert run_operation(dsn, sql, {"other": "It"}) == [{"title": "Misery"}]


def test_a_broken_rule_is_reported_as_it_is(dsn):
    # Step 4 needs to tell "Postgres refused this" from "the SQL is wrong".
    sql = "INSERT INTO book (title) VALUES (:title);"
    run_operation(dsn, sql, {"title": "Misery"})
    with pytest.raises(psycopg.errors.UniqueViolation):
        run_operation(dsn, sql, {"title": "Misery"})
