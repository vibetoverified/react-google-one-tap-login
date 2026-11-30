import { vi, type Mock } from 'vitest';
import type {
  CredentialResponse,
  GsiButtonConfiguration,
  IdConfiguration,
  PromptMomentNotification,
} from '../src/types';

type MomentListener = (n: PromptMomentNotification) => void;

export interface FakeGoogle {
  id: {
    initialize: Mock<(c: IdConfiguration) => void>;
    prompt: Mock<(listener?: MomentListener) => void>;
    cancel: Mock<() => void>;
    disableAutoSelect: Mock<() => void>;
    renderButton: Mock<(parent: HTMLElement, options: GsiButtonConfiguration) => void>;
    revoke: Mock<(hint: string, done?: (r: { successful: boolean }) => void) => void>;
  };
  /** Act like Google after the user picks an account. */
  signIn(response: CredentialResponse): void;
  moment(n: PromptMomentNotification): void;
  readonly config: IdConfiguration | null;
}

/** A stand-in for google.accounts.id that records every call. */
export function installFakeGoogle(): FakeGoogle {
  let config: IdConfiguration | null = null;
  let momentListener: MomentListener | undefined;
  const id: FakeGoogle['id'] = {
    initialize: vi.fn((c: IdConfiguration) => {
      config = c;
    }),
    prompt: vi.fn((listener?: (n: PromptMomentNotification) => void) => {
      momentListener = listener;
    }),
    cancel: vi.fn(),
    disableAutoSelect: vi.fn(),
    renderButton: vi.fn((parent: HTMLElement, _options: GsiButtonConfiguration) => {
      parent.innerHTML = '<div role="button">Sign in with Google</div>';
    }),
    revoke: vi.fn((_hint: string, done?: (r: { successful: boolean }) => void) => done?.({ successful: true })),
  };
  window.google = { accounts: { id } };
  return {
    id,
    /** Act like Google after the user picks an account. */
    signIn(response: CredentialResponse) {
      if (!config) throw new Error('not initialized');
      config.callback!(response);
    },
    moment(n: PromptMomentNotification) {
      momentListener?.(n);
    },
    get config() {
      return config;
    },
  };
}

/** An unsigned ID token with these claims (enough for decoding; never valid for verification). */
export function fakeToken(claims: Record<string, unknown>): string {
  const enc = (o: unknown) => {
    const bytes = new TextEncoder().encode(JSON.stringify(o));
    const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  return `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc(claims)}.signature`;
}

export const CLAIMS = {
  iss: 'https://accounts.google.com',
  sub: '1234567890',
  azp: 'client.apps.googleusercontent.com',
  aud: 'client.apps.googleusercontent.com',
  iat: 1764500000,
  exp: 1764503600,
  email: 'zoe@example.com',
  email_verified: true,
  name: 'Zoë Ünal',
  given_name: 'Zoë',
  family_name: 'Ünal',
  picture: 'https://example.com/p.png',
  locale: 'en',
};
