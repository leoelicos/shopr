import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const productSchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  tagline: { type: String, required: true, default: '' },
  description: { type: String, required: true, default: '' },
  image: { type: String, required: true },
  imageAlt: { type: String, required: true },
  /** Integer cents, so money never touches floating point. */
  priceCents: { type: Number, required: true, min: 99, validate: Number.isInteger },
  quantity: { type: Number, required: true, min: 0, default: 0 },
  /** Lower ranks first in the "Featured" sort. */
  rank: { type: Number, required: true, default: 100 },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
});

productSchema.index({ name: 'text' });

export type ProductDoc = InferSchemaType<typeof productSchema>;

export const Product: Model<ProductDoc> =
  (mongoose.models.Product as Model<ProductDoc> | undefined) ?? mongoose.model('Product', productSchema);
