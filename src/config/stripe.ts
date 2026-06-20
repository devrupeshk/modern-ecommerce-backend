import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

export const isStripeConfigured = !!stripeSecretKey;

export const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey, {
      apiVersion: '2024-04-10' as any, // Using stable API version compatible with standard packages
    })
  : null;

if (!isStripeConfigured) {
  console.warn('WARNING: Stripe secret key is missing. Stripe checkout will run in MOCK mode.');
}
