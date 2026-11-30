import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import GoogleOneTapLogin, {
  GoogleSignInButton,
  signOut,
  type IGoogleEndPointResponse,
} from '@vibetoverified/react-google-one-tap-login';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;

function App() {
  const [user, setUser] = useState<IGoogleEndPointResponse | null>(null);

  // In a real app, send user.credential to your server and verify it there (see the Next.js example).
  if (user) {
    return (
      <main>
        <p>Signed in as {user.email} (not verified: this came from the browser)</p>
        <button
          onClick={() => {
            signOut();
            setUser(null);
          }}
        >
          Sign out
        </button>
      </main>
    );
  }

  return (
    <main>
      <GoogleOneTapLogin
        googleAccountConfigs={{ client_id: clientId }}
        onSuccess={setUser}
        onError={(e) => console.error(e)}
      />
      <p>One Tap shows at the top right. If it doesn't, use the button:</p>
      <GoogleSignInButton buttonConfig={{ theme: 'filled_blue', shape: 'pill' }} />
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
