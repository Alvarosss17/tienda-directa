#!/usr/bin/env node
// Validate required environment variables at build time

const REQUIRED_SECRETS = [
  'CSRF_SECRET',
  'SESSION_SECRET',
  'WEBPAY_COMMERCE_CODE',
  'WEBPAY_API_KEY',
  'MACH_CLIENT_ID',
  'MACH_CLIENT_SECRET',
  'MACH_MERCHANT_ID',
  'SMTP_USER',
  'SMTP_PASS',
];

// In production, all secrets must be present
// In development, allow fallback defaults for all secrets
const IS_PRODUCTION = process.env.PROD === 'true' || process.env.NODE_ENV === 'production';

function validateBuildSecrets() {
  const missing = [];

  for (const key of REQUIRED_SECRETS) {
    const value = process.env[key];
    if (!value) {
      if (!IS_PRODUCTION) {
        console.warn(`[warn] ${key} not set, using dev default (not for production)`);
        continue;
      }
      missing.push(key);
    }
  }

  if (missing.length > 0) {
    console.error(`[error] Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  console.log('[ok] All required secrets are configured');
}

validateBuildSecrets();