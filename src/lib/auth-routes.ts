import type { UserRole } from '@/types/auth';

export function getDashboardRoute(role: UserRole) {
  switch (role) {
    case 'admin':
      return '/admin' as const;

    case 'professional':
      return '/profissional' as const;

    case 'client':
      return '/cliente' as const;
  }
}