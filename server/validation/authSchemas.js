import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
}).strict();

export const loginSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
}).strict();

export const forgotPasswordSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
}).strict();

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(512),
  password: z.string().min(8).max(128),
}).strict();

export const verifyEmailSchema = z.object({
  token: z.string().min(20).max(512),
}).strict();
