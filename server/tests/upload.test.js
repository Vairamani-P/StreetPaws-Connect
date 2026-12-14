import sharp from 'sharp';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detectImageFormat } from '../services/storageService.js';
import { normalizeImage } from '../controllers/uploadController.js';

const onePixelPng = await sharp({
  create: {
    width: 1,
    height: 1,
    channels: 3,
    background: '#ffffff',
  },
})
  .png()
  .toBuffer();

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
