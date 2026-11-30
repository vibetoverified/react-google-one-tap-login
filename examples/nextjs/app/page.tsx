import SignIn from './sign-in';

// A server component: the sign-in part is a client component, but this page still renders on the server.
export default function Page() {
  return (
    <main>
      <h1>One Tap with server-side verification</h1>
      <SignIn clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!} />
    </main>
  );
}
