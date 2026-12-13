import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
}).strict();

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
}).strict();

export const volunteerProfileSchema = z.object({
  isAvailable: z.boolean(),
  serviceAreas: z.array(z.string().trim().min(2).max(100)).max(20),
  bio: z.string().trim().max(500).optional().default(''),
}).strict();

export const assignmentSchema = z.object({
  volunteerId: z.string().regex(/^[a-f\d]{24}$/i, 'A valid MongoDB ObjectId is required'),
}).strict();

export const adminUserListSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().trim().max(100).optional(),
  role: z.enum(['user', 'volunteer', 'admin']).optional(),
  isActive: z.enum(['true', 'false']).optional(),
}).strict();

export const auditListSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
  action: z.enum([
    'report.status_changed',
    'report.assigned',
    'report.unassigned',
    'user.updated',
  ]).optional(),
}).strict();

export const adminUserStatusSchema = z.object({
  isActive: z.boolean(),
  role: z.enum(['user', 'volunteer', 'admin']).optional(),
}).strict();
