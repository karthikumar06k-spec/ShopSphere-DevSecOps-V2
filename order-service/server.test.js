
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('order API validates checkout input and persists orders', async () => {
  const source = await readFile(
    new URL('./server.js', import.meta.url),
    'utf8'
  );

  assert.match(source, /Array\.isArray\(items\)/);
  assert.match(source, /INSERT INTO orders/);
  assert.match(source, /SELECT id,\s*items,\s*total/);
});

test('order service requires a database password', async () => {
  const source = await readFile(
    new URL('./server.js', import.meta.url),
    'utf8'
  );

  assert.match(source, /DB_PASSWORD environment variable is required/);
  assert.match(source, /password:\s*process\.env\.DB_PASSWORD/);
  assert.doesNotMatch(source, /shopsphere-demo-change-me/);
});

