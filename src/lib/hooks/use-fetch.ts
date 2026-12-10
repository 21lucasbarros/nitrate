import { useCallback, useEffect, useRef, useState } from "react";

interface FetchState<A, T> {
  arg: A;
  version: number;
  data?: T;
  error?: unknown;
}

/**
 * Busca `fetcher(arg)` e refaz a busca quando `arg` muda. Passe `null` para não buscar.
 * `fetcher` deve ser uma função estável (ex.: as dos services), não uma arrow criada no render.
 * `initial`: os dados de `arg` já buscados no servidor; saem no HTML e a primeira busca é pulada.
 */
export function useFetch<A, T>(arg: A | null, fetcher: (arg: A) => Promise<T>, initial?: T | null) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<FetchState<A, T> | null>(() =>
    arg !== null && initial != null ? { arg, version: 0, data: initial } : null,
  );
  const hasInitial = useRef(arg !== null && initial != null);

  useEffect(() => {
    if (arg === null) return;
    // a primeira busca já veio do servidor
    if (hasInitial.current) {
      hasInitial.current = false;
      return;
    }
    let cancelled = false;
    fetcher(arg)
      .then((data) => {
        if (!cancelled) setState({ arg, version, data });
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ arg, version, error });
      });
    return () => {
      cancelled = true;
    };
  }, [arg, fetcher, version]);

  // dados de outro `arg` nunca aparecem; num reload os dados anteriores continuam visíveis
  const current = state !== null && state.arg === arg ? state : null;

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  // atualiza os dados localmente (ex.: depois de um POST que já devolve o recurso); aceita valor ou updater funcional
  const setData = useCallback(
    (data: T | ((prev: T | undefined) => T)) => {
      if (arg === null) return;
      setState((prev) => {
        const previousData = prev !== null && prev.arg === arg ? prev.data : undefined;
        const nextData = typeof data === "function" ? (data as (p: T | undefined) => T)(previousData) : data;
        return { arg, version, data: nextData };
      });
    },
    [arg, version],
  );

  return {
    data: current?.data,
    error: current?.error,
    loading: arg !== null && (current === null || current.version !== version),
    reload,
    setData,
  };
}
