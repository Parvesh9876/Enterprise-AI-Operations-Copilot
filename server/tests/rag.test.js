import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkTextWithSections } from '../src/services/document.service.js';
import { validateVector, vectorToPgLiteral } from '../src/services/embedding.service.js';
import { filterValidCitations } from '../src/services/citation.service.js';

test('chunks sample finance policy preserving section labels', () => {
  const sample = `Section 1 — Vendor payment
Standard payment is due within 30 calendar days of invoice approval.

Section 2 — Exception review
Any invoice discrepancy requires manual review before payment approval.`;

  const chunks = chunkTextWithSections(sample);
  assert.equal(chunks.length, 2);
  assert.equal(chunks[0].sectionLabel, 'Section 1 — Vendor payment');
  assert.equal(chunks[1].sectionLabel, 'Section 2 — Exception review');
});

test('validates embedding vector dimensions and rejects invalid values', () => {
  const good = validateVector([0.5, 0.5, 0.5, 0.5], 4);
  assert.equal(good.length, 4);
  assert.match(vectorToPgLiteral(good), /^\[0\.5000000,0\.5000000,0\.5000000,0\.5000000\]$/);

  assert.throws(() => validateVector([0.1, 0.2], 4), /dimension mismatch/);
  assert.throws(() => validateVector([0, 0, 0, 0], 4), /zero norm/);
  assert.throws(() => validateVector([0.1, NaN, 0.2, 0.3], 4), /finite number/);
});

test('drops hallucinated/unknown citation IDs (T16)', () => {
  const authorized = new Map([
    ['chunk-1', { type: 'document', evidenceId: 'chunk-1', documentTitle: 'finance-policy.txt' }]
  ]);

  const valid = filterValidCitations(['chunk-1', 'chunk-fake', 'chunk-1'], authorized);
  assert.equal(valid.length, 1);
  assert.equal(valid[0].evidenceId, 'chunk-1');
});
