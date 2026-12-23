CREATE TABLE reader (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE challenge (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);

CREATE TABLE book (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  challenge_id bigint NOT NULL REFERENCES challenge (id),
  title        text NOT NULL
);

CREATE TABLE joined (
  reader_id    bigint NOT NULL REFERENCES reader (id),
  challenge_id bigint NOT NULL REFERENCES challenge (id),
  PRIMARY KEY (reader_id, challenge_id)
);

CREATE TABLE finished (
  reader_id bigint NOT NULL REFERENCES reader (id),
  book_id   bigint NOT NULL REFERENCES book (id),
  PRIMARY KEY (reader_id, book_id)
);

CREATE VIEW progress AS
SELECT
  r.name           AS reader,
  c.title          AS challenge,
  count(b.id)      AS books,
  count(f.book_id) AS done,
  COALESCE(100 * count(f.book_id) / NULLIF(count(b.id), 0), 0) AS percent
FROM joined j
JOIN reader r ON r.id = j.reader_id
JOIN challenge c ON c.id = j.challenge_id
LEFT JOIN book b ON b.challenge_id = c.id
LEFT JOIN finished f ON f.book_id = b.id AND f.reader_id = r.id
GROUP BY r.id, r.name, c.id, c.title;
