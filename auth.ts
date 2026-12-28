import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { allowedAccount } from './lib/access';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: '/signin', error: '/signin' },
  callbacks: {
    signIn({ profile }) {
      return !!profile?.email && allowedAccount(profile.email, profile.hd as string | undefined, profile.email_verified === true);
    },
    jwt({ token, account, profile }) {
      if (account && profile) {
        token.sub = account.providerAccountId;
        token.workspace = profile.hd;
        token.verified = profile.email_verified === true;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub || '';
        // Recheck current policy, so removing an allowed account also invalidates its access.
        if (!allowedAccount(session.user.email || '', token.workspace as string | undefined, token.verified === true)) {
          session.user.id = '';
        }
      }
      return session;
    },
  },
});

export async function getUser() {
  if (!process.env.AUTH_SECRET || !process.env.AUTH_GOOGLE_ID || !process.env.AUTH_GOOGLE_SECRET) return null;
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return null;
  return { userId: session.user.id, fullName: session.user.name, email: session.user.email };
}
