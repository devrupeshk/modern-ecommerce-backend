import { Schema, model } from 'mongoose';

const CategorySchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true }
}, {
  timestamps: true
});

export const Category = model('Category', CategorySchema);
