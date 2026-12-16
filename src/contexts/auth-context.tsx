import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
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
  refreshProfile: () => Promise<void>;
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

  const active = useRef(false);
  const requestId = useRef(0);
  const sessionRef = useRef<Session | null>(null);
  const invalidateRequests = useCallback(() => {
    requestId.current += 1;
  }, []);

  const loadSession = useCallback(
    async (currentSession: Session | null) => {
      if (!active.current) return;

      const currentRequest = ++requestId.current;

      sessionRef.current = currentSession;

      setLoading(true);
      setSession(currentSession);
      setProfile(null);
      setProfileError(null);

      try {
        if (!currentSession) return;

        const { data, error } = await supabase
          .from('profiles')
          .select(
            'id, full_name, phone, avatar_url, role, created_at, updated_at'
          )
          .eq('id', currentSession.user.id)
          .single();

        if (
          !active.current ||
          currentRequest !== requestId.current
        ) return;

        if (error) throw error;

        setProfile(data as Profile);
      } catch {
        if (
          active.current &&
          currentRequest === requestId.current
        ) {
          setProfileError(
            'Não foi possível carregar seu perfil.'
          );
        }
      } finally {
        if (
          active.current &&
          currentRequest === requestId.current
        ) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
  active.current = true;

  const timers = new Set<ReturnType<typeof setTimeout>>();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(
    (event, currentSession) => {
      const timer = setTimeout(() => {
        timers.delete(timer);

        if (!active.current) return;

        const sameUser =
          currentSession &&
          sessionRef.current?.user.id ===
            currentSession.user.id;

        if (
          event === 'TOKEN_REFRESHED' &&
          sameUser
        ) {
          sessionRef.current = currentSession;
          setSession(currentSession);
          return;
        }

        void loadSession(currentSession);
      }, 0);

      timers.add(timer);
    }
  );

  return () => {
    active.current = false;

    invalidateRequests();

    timers.forEach((timer) => clearTimeout(timer));
    timers.clear();

    subscription.unsubscribe();
  };
  }, [loadSession, invalidateRequests]);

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

    await loadSession(null);
  }

  async function refreshProfile() {
    await loadSession(sessionRef.current);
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
        refreshProfile,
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