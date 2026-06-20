import express, { Router } from 'express';
import {
  createCheckoutSession,
  getMyOrders,
  getOrderById,
  handleStripeWebhook
} from '../controllers/orderController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

// Note: Stripe webhook needs the raw request body buffer to verify signatures.
// We configure raw body parser specifically for the webhook endpoint.
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  handleStripeWebhook
);

router.post('/checkout', protect, createCheckoutSession);
router.get('/my-orders', protect, getMyOrders);
router.get('/:id', protect, getOrderById);

export default router;
