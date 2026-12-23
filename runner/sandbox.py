import subprocess
import time
from contextlib import contextmanager

import psycopg


def docker(*args: str) -> str:
    result = subprocess.run(
        ["docker", *args], check=True, capture_output=True, text=True
    )
    return result.stdout.strip()


@contextmanager
def postgres_sandbox(timeout: float = 30):
    container = docker(
        "run",
        "-d",
        "--label",
        "stackyard=sandbox",
        "-e",
        "POSTGRES_PASSWORD=secret",
        "-p",
        "127.0.0.1::5432",
        "postgres:17-alpine",
    )
    try:
        port = docker("port", container, "5432/tcp").rsplit(":", 1)[1]
        dsn = f"postgresql://postgres:secret@127.0.0.1:{port}"
        wait_until_ready(dsn, timeout)
        yield dsn
    finally:
        docker("rm", "-f", "-v", container)


def wait_until_ready(dsn: str, timeout: float):
    """Block until Postgres answers a real query.

    `docker run -d` returns long before a fresh Postgres accepts TCP
    connections, so callers must not see the DSN until a query succeeds.
    """
    deadline = time.monotonic() + timeout
    while True:
        try:
            with psycopg.connect(dsn, connect_timeout=2) as conn:
                conn.execute("SELECT 1")
            return
        except psycopg.OperationalError:
            if time.monotonic() >= deadline:
                raise TimeoutError(
                    f"Postgres did not become ready within {timeout} seconds"
                )
            time.sleep(0.1)
