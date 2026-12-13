import Button from "./Button.jsx";
import Modal from "./Modal.jsx";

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
}) {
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
