CREATE TABLE IF NOT EXISTS progress (
  learner TEXT NOT NULL,
  item TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (learner, item)
);
