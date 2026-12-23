from contextlib import contextmanager


@contextmanager
def postgres_sandbox(timeout: float = 30):
    raise NotImplementedError("Start with redis_box.py and adapt it")
    yield
