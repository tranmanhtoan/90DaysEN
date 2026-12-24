import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { DB } from './db.mjs';

const env = {
  DB,
  TRUST_OAI_HEADER: process.env.TRUST_OAI_HEADER || 'false',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || ''
};

const server = createServer(async (req, res) => {
  const code = readFileSync('dist/server/index.js').toString('base64');
  const { default: app } = await import('data:text/javascript;base64,' + code);
  const reqBody = [];
  for await (const piece of req) reqBody.push(piece);
  const input = new Request(new URL(req.url, 'http://127.0.0.1:4390'), {
    method: req.method,
    headers: req.headers,
    body: reqBody.length ? Buffer.concat(reqBody) : undefined
  });
  const output = await app.fetch(input, env);
  res.writeHead(output.status, Object.fromEntries(output.headers));
  res.end(Buffer.from(await output.arrayBuffer()));
});
server.listen(4390, '127.0.0.1', () => console.log('Speak90 local PWA: http://127.0.0.1:4390'));
