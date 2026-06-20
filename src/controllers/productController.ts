import { Request, Response, NextFunction } from 'express';
import { Product } from '../models/Product';
import { Category } from '../models/Category';

// @desc    Get all products (with search, filter, sort, pagination)
// @route   GET /api/products
// @access  Public
export const getProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      sort,
      page = 1,
      limit = 8,
    } = req.query;

    const query: any = {};

    // Search query (case-insensitive)
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Category query (handles category slug or ID)
    if (category) {
      // Find category by slug first if it's not a valid ObjectId
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(category as string);
      if (isObjectId) {
        query.category = category;
      } else {
        const foundCategory = await Category.findOne({ slug: category as string });
        if (foundCategory) {
          query.category = foundCategory._id;
        } else {
          // If category slug not found, return empty results early
          res.status(200).json({
            success: true,
            products: [],
            pagination: { page: Number(page), limit: Number(limit), totalPages: 0, totalProducts: 0 },
          });
          return;
        }
      }
    }

    // Price query
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Rating query
    if (minRating) {
      query.rating = { $gte: Number(minRating) };
    }

    // Stock query
    if (inStock === 'true') {
      query.stock = { $gt: 0 };
    }

    // Sorting
    let sortOptions: any = { createdAt: -1 }; // default: newest
    if (sort) {
      switch (sort) {
        case 'price-low-to-high':
          sortOptions = { price: 1 };
          break;
        case 'price-high-to-low':
          sortOptions = { price: -1 };
          break;
        case 'best-rated':
          sortOptions = { rating: -1, numReviews: -1 };
          break;
        case 'popularity':
          sortOptions = { numReviews: -1 };
          break;
        case 'newest':
        default:
          sortOptions = { createdAt: -1 };
          break;
      }
    }

    // Pagination
    const skip = (Number(page) - 1) * Number(limit);

    const products = await Product.find(query)
      .populate('categories', 'name slug').populate('category', 'name slug')
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit));

    const totalProducts = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalProducts / Number(limit));

    res.status(200).json({
      success: true,
      products,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        totalPages,
        totalProducts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get featured products
// @route   GET /api/products/featured
// @access  Public
export const getFeaturedProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Return:
    // - featured (up to 4)
    // - trending/best sellers (based on ratings, up to 4)
    // - new arrivals (newest 4)
    const featured = await Product.find({ stock: { $gt: 0 } })
      .populate('categories', 'name slug').populate('category', 'name slug')
      .limit(4); // Default featured as standard items

    const trending = await Product.find({ rating: { $gte: 4 } })
      .populate('categories', 'name slug').populate('category', 'name slug')
      .sort({ rating: -1, numReviews: -1 })
      .limit(4);

    const newArrivals = await Product.find()
      .populate('categories', 'name slug').populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(4);

    res.status(200).json({
      success: true,
      featured,
      trending,
      newArrivals,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get related product recommendations
// @route   GET /api/products/recommendations/:productId
// @access  Public
export const getRecommendedProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { productId } = req.params;
    const currentProduct = await Product.findById(productId);

    if (!currentProduct) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    // Recommend products in the same category, excluding current product
    const recommendations = await Product.find({
      category: currentProduct.category,
      _id: { $ne: currentProduct._id },
    })
      .populate('categories', 'name slug').populate('category', 'name slug')
      .limit(4);

    res.status(200).json({ success: true, recommendations });
  } catch (error) {
    next(error);
  }
};

// @desc    Get product details by slug
// @route   GET /api/products/:slug
// @access  Public
export const getProductBySlug = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { slug } = req.params;
    const product = await Product.findOne({ slug }).populate('categories', 'name slug').populate('category', 'name slug');

    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};
