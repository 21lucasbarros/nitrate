"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { migrateLegacySession } from "./api-client";
import { clearSession, rememberSessionUser } from "./auth-storage";
import { clearAllReviewDrafts } from "./review-draft";
import { useSession } from "./hooks/use-session";
import { logout } from "./services/auth-service";
import { getMe } from "./services/user-service";
import type { UserProfile } from "./types/user";

type AuthState =
  | { status: "loading"; user: null }
  | { status: "anonymous"; user: null }
  | { status: "authenticated"; user: UserProfile };

// união discriminada: checar `status === "authenticated"` já garante `user` não nulo
type AuthContextValue = AuthState & {
  /** recarrega o /users/me (ex.: contadores depois de criar uma review) */
  refreshUser: () => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const [version, setVersion] = useState(0);
  // o usuário carregado fica associado à sessão que o buscou
  const [loaded, setLoaded] = useState<{ session: string; user: UserProfile | null } | null>(null);

  // quem ainda tem o token antigo no localStorage passa para o cookie logo ao abrir o site
  useEffect(() => {
    migrateLegacySession();
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    getMe()
      .then((user) => {
        rememberSessionUser(user.username);
        if (!cancelled) setLoaded({ session, user });
      })
      .catch(() => {
        // sessão recusada: o apiFetch já limpa em caso de 401
        if (!cancelled) setLoaded({ session, user: null });
      });
    return () => {
      cancelled = true;
    };
  }, [session, version]);

  let state: AuthState;
  if (session === undefined) {
    state = { status: "loading", user: null };
  } else if (session === null) {
    state = { status: "anonymous", user: null };
  } else if (loaded?.session === session) {
    state = loaded.user
      ? { status: "authenticated", user: loaded.user }
      : { status: "anonymous", user: null };
  } else {
    state = { status: "loading", user: null };
  }

  const value: AuthContextValue = {
    ...state,
    refreshUser: () => setVersion((v) => v + 1),
    signOut: () => {
      // o backend revoga a sessão e apaga o cookie; se falhar (sem rede), sai do mesmo jeito aqui
      logout().catch(() => {});
      clearAllReviewDrafts();
      clearSession();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
