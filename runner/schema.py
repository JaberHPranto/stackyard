class SchemaError(Exception):
    """A mistake in the learner's SQL."""

    def __init__(self, message: str, line: int | None):
        super().__init__(message if line is None else f"line {line}: {message}")
        self.message = message
        self.line = line


def apply_schema(dsn: str, sql: str) -> None:
    """Run the learner's schema, or raise SchemaError saying what is wrong with it."""
    raise NotImplementedError("Read docs/build/02-apply-schema.md, then write this")
