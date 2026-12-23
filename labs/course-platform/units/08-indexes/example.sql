CREATE TABLE customer (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL
);

CREATE TABLE orders (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customer (id),
  placed_at   timestamptz NOT NULL,
  total       numeric(8, 2) NOT NULL
);

-- 1,000 customers with 100 orders each.
INSERT INTO customer (email)
SELECT 'Customer' || n || '@example.com' FROM generate_series(1, 1000) AS n;

INSERT INTO orders (customer_id, placed_at, total)
SELECT 1 + n % 1000, timestamptz '2026-01-01' + n * interval '1 minute', 5 + n % 200
FROM generate_series(1, 100000) AS n;

-- Indexes for the two questions people ask most.
CREATE INDEX orders_customer_time_idx ON orders (customer_id, placed_at);
CREATE INDEX customer_email_idx ON customer (lower(email));

-- Count what's in the tables, so Postgres can choose well.
ANALYZE customer, orders;
