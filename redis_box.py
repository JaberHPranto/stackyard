import socket
import subprocess
import time
from contextlib import contextmanager


def docker(*args: str) -> str:
    result = subprocess.run(
        ["docker", *args], check=True, capture_output=True, text=True
    )
    return result.stdout.strip()


def answers_ping(port: int) -> bool:
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=1) as conn:
            conn.sendall(b"PING\r\n")
            return conn.recv(16).startswith(b"+PONG")
    except OSError:
        return False


@contextmanager
def redis_box(timeout: float = 15):
    container = docker("run", "-d", "-p", "127.0.0.1::6379", "redis:7-alpine")
    try:
        port = int(docker("port", container, "6379/tcp").rsplit(":", 1)[1])
        deadline = time.monotonic() + timeout
        while not answers_ping(port):
            if time.monotonic() > deadline:
                raise TimeoutError(
                    f"Redis not ready after {timeout}s:\n{docker('logs', container)}"
                )
            time.sleep(0.1)
        yield port
    finally:
        docker("rm", "-f", "-v", container)


if __name__ == "__main__":
    with redis_box() as port:
        print(f"Redis is ready on port {port}")
