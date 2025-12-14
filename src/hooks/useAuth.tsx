import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";

import { authService, userService } from "@/services";

interface IAuthContext {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<IAuthContext | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const {
      data: { subscription },
    } = authService.onAuthStateChange((state) => {
      if (!isMounted) return;
      setSession(state.session);
      setUser(state.user);
      setLoading(false);
    });

    authService
      .getSession()
      .then((state) => {
        if (!isMounted) return;
        setSession(state.session);
        setUser(state.user);
        setLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setLoading(false);
      });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    userService
      .syncProfileFromAuth(user)
      .catch((err) => {
        if (!active) return;
        console.error("Failed to sync user profile", err);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const signInWithGoogle = useCallback(() => authService.signInWithGoogle(), []);
  const signOut = useCallback(() => authService.signOut(), []);

  const value = useMemo<IAuthContext>(
    () => ({ user, session, loading, signInWithGoogle, signOut }),
    [loading, session, signInWithGoogle, signOut, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
