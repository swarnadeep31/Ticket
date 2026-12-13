import { createRemoteJWKSet, jwtVerify } from 'jose';

/** The parts of a Google account the app relies on. */
export interface GoogleIdentity {
  /** Google's stable account id. */
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

/** Checks a Google ID token ("credential") and returns who it belongs to; throws if invalid. */
export interface GoogleTokenVerifier {
  verify(credential: string): Promise<GoogleIdentity>;
}

const GOOGLE_KEYS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

/**
 * Verifies Google ID tokens locally: signature against Google's published
 * keys (fetched and cached by jose), issuer, expiry, and that the token was
 * issued for this app's client id. No client secret is involved.
 */
export function createGoogleVerifier(clientId: string): GoogleTokenVerifier {
  return {
    async verify(credential) {
      const { payload } = await jwtVerify(credential, GOOGLE_KEYS, {
        issuer: ['https://accounts.google.com', 'accounts.google.com'],
        audience: clientId,
      });
      if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') {
        throw new Error('Google token is missing the account id or email');
      }
      return {
        sub: payload.sub,
        email: payload.email,
        emailVerified: payload.email_verified === true,
        name: typeof payload.name === 'string' && payload.name ? payload.name : payload.email.split('@')[0],
      };
    },
  };
}
