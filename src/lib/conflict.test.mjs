import assert from 'node:assert/strict';
import { makeCheckpoint, isExternalEdit, planSync, fnv1aHex } from './conflict.mjs';

const cp1 = makeCheckpoint({ mtime: 1000, size: 200, hash: 'aaaa' });
const cp2 = makeCheckpoint({ mtime: 1000, size: 200, hash: 'aaaa' });
const cp3 = makeCheckpoint({ mtime: 1500, size: 220, hash: 'bbbb' });

assert.equal(isExternalEdit(cp1, cp2), false);
assert.equal(isExternalEdit(cp1, cp3), true);
assert.equal(isExternalEdit(null, cp3), false, 'no checkpoint = nothing to compare');

assert.equal(planSync({ lastCheckpoint: cp1, currentCheckpoint: cp2, hasLocalChanges: true }), 'safe-write');
assert.equal(planSync({ lastCheckpoint: cp1, currentCheckpoint: cp3, hasLocalChanges: true }), 'conflict');
assert.equal(planSync({ lastCheckpoint: cp1, currentCheckpoint: cp3, hasLocalChanges: false }), 'no-local-changes');

assert.equal(fnv1aHex('hello').length, 8);
assert.notEqual(fnv1aHex('hello'), fnv1aHex('Hello'));
assert.equal(fnv1aHex('hello'), fnv1aHex('hello'));

console.log('conflict tests passed');
