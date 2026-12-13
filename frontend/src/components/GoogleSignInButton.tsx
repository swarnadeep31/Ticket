import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { authApi } from '../api/endpoints';
import { EASE_OUT } from '../lib/motion';

/** The slice of Google Identity Services (accounts.google.com/gsi/client) used here. */
interface GoogleIdentity {
  initialize(config: { client_id: string; callback: (response: { credential: string }) => void; ux_mode?: 'popup' }): void;
  renderButton(
    parent: HTMLElement,
    options: { theme?: string; size?: string; shape?: string; text?: string; width?: number; logo_alignment?: string },
  ): void;
}
type GoogleWindow = Window & { google?: { accounts?: { id?: GoogleIdentity } } };

const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let providers: Promise<string | null> | null = null;
/** The client id is fetched once per page load and shared by every button. */
const googleClientId = () => (providers ??= authApi.providers().then((p) => p.google?.clientId ?? null, () => null));
/** Test hook: forget the cached client id. */
export const resetGoogleProvidersCache = () => {
  providers = null;
};

function loadGoogleIdentity(): Promise<GoogleIdentity> {
  const existing = (window as GoogleWindow).google?.accounts?.id;
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve, reject) => {
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    if (!script) {
      script = Object.assign(document.createElement('script'), { src: SCRIPT_SRC, async: true, defer: true });
      document.head.append(script);
    }
    script.addEventListener('load', () => {
      const id = (window as GoogleWindow).google?.accounts?.id;
      if (id) resolve(id);
      else reject(new Error('Google sign-in did not load'));
    });
    script.addEventListener('error', () => reject(new Error('Google sign-in could not load')));
  });
}

interface GoogleSignInButtonProps {
  /** Called with Google's ID token after the user picks an account. */
  onCredential: (credential: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
}

/**
 * Google's own "Sign in with Google" button (Google Identity Services, popup
 * mode). Renders nothing unless the server has a Google client id configured.
 */
export function GoogleSignInButton({ onCredential, text = 'continue_with' }: GoogleSignInButtonProps) {
  const slot = useRef<HTMLDivElement>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  // Keep the latest handler without re-initialising Google on every render.
  const handler = useRef(onCredential);
  handler.current = onCredential;

  useEffect(() => {
    let active = true;
    googleClientId().then((id) => active && setClientId(id));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    loadGoogleIdentity()
      .then((google) => {
        if (!active || !slot.current) return;
        google.initialize({ client_id: clientId, ux_mode: 'popup', callback: (r) => handler.current(r.credential) });
        google.renderButton(slot.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          logo_alignment: 'center',
          width: Math.min(400, slot.current.clientWidth || 384),
        });
      })
      .catch(() => {
        /* Google's script blocked (e.g. by an extension): the form still works */
      });
    return () => {
      active = false;
    };
  }, [clientId, text]);

  if (!clientId) return null;
  return (
    <motion.div
      data-testid="google-signin"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE_OUT }}
    >
      <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ink-soft">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <div ref={slot} className="flex min-h-11 justify-center" />
    </motion.div>
  );
}
