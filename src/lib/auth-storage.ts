// A sessão do site fica no cookie HttpOnly nitrate_session, que o JavaScript não lê (um XSS não
// consegue levar o token). Para saber se há alguém logado sem perguntar à API, guardamos aqui só
// um marcador sem nada secreto: o username e até quando a sessão vale. Ele é gravado no login,
// apagado no logout e em qualquer 401 (cookie vencido ou revogado).
const SESSION_KEY = "nitrate:session";
// onde o token ficava antes do cookie; só é lido para migrar a sessão (ver migrateLegacySession no api-client)
const LEGACY_TOKEN_KEY = "nitrate_token";
const AUTH_CHANGE_EVENT = "nitrate:auth-change";

// iguais à validade do JWT no backend: 24h, ou 30 dias com "Lembrar de mim"
const SESSION_MS = 24 * 60 * 60 * 1000;
const REMEMBER_MS = 30 * SESSION_MS;

interface SessionMarker {
  username: string | null; // null logo depois da migração do token antigo (o JWT só tem o id)
  exp: number; // epoch ms
}

export function saveSession(username: string, rememberMe = false): void {
  writeMarker({ username, exp: Date.now() + (rememberMe ? REMEMBER_MS : SESSION_MS) });
}

/**
 * Identifica a sessão atual (texto opaco: o vencimento, que muda a cada login) ou null sem sessão.
 * Não inclui o username, que pode ser completado depois sem que a sessão "mude".
 * Enquanto o token antigo não é migrado, a sessão sai dele, para a página não piscar deslogada.
 */
export function getSession(): string | null {
  if (typeof window === "undefined") return null; // evita erro em SSR
  const raw = localStorage.getItem(SESSION_KEY);
  const marker = raw ? parseMarker(raw) : legacyMarker();
  return marker && marker.exp > Date.now() ? String(marker.exp) : null;
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

/** depois do /users/me: guarda o username no marcador (sem avisar, a sessão é a mesma) */
export function rememberSessionUser(username: string): void {
  const raw = localStorage.getItem(SESSION_KEY);
  const marker = raw ? parseMarker(raw) : null;
  if (marker && marker.username !== username) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...marker, username }));
  }
}

/**
 * Avisa quando a sessão muda, nesta aba (save/clear) ou em outra (evento storage).
 * Formato compatível com useSyncExternalStore.
 */
export function subscribeToSession(callback: () => void): () => void {
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** o token que ficava no localStorage antes do cookie, se ainda estiver lá e válido */
export function getLegacyToken(): string | null {
  const token = localStorage.getItem(LEGACY_TOKEN_KEY);
  return token && legacyExp(token) !== null ? token : null;
}

/**
 * Fim da migração: o token antigo sai do localStorage para sempre. Com `migrated`, o marcador
 * passa a valer no lugar dele (com o mesmo vencimento, então quem observa a sessão não vê troca).
 */
export function finishLegacyMigration(migrated: boolean): void {
  const legacy = legacyMarker();
  if (migrated && legacy && !localStorage.getItem(SESSION_KEY)) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(legacy));
  }
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function hasLegacyToken(): boolean {
  return typeof window !== "undefined" && localStorage.getItem(LEGACY_TOKEN_KEY) !== null;
}

function writeMarker(marker: SessionMarker): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(marker));
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

function parseMarker(raw: string): SessionMarker | null {
  try {
    const marker = JSON.parse(raw) as Partial<SessionMarker>;
    return typeof marker.exp === "number" ? { username: marker.username ?? null, exp: marker.exp } : null;
  } catch {
    return null;
  }
}

function legacyMarker(): SessionMarker | null {
  const token = localStorage.getItem(LEGACY_TOKEN_KEY);
  const exp = token ? legacyExp(token) : null;
  return exp === null ? null : { username: null, exp };
}

// o `exp` do JWT antigo (sem validar a assinatura: só decide se vale tentar a migração)
function legacyExp(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { exp } = JSON.parse(json) as { exp?: number };
    return typeof exp === "number" && exp * 1000 > Date.now() ? exp * 1000 : null;
  } catch {
    return null; // token malformado
  }
}
