import type { ReactNode } from "react";
import Button from "./Button";
import Modal from "./Modal";

interface ConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: ReactNode;
  description?: ReactNode;
  confirmLabel?: ReactNode;
  cancelLabel?: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
  loading?: boolean;
}

export default function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title = "Confirm action",
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false
}: ConfirmationDialogProps) {
  return (
    <Modal
      closeOnBackdrop={!loading}
      closeOnEscape={!loading}
      closable={!loading}
      description={description}
      onClose={onClose}
      open={open}
      title={title}
      footer={(
        <>
          <Button disabled={loading} onClick={onClose} variant="secondary">{cancelLabel}</Button>
          <Button disabled={loading} onClick={onConfirm} variant={variant}>
            {loading ? "Working…" : confirmLabel}
          </Button>
        </>
      )}
    />
  );
}
