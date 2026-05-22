import { z } from 'zod';

// Register schema
export const registerSchema = z.object({
  body: z.object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().email('Invalid email format'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    role: z.enum(['super_admin', 'project_admin', 'support_agent', 'ai_bot']),
  }),
});

// Login schema
export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(1, 'Password is required'),
  }),
});

// Password reset schema
export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1, 'Reset token is required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
  }),
});

// MFA verify schema
export const mfaVerifySchema = z.object({
  body: z.object({
    token: z.string().min(6, 'MFA token must be 6 digits'),
  }),
});

export default {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
  mfaVerifySchema,
};
