"use client";

import { useEffect } from "react";

// registra o public/sw.js (a tela de sem conexão); no dev fica de fora, para não atrapalhar o hot reload
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
