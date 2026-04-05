export type DemoRole = 'admin' | 'verifier' | 'operator';

export interface DemoUser {
  id: string;
  email: string;
  user_metadata: {
    full_name: string;
  };
}

const DEFAULT_ROLE: DemoRole = 'admin';
const DEFAULT_USER: DemoUser = {
  id: 'demo-user',
  email: 'admin@example.com',
  user_metadata: {
    full_name: 'Demo Admin',
  },
};

export function getDemoRole(): DemoRole {
  const fromStorage =
    typeof window !== 'undefined' ? window.localStorage.getItem('inventory_app_role') : null;
  const fromEnv = import.meta.env.VITE_APP_ROLE;
  const role = (fromStorage || fromEnv || DEFAULT_ROLE) as DemoRole;

  return ['admin', 'verifier', 'operator'].includes(role) ? role : DEFAULT_ROLE;
}

export function getDemoUser(): DemoUser {
  return {
    id: import.meta.env.VITE_DEMO_USER_ID || DEFAULT_USER.id,
    email: import.meta.env.VITE_DEMO_USER_EMAIL || DEFAULT_USER.email,
    user_metadata: {
      full_name: import.meta.env.VITE_DEMO_USER_NAME || DEFAULT_USER.user_metadata.full_name,
    },
  };
}

export function getDemoHeaders(): Record<string, string> {
  const user = getDemoUser();
  const role = getDemoRole();

  return {
    'x-user-id': user.id,
    'x-user-email': user.email,
    'x-user-name': user.user_metadata.full_name,
    'x-user-role': role,
  };
}
