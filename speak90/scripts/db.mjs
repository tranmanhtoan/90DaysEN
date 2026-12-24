import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

// Cùng migration và SQL với Worker, dữ liệu thử chỉ nằm trong RAM.
const db = new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0000_progress.sql','utf8'));
export const DB = {
  prepare(sql) {
    const query=db.prepare(sql);
    return {bind: (...args) => ({ all: () => ({ results:query.all(...args) }), run: () => query.run(...args) })};
  },
  batch: list => list.map(item=>item.run())
};
