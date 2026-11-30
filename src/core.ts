import type {
  CredentialResponse,
  GoogleAccountsId,
  GoogleCredentialPayload,
  IdConfiguration,
  IGoogleEndPointResponse,
  IUseGoogleOneTapLogin,
  PromptMomentNotification,
} from './types';

/**
 * Framework-free core: loads Google's script once, initializes it, and routes each credential to the
 * component that's listening. Safe to import on the server: nothing touches `window` until called.
 */

export const GSI_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

const isBrowser = (): boolean => typeof window !== 'undefined' && typeof document !== 'undefined';

/** `google.accounts.id`, or undefined on the server or before the script has loaded. */
export function getGoogleAccountsId(): GoogleAccountsId | undefined {
  return isBrowser() ? window.google?.accounts?.id : undefined;
}

let scriptPromise: Promise<void> | null = null;

/** Load Google's script once per page. Retries on the next call if loading failed. */
export function loadGsiScript(options: { nonce?: string } = {}): Promise<void> {
  if (!isBrowser()) return Promise.reject(new Error('Google sign-in can only load in the browser'));
  if (getGoogleAccountsId()) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    let script = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SCRIPT_URL}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = GSI_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      if (options.nonce) script.nonce = options.nonce;
      document.head.appendChild(script);
    }
    script.addEventListener('load', () => resolve());
    const tag = script;
    script.addEventListener('error', () => {
      scriptPromise = null;
      tag.remove(); // so the next call adds a fresh tag instead of waiting on this failed one
      reject(new Error(`Couldn't load ${GSI_SCRIPT_URL} (offline, blocked, or not allowed by your CSP)`));
    });
  });
  return scriptPromise;
}

// ---------- the ID token ----------

function base64UrlDecode(part: string): string {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * Read the claims inside a Google ID token. This does NOT verify it: never trust the result for access
 * control. Verify the token on your server (for example with google-auth-library's verifyIdToken).
 */
export function decodeCredential(credential: string): GoogleCredentialPayload {
  const parts = credential.split('.');
  if (parts.length !== 3) throw new Error('Not a Google ID token (expected three dot-separated parts)');
  return JSON.parse(base64UrlDecode(parts[1])) as GoogleCredentialPayload;
}

/** The v1 `onSuccess` shape: the claims, the raw `credential`, and v1's `local` alias of `locale`. */
export function toSuccessResponse(response: CredentialResponse): IGoogleEndPointResponse {
  const payload = decodeCredential(response.credential);
  return { ...payload, local: payload.locale, credential: response.credential, select_by: response.select_by };
}

type Handlers = Pick<IUseGoogleOneTapLogin, 'onSuccess' | 'onCredential' | 'onError'>;

let warned = false;

/** Turn Google's callback into calls to onCredential / onSuccess / onError. */
export function handleCredential(response: CredentialResponse, handlers: Handlers): void {
  try {
    if (!response?.credential) throw new Error('Google returned no credential');
    handlers.onCredential?.(response.credential, response);
    if (handlers.onSuccess) {
      if (!warned && isDev()) {
        warned = true;
        console.info(
          '[react-google-one-tap-login] onSuccess gets the profile decoded in the browser: it is not ' +
            'verified. Send response.credential to your server and verify it there before trusting it.',
        );
      }
      handlers.onSuccess(toSuccessResponse(response));
    }
  } catch (error) {
    if (handlers.onError) handlers.onError(error instanceof Error ? error : String(error));
    else throw error;
  }
}

declare const process: { env?: { NODE_ENV?: string } } | undefined;

function isDev(): boolean {
  try {
    // Bundlers replace process.env.NODE_ENV at build time; without one, assume production (quiet).
    return typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production';
  } catch {
    return false;
  }
}

// ---------- routing credentials to whoever is listening ----------

type Listener = (response: CredentialResponse) => void;
const listeners: { listener: Listener; priority: number }[] = [];

/**
 * Listen for credentials. Exactly one listener gets each credential: the one with the highest
 * priority, and among equals the most recently added. Sign-in buttons with their own handlers use a
 * higher priority than One Tap, so a button inside a page that also shows One Tap keeps its handlers.
 * Returns a function that removes the listener.
 */
export function addCredentialListener(listener: Listener, priority = 0): () => void {
  const entry = { listener, priority };
  listeners.push(entry);
  return () => {
    const i = listeners.lastIndexOf(entry);
    if (i >= 0) listeners.splice(i, 1);
  };
}

function routeCredential(response: CredentialResponse): void {
  let best: (typeof listeners)[number] | undefined;
  for (const entry of listeners) if (!best || entry.priority >= best.priority) best = entry;
  best?.listener(response);
}

// ---------- initialize ----------

let lastKey: string | null = null;
let initialized: Promise<void> | null = null;
let markInitialized: (() => void) | null = null;

/** A stable key for a config, ignoring functions, so re-renders don't re-initialize. */
export function configKey(config: IdConfiguration): string {
  const plain: Record<string, unknown> = {};
  for (const k of Object.keys(config).sort()) {
    const v = (config as unknown as Record<string, unknown>)[k];
    if (typeof v !== 'function' && v !== undefined) plain[k] = v;
  }
  return JSON.stringify(plain);
}

/**
 * Initialize Google sign-in with this config. Google keeps only the last call's config, so this only
 * calls `initialize` again when the config actually changed (functions are compared by presence).
 * If the config has its own `callback`, Google calls that directly (v1 behaviour).
 */
export function initialize(config: IdConfiguration): void {
  const id = getGoogleAccountsId();
  if (!id) throw new Error('Google sign-in script is not loaded yet');
  if (!config?.client_id) throw new Error('googleAccountConfigs.client_id is required');
  const key = configKey(config) + (config.callback ? '+callback' : '');
  if (key === lastKey) return;
  id.initialize({ ...config, callback: config.callback ?? routeCredential });
  lastKey = key;
  whenInitialized();
  markInitialized?.();
}

/** Resolves once `initialize` has run on this page (used by the sign-in button). */
export function whenInitialized(): Promise<void> {
  if (!initialized) {
    initialized = new Promise<void>((resolve) => {
      markInitialized = resolve;
    });
    if (lastKey !== null) markInitialized?.();
  }
  return initialized;
}

// ---------- the prompt and sign-out ----------

export function prompt(listener?: (n: PromptMomentNotification) => void): void {
  getGoogleAccountsId()?.prompt(listener);
}

export function cancel(): void {
  getGoogleAccountsId()?.cancel();
}

/**
 * Call when the user signs out of your app, so One Tap doesn't sign them straight back in with
 * auto-select. Safe to call on the server or before the script loads (it does nothing then).
 */
export function signOut(): void {
  getGoogleAccountsId()?.disableAutoSelect();
}

/** Revoke the app's access for this user (email or `sub`). Resolves with Google's answer. */
export function revoke(hint: string): Promise<{ successful: boolean; error?: string }> {
  const id = getGoogleAccountsId();
  if (!id) return Promise.resolve({ successful: false, error: 'Google sign-in script is not loaded' });
  return new Promise((resolve) => id.revoke(hint, (r) => resolve(r)));
}

/** For tests only: forget the script, config and listeners. */
export function __resetForTests(): void {
  scriptPromise = null;
  lastKey = null;
  initialized = null;
  markInitialized = null;
  listeners.length = 0;
  warned = false;
}
