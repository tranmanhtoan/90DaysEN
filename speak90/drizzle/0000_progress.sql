CREATE TABLE progress (
  learner TEXT NOT NULL,
  item TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (learner, item)
);
