import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import AppError from '../utils/AppError.js';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const uploadDirectory = path.join(projectRoot, 'uploads');

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export function detectImageFormat(buffer) {
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) return 'png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) return 'webp';
  return null;
}

export async function saveImage(webpBuffer) {
  if (isCloudinaryConfigured()) {
    configureCloudinary();
    const publicId = `streetpaws/reports/${randomUUID()}`;
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          public_id: publicId,
          resource_type: 'image',
          format: 'webp',
          overwrite: false,
        },
        (error, uploaded) => (error ? reject(error) : resolve(uploaded)),
      ).end(webpBuffer);
    });

    return { url: result.secure_url, publicId, storage: 'cloudinary' };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new AppError('Image storage is not configured', 503, 'UPLOAD_STORAGE_NOT_CONFIGURED');
  }

  const imageId = randomUUID();
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(path.join(uploadDirectory, `${imageId}.webp`), webpBuffer, { flag: 'wx' });

  return {
    url: `/api/v1/reports/images/${imageId}`,
    publicId: imageId,
    storage: 'local',
  };
}

export async function deleteImage(image) {
  if (image.storage === 'cloudinary' || image.publicId?.startsWith('streetpaws/reports/')) {
    if (!isCloudinaryConfigured()) {
      throw new AppError('Cloudinary storage is not configured', 503, 'UPLOAD_STORAGE_NOT_CONFIGURED');
    }
    configureCloudinary();
    const result = await cloudinary.uploader.destroy(image.publicId, { resource_type: 'image' });
    if (result.result !== 'ok' && result.result !== 'not found') {
      throw new AppError('Image storage could not remove the image', 502, 'IMAGE_DELETE_FAILED');
    }
    return;
  }

  if (!/^[\da-f-]{36}$/i.test(image.publicId || '')) {
    throw new AppError('Stored image reference is invalid', 500, 'INVALID_IMAGE_REFERENCE');
  }
  try {
    await unlink(path.join(uploadDirectory, `${image.publicId}.webp`));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export function getLocalImagePath(imageId) {
  if (!/^[\da-f-]{36}$/i.test(imageId)) {
    throw new AppError('Image not found', 404, 'IMAGE_NOT_FOUND');
  }
  return path.join(uploadDirectory, `${imageId}.webp`);
}
