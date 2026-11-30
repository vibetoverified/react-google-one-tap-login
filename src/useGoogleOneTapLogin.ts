import { useEffect, useRef, useState } from 'react';
import {
  addCredentialListener,
  cancel,
  configKey,
  handleCredential,
  initialize,
  loadGsiScript,
  prompt,
} from './core';
import type { IUseGoogleOneTapLogin } from './types';

/**
 * Show Google One Tap. Same options as v1, plus `onCredential`, `onPromptMoment` and `scriptNonce`.
 * Safe with server rendering (nothing runs until the component mounts in the browser) and StrictMode.
 *
 * Returns `{ ready }`: true once Google's script has loaded and been initialized.
 */
export function useGoogleOneTapLogin(options: IUseGoogleOneTapLogin): { ready: boolean } {
  const { googleAccountConfigs, disabled = false, scriptNonce } = options;
  const latest = useRef(options);
  latest.current = options;
  const [ready, setReady] = useState(false);
  const key = googleAccountConfigs ? configKey(googleAccountConfigs) : '';

  // Receive credentials (unless the config has its own callback, which Google calls directly).
  useEffect(
    () =>
      addCredentialListener((response) => {
        const { onSuccess, onCredential, onError } = latest.current;
        handleCredential(response, { onSuccess, onCredential, onError });
      }),
    [],
  );

  // Load the script and initialize; again only when the config really changes.
  useEffect(() => {
    let alive = true;
    setReady(false);
    loadGsiScript({ nonce: scriptNonce })
      .then(() => {
        if (!alive) return;
        initialize(latest.current.googleAccountConfigs);
        setReady(true);
      })
      .catch((error: unknown) => {
        if (alive) latest.current.onError?.(error instanceof Error ? error : String(error));
      });
    return () => {
      alive = false;
    };
  }, [key, scriptNonce]);

  // Show the prompt while ready and not disabled; cancel it when disabled or unmounted.
  useEffect(() => {
    if (!ready || disabled) return;
    // Pass a listener only when the app asked for one: Google logs a FedCM warning for any listener.
    prompt(
      latest.current.onPromptMoment
        ? (notification) => latest.current.onPromptMoment?.(notification)
        : undefined,
    );
    return () => {
      // Turning `disabled` on always closes the prompt (for example once the user has signed in);
      // `disableCancelOnUnmount` only keeps it open when the component unmounts.
      if (latest.current.disabled || !latest.current.disableCancelOnUnmount) cancel();
    };
  }, [ready, disabled]);

  return { ready };
}
