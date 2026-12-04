"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowURightDownIcon, CircleNotchIcon } from "@phosphor-icons/react";

import { AuthShell, authButtonClass } from "@/app/components/auth-shell";
import { ResendVerification } from "@/app/components/resend-verification";
import { ApiError } from "@/lib/api-client";
import { clearSession, saveSession } from "@/lib/auth-storage";
import { confirmEmailChange, verifyEmail } from "@/lib/services/auth-service";

const linkClass = "font-medium text-brand-blue hover:text-brand-blue/80 transition-colors";

type Result = { status: "loading" } | { status: "done" } | { status: "invalid"; message: string } | { status: "error" };

// o link só vale uma vez: no dev, o StrictMode roda o efeito duas vezes, e o segundo pedido
// daria "link inválido". O mesmo token (na mesma tentativa) reaproveita o pedido que já saiu
const requests = new Map<string, Promise<void>>();

function confirmOnce(key: string, run: () => Promise<void>): Promise<void> {
  let request = requests.get(key);
  if (!request) {
    request = run();
    requests.set(key, request);
  }
  return request;
}

export default function ConfirmEmailPage() {
  // useSearchParams precisa de Suspense para o build estático do Next
  return (
    <Suspense>
      <ConfirmEmailFromUrl />
    </Suspense>
  );
}

/** /confirmar-email?token=... (cadastro) e /confirmar-email?token=...&troca=1 (troca de e-mail) */
function ConfirmEmailFromUrl() {
  const params = useSearchParams();
  // guardados no estado: a URL perde o token logo abaixo
  const [token] = useState(() => params.get("token"));
  const [change] = useState(() => params.get("troca") === "1");

  // tira o token da barra de endereço e do histórico: ele vale como uma senha temporária
  useEffect(() => {
    if (token) window.history.replaceState(null, "", window.location.pathname);
  }, [token]);

  if (!token) {
    return (
      <AuthShell title="Link incompleto." subtitle="Abra o link exatamente como chegou no e-mail.">
        <p className="text-sm text-brand-slate/80 font-light">
          Se ele não funcionar, <Link href="/sign-in" className={linkClass}>entre</Link> e peça um novo link.
        </p>
      </AuthShell>
    );
  }
  return change ? <ConfirmChange token={token} /> : <ConfirmSignUp token={token} />;
}

/** confirma a conta nova; o backend já devolve a sessão no cookie e a pessoa vai para o questionário de gostos */
function ConfirmSignUp({ token }: { token: string }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const result = useConfirmation(`cadastro:${token}`, attempt, async () => {
    const response = await verifyEmail(token);
    saveSession(response.username);
  });

  useEffect(() => {
    // conta recém-criada: passa pelo questionário de gostos (que dá para pular) antes da home
    if (result.status === "done") router.replace("/comecar");
  }, [result.status, router]);

  if (result.status === "invalid") {
    return (
      <AuthShell title="Link inválido ou expirado." subtitle="Peça um novo link de confirmação para o e-mail da sua conta.">
        <ResendVerification email={null} />
        <p className="mt-8 text-sm text-brand-slate/70 font-light">
          Já confirmou antes? <Link href="/sign-in" className={linkClass}>Entre no diário</Link>.
        </p>
      </AuthShell>
    );
  }
  if (result.status === "error") {
    return <Failure onRetry={() => setAttempt((a) => a + 1)} />;
  }
  return <Confirming />;
}

/** confirma o e-mail novo; o backend encerra todas as sessões, então a pessoa entra de novo */
function ConfirmChange({ token }: { token: string }) {
  const [attempt, setAttempt] = useState(0);
  const result = useConfirmation(`troca:${token}`, attempt, async () => {
    await confirmEmailChange(token);
    clearSession();
  });

  if (result.status === "done") {
    return (
      <AuthShell
        title="E-mail trocado."
        subtitle="Por segurança, encerramos todas as sessões. Entre de novo usando o e-mail novo."
      >
        <Link href="/sign-in" className={authButtonClass}>
          Entrar no diário
          <ArrowURightDownIcon size={18} weight="bold" />
        </Link>
      </AuthShell>
    );
  }
  if (result.status === "invalid") {
    return (
      <AuthShell title="Link inválido ou expirado." subtitle={result.message}>
        <p className="text-sm text-brand-slate/80 font-light">
          Para tentar de novo, peça a troca outra vez nas{" "}
          <Link href="/configuracoes" className={linkClass}>configurações</Link>.
        </p>
      </AuthShell>
    );
  }
  if (result.status === "error") {
    return <Failure onRetry={() => setAttempt((a) => a + 1)} />;
  }
  return <Confirming />;
}

/** manda a confirmação uma vez por token (e de novo a cada `attempt`) e devolve o resultado */
function useConfirmation(key: string, attempt: number, run: () => Promise<void>): Result {
  const [result, setResult] = useState<{ attempt: number; value: Result } | null>(null);

  useEffect(() => {
    let cancelled = false;
    confirmOnce(`${key}:${attempt}`, run)
      .then(() => {
        if (!cancelled) setResult({ attempt, value: { status: "done" } });
      })
      .catch((error) => {
        if (cancelled) return;
        setResult({
          attempt,
          value:
            error instanceof ApiError && error.status === 400
              ? { status: "invalid", message: error.message }
              : { status: "error" },
        });
      });
    return () => {
      cancelled = true;
    };
    // `run` muda a cada render; o pedido depende só do token (na chave) e da tentativa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  return result?.attempt === attempt ? result.value : { status: "loading" };
}

function Confirming() {
  return (
    <AuthShell title="Confirmando seu e-mail." subtitle="Só um instante.">
      <div className="flex justify-center py-6 text-brand-slate/40">
        <CircleNotchIcon size={28} className="animate-spin" />
      </div>
    </AuthShell>
  );
}

function Failure({ onRetry }: { onRetry: () => void }) {
  return (
    <AuthShell title="Não deu para confirmar agora." subtitle="Confira sua conexão e tente de novo.">
      <button type="button" onClick={onRetry} className={authButtonClass}>
        Tentar de novo
      </button>
    </AuthShell>
  );
}
