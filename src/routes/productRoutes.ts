import { Router } from 'express';
import {
  getProducts,
  getFeaturedProducts,
  getRecommendedProducts,
  getProductBySlug,
} from '../controllers/productController';

const router = Router();

router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/recommendations/:productId', getRecommendedProducts);
router.get('/:slug', getProductBySlug);

export default router;
