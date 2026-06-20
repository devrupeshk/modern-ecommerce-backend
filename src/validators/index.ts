import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';

// Generic validation middleware
export const validate = (schema: z.ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await schema.parseAsync(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          message: 'Validation failed',
          errors: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        });
      } else {
        next(error);
      }
    }
  };
};

// Auth Schemas
export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address')
});

export const resetPasswordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters')
});

// User Address Schema
export const addressSchema = z.object({
  street: z.string().min(1, 'Street is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  postalCode: z.string().min(1, 'Postal code is required'),
  country: z.string().min(1, 'Country is required'),
  isDefault: z.boolean().optional()
});

// Category Schema
export const categorySchema = z.object({
  name: z.string().min(2, 'Category name must be at least 2 characters')
});

// Product Schema
export const productSchema = z.object({
  name: z.string().min(2, 'Product name must be at least 2 characters'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  // New multi-category field (array of ObjectIds)
  categories: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid Category ID')).optional(),
  // Legacy single category — kept for backward compatibility, optional
  category: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid Category ID').optional(),
  price: z.number().min(0, 'Price must be greater than or equal to 0'),
  discountPrice: z.number().min(0).optional().nullable(),
  stock: z.number().int().min(0, 'Stock must be greater than or equal to 0'),
  sku: z.string().min(3, 'SKU must be at least 3 characters'),
  // Accept any non-empty string: https URLs, data URIs, CDN paths, etc.
  images: z.array(z.string().min(1, 'Image cannot be empty')).optional(),
  sizes: z.array(z.string()).optional(),
  colors: z.array(z.object({
    name: z.string(),
    hex: z.string().regex(/^#([0-9a-fA-F]{3}){1,2}$/, 'Invalid color hex code')
  })).optional()
}).refine(
  (data) => (data.categories && data.categories.length > 0) || !!data.category,
  { message: 'At least one category is required', path: ['categories'] }
);

// Review Schema
export const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating cannot exceed 5'),
  comment: z.string().min(5, 'Comment must be at least 5 characters')
});
