import { Schema, model } from 'mongoose';

const ColorSchema = new Schema({
  name: { type: String, required: true },
  hex: { type: String, required: true }
}, { _id: false });

const ProductSchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true },
  categories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
  category: { type: Schema.Types.ObjectId, ref: 'Category' }, // legacy, kept for compatibility
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, min: 0 },
  stock: { type: Number, required: true, default: 0, min: 0 },
  sku: { type: String, required: true, unique: true },
  images: [{ type: String }],
  sizes: [{ type: String }], // E.g., S, M, L, XL
  colors: [ColorSchema],      // E.g., [{ name: 'Space Gray', hex: '#53565A' }]
  rating: { type: Number, default: 0, min: 0, max: 5 },
  numReviews: { type: Number, default: 0 }
}, {
  timestamps: true
});

export const Product = model('Product', ProductSchema);
