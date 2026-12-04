import { useSyncExternalStore } from "react";
import { getSession, subscribeToSession } from "../auth-storage";

/**
 * Marcador da sessão atual (texto opaco, sem o token), atualizado quando o usuário entra ou sai.
 * `undefined` = ainda não sabemos (render no servidor, onde não existe localStorage).
 */
export function useSession(): string | null | undefined {
  return useSyncExternalStore(subscribeToSession, getSession, () => undefined);
}
