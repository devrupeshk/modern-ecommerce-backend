import { Request, Response, NextFunction } from 'express';
import { Product } from '../models/Product';
import { Category } from '../models/Category';
import { Order } from '../models/Order';
import { User } from '../models/User';
import { stripe, isStripeConfigured } from '../config/stripe';

// Helper to generate URL slug
const slugify = (text: string) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/[^\w\-]+/g, '') // Remove all non-word chars
    .replace(/\-\-+/g, '-'); // Replace multiple - with single -
};

// @desc    Get dashboard metrics & analytics charts
// @route   GET /api/admin/analytics
// @access  Private (Admin Only)
export const getDashboardAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // 1. KPI Cards
    const totalOrders = await Order.countDocuments();
    const totalProducts = await Product.countDocuments();
    const totalCustomers = await User.countDocuments({ role: 'customer' });

    // Calculate total revenue from paid orders
    const paidOrders = await Order.find({ paymentStatus: 'paid' });
    const totalRevenue = paidOrders.reduce((acc, order) => acc + order.totalAmount, 0);

    // 2. Sales and Order Trends for charts (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);

    const monthlySales = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo },
          paymentStatus: 'paid'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          sales: { $sum: '$totalAmount' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // Map database aggregate to UI friendly format
    const chartData = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - 5 + i);
      const mName = months[d.getMonth()];
      const year = d.getFullYear();
      const monthNum = d.getMonth() + 1;

      const record = monthlySales.find(
        (s) => s._id.year === year && s._id.month === monthNum
      );

      return {
        month: `${mName} ${year.toString().slice(-2)}`,
        sales: record ? Number(record.sales.toFixed(2)) : 0,
        orders: record ? record.orders : 0
      };
    });

    // 3. Top performing products (best rated & highest stock value)
    const topProducts = await Product.find()
      .populate('categories', 'name slug')
      .populate('category', 'name')
      .sort({ rating: -1, numReviews: -1 })
      .limit(5);

    // 4. Recent orders
    const recentOrders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      metrics: {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalOrders,
        totalCustomers,
        totalProducts
      },
      chartData,
      topProducts,
      recentOrders
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PRODUCT MANAGEMENT
// ==========================================

// @desc    Create new product
// @route   POST /api/admin/products
// @access  Private (Admin Only)
export const createProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, description, categories, category, price, discountPrice, stock, sku, images, sizes, colors } = req.body;

    const slug = slugify(name) + '-' + Math.floor(1000 + Math.random() * 9000);

    // Support both categories[] (new) and category (legacy)
    const catArray: string[] = categories && Array.isArray(categories) && categories.length > 0
      ? categories
      : category ? [category] : [];

    const product = await Product.create({
      name,
      slug,
      description,
      categories: catArray,
      category: catArray[0] || category || null, // legacy field = first category
      price,
      discountPrice,
      stock,
      sku,
      images: images || [],
      sizes: sizes || [],
      colors: colors || []
    });

    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// @desc    Update product
// @route   PUT /api/admin/products/:id
// @access  Private (Admin Only)
export const updateProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const updateData: any = { ...req.body };

    if (updateData.name) {
      updateData.slug = slugify(updateData.name) + '-' + Math.floor(1000 + Math.random() * 9000);
    }

    // Sync categories -> legacy category field
    if (updateData.categories && Array.isArray(updateData.categories) && updateData.categories.length > 0) {
      updateData.category = updateData.categories[0];
    }

    const product = await Product.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true
    }).populate('categories', 'name slug').populate('category', 'name slug');

    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product
// @route   DELETE /api/admin/products/:id
// @access  Private (Admin Only)
export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    res.status(200).json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// CATEGORY MANAGEMENT
// ==========================================

// @desc    Create category
// @route   POST /api/admin/categories
// @access  Private (Admin Only)
export const createCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name } = req.body;
    const slug = slugify(name);

    const categoryExists = await Category.findOne({ name });
    if (categoryExists) {
      res.status(400).json({ message: 'Category already exists' });
      return;
    }

    const category = await Category.create({ name, slug });
    res.status(201).json({ success: true, category });
  } catch (error) {
    next(error);
  }
};

// @desc    Update category
// @route   PUT /api/admin/categories/:id
// @access  Private (Admin Only)
export const updateCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }

    if (name) {
      category.name = name;
      category.slug = slugify(name);
    }

    await category.save();
    res.status(200).json({ success: true, category });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete category
// @route   DELETE /api/admin/categories/:id
// @access  Private (Admin Only)
export const deleteCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const category = await Category.findByIdAndDelete(id);

    if (!category) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }

    res.status(200).json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ORDER MANAGEMENT & REFUNDS
// ==========================================

// @desc    Get all orders
// @route   GET /api/admin/orders
// @access  Private (Admin Only)
export const getAllOrders = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email')
      .populate('products.product', 'name images')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status
// @route   PUT /api/admin/orders/:id/status
// @access  Private (Admin Only)
export const updateOrderStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    const order = await Order.findById(id);
    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    order.orderStatus = orderStatus;
    await order.save();

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// @desc    Refund an order
// @route   POST /api/admin/orders/:id/refund
// @access  Private (Admin Only)
export const refundOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);

    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    if (order.paymentStatus !== 'paid') {
      res.status(400).json({ message: 'Only paid orders can be refunded' });
      return;
    }

    // Process refund using Stripe
    if (isStripeConfigured && stripe && order.stripePaymentIntentId) {
      await stripe.refunds.create({
        payment_intent: order.stripePaymentIntentId,
      });
    } else {
      console.log(`Mocking Stripe refund for payment intent: ${order.stripePaymentIntentId}`);
    }

    // Update order status
    order.paymentStatus = 'refunded';
    order.orderStatus = 'processing'; // set back to processing or keep as is
    await order.save();

    // Replenish stock
    for (const item of order.products) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity }
      });
    }

    res.status(200).json({ success: true, message: 'Order refunded successfully', order });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// USER MANAGEMENT
// ==========================================

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin Only)
export const getAllUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle suspension or update permissions
// @route   PUT /api/admin/users/:id/status
// @access  Private (Admin Only)
export const updateUserStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { isSuspended, role } = req.body;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Prevent admin suspending themselves
    if (user.role === 'admin' && (req.user as any)?.id === user._id.toString()) {
      res.status(400).json({ message: 'You cannot suspend your own admin account' });
      return;
    }

    if (isSuspended !== undefined) {
      (user as any).isSuspended = isSuspended;
    }

    if (role) {
      user.role = role;
    }

    await user.save();
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};
