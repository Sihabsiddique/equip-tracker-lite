import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Tables } from '@/integrations/supabase/types';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
  signUpWithInvitation: (email: string, password: string, fullName: string, invitation: Tables<'invitations'>) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      // Generic error message to prevent email enumeration and account reconnaissance
      toast.error('Invalid email or password');
      if (import.meta.env.DEV) {
        console.error('Sign in error:', error.message);
      }
    } else {
      toast.success('Signed in successfully');
      navigate('/');
    }
    
    return { error };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
        },
      },
    });
    
    if (error) {
      // Generic error message to prevent account enumeration
      toast.error('Unable to create account. Please try again or contact support.');
      if (import.meta.env.DEV) {
        console.error('Sign up error:', error.message);
      }
    } else {
      toast.success('Account created successfully');
      navigate('/');
    }
    
    return { error };
  };

  const signUpWithInvitation = async (email: string, password: string, fullName: string, invitation: Tables<'invitations'>) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
        },
      },
    });
    
    if (error) {
      toast.error('Unable to create account. Please try again or contact support.');
      if (import.meta.env.DEV) {
        console.error('Sign up error:', error.message);
      }
      return { error };
    }

    if (!data.user) {
      toast.error('Failed to create account');
      return { error: new Error('No user data returned') };
    }

    // Assign role to the new user
    const { error: roleError } = await supabase
      .from('user_roles')
      .insert({
        user_id: data.user.id,
        role: invitation.role,
      });

    if (roleError) {
      toast.error('Account created but failed to assign role');
      if (import.meta.env.DEV) {
        console.error('Role assignment error:', roleError.message);
      }
      return { error: roleError };
    }

    // Mark invitation as used
    await supabase
      .from('invitations')
      .update({ used: true })
      .eq('id', invitation.id);

    toast.success(`Account created successfully with ${invitation.role} role`);
    navigate('/');
    
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success('Signed out successfully');
    navigate('/auth');
  };

  return (
    <AuthContext.Provider value={{ user, session, signIn, signUp, signUpWithInvitation, signOut, loading }}>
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
