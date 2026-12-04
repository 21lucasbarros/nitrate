"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/lib/hooks/use-session";

export default function PrivateLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useSession();

  useEffect(() => {
    if (session === null) {
      router.replace(`/sign-in?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [session, pathname, router]);

  // não renderiza nada até confirmar que há sessão, evitando "piscar" conteúdo privado
  if (!session) return null;

  return <>{children}</>;
}
