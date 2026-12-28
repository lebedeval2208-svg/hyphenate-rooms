import { signIn } from '@/auth';
export const dynamic = 'force-dynamic';
export default async function SignIn({searchParams}: {searchParams: Promise<{error?: string}>}) {
  const {error} = await searchParams;
  const ready = !!(process.env.AUTH_SECRET && process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && (process.env.ALLOWED_EMAILS || process.env.ALLOWED_GOOGLE_DOMAINS));
  return <main className="signin-page"><div className="signin-card">
    <span className="eyebrow">HYPHENATE · NEW YORK</span>
    <h1>A little space<br/>for your day.</h1>
    <p>Sign in with your work Google account to find a room, reserve a time, and invite your team.</p>
    {error && <p role="alert" className="form-error">We couldn’t sign you in. Use an approved work account, or ask your workspace administrator for access.</p>}
    {ready ? <form action={async () => {'use server'; await signIn('google', {redirectTo: '/'}, {prompt: 'select_account'});}}><button className="primary full">Continue with Google <span>→</span></button></form> : <p className="checkin-note">Your workspace is being set up. Google sign-in will be available once your administrator finishes connecting it.</p>}
    <a className="text-button" href="/">Explore the rooms</a>
  </div></main>;
}
