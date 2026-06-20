import { Response, NextFunction } from 'express';
import { Review } from '../models/Review';
import { Product } from '../models/Product';
import { AuthenticatedRequest } from '../types/index';

// @desc    Add review for a product
// @route   POST /api/reviews/:productId
// @access  Private
export const addReview = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { rating, comment } = req.body;
    const { productId } = req.params;
    const userId = req.user?.id;

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    // Check if user already submitted a review
    const alreadyReviewed = await Review.findOne({ product: productId, user: userId });
    if (alreadyReviewed) {
      res.status(400).json({ message: 'You have already reviewed this product' });
      return;
    }

    const review = await Review.create({
      product: productId,
      user: userId,
      rating,
      comment
    });

    // Recalculate ratings
    const reviews = await Review.find({ product: productId });
    const numReviews = reviews.length;
    const totalRating = reviews.reduce((acc, item) => acc + item.rating, 0);
    const averageRating = totalRating / numReviews;

    product.numReviews = numReviews;
    product.rating = Number(averageRating.toFixed(1));
    await product.save();

    res.status(201).json({ success: true, message: 'Review added successfully', review });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all reviews for a product
// @route   GET /api/reviews/:productId
// @access  Public
export const getProductReviews = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { productId } = req.params;
    const reviews = await Review.find({ product: productId })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, reviews });
  } catch (error) {
    next(error);
  }
};
