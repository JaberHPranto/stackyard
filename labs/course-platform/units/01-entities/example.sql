CREATE TABLE member (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      text NOT NULL,
  phone     text,
  joined_on date NOT NULL
);

CREATE TABLE book (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title     text NOT NULL,
  published smallint,
  cost      numeric(8, 2) NOT NULL
);
