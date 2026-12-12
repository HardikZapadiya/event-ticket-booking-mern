import { useEffect, useRef } from "react";

/** Native <dialog>: focus trapping and Escape to close come for free. */
export default function Modal({ title, onClose, children }) {
  const dialog = useRef(null);

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={title} className="m-auto w-[min(32rem,92vw)] rounded-2xl bg-paper p-6 text-ink shadow-2xl backdrop:bg-ink/60">
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer text-2xl leading-none">×</button>
      </div>
      {children}
    </dialog>
  );
}
