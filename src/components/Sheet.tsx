"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Optional confirm action in the top-right, like iOS "Done" or "Save". */
  action?: { label: string; onClick: () => void; disabled?: boolean };
  children: ReactNode;
}

/** Bottom sheet built on <dialog>, so focus, Escape and the backdrop behave natively. */
export function Sheet({ open, onClose, title, action, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-label={title}
    >
      <div className="sheet-header">
        <div>
          <button type="button" className="glass-circle sm glass" onClick={onClose} aria-label="Close">
            <X size={18} strokeWidth={2.4} aria-hidden />
          </button>
        </div>
        <div className="sheet-title">{title}</div>
        <div style={{ justifySelf: "end" }}>
          {action && (
            <button type="button" className="capsule sm glass tinted" onClick={action.onClick} disabled={action.disabled}>
              {action.label}
            </button>
          )}
        </div>
      </div>
      <div className="sheet-body">{open && children}</div>
    </dialog>
  );
}
