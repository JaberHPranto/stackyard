CREATE TABLE listener (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE episode (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);

CREATE TABLE playback (
  listener_id bigint NOT NULL REFERENCES listener (id),
  episode_id  bigint NOT NULL REFERENCES episode (id),
  seconds     integer NOT NULL CHECK (seconds >= 0),
  finished    boolean NOT NULL DEFAULT false,
  PRIMARY KEY (listener_id, episode_id)
);

INSERT INTO listener (name) VALUES ('Rina');
INSERT INTO episode (title) VALUES ('How dams work');

-- The player runs this every 10 seconds.
INSERT INTO playback (listener_id, episode_id, seconds, finished)
VALUES (1, 1, 300, false)
ON CONFLICT (listener_id, episode_id) DO UPDATE
SET seconds  = EXCLUDED.seconds,
    finished = playback.finished OR EXCLUDED.finished;
