import { z } from 'zod';

export const reportCreateSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(3000),
  category: z.enum(['stray', 'injured', 'lost', 'abandoned', 'aggressive', 'other']),
  urgency: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  location: z.object({
    type: z.literal('Point').default('Point'),
    coordinates: z.tuple([
      z.number().min(-180).max(180),
      z.number().min(-90).max(90),
    ]),
  }).strict(),
  address: z.string().trim().max(300).optional().default(''),
  animalDetails: z.object({
    breed: z.string().trim().max(80).optional().default(''),
    color: z.string().trim().max(80).optional().default(''),
    ageEstimate: z.string().trim().max(40).optional().default(''),
    condition: z.string().trim().max(200).optional().default(''),
  }).strict().optional().default({}),
  isPublicLocation: z.boolean().optional().default(true),
}).strict();

export const reportUpdateSchema = reportCreateSchema.partial();

export const reportStatusSchema = z.object({
  status: z.enum(['new', 'verified', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected']),
  note: z.string().trim().max(1000).optional().default(''),
}).strict();

export const objectIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'A valid MongoDB ObjectId is required'),
});

export const reportImageParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'A valid MongoDB ObjectId is required'),
  imageId: z.string().regex(/^[\da-f-]{36}$/i, 'A valid image ID is required'),
});

export const localImageParamsSchema = z.object({
  imageId: z.string().regex(/^[\da-f-]{36}$/i, 'A valid image ID is required'),
});

export const reportListSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['new', 'verified', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected']).optional(),
  urgency: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  category: z.enum(['stray', 'injured', 'lost', 'abandoned', 'aggressive', 'other']).optional(),
  search: z.string().trim().max(100).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().positive().max(100).optional(),
}).strict().refine(
  (query) => query.latitude === undefined === (query.longitude === undefined),
  { message: 'latitude and longitude must be provided together', path: ['latitude'] },
).refine(
  (query) => query.latitude === undefined || query.radiusKm !== undefined,
  { message: 'radiusKm is required when filtering by location', path: ['radiusKm'] },
);
