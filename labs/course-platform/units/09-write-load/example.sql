CREATE TABLE sensor (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  place text NOT NULL
);

CREATE TABLE latest_reading (
  sensor_id bigint PRIMARY KEY REFERENCES sensor (id),
  celsius   numeric(4, 1) NOT NULL,
  read_at   timestamptz NOT NULL
);

INSERT INTO sensor (place) VALUES ('Roof'), ('Cellar'), ('Garage');

-- The app collects readings for one second, then sends them as one list.
INSERT INTO latest_reading (sensor_id, celsius, read_at)
SELECT DISTINCT ON (sensor_id) sensor_id, celsius, read_at
FROM jsonb_to_recordset('[
  {"sensor_id": 1, "celsius": 21.5, "read_at": "2026-12-01 10:00:01"},
  {"sensor_id": 2, "celsius": 12.0, "read_at": "2026-12-01 10:00:01"},
  {"sensor_id": 1, "celsius": 21.7, "read_at": "2026-12-01 10:00:02"}
]') AS batch (sensor_id bigint, celsius numeric, read_at timestamptz)
ORDER BY sensor_id, read_at DESC
ON CONFLICT (sensor_id) DO UPDATE
SET celsius = EXCLUDED.celsius,
    read_at = EXCLUDED.read_at
WHERE latest_reading.read_at < EXCLUDED.read_at;
