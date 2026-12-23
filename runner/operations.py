from typing import Any


def parse_operations(text: str) -> dict[str, str]:
    """Split a learner's operations.sql into {name: sql}.

    An operation starts at a comment that holds only its name, such as `-- add_student`.
    """
    raise NotImplementedError("Read docs/build/03-named-operations.md, then write this")


def run_operation(dsn: str, sql: str, values: dict[str, Any]) -> list[dict[str, Any]]:
    """Run one operation and return its rows. Values fill in names such as `:email`."""
    raise NotImplementedError("Read docs/build/03-named-operations.md, then write this")
