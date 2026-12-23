CREATE TABLE product (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL,
  price numeric(10, 2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE customer_order (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer   text NOT NULL,
  ordered_on date NOT NULL
);

CREATE TABLE order_item (
  order_id   bigint NOT NULL REFERENCES customer_order (id) ON DELETE CASCADE,
  product_id bigint NOT NULL REFERENCES product (id) ON DELETE RESTRICT,
  quantity   smallint NOT NULL CHECK (quantity > 0),
  unit_price numeric(10, 2) NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (order_id, product_id)
);
