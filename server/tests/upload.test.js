import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detectImageFormat } from '../services/storageService.js';
import { normalizeImage } from '../controllers/uploadController.js';

const onePixelPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
);

test('image content is detected from its signature rather than its filename', () => {
  assert.equal(detectImageFormat(onePixelPng), 'png');
  assert.equal(detectImageFormat(Buffer.from('not-an-image')), null);
});

test('valid PNG images are re-encoded as WebP', async () => {
  const result = await normalizeImage(onePixelPng);

  assert.equal(result.toString('ascii', 8, 12), 'WEBP');
});

test('unsupported image content is rejected', async () => {
  await assert.rejects(
    normalizeImage(Buffer.from('MZ executable content')),
    (error) => error.code === 'UNSUPPORTED_IMAGE_TYPE' && error.statusCode === 415,
  );
});
