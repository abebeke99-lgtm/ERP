import { useEffect, useId, useRef, type ReactNode, type SyntheticEvent } from "react";
import Icon from "../Icon";

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  closable?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  className?: string;
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  closable = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  className = ""
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    if (closeOnEscape) onClose?.();
  }

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (closeOnBackdrop && event.target === event.currentTarget) onClose?.();
  }

  return (
    <dialog
      aria-describedby={description ? descriptionId : undefined}
      aria-labelledby={titleId}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-800 shadow-2xl [&::backdrop]:bg-slate-950/50 [&::backdrop]:backdrop-blur-sm ${className}`.trim()}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      ref={dialogRef}
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900" id={titleId}>{title}</h2>
          {description && <p className="mt-1 text-sm leading-6 text-slate-600" id={descriptionId}>{description}</p>}
        </div>
        {closable && (
          <button
            aria-label="Close dialog"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            onClick={() => onClose?.()}
            type="button"
          >
            <Icon className="h-4 w-4" name="close" />
          </button>
        )}
      </div>
      {children && <div className="px-5 py-5 sm:px-6">{children}</div>}
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4 sm:px-6">{footer}</div>}
    </dialog>
  );
}
