import { Router } from 'express';
import { addReview, getProductReviews } from '../controllers/reviewController';
import { protect } from '../middleware/authMiddleware';
import { validate, reviewSchema } from '../validators/index';

const router = Router();

router.post('/:productId', protect, validate(reviewSchema), addReview);
router.get('/:productId', getProductReviews);

export default router;
