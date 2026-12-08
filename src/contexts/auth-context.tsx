
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import type { ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/auth';

interface AuthContextData {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  profileError: string | null;

  signIn: (
    email: string,
    password: string
  ) => Promise<void>;

  signUp: (
    fullName: string,
    email: string,
    phone: string,
    password: string
  ) => Promise<boolean>;

  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData | undefined>(
  undefined
);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let requestId = 0;

    async function loadSession(
      currentSession: Session | null
    ) {
      const currentRequest = ++requestId;

      if (!active) return;

      setLoading(true);
      setSession(currentSession);
      setProfile(null);
      setProfileError(null);

      try {
        if (!currentSession) return;

        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentSession.user.id)
          .single();

        if (!active || currentRequest !== requestId) return;

        if (error) throw error;

        setProfile(data as Profile);
      } catch (error) {
        if (active && currentRequest === requestId) {
          setProfileError(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar o perfil.'
          );
        }
      } finally {
        if (active && currentRequest === requestId) {
          setLoading(false);
        }
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        setTimeout(() => {
          if (active) {
            void loadSession(currentSession);
          }
        }, 0);
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn(
    email: string,
    password: string
  ) {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) throw error;
  }

  async function signUp(
    fullName: string,
    email: string,
    phone: string,
    password: string
  ) {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
        },
      },
    });

    if (error) throw error;

    return Boolean(data.session);
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        profileError,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth deve ser utilizado dentro de AuthProvider.'
    );
  }

  return context;
}