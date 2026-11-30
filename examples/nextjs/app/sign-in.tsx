'use client';

import { useState } from 'react';
import GoogleOneTapLogin, { GoogleSignInButton, signOut } from '@vibetoverified/react-google-one-tap-login';

export default function SignIn({ clientId }: { clientId: string }) {
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Send only the raw token. The server verifies it with Google before trusting anything in it.
  async function onCredential(credential: string) {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential }),
    });
    const data = await res.json();
    if (res.ok) setEmail(data.email);
    else setError(data.error);
  }

  if (email) {
    return (
      <p>
        Verified on the server: {email}{' '}
        <button
          onClick={() => {
            signOut();
            setEmail(null);
          }}
        >
          Sign out
        </button>
      </p>
    );
  }
  return (
    <>
      <GoogleOneTapLogin googleAccountConfigs={{ client_id: clientId }} onCredential={onCredential} />
      <GoogleSignInButton />
      {error && <p role="alert">{error}</p>}
    </>
  );
}
