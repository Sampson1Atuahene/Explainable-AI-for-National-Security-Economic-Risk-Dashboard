import React from 'react';
import { Info, X } from 'lucide-react';

export function FigureDialog({ title, children, onClose }) {
  const closeButton = React.useRef(null);

  React.useEffect(() => {
    closeButton.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="figure-dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section aria-labelledby="figure-dialog-title" aria-modal="true" className="figure-dialog" role="dialog">
        <div className="figure-dialog-heading">
          <h2 id="figure-dialog-title">{title}</h2>
          <button aria-label="Close explanation" className="figure-dialog-close" onClick={onClose} ref={closeButton} type="button">
            <X size={17} />
          </button>
        </div>
        <div className="figure-dialog-content">{children}</div>
      </section>
    </div>
  );
}

export function FigureExplanation({ title, children, label = 'Explain this figure' }) {
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        aria-haspopup="dialog"
        aria-label={label}
        className="figure-explanation-trigger"
        onClick={() => setOpen(true)}
        type="button"
      >
        <Info size={14} />
      </button>
      {open && <FigureDialog title={title} onClose={close}>{children}</FigureDialog>}
    </>
  );
}
