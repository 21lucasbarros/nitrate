"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { CalendarBlankIcon, CaretDownIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { shortDate, todayIso } from "@/utils/format";

// o calendário do "Assistido em" no lugar do <input type="date">, que em cada navegador tem uma cara
// (e no escuro fica cinza e em inglês). Abre num popover: fica na camada de cima, sem ser cortado
// pelo <dialog> do formulário, e o navegador cuida do clique fora e do Esc (que fecha só o calendário)

const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const PANEL_WIDTH = 296;
const GAP = 8;

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const fromIso = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
};
const addDays = (iso: string, days: number) => {
  const date = fromIso(iso);
  date.setDate(date.getDate() + days);
  return toIso(date);
};
/** o mesmo dia `delta` meses depois, sem passar do fim do mês (31 de jan + 1 = 28 de fev) */
const addMonths = (iso: string, delta: number) => {
  const date = fromIso(iso);
  const target = new Date(date.getFullYear(), date.getMonth() + delta, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), last));
  return toIso(target);
};

/** "Hoje", "Ontem" ou "24 de jul. de 2025" */
function triggerLabel(iso: string) {
  const today = todayIso();
  if (iso === today) return "Hoje";
  if (iso === addDays(today, -1)) return "Ontem";
  return shortDate(iso);
}

