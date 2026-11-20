"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "@/components/icons";

/**
 * Hoja que sube desde abajo, hecha con <dialog> nativo:
 * atrapa el foco, cierra con Escape y tocando fuera.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = `sheet-${title.replace(/\W+/g, "-").toLowerCase()}`;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <div className="pb-safe">
          <div className="flex flex-col gap-4 px-5 pt-3 pb-7">
            <div className="flex items-center justify-between gap-3">
              <h2 id={titleId} className="text-[21px] font-extrabold tracking-tight">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="icon-btn shrink-0 rounded-full bg-background"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            {children}
          </div>
        </div>
      )}
    </dialog>
  );
}
