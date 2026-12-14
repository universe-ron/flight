import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('MET sync uses a public JSON array with unique question IDs', () => {
  const bank = JSON.parse(readFileSync('assets/met.json','utf8'));
  assert.ok(Array.isArray(bank) && bank.length);
  const ids = new Set();
  for (const q of bank) {
    assert.ok(q.prompt.trim() && Array.isArray(q.answers) && q.answers.length);
    if (q.id) {
      assert.ok(!ids.has(q.id),q.id);
      ids.add(q.id);
    }
  }
});
