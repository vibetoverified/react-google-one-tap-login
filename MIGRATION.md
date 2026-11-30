# Migration guide

## From react-google-one-tap-login v1

```diff
- npm install react-google-one-tap-login
+ npm install @vibetoverified/react-google-one-tap-login
```

```diff
- import GoogleOneTapLogin, { useGoogleOneTapLogin } from 'react-google-one-tap-login';
+ import GoogleOneTapLogin, { useGoogleOneTapLogin } from '@vibetoverified/react-google-one-tap-login';
```

The props, the default export and the hook are the same. What changed underneath:

| v1 | v2 |
| --- | --- |
| `onSuccess` got the profile from Google's `tokeninfo` endpoint, called from the browser (CORS errors, and Google says that endpoint is for debugging only). | `onSuccess` gets the same fields decoded locally, with no network call, **plus `credential`**, the raw ID token to verify on your server. |
| No way to get the raw token (#15). | `onSuccess` includes `credential`, and `onCredential(credential)` gives just the token. |
| Crashed on the server: `window is not defined` (#13). | Safe with server rendering; ships with `"use client"`. |
| Initialized once per page, ever. | Initializes again when `googleAccountConfigs` changes. |
| No prompt notifications (#8). | `onPromptMoment`. |
| `disabled` didn't close an open prompt (#20). | Turning `disabled` on closes it. |
| `local` field (a typo). | `locale`, with `local` kept as an alias. |
| No fallback button. | `<GoogleSignInButton>`. |
| `prompt_parent_id` placed the prompt (#9). | Under FedCM, the browser places the prompt on desktop; `prompt_parent_id` no longer works there. |
| Licence file said "All Rights Reserved". | MIT, as package.json always said. |

The profile in `onSuccess` is decoded in the browser, so it is **not verified**. v1 wasn't either: anything in the browser can be faked. Verify `credential` on your server before trusting it (see the README).

## From react-google-login

react-google-login is built on Google's old Sign-In library (`gapi.auth2`), which Google has retired in favour of Google Identity Services. This package includes drop-in components for the sign-in part:

```diff
- import { GoogleLogin, GoogleLogout } from 'react-google-login';
+ import { GoogleLogin, GoogleLogout } from '@vibetoverified/react-google-one-tap-login/react-google-login';
```

```tsx
<GoogleLogin
  clientId="YOUR_CLIENT_ID.apps.googleusercontent.com"
  onSuccess={(res) => sendToServer(res.tokenId)}
  onFailure={(err) => console.error(err)}
  isSignedIn
/>
```

| react-google-login | Here |
| --- | --- |
| `clientId`, `onSuccess`, `onFailure`, `disabled`, `className`, `style` | Same. |
| `isSignedIn` | Also shows One Tap with auto-select, so returning users are signed in automatically. |
| `hostedDomain`, `uxMode`, `redirectUri`, `loginHint` | Same, mapped to Google's `hd`, `ux_mode`, `login_uri`, `login_hint`. |
| `theme: 'dark'` | Google's `filled_black` button. Anything else: `buttonConfig`. |
| `onSuccess` response: `tokenId`, `googleId`, `profileObj`, `tokenObj.id_token`, `tokenObj.expires_at` | Same. |
| `onSuccess` response: `accessToken`, `scope`, `tokenObj.access_token` | **Not available.** Those were OAuth access tokens for calling Google APIs, not sign-in. Use Google's [token client](https://developers.google.com/identity/oauth2/web/guides/use-token-model) for API access. |
| `render` (custom button) | Not supported: Google requires its own button. You'll get Google's button and a console warning. |
| `buttonText` | Ignored; use `buttonConfig={{ text: 'continue_with' }}`. |
| `scope`, `accessType`, `responseType: 'code'`, `prompt`, `cookiePolicy`, `fetchBasicProfile` | Not applicable to sign-in. For server-side access, use Google's [code client](https://developers.google.com/identity/oauth2/web/guides/use-code-model). |
| `GoogleLogout` with `onLogoutSuccess` | Same. It turns off auto-select so the user isn't signed straight back in. |
| `useGoogleLogin` / `useGoogleLogout` hooks | Use `useGoogleOneTapLogin` and `signOut()` from the main import. |

Verify `tokenId` on your server exactly as before.
