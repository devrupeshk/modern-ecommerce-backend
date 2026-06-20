import { Schema, model } from 'mongoose';

const ReviewSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true }
}, {
  timestamps: true
});

// Ensure a user can only review a product once
ReviewSchema.index({ product: 1, user: 1 }, { unique: true });

export const Review = model('Review', ReviewSchema);
