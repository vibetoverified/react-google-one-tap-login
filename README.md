# React Google One Tap Login

Google One Tap and the "Sign in with Google" button for React.

This is **v2** of [`react-google-one-tap-login`](https://www.npmjs.com/package/react-google-one-tap-login), from the same author, published under a new name because the original npm account was lost. v1 code keeps working: change the package name and you're done.

- **FedCM-ready.** Built for Google's current One Tap, which now runs on the browser's FedCM API.
- **Safe by default.** You get the raw ID token to verify on your server. Nothing calls Google's debugging `tokeninfo` endpoint from the browser any more, so the CORS errors are gone too.
- **Works with server rendering.** No `window is not defined` in Next.js, Remix or Astro. Ships with `"use client"`.
- **Has a fallback.** `<GoogleSignInButton>` for when One Tap doesn't show (after the user closes it, or in some browsers).
- **Small.** No runtime dependencies. React 16.8 to 19, StrictMode-safe, fully typed.
- **Replaces react-google-login.** A drop-in `GoogleLogin` / `GoogleLogout` for apps stuck on Google's retired Sign-In library.

## Install

```sh
npm install @vibetoverified/react-google-one-tap-login
```

You need a Google OAuth client ID: in Google Cloud Console, go to **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**. Add your site under **Authorized JavaScript origins** (for local work, also `http://localhost` and `http://localhost:<port>`).

## Quick start

```tsx
import GoogleOneTapLogin, { GoogleSignInButton } from '@vibetoverified/react-google-one-tap-login';

export function SignIn() {
  return (
    <>
      <GoogleOneTapLogin
        googleAccountConfigs={{ client_id: 'YOUR_CLIENT_ID.apps.googleusercontent.com' }}
        onCredential={(credential) =>
          fetch('/api/auth/google', { method: 'POST', body: JSON.stringify({ credential }) })
        }
      />
      {/* The fallback for when One Tap doesn't show */}
      <GoogleSignInButton />
    </>
  );
}
```

Then verify the token on your server: see [Verify on your server](#verify-on-your-server).

### As a hook

```tsx
import { useGoogleOneTapLogin } from '@vibetoverified/react-google-one-tap-login';

const { ready } = useGoogleOneTapLogin({
  googleAccountConfigs: { client_id: 'YOUR_CLIENT_ID.apps.googleusercontent.com' },
  onSuccess: (response) => console.log(response.email, response.credential),
  onError: (error) => console.error(error),
});
```

### Next.js (App Router)

Import it in a client component (the package already marks itself `"use client"`, so server components can render it directly too). There's a complete example with server-side verification in [`examples/nextjs`](examples/nextjs).

## Options

`GoogleOneTapLogin` and `useGoogleOneTapLogin` take the same options.

| Option | Type | Description |
| --- | --- | --- |
| `googleAccountConfigs` | `IdConfiguration` | **Required.** Google's [initialize options](https://developers.google.com/identity/gsi/web/reference/js-reference#IdConfiguration). `client_id` is required. |
| `onCredential` | `(credential, response) => void` | The raw ID token. Send it to your server. |
| `onSuccess` | `(response) => void` | The profile decoded in the browser, plus `credential`. Same fields as v1. **Unverified.** |
| `onError` | `(error) => void` | Script failed to load, missing `client_id`, or a malformed token. |
| `onPromptMoment` | `(notification) => void` | Google's prompt notification: skipped, or dismissed with a reason. |
| `disabled` | `boolean` | Don't show One Tap (for example while signed in). Turning it on closes an open prompt. |
| `disableCancelOnUnmount` | `boolean` | Keep the prompt open when the component unmounts. |
| `scriptNonce` | `string` | CSP nonce for Google's script tag. |

If `googleAccountConfigs.callback` is set, Google calls it directly and `onSuccess` / `onCredential` / `onError` are not used (v1 behaviour).

### `<GoogleSignInButton>`

Google's own button, rendered by Google. Options: `buttonConfig` ([theme, size, text, shape, width…](https://developers.google.com/identity/gsi/web/reference/js-reference#GsiButtonConfiguration)), `className`, `style`, and optionally its own `googleAccountConfigs`, `onCredential`, `onSuccess`, `onError`. Without its own config, it uses the One Tap on the page. Without its own handlers, its credentials go to the One Tap's handlers.

### Other exports

- `signOut()`: call when the user signs out, so auto-select doesn't sign them straight back in.
- `revoke(emailOrSub)`: revoke your app's access for that user.
- `decodeCredential(token)`: read the token's claims (unverified).
- `cancel()`: close the One Tap prompt.
- `loadGsiScript()`: load Google's script yourself.

## Verify on your server

The token's contents can be forged in the browser. Your server must verify the token with Google's library before trusting any of it. Node:

```ts
import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client();

export async function verify(credential: string) {
  const ticket = await client.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
  return ticket.getPayload(); // sub, email, email_verified, name, picture...
}
```

Use `sub` as the user's ID, not the email. For Python, Java, PHP and others, see Google's guide: [Verify the Google ID token on your server side](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

## Why doesn't One Tap show?

- **The user closed it.** Google then waits before showing it again (a cooldown that grows each time). Show `<GoogleSignInButton>` as the fallback.
- **The browser or device doesn't support it**, or third-party sign-in is turned off in the browser's settings.
- **The origin isn't authorized.** Add it under Authorized JavaScript origins in Cloud Console.
- **Inside an iframe?** Under FedCM, a cross-origin iframe needs `allow="identity-credentials-get"`.
- **Your CSP blocks it.** Allow `https://accounts.google.com/gsi/` for scripts, frames, styles and connections, and pass `scriptNonce` if you use nonces.
- **Prompt position:** with FedCM the browser decides where the prompt appears; `prompt_parent_id` and custom positioning no longer work on desktop.

## Upgrading

- **From v1 (`react-google-one-tap-login`):** change the import, nothing else. Details and what's new: [MIGRATION.md](MIGRATION.md#from-react-google-one-tap-login-v1).
- **From `react-google-login`:** `import { GoogleLogin, GoogleLogout } from '@vibetoverified/react-google-one-tap-login/react-google-login'`. See [MIGRATION.md](MIGRATION.md#from-react-google-login).

## Contributing

Issues and pull requests are welcome. Run `npm install`, then `npm run check` (types, tests, build).

## License

[MIT](LICENSE). Credits for everyone who contributed to v1 and v2 are in [CHANGELOG.md](CHANGELOG.md).
