CREATE TABLE book (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);

CREATE TABLE author (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE book_author (
  book_id   bigint   NOT NULL REFERENCES book (id) ON DELETE CASCADE,
  author_id bigint   NOT NULL REFERENCES author (id) ON DELETE RESTRICT,
  position  smallint NOT NULL,
  PRIMARY KEY (book_id, author_id)
);

CREATE INDEX book_author_author_idx ON book_author (author_id);
