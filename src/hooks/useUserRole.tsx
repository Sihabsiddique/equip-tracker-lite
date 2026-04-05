import { getDemoRole } from '@/lib/mockAuth';

export type UserRole = 'admin' | 'verifier' | 'operator' | null;

export function useUserRole() {
  const role = getDemoRole() as UserRole;
  const isAdmin = role === 'admin';
  const isVerifier = role === 'verifier';
  const isOperator = role === 'operator';

  return {
    role,
    loading: false,
    isAdmin,
    isVerifier,
    isOperator,
    canCreateAssets: isAdmin || isOperator,
    canEditAssets: isAdmin || isVerifier,
    canDeleteAssets: isAdmin,
    canManageUsers: isAdmin,
    canViewAuditLogs: isAdmin,
  };
}
