import type { CSSProperties, ReactNode } from 'react';
// Imported through the main entry so both entries share one copy of the library's state.
import { decodeCredential, GoogleSignInButton, signOut, useGoogleOneTapLogin } from './index';
import type { CredentialResponse, GsiButtonConfiguration, IdConfiguration } from './index';

/**
 * Drop-in replacements for react-google-login's `GoogleLogin` and `GoogleLogout`, built on Google
 * Identity Services. react-google-login uses Google's old Sign-In library, which Google has retired.
 *
 *   - import { GoogleLogin } from 'react-google-login';
 *   + import { GoogleLogin } from '@vibetoverified/react-google-one-tap-login/react-google-login';
 *
 * What you get in onSuccess: tokenId, googleId and profileObj, as before. What you don't: accessToken
 * and scopes. Those were OAuth, not sign-in; use Google's token client for API access. See MIGRATION.md.
 */

export interface GoogleLoginProfile {
  googleId: string;
  imageUrl?: string;
  email?: string;
  name?: string;
  givenName?: string;
  familyName?: string;
}

/** The parts of react-google-login's GoogleLoginResponse that sign-in can still provide. */
export interface GoogleLoginResponse {
  googleId: string;
  /** The ID token. Verify it on your server. */
  tokenId: string;
  tokenObj: { id_token: string; expires_at: number; idpId: 'google' };
  profileObj: GoogleLoginProfile;
  /** Same as tokenId, under the Google Identity Services name. */
  credential: string;
}

export interface GoogleLoginProps {
  clientId: string;
  onSuccess?: (response: GoogleLoginResponse) => void;
  onFailure?: (error: { error: string; details?: string }) => void;
  /** Also show One Tap and sign returning users in automatically, like react-google-login's isSignedIn. */
  isSignedIn?: boolean;
  hostedDomain?: string;
  uxMode?: 'popup' | 'redirect';
  redirectUri?: string;
  loginHint?: string;
  theme?: 'light' | 'dark';
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Google's own button options, for anything the old props don't cover. */
  buttonConfig?: GsiButtonConfiguration;
  /**
   * Not supported: Google requires its own rendered button. Passing `render` logs a warning and the
   * Google button is shown instead.
   */
  render?: (props: { onClick: () => void; disabled?: boolean }) => ReactNode;
  /** Ignored (Google's button sets its own text); use buttonConfig.text. */
  buttonText?: string;
}

export function toGoogleLoginResponse(response: CredentialResponse): GoogleLoginResponse {
  const p = decodeCredential(response.credential);
  return {
    googleId: p.sub,
    tokenId: response.credential,
    credential: response.credential,
    tokenObj: { id_token: response.credential, expires_at: p.exp * 1000, idpId: 'google' },
    profileObj: {
      googleId: p.sub,
      imageUrl: p.picture,
      email: p.email,
      name: p.name,
      givenName: p.given_name,
      familyName: p.family_name,
    },
  };
}

function configFrom(props: GoogleLoginProps): IdConfiguration {
  return {
    client_id: props.clientId,
    auto_select: props.isSignedIn || undefined,
    hd: props.hostedDomain,
    ux_mode: props.uxMode,
    login_uri: props.redirectUri,
    login_hint: props.loginHint,
  };
}

let warnedRender = false;

export function GoogleLogin(props: GoogleLoginProps) {
  const { onSuccess, onFailure, isSignedIn = false, disabled = false, theme, buttonConfig } = props;
  if (props.render && !warnedRender) {
    warnedRender = true;
    console.warn(
      '[react-google-one-tap-login] GoogleLogin `render` is not supported: Google requires its own ' +
        'button. Showing the Google button instead. Style it with buttonConfig.',
    );
  }
  const handlers = {
    onCredential: (_: string, response: CredentialResponse) => {
      let result: GoogleLoginResponse;
      try {
        result = toGoogleLoginResponse(response);
      } catch (e) {
        onFailure?.({ error: 'invalid_credential', details: String(e) });
        return;
      }
      onSuccess?.(result);
    },
    onError: (e?: Error | string) => onFailure?.({ error: 'google_sign_in_error', details: String(e ?? '') }),
  };
  const config = configFrom(props);
  useGoogleOneTapLogin({ googleAccountConfigs: config, disabled: disabled || !isSignedIn, ...handlers });
  if (disabled) return null;
  return (
    <GoogleSignInButton
      googleAccountConfigs={config}
      className={props.className}
      style={props.style}
      buttonConfig={{ theme: theme === 'dark' ? 'filled_black' : 'outline', ...buttonConfig }}
      {...handlers}
    />
  );
}

export interface GoogleLogoutProps {
  clientId?: string;
  onLogoutSuccess?: () => void;
  buttonText?: string;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  render?: (props: { onClick: () => void; disabled?: boolean }) => ReactNode;
  children?: ReactNode;
}

/** Signs the user out of Google auto-select (so One Tap won't sign them straight back in). */
export function GoogleLogout({ onLogoutSuccess, buttonText = 'Logout', render, children, ...rest }: GoogleLogoutProps) {
  const onClick = () => {
    signOut();
    onLogoutSuccess?.();
  };
  if (render) return <>{render({ onClick, disabled: rest.disabled })}</>;
  return (
    <button type="button" onClick={onClick} disabled={rest.disabled} className={rest.className} style={rest.style}>
      {children ?? buttonText}
    </button>
  );
}
