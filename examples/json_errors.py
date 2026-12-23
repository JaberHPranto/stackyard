"""Worked example for step 2: turn a parser's error into one a person can act on."""

import json


class ConfigError(Exception):
    """A mistake in the config file, for the person who wrote it."""

    def __init__(self, message: str, line: int):
        super().__init__(f"line {line}: {message}")
        self.message = message
        self.line = line


def line_at(text: str, index: int) -> int:
    """Every line break before the index puts us one line further down."""
    return text.count("\n", 0, index) + 1


def read_config(path: str) -> dict:
    with open(path) as file:
        text = file.read()
    try:
        return json.loads(text)
    except json.JSONDecodeError as error:
        raise ConfigError(error.msg, line_at(text, error.pos)) from error


if __name__ == "__main__":
    import tempfile

    with tempfile.NamedTemporaryFile("w", suffix=".json") as file:
        file.write('{\n  "port": 8080\n  "host": "localhost"\n}')
        file.flush()
        try:
            read_config(file.name)
        except ConfigError as error:
            print(error)
