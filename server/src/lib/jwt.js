const INSECURE_DEV_SECRET = 'shramikid_super_secret_jwt_key_2026_bd_secure_token';

/**
 * Returns the active JWT signing/verification secret.
 * In production, refuses to run with a missing or known default secret.
 */
export function getJwtSecret() {
  const configured = (process.env.JWT_SECRET || '').trim();
  if (process.env.NODE_ENV === 'production') {
    if (!configured || configured === INSECURE_DEV_SECRET || configured.length < 24) {
      throw new Error(
        'JWT_SECRET must be set to a strong secret (at least 24 characters) in production.',
      );
    }
    return configured;
  }
  return configured || INSECURE_DEV_SECRET;
}

/**
 * Validates critical production configuration at startup.
 */
export function validateProductionConfig() {
  if (process.env.NODE_ENV !== 'production') return;

  // Enforce strict JWT secret check immediately on boot
  getJwtSecret();

  // Warn clearly if SMS gateway is still sandbox in production (demoOtp is hidden in prod)
  const provider = (process.env.SMS_GATEWAY_PROVIDER || 'sandbox').toLowerCase();
  const apiKey = (process.env.SMS_API_KEY || '').trim();
  if (provider === 'sandbox' || !apiKey) {
    console.warn(
      '[CONFIG WARNING] SMS_GATEWAY_PROVIDER is set to sandbox or SMS_API_KEY is missing in production. Real OTP SMS messages will NOT be delivered.',
    );
  }
}
