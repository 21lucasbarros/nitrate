"use client";

import { useRef, useState } from "react";
import { motion, useDragControls, type DragControls } from "motion/react";

/**
 * As vagas numeradas de um editor de favoritos (1 a `max`). Cada vaga é fixa: tirar o 3º deixa
 * a vaga 3 vazia, sem puxar o 4º e o 5º para cima; arrastar um sobre o outro troca os dois de lugar.
 * O próximo escolhido na busca entra na vaga marcada (`target`), ou na primeira vazia.
 */
export function useFavoriteSlots<T>(initial: T[], max: number) {
  const [slots, setSlots] = useState<(T | null)[]>(() => Array.from({ length: max }, (_, i) => initial[i] ?? null));
  const [chosen, setChosen] = useState<number | null>(null);

  const firstEmpty = slots.indexOf(null);
  // a vaga marcada só vale enquanto estiver vazia
  const target = chosen !== null && slots[chosen] === null ? chosen : firstEmpty < 0 ? null : firstEmpty;

  return {
    slots,
    target,
    full: firstEmpty < 0,
    /** os escolhidos na ordem das vagas, sem os buracos (o que vai para o backend) */
    picks: slots.filter((s): s is T => s !== null),
    setTarget: setChosen,
    place: (item: T) => {
      if (target === null) return;
      setSlots((current) => current.map((s, i) => (i === target ? item : s)));
      setChosen(null);
    },
    remove: (index: number) => {
      setSlots((current) => current.map((s, i) => (i === index ? null : s)));
      setChosen(index);
    },
    swap: (from: number, to: number) => {
      if (from === to || to < 0 || to >= max) return;
      setSlots((current) => {
        const next = [...current];
        [next[from], next[to]] = [next[to], next[from]];
        return next;
      });
    },
  };
}

/** a vaga embaixo do ponteiro (cada vaga marca o próprio número em data-slot) */
function slotAt(x: number, y: number, self: number): number | null {
  for (const el of document.elementsFromPoint(x, y)) {
    const slot = (el as HTMLElement).closest<HTMLElement>("[data-slot]");
    if (slot && Number(slot.dataset.slot) !== self) return Number(slot.dataset.slot);
  }
  return null;
}

/**
 * Um escolhido que dá para arrastar até outra vaga. Solto em cima de outra vaga, troca de lugar
 * com quem estiver lá (ou ocupa a vaga, se vazia); solto fora, volta para a sua.
 * No teclado: Alt + setas troca com o vizinho, Delete tira da vaga.
 * `handle`: o arrastar começa só pela alça (`controls`), para a lista rolar no celular.
 */
export function DraggableSlot({ index, id, axis = "y", onSwap, onRemove, onHover, handle, className, children }: {
  index: number;
  /** o mesmo id acompanha o item entre as vagas, para animar a troca */
  id: string | number;
  /** a direção das vagas vizinhas no teclado (y: lista, x: fileira) */
  axis?: "x" | "y";
  onSwap: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  /** a vaga embaixo do item enquanto arrasta (null = nenhuma), para quem desenha o destaque */
  onHover: (slot: number | null) => void;
  handle?: (controls: DragControls) => React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const controls = useDragControls();
  const [over, setOver] = useState<number | null>(null);
  // soltar depois de arrastar não conta como clique no que estiver dentro (ex.: o pôster que abre o seletor)
  const dragged = useRef(false);
  const prev = axis === "y" ? "ArrowUp" : "ArrowLeft";
  const next = axis === "y" ? "ArrowDown" : "ArrowRight";

  return (
    <motion.div
      layoutId={`slot-item-${id}`}
      drag
      dragControls={controls}
      dragListener={!handle}
      dragSnapToOrigin
      dragMomentum={false}
      dragElastic={1}
      whileDrag={{ scale: 1.04, zIndex: 20, cursor: "grabbing" }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
      onPointerDownCapture={() => { dragged.current = false; }}
      onDragStart={() => { dragged.current = true; }}
      onClickCapture={(e) => {
        if (!dragged.current) return;
        e.preventDefault();
        e.stopPropagation();
        dragged.current = false;
      }}
      onDrag={(e, info) => {
        const pe = e as PointerEvent;
        const slot = slotAt(pe.clientX ?? info.point.x, pe.clientY ?? info.point.y, index);
        if (slot !== over) {
          setOver(slot);
          onHover(slot);
        }
      }}
      onDragEnd={(e, info) => {
        // de novo no ponto de soltar: o onDrag roda por frame e pode ter ficado uma vaga para trás
        const pe = e as PointerEvent;
        const slot = slotAt(pe.clientX ?? info.point.x, pe.clientY ?? info.point.y, index);
        if (slot !== null) onSwap(index, slot);
        setOver(null);
        onHover(null);
      }}
      tabIndex={0}
      aria-roledescription="item arrastável"
      aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Delete"
      data-slot-item
      onKeyDown={(e) => {
        const to = e.altKey && e.key === prev ? index - 1 : e.altKey && e.key === next ? index + 1 : null;
        if (to !== null) {
          e.preventDefault();
          onSwap(index, to);
          // o item remonta na outra vaga: o foco vai junto
          requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-slot="${to}"] [data-slot-item]`)?.focus());
        } else if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          onRemove(index);
        }
      }}
      className={`relative select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange ${handle ? "" : "touch-none cursor-grab"} ${className ?? ""}`}
    >
      {handle?.(controls)}
      {children}
    </motion.div>
  );
}
