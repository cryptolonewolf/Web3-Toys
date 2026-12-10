import { useEffect } from 'react';
import { X } from 'lucide-react';

// A popup box. side="right" makes it a drawer that slides in from the right.
export default function Modal({ open, onClose, title, children, side }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  const drawer = side === 'right';
  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-ink/40" aria-label="Close" onClick={onClose} />
      <div className={drawer
        ? 'relative ml-auto h-full w-full max-w-[420px] bg-cream border-l-3 border-ink overflow-y-auto animate-slidein'
        : 'relative m-auto w-[calc(100%-32px)] max-w-md toy-box bg-cream p-5 animate-pop'}>
        <button onClick={onClose} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border-3 border-ink bg-paper shadow-small" aria-label="Close">
          <X size={18} strokeWidth={3} />
        </button>
        {children}
      </div>
    </div>
  );
}