export function DatePicker({ value, onChange, max, label }: {
  value: string; // yyyy-mm-dd
  onChange: (value: string) => void;
  max?: string; // yyyy-mm-dd: dias depois ficam desabilitados
  label: string; // nome acessível do botão e do calendário
}) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"days" | "months">("days");
  // o dia com o foco do teclado; o mês mostrado é sempre o dele
  const [focused, setFocused] = useState(value);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const view = fromIso(focused);
  const year = view.getFullYear();
  const month = view.getMonth();
  const today = todayIso();
  const after = (iso: string) => max !== undefined && iso > max;

  // abrindo: volta para o mês da data escolhida; o estado acompanha o popover (clique fora e Esc fecham sozinhos)
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const onBeforeToggle = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open") return;
      setFocused(value);
      setMode("days");
    };
    // `toggle` vem depois de aparecer: aí o foco já pode ir para o dia
    const onToggle = (e: Event) => setOpen((e as ToggleEvent).newState === "open");
    panel.addEventListener("beforetoggle", onBeforeToggle);
    panel.addEventListener("toggle", onToggle);
    return () => {
      panel.removeEventListener("beforetoggle", onBeforeToggle);
      panel.removeEventListener("toggle", onToggle);
    };
  }, [value]);

  // embaixo do botão, alinhado à esquerda; sem espaço embaixo, abre em cima. Sem espaço em nenhum
  // dos dois (tela baixa), fica inteiro na tela mesmo cobrindo o botão. Acompanha a rolagem e a altura
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    const place = () => {
      const trigger = triggerRef.current?.getBoundingClientRect();
      if (!trigger) return;
      const height = panel.offsetHeight;
      const spaceBelow = window.innerHeight - trigger.bottom - GAP * 2;
      const spaceAbove = trigger.top - GAP * 2;
      const top = height <= spaceBelow || spaceBelow >= spaceAbove
        ? Math.min(trigger.bottom + GAP, window.innerHeight - height - GAP)
        : trigger.top - GAP - height;
      const left = Math.min(Math.max(GAP, trigger.left), window.innerWidth - PANEL_WIDTH - GAP);
      setPosition({ top: Math.max(GAP, top), left });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(panel);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  // o foco anda junto com as setas
  useEffect(() => {
    if (open && mode === "days") panelRef.current?.querySelector<HTMLElement>(`[data-day="${focused}"]`)?.focus();
  }, [open, mode, focused]);

  const pick = (iso: string) => {
    if (after(iso)) return;
    onChange(iso);
    panelRef.current?.hidePopover();
  };

  const onGridKeyDown = (e: React.KeyboardEvent) => {
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      PageUp: () => addMonths(focused, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focused, e.shiftKey ? 12 : 1),
      Home: () => addDays(focused, -view.getDay()),
      End: () => addDays(focused, 6 - view.getDay()),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    const next = move();
    setFocused(max !== undefined && next > max ? max : next);
  };

  // 6 semanas sempre, para o calendário não mudar de altura entre um mês e outro
  const first = new Date(year, month, 1);
  const days = Array.from({ length: 42 }, (_, i) => toIso(new Date(year, month, 1 - first.getDay() + i)));
  const maxDate = max ? fromIso(max) : null;
  const canGoNext = mode === "days"
    ? !maxDate || new Date(year, month + 1, 1) <= maxDate
    : !maxDate || year < maxDate.getFullYear();

  const shift = (delta: number) => {
    const next = addMonths(focused, mode === "days" ? delta : delta * 12);
    setFocused(max !== undefined && next > max ? max : next);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        popoverTarget={`${id}-calendar`}
        aria-label={`${label}: ${shortDate(value)}`}
        aria-expanded={open}
        className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-sm text-foreground transition-colors ${
          open ? "border-brand-orange/60 bg-brand-orange/10" : "border-brand-slate/20 hover:border-foreground/30"
        } focus:outline-none focus-visible:border-brand-blue focus-visible:ring-1 focus-visible:ring-brand-blue`}
      >
        <CalendarBlankIcon size={16} className={open ? "text-brand-orange" : "text-brand-slate"} />
        <span className="tabular-nums">{triggerLabel(value)}</span>
        <CaretDownIcon size={12} className={`text-brand-slate transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <div
        ref={panelRef}
        id={`${id}-calendar`}
        popover="auto"
        role="dialog"
        aria-label={label}
        style={{ top: position.top, left: position.left, width: PANEL_WIDTH }}
        className="fixed inset-auto m-0 p-3 border-0 rounded-xl bg-surface text-foreground ring-1 ring-foreground/10 shadow-2xl shadow-black/60 origin-top open:animate-[modal-in_150ms_ease-out]"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <button
            type="button"
            onClick={() => setMode((m) => (m === "days" ? "months" : "days"))}
            aria-label={mode === "days" ? "Escolher mês e ano" : "Voltar para os dias"}
            className="inline-flex items-center gap-1.5 h-8 px-2 -ml-1 rounded-md text-sm font-semibold hover:bg-foreground/[0.07] transition-colors"
          >
            {mode === "days" ? MONTH_NAMES[month] : null}
            <span className={mode === "days" ? "font-normal text-brand-slate" : ""}>{year}</span>
            <CaretDownIcon size={11} className={`text-brand-slate transition-transform ${mode === "months" ? "rotate-180" : ""}`} />
          </button>
          <div className="flex items-center">
            <NavButton label={mode === "days" ? "Mês anterior" : "Ano anterior"} onClick={() => shift(-1)}>
              <CaretLeftIcon size={15} weight="bold" />
            </NavButton>
            <NavButton label={mode === "days" ? "Próximo mês" : "Próximo ano"} onClick={() => shift(1)} disabled={!canGoNext}>
              <CaretRightIcon size={15} weight="bold" />
            </NavButton>
          </div>
        </div>

        {mode === "days" ? (
          <>
            <div className="grid grid-cols-7 mb-1" aria-hidden>
              {WEEKDAYS.map((day, i) => (
                <span key={i} className="h-7 flex items-center justify-center text-[11px] font-medium uppercase tracking-wider text-brand-slate/60">
                  {day}
                </span>
              ))}
            </div>
            <div role="grid" onKeyDown={onGridKeyDown} className="grid grid-cols-7 gap-y-0.5">
              {days.map((iso) => {
                const date = fromIso(iso);
                const outside = date.getMonth() !== month;
                const selected = iso === value;
                const disabled = after(iso);
                return (
                  <button
                    key={iso}
                    type="button"
                    data-day={iso}
                    tabIndex={iso === focused ? 0 : -1}
                    disabled={disabled}
                    aria-pressed={selected}
                    aria-label={shortDate(iso)}
                    aria-current={iso === today ? "date" : undefined}
                    onClick={() => pick(iso)}
                    className={`relative h-9 rounded-lg text-sm tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
                      selected
                        ? "bg-brand-orange text-brand-btn-text font-semibold"
                        : disabled
                          ? "text-foreground/15 cursor-not-allowed"
                          : outside
                            ? "text-foreground/30 hover:bg-foreground/[0.07] hover:text-foreground/60"
                            : "text-foreground/85 hover:bg-foreground/[0.07] hover:text-foreground"
                    }`}
                  >
                    {date.getDate()}
                    {/* hoje: um ponto laranja embaixo do número */}
                    {iso === today && !selected && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 size-1 rounded-full bg-brand-orange" />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {MONTHS.map((name, i) => {
              const disabled = maxDate !== null && new Date(year, i, 1) > maxDate;
              const current = i === month;
              return (
                <button
                  key={name}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    const next = addMonths(focused, i - month);
                    setFocused(max !== undefined && next > max ? max : next);
                    setMode("days");
                  }}
                  className={`h-11 rounded-lg text-sm capitalize transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
                    current
                      ? "bg-brand-orange/15 text-brand-orange font-semibold"
                      : disabled
                        ? "text-foreground/15 cursor-not-allowed"
                        : "text-foreground/85 hover:bg-foreground/[0.07]"
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        )}

        {/* atalhos: quase todo registro é de hoje ou de ontem */}
        <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-foreground/10">
          <Shortcut onClick={() => pick(today)} active={value === today}>Hoje</Shortcut>
          <Shortcut onClick={() => pick(addDays(today, -1))} active={value === addDays(today, -1)}>Ontem</Shortcut>
          <span className="ml-auto text-xs text-brand-slate/60 tabular-nums">{shortDate(value)}</span>
        </div>
      </div>
    </>
  );
}

function NavButton({ label, onClick, disabled = false, children }: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="size-8 flex items-center justify-center rounded-md text-brand-slate hover:text-foreground hover:bg-foreground/[0.07] disabled:opacity-30 disabled:pointer-events-none transition-colors"
    >
      {children}
    </button>
  );
}

function Shortcut({ onClick, active, children }: { onClick: () => void; active: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors ${
        active ? "bg-brand-orange/15 text-brand-orange" : "text-brand-slate hover:text-foreground hover:bg-foreground/[0.07]"
      }`}
    >
      {children}
    </button>
  );
}
