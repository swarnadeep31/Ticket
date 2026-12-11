/**
 * Prices travel through the API as decimal numbers (e.g. 49.99) but are
 * stored and multiplied as integer cents to avoid floating point drift.
 */
export const toCents = (amount: number): number => Math.round(amount * 100);
export const fromCents = (cents: number): number => cents / 100;
