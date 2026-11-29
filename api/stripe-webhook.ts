/** Vercel Function: Stripe webhook endpoint at /api/stripe-webhook. */
import { handleStripeWebhook } from '../server/webhook.js';

export const config = { maxDuration: 30 };

export const POST = handleStripeWebhook;
