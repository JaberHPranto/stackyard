CREATE TABLE post (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);

CREATE TABLE comment (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  post_id bigint NOT NULL REFERENCES post (id) ON DELETE CASCADE,
  body    text NOT NULL
);

CREATE INDEX comment_post_idx ON comment (post_id);

CREATE TABLE photo (
  id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  post_id  bigint NOT NULL REFERENCES post (id) ON DELETE CASCADE,
  position smallint NOT NULL,
  file     text NOT NULL,
  UNIQUE (post_id, position)
);
