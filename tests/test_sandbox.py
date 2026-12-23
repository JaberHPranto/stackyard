"""Checks for step 1. Run with: uv run python -m pytest tests/test_sandbox.py -v"""

import json
import subprocess
import time

import psycopg
import pytest

from runner.sandbox import postgres_sandbox

LABEL = "stackyard=sandbox"


def docker(*args: str) -> str:
    result = subprocess.run(
        ["docker", *args], check=True, capture_output=True, text=True
    )
    return result.stdout.strip()


def sandboxes() -> set[str]:
    return set(docker("ps", "-aq", "--no-trunc", "--filter", f"label={LABEL}").split())


def volumes() -> set[str]:
    return set(docker("volume", "ls", "-q").split())


@pytest.fixture(autouse=True)
def remove_leftovers():
    """Keep one failing check from breaking the next."""
    before = sandboxes()
    yield
    for container in sandboxes() - before:
        docker("rm", "-f", "-v", container)


def test_first_query_works():
    # Three fresh starts, because a readiness bug can pass once by luck.
    for _ in range(3):
        with postgres_sandbox() as dsn:
            with psycopg.connect(dsn) as conn:
                assert conn.execute("SELECT 1").fetchone() == (1,)


def test_container_is_labelled_and_local_only():
    before = sandboxes()
    with postgres_sandbox():
        new = sandboxes() - before
        assert len(new) == 1, (
            f"expected one new container labelled {LABEL}, found {len(new)}"
        )
        ports = json.loads(docker("inspect", new.pop()))[0]["NetworkSettings"]["Ports"]
        hosts = {binding["HostIp"] for binding in ports["5432/tcp"]}
        assert hosts == {"127.0.0.1"}, f"Postgres is reachable on {hosts}"


def test_two_sandboxes_are_separate():
    with postgres_sandbox() as first, postgres_sandbox() as second:
        with psycopg.connect(first) as conn:
            conn.execute("CREATE TABLE only_in_first (id int)")
        with psycopg.connect(second) as conn:
            assert conn.execute("SELECT to_regclass('only_in_first')").fetchone() == (
                None,
            )


def test_nothing_is_left_after_success():
    containers, vols = sandboxes(), volumes()
    with postgres_sandbox():
        assert sandboxes() - containers, f"no container labelled {LABEL} was running"
    assert sandboxes() == containers, "the container is still there"
    assert volumes() == vols, (
        "the container is gone, but its data volume is still there"
    )


def test_nothing_is_left_after_an_error():
    containers = sandboxes()
    with pytest.raises(ZeroDivisionError):
        with postgres_sandbox():
            1 / 0
    assert sandboxes() == containers, "the container is still there"


def test_gives_up_and_cleans_up():
    # Postgres can't start this fast, so this must time out.
    containers = sandboxes()
    started = time.monotonic()
    with pytest.raises(TimeoutError):
        with postgres_sandbox(timeout=0.01):
            pass
    assert time.monotonic() - started < 15, "it kept waiting long after the timeout"
    assert sandboxes() == containers, "the container is still there"
