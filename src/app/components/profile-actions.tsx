"use client";

import { useRef, useState } from "react";
import { DotsThreeIcon, FlagIcon, ProhibitIcon, WarningIcon } from "@phosphor-icons/react";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { blockUser, unblockUser } from "@/lib/services/user-service";
import { ReportDialog } from "./report-dialog";
import { DropdownPanel, useDismiss } from "./ui/dropdown";
import { Modal } from "./ui/modal";

const item =
  "w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left text-sm text-foreground/85 hover:bg-foreground/[0.05] hover:text-foreground outline-none focus-visible:bg-foreground/[0.07] transition-colors";

/** o menu "…" no perfil de outra pessoa: denunciar e bloquear (ou desbloquear) */
export function ProfileActions({ username, name, blocked, onBlockedChange }: {
  username: string;
  name: string;
  blocked: boolean;
  /** depois que o servidor confirmou */
  onBlockedChange: (blocked: boolean) => void;
}) {
  const { status } = useAuth();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Mais opções"
        title="Mais opções"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center justify-center size-9 rounded-md bg-surface-strong/80 backdrop-blur ring-1 ring-foreground/10 text-foreground/85 hover:text-foreground hover:bg-foreground/15 transition-colors"
      >
        <DotsThreeIcon size={20} weight="bold" />
      </button>
      {open && (
        <DropdownPanel title="" className="right-0 w-56">
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              setReporting(true);
            }}
          >
            <FlagIcon size={16} className="text-brand-slate" /> Denunciar perfil
          </button>
          {status === "authenticated" && (
            <button
              type="button"
              role="menuitem"
              className={`${item} hover:text-brand-crimson!`}
              onClick={() => {
                setOpen(false);
                setConfirmBlock(true);
              }}
            >
              <ProhibitIcon size={16} className="text-brand-slate" /> {blocked ? `Desbloquear @${username}` : `Bloquear @${username}`}
            </button>
          )}
        </DropdownPanel>
      )}

      <ReportDialog subject={{ type: "USER", username }} open={reporting} onClose={() => setReporting(false)} />
      <BlockConfirm
        open={confirmBlock}
        onClose={() => setConfirmBlock(false)}
        username={username}
        name={name}
        blocked={blocked}
        onDone={onBlockedChange}
      />
    </div>
  );
}

function BlockConfirm({ open, onClose, username, name, blocked, onDone }: {
  open: boolean;
  onClose: () => void;
  username: string;
  name: string;
  blocked: boolean;
  onDone: (blocked: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstName = name.split(" ")[0];

  const close = () => {
    setError(null);
    onClose();
  };

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      if (blocked) await unblockUser(username);
      else await blockUser(username);
      onDone(!blocked);
      close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível agora. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} label={blocked ? "Desbloquear perfil" : "Bloquear perfil"} size="narrow">
      <div className="flex flex-col gap-5">
        <div className="pr-10">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ProhibitIcon size={20} className={blocked ? "text-brand-slate" : "text-brand-crimson"} />
            {blocked ? `Desbloquear @${username}?` : `Bloquear @${username}?`}
          </h2>
          <p className="mt-2 text-sm text-brand-slate leading-relaxed">
            {blocked
              ? `${firstName} volta a poder seguir você, curtir e comentar o que você publica, e as reviews e listas de ${firstName} voltam a aparecer para você.`
              : `Vocês deixam de se seguir, ${firstName} não consegue seguir você, curtir nem comentar o que você publica, e as reviews, listas e comentários de ${firstName} somem para você. ${firstName} não é avisado(a).`}
          </p>
        </div>
        {error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-brand-crimson">
            <WarningIcon size={16} /> {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} className="px-4 py-2 rounded-md text-sm text-brand-slate hover:text-foreground">
            Cancelar
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            className={`px-4 py-2 rounded-md text-sm font-semibold disabled:opacity-40 transition-colors ${
              blocked ? "bg-brand-btn text-brand-btn-text hover:bg-brand-btn/90" : "bg-brand-crimson text-background hover:bg-brand-crimson/90"
            }`}
          >
            {busy ? "Aguarde…" : blocked ? "Desbloquear" : "Bloquear"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/** no lugar das abas do perfil bloqueado: o aviso, desbloquear e ver mesmo assim */
export function BlockedNotice({ username, onReveal, onUnblock }: {
  username: string;
  onReveal: () => void;
  onUnblock: () => void;
}) {
  return (
    <section className="py-16 flex flex-col items-center text-center border-t border-foreground/10">
      <ProhibitIcon size={32} className="text-brand-slate/60" />
      <h2 className="mt-4 text-lg font-semibold">Você bloqueou @{username}</h2>
      <p className="mt-2 max-w-sm text-sm text-brand-slate leading-relaxed">
        As reviews, listas e comentários deste perfil não aparecem para você no Nitrate.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={onReveal}
          className="px-4 py-2 rounded-md border border-foreground/15 text-sm hover:bg-surface transition-colors"
        >
          Ver o perfil mesmo assim
        </button>
        <button
          type="button"
          onClick={onUnblock}
          className="px-4 py-2 rounded-md bg-surface-strong text-sm font-medium hover:bg-foreground/15 transition-colors"
        >
          Desbloquear
        </button>
      </div>
    </section>
  );
}
