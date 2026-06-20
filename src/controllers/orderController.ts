import { Response, NextFunction } from 'express';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { stripe, isStripeConfigured } from '../config/stripe';
import { AuthenticatedRequest } from '../types/index';

// @desc    Create a new order & Stripe Payment Intent (or mock in development)
// @route   POST /api/orders/checkout
// @access  Private
export const createCheckoutSession = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { items, shippingAddress, deliveryMethod } = req.body;
    const userId = req.user?.id;

    if (!items || items.length === 0) {
      res.status(400).json({ message: 'No items in cart' });
      return;
    }

    if (!shippingAddress) {
      res.status(400).json({ message: 'Shipping address is required' });
      return;
    }

    let totalAmount = 0;
    const orderItems: any[] = [];

    // Verify stock & price from DB
    for (const item of items) {
      const dbProduct = await Product.findById(item.productId);
      if (!dbProduct) {
        res.status(404).json({ message: `Product not found: ${item.name}` });
        return;
      }

      if (dbProduct.stock < item.quantity) {
        res.status(400).json({ message: `Insufficient stock for product: ${dbProduct.name}. Available: ${dbProduct.stock}` });
        return;
      }

      const itemPrice = dbProduct.discountPrice || dbProduct.price;
      totalAmount += itemPrice * item.quantity;

      orderItems.push({
        product: dbProduct._id,
        quantity: item.quantity,
        price: itemPrice,
        selectedSize: item.selectedSize || '',
        selectedColor: item.selectedColor || ''
      });
    }

    // Add shipping costs if applicable
    const shippingCost = deliveryMethod === 'Express' ? 15 : 0;
    totalAmount += shippingCost;

    let stripeClientSecret = '';
    let stripePaymentIntentId = '';
    let paymentStatus: 'pending' | 'paid' = 'pending';

    if (isStripeConfigured && stripe) {
      // Create Stripe PaymentIntent (amount in cents)
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(totalAmount * 100),
        currency: 'usd',
        metadata: {
          userId: userId!,
          deliveryMethod,
        },
      });

      stripeClientSecret = paymentIntent.client_secret || '';
      stripePaymentIntentId = paymentIntent.id;
    } else {
      // Fallback: Generate mock Stripe PaymentIntent ID
      stripePaymentIntentId = `mock_pi_${crypto.randomUUID()}`;
      // In mock mode, we simulate payment success directly for simplicity,
      // or we can set it to paid when client confirms simulation.
      // Let's set it to 'paid' so checkout completes successfully in dev.
      paymentStatus = 'paid';
    }

    // Create pending order
    const order = await Order.create({
      user: userId,
      products: orderItems,
      shippingAddress,
      deliveryMethod,
      totalAmount,
      paymentStatus,
      stripePaymentIntentId,
    });

    // Deduct stock if mock payment is marked paid
    if (paymentStatus === 'paid') {
      for (const item of orderItems) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: -item.quantity }
        });
      }
    }

    res.status(201).json({
      success: true,
      orderId: order._id,
      totalAmount,
      stripeClientSecret,
      stripePaymentIntentId,
      mockCheckout: !isStripeConfigured
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in user orders
// @route   GET /api/orders/my-orders
// @access  Private
export const getMyOrders = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const orders = await Order.find({ user: req.user?.id })
      .populate('products.product', 'name images')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get order details & tracking status
// @route   GET /api/orders/:id
// @access  Private
export const getOrderById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('products.product', 'name sku images price')
      .populate('user', 'name email');

    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    // Security: Only allow the customer who placed the order OR an admin to view it
    if (order.user._id.toString() !== req.user?.id && req.user?.role !== 'admin') {
      res.status(403).json({ message: 'Not authorized to view this order' });
      return;
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// @desc    Stripe Webhook listener to capture payment status updates
// @route   POST /api/orders/webhook
// @access  Public
export const handleStripeWebhook = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!isStripeConfigured || !stripe || !endpointSecret || !sig) {
    res.status(400).send('Webhook Secret or signature is missing or Stripe is not configured.');
    return;
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err: any) {
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  // Handle payment intent success
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as any;
    const stripePaymentIntentId = paymentIntent.id;

    try {
      const order = await Order.findOne({ stripePaymentIntentId });
      if (order && order.paymentStatus !== 'paid') {
        order.paymentStatus = 'paid';
        await order.save();

        // Deduct inventory stock
        for (const item of order.products) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: -item.quantity }
          });
        }

        console.log(`Payment succeeded for Order ${order._id}`);
      }
    } catch (err) {
      console.error('Error handling webhook payment success:', err);
      res.status(500).send('Internal Server Error');
      return;
    }
  }

  res.json({ received: true });
};
