import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/server/auth/options';
import { apiError } from '@/server/api/errors';
import type { Role, UserDTO } from '@/src/lib/types';

export async function getSessionUser(): Promise<UserDTO | null> {
  const session = await getServerSession(authOptions);
  const user = session?.user;
  if (!user?.email) return null;
  return {
    id: String((user as { id?: string }).id ?? user.email),
    name: String(user.name ?? user.email),
    email: String(user.email),
    role: (user as { role?: Role }).role ?? 'CUSTOMER',
    status: (user as { status?: UserDTO['status'] }).status ?? 'ACTIVE',
    verificationStatus: (user as { verificationStatus?: UserDTO['verificationStatus'] }).verificationStatus ?? 'VERIFIED',
    mustChangePin: Boolean((user as { mustChangePin?: boolean }).mustChangePin)
  };
}

export async function requireUser(): Promise<UserDTO> {
  const user = await getSessionUser();
  if (!user) throw apiError(401, 'UNAUTHENTICATED', 'Please sign in.');
  if (user.status === 'BLOCKED') throw apiError(403, 'ACCOUNT_BLOCKED', 'Your account is blocked.');
  return user;
}

export async function requireRole(...roles: Role[]): Promise<UserDTO> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw apiError(403, 'FORBIDDEN', 'You do not have access.');
  return user;
}

export async function requireOwnership(userId: string, caller: UserDTO) {
  if (caller.role === 'CUSTOMER' && caller.id !== userId) {
    throw apiError(403, 'FORBIDDEN', 'You can only access your own information.');
  }
}
