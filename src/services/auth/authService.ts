import type { Session, User } from "@supabase/supabase-js";

import { OAUTH_REDIRECT_TO } from "@/config/env";
import { supabaseClient } from "@/services/supabase/supabaseClient";

export interface IAuthState {
  user: User | null;
  session: Session | null;
}

export function onAuthStateChange(callback: (state: IAuthState) => void) {
  return supabaseClient.auth.onAuthStateChange((_event, session) => {
    callback({ session, user: session?.user ?? null });
  });
}

export async function getSession(): Promise<IAuthState> {
  const {
    data: { session },
  } = await supabaseClient.auth.getSession();

  return { session, user: session?.user ?? null };
}

export async function signInWithGoogle() {
  const redirectTo = OAUTH_REDIRECT_TO ?? `${window.location.origin}/dashboard`;

  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });

  return { error };
}

export async function signOut() {
  const { error } = await supabaseClient.auth.signOut();
  return { error };
}
