import { apiFetch } from "../api-client";
import type {
  AuthResponse,
  LoginRequest,
  PendingConfirmation,
  RegisterRequest,
  UsernameAvailability,
} from "../types/auth";

export function login(data: LoginRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/** não entra na conta: o backend responde 202 e manda o link de confirmação para o e-mail */
export function register(data: RegisterRequest): Promise<PendingConfirmation> {
  return apiFetch<PendingConfirmation>("/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/** o backend responde 204 com ou sem conta pendente para o e-mail */
export function resendVerification(email: string): Promise<void> {
  return apiFetch<void>("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

/** confirma o e-mail do cadastro (link do e-mail); o backend já devolve a sessão no cookie */
export function verifyEmail(token: string): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

/** confirma a troca de e-mail (link enviado ao endereço novo); todas as sessões caem */
export function confirmEmailChange(token: string): Promise<void> {
  return apiFetch<void>("/auth/confirm-email-change", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

/** guarda no cookie uma sessão recebida no corpo (ex.: o token novo da troca de senha) */
export function adoptSession(token: string): Promise<void> {
  return apiFetch<void>("/auth/session", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}

/**
 * Encerra a sessão no backend, que também apaga o cookie (sem isso, um token copiado continuaria
 * valendo até vencer). keepalive: o pedido termina mesmo se a página navegar logo em seguida.
 */
export function logout(): Promise<void> {
  return apiFetch<void>("/auth/logout", { method: "POST", keepalive: true });
}

/** o backend responde 204 com ou sem conta para o e-mail */
export function requestPasswordReset(email: string): Promise<void> {
  return apiFetch<void>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(token: string, password: string): Promise<void> {
  return apiFetch<void>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

export function checkUsernameAvailability(
  username: string
): Promise<UsernameAvailability> {
  return apiFetch<UsernameAvailability>(
    `/auth/check-username?username=${encodeURIComponent(username)}`
  );
}
