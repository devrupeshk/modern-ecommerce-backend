import { Router } from 'express';
import {
  updateProfile,
  updatePassword,
  getAddresses,
  addAddress,
  editAddress,
  deleteAddress,
  getWishlist,
  toggleWishlist,
} from '../controllers/userController';
import { protect } from '../middleware/authMiddleware';
import { validate, addressSchema } from '../validators/index';

const router = Router();

router.use(protect); // All user routes are protected

router.put('/profile', updateProfile);
router.put('/password', updatePassword);

router.get('/addresses', getAddresses);
router.post('/addresses', validate(addressSchema), addAddress);
router.put('/addresses/:id', validate(addressSchema), editAddress);
router.delete('/addresses/:id', deleteAddress);

router.get('/wishlist', getWishlist);
router.post('/wishlist/:productId', toggleWishlist);

export default router;
