const LOW_STOCK_THRESHOLD = 5;

const ORDER_STATUSES = [
  'pending_confirmation',
  'confirmed',
  'shipped',
  'delivered',
  'refused',
  'returned',
  'cancelled'
];

const JWT_COOKIE_NAME = 'owner_token';
const JWT_EXPIRES_IN = '7d';
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const DNS_SERVER_PRIMARY = '8.8.8.8';
const DNS_SERVER_SECONDARY = '8.8.4.4';

module.exports = {
  LOW_STOCK_THRESHOLD: LOW_STOCK_THRESHOLD,
  ORDER_STATUSES: ORDER_STATUSES,
  JWT_COOKIE_NAME: JWT_COOKIE_NAME,
  JWT_EXPIRES_IN: JWT_EXPIRES_IN,
  COOKIE_MAX_AGE_MS: COOKIE_MAX_AGE_MS,
  DNS_SERVER_PRIMARY: DNS_SERVER_PRIMARY,
  DNS_SERVER_SECONDARY: DNS_SERVER_SECONDARY,
  
};
