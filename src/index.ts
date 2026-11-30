import { memo } from 'react';
import type { IGoogleOneTapLogin } from './types';
import { useGoogleOneTapLogin } from './useGoogleOneTapLogin';

/** v1 component: shows One Tap while mounted and renders its children unchanged. */
function OneTap({ children = null, ...options }: IGoogleOneTapLogin) {
  useGoogleOneTapLogin(options);
  return children;
}

const GoogleOneTapLogin = memo(OneTap);
GoogleOneTapLogin.displayName = 'GoogleOneTapLogin';

export default GoogleOneTapLogin;
export { GoogleOneTapLogin, useGoogleOneTapLogin };
export { GoogleSignInButton } from './GoogleSignInButton';
export type { GoogleSignInButtonProps } from './GoogleSignInButton';
export { decodeCredential, loadGsiScript, revoke, signOut, cancel } from './core';
export type * from './types';
