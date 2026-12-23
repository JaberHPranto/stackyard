CREATE TABLE event (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);

CREATE TABLE person (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE registration (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id      bigint NOT NULL REFERENCES event (id),
  person_id     bigint NOT NULL REFERENCES person (id),
  seats         smallint NOT NULL CHECK (seats BETWEEN 1 AND 4),
  registered_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at  timestamptz,
  CHECK (cancelled_at >= registered_at)
);

CREATE UNIQUE INDEX one_active_registration
  ON registration (event_id, person_id)
  WHERE cancelled_at IS NULL;
