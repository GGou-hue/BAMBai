// Receives __bootTrace pings from the engine and appends them to _trace.log.
import http from 'node:http';
import { appendFileSync } from 'node:fs';
const srv = http.createServer((req, res) => {
  const m = new URL(req.url, 'http://x').searchParams.get('m') || '';
  appendFileSync('_trace.log', m + '\n');
  res.writeHead(204); res.end();
});
srv.listen(8124, '127.0.0.1', () => console.log('[trace] listening on 8124'));
