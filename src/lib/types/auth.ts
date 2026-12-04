// Espelha exatamente os DTOs do backend (RegisterRequestDTO, LoginRequestDTO, AuthResponseDTO)
export interface RegisterRequest {
  name: string;
  username: string;
  email: string;
  password: string;
  acceptedTerms: boolean; // idade mínima + Termos e Política de Privacidade
}

export interface LoginRequest {
  login: string; // e-mail ou username
  password: string;
  rememberMe?: boolean; // "Lembrar de mim": token de 30 dias em vez de 24h
}

export interface AuthResponse {
  // no site vem null: a sessão fica no cookie HttpOnly (só o app recebe o token no corpo)
  token: string | null;
  name: string;
  username: string;
  email: string;
}

export interface UsernameAvailability {
  available: boolean;
}

// resposta 202 do cadastro e da troca de e-mail: o link de confirmação foi enviado
export interface PendingConfirmation {
  message: string;
}
