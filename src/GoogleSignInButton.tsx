import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  addCredentialListener,
  configKey,
  getGoogleAccountsId,
  handleCredential,
  initialize,
  loadGsiScript,
  whenInitialized,
} from './core';
import type { GsiButtonConfiguration, IUseGoogleOneTapLogin } from './types';

export interface GoogleSignInButtonProps
  extends Partial<Pick<IUseGoogleOneTapLogin, 'googleAccountConfigs' | 'onSuccess' | 'onCredential' | 'onError'>> {
  /** How the button looks: theme, size, text, shape, width and so on. */
  buttonConfig?: GsiButtonConfiguration;
  className?: string;
  style?: CSSProperties;
  scriptNonce?: string;
}

/**
 * Google's own "Sign in with Google" button. Use it next to One Tap as the fallback for when One Tap
 * doesn't show (after the user closed it, in some browsers, on some phones).
 *
 * With `googleAccountConfigs` it works on its own. Without it, it waits for a `GoogleOneTapLogin` or
 * `useGoogleOneTapLogin` on the page to initialize Google, and its credentials go to the handlers you
 * pass here, or to the One Tap's handlers if you pass none.
 */
export function GoogleSignInButton({
  googleAccountConfigs,
  buttonConfig,
  className,
  style,
  scriptNonce,
  ...handlers
}: GoogleSignInButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef(handlers);
  latest.current = handlers;
  const [ready, setReady] = useState(false);
  const hasHandlers = Boolean(handlers.onSuccess || handlers.onCredential || handlers.onError);
  const key = googleAccountConfigs ? configKey(googleAccountConfigs) : '';
  const look = JSON.stringify(buttonConfig ?? {});

  useEffect(() => {
    if (!hasHandlers) return;
    return addCredentialListener((response) => handleCredential(response, latest.current), 1);
  }, [hasHandlers]);

  useEffect(() => {
    let alive = true;
    loadGsiScript({ nonce: scriptNonce })
      .then(() => {
        if (googleAccountConfigs) initialize(googleAccountConfigs);
        return whenInitialized();
      })
      .then(() => alive && setReady(true))
      .catch((error: unknown) => {
        if (alive) latest.current.onError?.(error instanceof Error ? error : String(error));
      });
    return () => {
      alive = false;
    };
    // googleAccountConfigs is tracked through its key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, scriptNonce]);

  useEffect(() => {
    const id = getGoogleAccountsId();
    if (!ready || !id || !ref.current) return;
    ref.current.innerHTML = '';
    id.renderButton(ref.current, { type: 'standard', ...buttonConfig });
    // buttonConfig is tracked through `look`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, look]);

  return <div ref={ref} className={className} style={style} />;
}
