import type { ReactElement } from 'react';

/**
 * Google Identity Services types for the parts this library uses.
 * Reference: https://developers.google.com/identity/gsi/web/reference/js-reference
 */

/** How the user picked the account. */
export type SelectBy =
  | 'auto'
  | 'user'
  | 'fedcm'
  | 'fedcm_auto'
  | 'user_1tap'
  | 'user_2tap'
  | 'itp'
  | 'itp_confirm'
  | 'btn'
  | 'btn_confirm';

/** What Google passes to `callback` after sign-in. `credential` is the ID token (a JWT). */
export interface CredentialResponse {
  credential: string;
  select_by?: SelectBy;
  /** Set only when a button with a `state` was clicked. */
  state?: string;
}

/**
 * The notification passed to the prompt listener. Since Google moved One Tap to FedCM, the display
 * methods (`isDisplayMoment`, `isDisplayed`, `isNotDisplayed`, `getNotDisplayedReason`) and
 * `getSkippedReason` no longer report anything useful, so they are optional here.
 */
export interface PromptMomentNotification {
  getMomentType(): 'display' | 'skipped' | 'dismissed';
  isSkippedMoment(): boolean;
  isDismissedMoment(): boolean;
  getDismissedReason(): 'credential_returned' | 'cancel_called' | 'flow_restarted';
  /** @deprecated Not reported under FedCM. */
  isDisplayMoment?(): boolean;
  /** @deprecated Not reported under FedCM. */
  isDisplayed?(): boolean;
  /** @deprecated Not reported under FedCM. */
  isNotDisplayed?(): boolean;
  /** @deprecated Not reported under FedCM. */
  getNotDisplayedReason?(): string;
  /** @deprecated Not reported under FedCM. */
  getSkippedReason?(): string;
}

/** Options for `google.accounts.id.initialize`. Pass them as `googleAccountConfigs`. */
export interface IdConfiguration {
  /** Your OAuth client ID from Google Cloud Console. */
  client_id: string;
  auto_select?: boolean;
  /** Replaces the library's own handling: `onSuccess`, `onCredential` and `onError` are then not called. */
  callback?: (response: CredentialResponse) => void;
  /** Used only with `ux_mode: 'redirect'`. */
  login_uri?: string;
  native_callback?: (...args: any[]) => void;
  cancel_on_tap_outside?: boolean;
  /** @deprecated Ignored on desktop under FedCM: the browser places the prompt. */
  prompt_parent_id?: string;
  /** Put a nonce in the ID token to stop replay attacks. Not the CSP nonce: see `scriptNonce`. */
  nonce?: string;
  context?: 'signin' | 'signup' | 'use';
  state_cookie_domain?: string;
  ux_mode?: 'popup' | 'redirect';
  allowed_parent_origin?: string | string[];
  intermediate_iframe_close_callback?: () => void;
  itp_support?: boolean;
  login_hint?: string;
  hd?: string;
  /** @deprecated Ignored by Google: One Tap always uses FedCM now. */
  use_fedcm_for_prompt?: boolean;
  use_fedcm_for_button?: boolean;
  button_auto_select?: boolean;
  color_scheme?: 'default' | 'light' | 'dark';
  essential_claims?: string;
}

/** Options for the Google sign-in button (`google.accounts.id.renderButton`). */
export interface GsiButtonConfiguration {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black' | 'outline_dark';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  /** Minimum width in pixels; Google caps it at 400. */
  width?: number | string;
  locale?: string;
  click_listener?: () => void;
  state?: string;
}

export interface RevocationResponse {
  successful: boolean;
  error?: string;
}

export interface GoogleAccountsId {
  initialize(config: IdConfiguration): void;
  prompt(listener?: (notification: PromptMomentNotification) => void): void;
  cancel(): void;
  disableAutoSelect(): void;
  renderButton(parent: HTMLElement, options: GsiButtonConfiguration): void;
  revoke(hint: string, done?: (response: RevocationResponse) => void): void;
  storeCredential?(credential: { id: string; password: string }, done?: () => void): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleAccountsId } } & Record<string, any>;
  }
}

/**
 * The ID token's claims, decoded in the browser. NOT verified: anyone can forge this in the browser.
 * Send `credential` to your server and verify it there before trusting any of it.
 */
export interface GoogleCredentialPayload {
  iss: string;
  sub: string;
  azp: string;
  aud: string;
  iat: number;
  exp: number;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  given_name?: string;
  family_name?: string;
  locale?: string;
  hd?: string;
  nonce?: string;
  jti?: string;
  nbf?: number;
  [claim: string]: unknown;
}

/**
 * What `onSuccess` receives: the v1 profile shape, plus the raw `credential` to verify on your server.
 * v1 users: the fields are the same, now decoded locally instead of fetched from Google's tokeninfo.
 */
export interface IGoogleEndPointResponse extends GoogleCredentialPayload {
  /** The ID token. Send this to your server and verify it there. */
  credential: string;
  select_by?: SelectBy;
  /** @deprecated v1's misspelling of `locale`, kept so old code still works. */
  local?: string;
}

export interface IUseGoogleOneTapLogin {
  /** Options for Google's `initialize`. `client_id` is required. */
  googleAccountConfigs: IdConfiguration;
  /** The decoded profile plus `credential`. Unverified: verify `credential` on your server. */
  onSuccess?: (response: IGoogleEndPointResponse) => void;
  /** The raw ID token, for apps that only send it to the server. */
  onCredential?: (credential: string, response: CredentialResponse) => void;
  onError?: (error?: Error | string) => void;
  /** Called with Google's prompt notification: skipped, dismissed (with a reason) and so on. */
  onPromptMoment?: (notification: PromptMomentNotification) => void;
  /** Don't show One Tap (for example while signed in). Turning it on cancels an open prompt. */
  disabled?: boolean;
  disableCancelOnUnmount?: boolean;
  /** CSP nonce for the Google script tag. */
  scriptNonce?: string;
}

export interface IGoogleOneTapLogin extends IUseGoogleOneTapLogin {
  children?: ReactElement | null;
}

/** v1 name for the `initialize` options. */
export type IGoogleOneTapLoginProps = IdConfiguration;

export interface IGoogleCallbackResponse {
  credential?: string;
}
