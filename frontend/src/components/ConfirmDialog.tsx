import { useState } from 'react';
import { Button } from './ui/Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Yes/no confirmation for destructive actions; shows the error if the action fails. */
export function ConfirmDialog({ title, message, confirmLabel, cancelLabel = 'Go back', onConfirm, onClose }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-ink-soft">{message}</p>
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-ghost" onClick={onClose}>
          {cancelLabel}
        </button>
        <Button type="button" variant="accent" onClick={confirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
