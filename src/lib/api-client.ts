import { API_BASE_URL } from "./config";
import { clearSession, finishLegacyMigration, getLegacyToken, getSession, hasLegacyToken } from "./auth-storage";

export class ApiError extends Error {
  status: number;
  /** código do erro quando o backend manda um (ex.: "EMAIL_NOT_VERIFIED" no login) */
  code: string | null;

  constructor(message: string, status: number, code: string | null = null) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// no navegador, a sessão vai no cookie HttpOnly. X-Nitrate-Client faz o backend usar o cookie (e
// não devolver o token no corpo); X-Nitrate-CSRF prova que o pedido saiu de um script deste site:
// um formulário de outro site manda o cookie, mas não consegue mandar um header próprio
const WEB_HEADERS = { "X-Nitrate-Client": "web" };
const CSRF_HEADERS = { "X-Nitrate-CSRF": "1" };

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const browser = isBrowser();
  // uma sessão antiga (token no localStorage) vira cookie antes do primeiro pedido
  if (browser) await migrateLegacySession();
  const method = (options?.method ?? "GET").toUpperCase();
  const hadSession = browser && getSession() !== null;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    // no servidor (rotas de imagem, metadados) não há cookie do visitante: quem precisa repassa o Authorization
    ...(browser && { credentials: "include" as const }),
    headers: {
      // FormData (upload) define o próprio Content-Type, com o boundary do multipart
      ...(!(options?.body instanceof FormData) && { "Content-Type": "application/json" }),
      ...(browser && WEB_HEADERS),
      ...(browser && method !== "GET" && method !== "HEAD" && CSRF_HEADERS),
      ...options?.headers,
    },
  });

  // cookie recusado pelo backend (vencido ou revogado): a sessão não vale mais
  if (response.status === 401 && hadSession) {
    clearSession();
  }

  if (!response.ok) {
    let message = `Erro ${response.status}`;
    let code: string | null = null;
    try {
      const data = await response.json();
      message = data.message ?? message;
      code = typeof data.code === "string" ? data.code : null;
    } catch {
      // resposta sem corpo JSON (401 sem StandardError)
    }
    throw new ApiError(message, response.status, code);
  }

  // DELETE e afins respondem 204 (e o cadastro 202), sem corpo útil
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

let legacyMigration: Promise<void> | null = null;

/**
 * Antes do cookie, o token ficava no localStorage (ao alcance de qualquer script da página).
 * Quem ainda tem um troca por cookie em POST /auth/session, uma vez; com sucesso ou não, o token
 * antigo é apagado para sempre. Sem token antigo, não faz nada.
 */
export function migrateLegacySession(): Promise<void> {
  if (!isBrowser() || (!legacyMigration && !hasLegacyToken())) return Promise.resolve();
  legacyMigration ??= (async () => {
    const token = getLegacyToken(); // null se já venceu: só apaga
    let migrated = false;
    if (token) {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/session`, {
          method: "POST",
          credentials: "include",
          headers: { ...WEB_HEADERS, ...CSRF_HEADERS, Authorization: `Bearer ${token}` },
        });
        migrated = response.ok;
      } catch {
        // sem rede: a pessoa entra de novo
      }
    }
    finishLegacyMigration(migrated);
  })();
  return legacyMigration;
}
