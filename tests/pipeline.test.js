import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline, detectInputType } from '../src/core/pipeline.js';
import { encodeBase64 } from '../src/core/codec.js';

test('runPipeline executes multi-step Base64 decode to sorted JSON', () => {
  const rawJson = '{"z":1,"a":2}';
  const encoded = encodeBase64(rawJson);
  const result = runPipeline(encoded, ['base64-decode', 'json-format-sorted']);

  assert.equal(result.ok, true);
  assert.equal(result.trace.length, 2);
  assert.equal(result.trace[0].stepId, 'base64-decode');
  assert.equal(result.trace[1].stepId, 'json-format-sorted');
  assert.equal(result.output, '{\n  "a": 2,\n  "z": 1\n}');
});

test('runPipeline short-circuits and reports failing step index', () => {
  const notJson = encodeBase64('hello plain text');
  const result = runPipeline(notJson, ['base64-decode', 'json-format', 'url-encode']);

  assert.equal(result.ok, false);
  assert.equal(result.errorStepIndex, 1);
  assert.equal(result.errorStepLabel, 'JSON 格式化');
  assert.equal(result.trace.length, 1);
});

test('detectInputType recognizes JSON, timestamps, URL, Base64, Base64 JSON, Markdown, and ignores plain text', () => {
  assert.equal(detectInputType('{"ok":true}')?.type, 'json');
  assert.equal(detectInputType('1766664000')?.type, 'timestamp');
  assert.equal(detectInputType('1766664000000')?.type, 'timestamp');
  assert.equal(detectInputType('%E4%BD%A0%E5%A5%BD')?.type, 'url');
  assert.equal(detectInputType(encodeBase64('hello world!'))?.type, 'base64');

  const b64Json = detectInputType(encodeBase64('{"user":"alice"}'));
  assert.equal(b64Json?.type, 'base64');
  assert.deepEqual(b64Json?.suggestedSteps, ['base64-decode', 'json-format-sorted']);

  assert.equal(detectInputType('# Title\n\nparagraph')?.type, 'markdown');
  assert.equal(detectInputType('plain text hello'), null);
});
