import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import sharp from 'sharp';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import Report from '../models/Report.js';
import { detectImageFormat, getLocalImagePath, saveImage, deleteImage } from '../services/storageService.js';
import { serializeReport } from '../services/reportService.js';

const allowedFormats = new Set(['jpeg', 'png', 'webp']);
const maxPixels = 40_000_000;

async function normalizeImage(buffer) {
  if (!allowedFormats.has(detectImageFormat(buffer))) {
    throw new AppError('Only JPEG, PNG, and WebP images are allowed', 415, 'UNSUPPORTED_IMAGE_TYPE');
  }

  try {
    return await sharp(buffer, { limitInputPixels: maxPixels, failOn: 'warning' })
      .rotate()
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new AppError('Image file is invalid or could not be processed', 422, 'INVALID_IMAGE');
  }
}

export const uploadReportImages = asyncHandler(async (request, response) => {
  const report = await Report.findById(request.validatedParams.id);
  if (
    !report ||
    (report.reporter?.toString() !== request.user.id && request.user.role !== 'admin')
  ) {
    throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  }
  if (!request.files?.length) {
    throw new AppError('Choose at least one image to upload', 400, 'IMAGES_REQUIRED');
  }
  if (report.images.length + request.files.length > 5) {
    throw new AppError('A report can have at most 5 images', 413, 'IMAGE_LIMIT_EXCEEDED');
  }

  const storedImages = [];
  try {
    for (const file of request.files) {
      const webpBuffer = await normalizeImage(file.buffer);
      const stored = await saveImage(webpBuffer);
      storedImages.push({
        url: stored.url,
        publicId: stored.publicId,
        altText: '',
        storage: stored.storage,
      });
    }
    report.images.push(...storedImages);
    await report.save();
  } catch (error) {
    await Promise.all(storedImages.map((image) => deleteImage(image)));
    throw error;
  }

  response.status(201).json({
    success: true,
    data: {
      report: serializeReport(report, request.user),
      images: storedImages.map(({ url, publicId, altText }) => ({ url, publicId, altText })),
    },
  });
});

export const deleteReportImage = asyncHandler(async (request, response) => {
  const { id, imageId } = request.validatedParams;
  const report = await Report.findById(id);
  if (
    !report ||
    (report.reporter?.toString() !== request.user.id && request.user.role !== 'admin')
  ) {
    throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  }

  const imageIndex = report.images.findIndex((image) => image.publicId === imageId);
  if (imageIndex < 0) throw new AppError('Image not found', 404, 'IMAGE_NOT_FOUND');

  const [image] = report.images.splice(imageIndex, 1);
  await report.save();
  await deleteImage(image);
  response.json({ success: true, message: 'Image deleted successfully' });
});

export const getLocalReportImage = asyncHandler(async (request, response) => {
  const imagePath = getLocalImagePath(request.validatedParams.imageId);
  const image = await Report.findOne({
    'images.publicId': request.validatedParams.imageId,
  }).select('status reporter images');

  if (
    !image ||
    (image.status === 'rejected' && request.user?.role !== 'admin') ||
    (image.reporter &&
      image.reporter.toString() !== request.user?.id &&
      image.status === 'new' &&
      request.user?.role !== 'admin')
  ) {
    throw new AppError('Image not found', 404, 'IMAGE_NOT_FOUND');
  }

  try {
    await stat(imagePath);
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new AppError('Image not found', 404, 'IMAGE_NOT_FOUND');
    }
    throw error;
  }

  response.set({
    'Content-Type': 'image/webp',
    'Content-Disposition': 'inline',
    'Cache-Control': 'private, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  });
  await pipeline(createReadStream(imagePath), response);
});

export { normalizeImage };
