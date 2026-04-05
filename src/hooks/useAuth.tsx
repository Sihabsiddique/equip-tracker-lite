import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getDemoUser, type DemoUser } from '@/lib/mockAuth';

interface AuthContextType {
  user: DemoUser | null;
  session: null;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signUpWithInvitation: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    setUser(getDemoUser());
    setLoading(false);
  }, []);

  const signIn = async () => {
    toast.info('Authentication is disabled for this deployment profile');
    navigate('/');
    return { error: null };
  };

  const signUp = async () => {
    const error = new Error('Authentication migration is out of scope for this deployment');
    toast.error(error.message);
    return { error };
  };

  const signUpWithInvitation = async () => {
    const error = new Error('Invitation signup is disabled until auth migration is implemented');
    toast.error(error.message);
    return { error };
  };

  const signOut = async () => {
    toast.info('Authentication is disabled in this deployment profile');
    navigate('/');
  };

  return (
    <AuthContext.Provider value={{ user, session: null, signIn, signUp, signUpWithInvitation, signOut, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
