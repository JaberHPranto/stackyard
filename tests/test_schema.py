"""Checks for step 2. Run with: uv run python -m pytest tests/test_schema.py -v"""

import socket

import psycopg
import pytest

from runner.sandbox import postgres_sandbox
from runner.schema import SchemaError, apply_schema


@pytest.fixture(scope="module")
def server():
    with postgres_sandbox() as dsn:
        yield dsn


@pytest.fixture
def dsn(server):
    """An empty database for each check. Faster than a new container."""
    with psycopg.connect(server, autocommit=True) as conn:
        conn.execute("DROP SCHEMA public CASCADE")
        conn.execute("CREATE SCHEMA public")
    return server


def test_tables_are_there_afterwards(dsn):
    apply_schema(dsn, "CREATE TABLE book (id int);\nCREATE TABLE author (id int);")
    # A new connection only sees what was committed.
    with psycopg.connect(dsn) as conn:
        assert conn.execute("SELECT count(*) FROM book, author").fetchone() == (0,)


def test_mistake_on_a_later_line(dsn):
    sql = "CREATE TABLE book (\n  id int,\n  title text\n  published int\n);"
    with pytest.raises(SchemaError) as caught:
        apply_schema(dsn, sql)
    assert caught.value.line == 4
    assert "published" in caught.value.message


def test_mistake_on_the_first_line(dsn):
    with pytest.raises(SchemaError) as caught:
        apply_schema(dsn, "CREATE TABEL book (id int);")
    assert caught.value.line == 1


def test_mistake_without_a_position(dsn):
    # Postgres says what is wrong here, but not where.
    sql = "CREATE TABLE loan (\n  book_id int REFERENCES book (id)\n);"
    with pytest.raises(SchemaError) as caught:
        apply_schema(dsn, sql)
    assert caught.value.line is None
    assert "book" in caught.value.message


def test_bad_row_is_also_a_mistake(dsn):
    sql = "CREATE TABLE book (id int NOT NULL);\nINSERT INTO book VALUES (NULL);"
    with pytest.raises(SchemaError):
        apply_schema(dsn, sql)


def test_lost_database_is_not_the_learners_mistake():
    # A port that was free a moment ago, so nothing answers on it.
    with socket.socket() as free:
        free.bind(("127.0.0.1", 0))
        port = free.getsockname()[1]
    with pytest.raises(psycopg.OperationalError):
        apply_schema(f"postgresql://postgres:secret@127.0.0.1:{port}", "SELECT 1")
