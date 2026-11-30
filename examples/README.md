# Examples

Both need a Google OAuth client ID (Google Cloud Console → APIs & Services → Credentials → OAuth client
ID → Web application). Add your dev origin under **Authorized JavaScript origins**, e.g.
`http://localhost:5173` for Vite and `http://localhost:3000` for Next.js.

Build the library first, from the repo root: `npm install && npm run build`.

## Vite (client only)

```sh
cd examples/vite
npm install
echo VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com > .env.local
npm run dev
```

## Next.js App Router (with server-side verification)

```sh
cd examples/nextjs
npm install
echo NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com > .env.local
npm run dev
```

The page renders on the server; the sign-in component runs in the browser and sends only the raw
credential to `app/api/auth/google/route.ts`, which verifies it with `google-auth-library`.
