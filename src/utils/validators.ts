/** Small form validators for the frontend. */

export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const isValidPhone = (phone: string): boolean =>
  phone.replace(/\D/g, '').length >= 9;

export const isFutureDate = (date: string): boolean => {
  const today = new Date().toISOString().slice(0, 10);
  return date >= today;
};

/** Format a number as ZAR currency. */
export const formatMoney = (amount: number, currency = 'ZAR'): string => {
  const value = Number(amount || 0);
  if (currency === 'ZAR') return `R ${value.toFixed(2)}`;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
};
