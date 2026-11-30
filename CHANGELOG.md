# Changelog

## 2.0.1

### Fixed
- Google logged a FedCM warning ("prompt UI status methods ... may stop functioning when FedCM becomes mandatory") on every page with One Tap. The hook now passes a listener to `google.accounts.id.prompt()` only when you set `onPromptMoment`.

### Changed
- Tests run on Vitest 5 (dev only; `npm audit` is clean). CI runs on Node 22 and 24. The package still supports Node 18 and up.

## 2.0.0

First release as `@vibetoverified/react-google-one-tap-login`. v1 was `react-google-one-tap-login`; its npm account was lost, so v2 has a new name. The full v1 history is kept in this repository.

### Fixed
- Server rendering crash: `window is not defined` in Next.js and other frameworks (#13).
- CORS errors from calling Google's `tokeninfo` endpoint in the browser (#14). The token is now decoded locally.
- The prompt stayed open when `disabled` was turned on, for example after signing in (#20).
- Changing `googleAccountConfigs` had no effect after the first render.
- LICENSE said "All Rights Reserved" while package.json said MIT. It's MIT.

### Added
- `credential` (the raw ID token) in the `onSuccess` response, and `onCredential` (#15, #17).
- Server-side verification guide and a Next.js example that verifies the token (#26, #25).
- `onPromptMoment` for Google's prompt notifications (#8).
- `<GoogleSignInButton>`, Google's own button, as the fallback when One Tap doesn't show (#12, #21).
- `signOut()`, `revoke()`, `cancel()`, `decodeCredential()`, `loadGsiScript()`.
- `scriptNonce` for Content Security Policy.
- `GoogleLogin` / `GoogleLogout` drop-ins for apps moving off react-google-login.
- Types for all of Google's current options, including FedCM ones.
- ESM and CommonJS builds, `"use client"`, an `exports` map, and tests.

### Changed
- One Tap now follows Google's FedCM behaviour: the browser places the prompt on desktop (#9), and the display-moment notifications no longer exist.
- README rewritten (it also fixes the errors reported in #23 and in PRs #18, #22 and #24).

### Credits
Thank you to everyone who helped, in v1 and in the issues and pull requests v2 is built from:
- ninoman: cancel the prompt on unmount (#11) and earlier fixes (#2, #6)
- Alex von Brandenfels: use a custom `callback` (#7)
- Jason De Lorme: exposing the ID token (#17)
- MangleKuo: the Next.js example idea (#25)
- Mostafa Pourmorad and Soubhik Banerjee: README fixes (#18, #22, #24)
- everyone who reported issues

## 0.1.1 and earlier

Released as `react-google-one-tap-login` (2020–2021).
