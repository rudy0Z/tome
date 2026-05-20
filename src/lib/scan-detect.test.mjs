import assert from 'node:assert/strict';
import {
  classifyDocument, summarizeTextSamples, planScanSampleSize, shouldOfferAutoOcr,
} from './scan-detect.mjs';

assert.equal(classifyDocument([]), 'unknown');

const allEmpty = ['', '   ', '\n\n  '];
assert.equal(classifyDocument(allEmpty), 'scanned');
assert.equal(summarizeTextSamples(allEmpty).withText, 0);

const allText = [
  'a long enough paragraph here that has more than the threshold',
  'another long enough paragraph that should also count as text',
  'yet another paragraph carrying real readable content here too',
];
assert.equal(classifyDocument(allText), 'text');

const mixed = ['', '', 'one paragraph that has plenty of words and is long enough'];
assert.equal(classifyDocument(mixed), 'mixed');

const mostlyText = [
  'a paragraph with enough words to be considered real content here',
  'another readable paragraph carrying enough text content as well',
  '',
];
assert.equal(classifyDocument(mostlyText), 'text');

assert.equal(planScanSampleSize(0), 0);
assert.equal(planScanSampleSize(2), 2);
assert.equal(planScanSampleSize(50), 3);
assert.equal(planScanSampleSize(400), 6);

assert.equal(shouldOfferAutoOcr({ classification: 'text' }), false);
assert.equal(shouldOfferAutoOcr({ classification: 'scanned' }), true);
assert.equal(shouldOfferAutoOcr({ classification: 'mixed' }), true);
assert.equal(shouldOfferAutoOcr({ classification: 'scanned', jobAlreadyRun: true }), false);
assert.equal(shouldOfferAutoOcr({ classification: 'scanned', ocrPageCount: 50, totalPages: 100 }), false);
assert.equal(shouldOfferAutoOcr({ classification: 'scanned', ocrPageCount: 5, totalPages: 100 }), true);

console.log('scan-detect tests passed');
