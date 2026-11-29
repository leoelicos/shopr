import { compare, hash } from 'bcryptjs';
import mongoose, { Schema, type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';

const BCRYPT_ROUNDS = 12;

/** A snapshot of what was bought, so later price/name edits never rewrite history. */
const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    slug: { type: String, required: true },
    name: { type: String, required: true },
    image: { type: String, required: true },
    imageAlt: { type: String, required: true },
    priceCents: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderSchema = new Schema({
  purchaseDate: { type: Date, required: true, default: Date.now },
  items: { type: [orderItemSchema], required: true },
  totalCents: { type: Number, required: true },
  /** Stripe Checkout Session id (or demo id). Makes order recording idempotent. */
  checkoutSessionId: { type: String },
});

const userSchema = new Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  orders: { type: [orderSchema], default: [] },
});

userSchema.index({ 'orders.checkoutSessionId': 1 }, { sparse: true });

userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await hash(this.password, BCRYPT_ROUNDS);
  }
});

export type UserDoc = InferSchemaType<typeof userSchema>;
export type OrderDoc = InferSchemaType<typeof orderSchema> & { _id: { toString(): string } };
export type UserHydrated = HydratedDocument<UserDoc>;

export const User: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc> | undefined) ?? mongoose.model('User', userSchema);

export async function verifyPassword(plain: string, digest: string): Promise<boolean> {
  return compare(plain, digest);
}
