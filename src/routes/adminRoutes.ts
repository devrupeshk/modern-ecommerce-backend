import { Router } from 'express';
import {
  getDashboardAnalytics,
  createProduct,
  updateProduct,
  deleteProduct,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllOrders,
  updateOrderStatus,
  refundOrder,
  getAllUsers,
  updateUserStatus,
} from '../controllers/adminController';
import { protect, adminOnly } from '../middleware/authMiddleware';
import { validate, productSchema, categorySchema } from '../validators/index';

const router = Router();

// Protect all admin endpoints with authentication and role check
router.use(protect, adminOnly);

router.get('/analytics', getDashboardAnalytics);

// Product management
router.post('/products', validate(productSchema), createProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);

// Category management
router.post('/categories', validate(categorySchema), createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Order management
router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);
router.post('/orders/:id/refund', refundOrder);

// User management
router.get('/users', getAllUsers);
router.put('/users/:id/status', updateUserStatus);

export default router;
