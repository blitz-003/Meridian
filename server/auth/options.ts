import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from '@/server/data/prisma';

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  pages: { signIn: '/signin' },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        role: { label: 'Role', type: 'text' }
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? '').trim().toLowerCase();
        const password = String(credentials?.password ?? '');
        const role = String(credentials?.role ?? '').trim().toUpperCase();
        if (!email || !password || !role) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;
        if (user.role !== role) return null;
        if (user.status === 'BLOCKED' || user.status === 'INACTIVE') return null;
        if (user.lockedUntil && user.lockedUntil > new Date()) return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
          const attempts = user.failedLoginAttempts + 1;
          const lock = attempts >= 5 ? new Date(Date.now() + 5 * 60 * 1000) : null;
          await prisma.user.update({
            where: { id: user.id },
            data: { failedLoginAttempts: lock ? 0 : attempts, lockedUntil: lock }
          });
          return null;
        }

        await prisma.user.update({
          where: { id: user.id },
          data: { failedLoginAttempts: 0, lockedUntil: null }
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          verificationStatus: user.verificationStatus,
          mustChangePin: user.mustChangePin
        } as any;
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as any;
        token.id = u.id;
        token.role = u.role;
        token.status = u.status;
        token.verificationStatus = u.verificationStatus;
        token.mustChangePin = u.mustChangePin;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const u = session.user as any;
        u.id = token.id;
        u.role = token.role;
        u.status = token.status;
        u.verificationStatus = token.verificationStatus;
        u.mustChangePin = token.mustChangePin;
      }
      return session;
    }
  }
};
