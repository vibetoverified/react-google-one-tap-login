import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client();

// Verifies the ID token's signature, expiry, issuer and audience with Google's own library.
// Only after this is the email trustworthy. Start your own session here (cookie, JWT, etc.).
export async function POST(request: Request) {
  const { credential } = await request.json().catch(() => ({}));
  if (typeof credential !== 'string') {
    return Response.json({ error: 'missing credential' }, { status: 400 });
  }
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.email_verified) {
      return Response.json({ error: 'email not verified by Google' }, { status: 401 });
    }
    return Response.json({ email: payload.email, sub: payload.sub });
  } catch {
    return Response.json({ error: 'invalid token' }, { status: 401 });
  }
}
