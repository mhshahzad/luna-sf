import assert from 'node:assert/strict';
import test from 'node:test';
import { Logger } from '../dist/logger.js';

test('logger respects its configured minimum level', () => {
  const output = [];
  const originalLog = console.log;
  const originalWarn = console.warn;
  console.log = (message) => output.push(message);
  console.warn = (message) => output.push(message);
  try {
    const logger = new Logger({ minLevel: 'warn', timestamps: false, useColors: false });
    logger.info('not emitted');
    logger.warn('emitted');
  } finally {
    console.log = originalLog;
    console.warn = originalWarn;
  }
  assert.equal(output.length, 1);
  assert.match(output[0], /emitted/);
});
