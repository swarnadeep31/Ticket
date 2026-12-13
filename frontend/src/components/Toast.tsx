import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { EASE_OUT } from '../lib/motion';

type Tone = 'success' | 'error';
interface ToastMessage {
  id: number;
  text: string;
  tone: Tone;
}

const ToastContext = createContext<(text: string, tone?: Tone) => void>(() => {});
const VISIBLE_MS = 4000;

/**
 * Notifications that rise in from the bottom with a fade and cross-blur
 * (Transitions.dev toast) and restack smoothly as others leave
 * (shared-layout stacking, as in beUI's toast stack). Click to dismiss.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback(
    (text: string, tone: Tone = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((list) => [...list.slice(-3), { id, text, tone }]);
      setTimeout(() => dismiss(id), VISIBLE_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-[60] flex flex-col items-center gap-2 sm:bottom-4 sm:items-end md:bottom-6">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.button
              key={t.id}
              type="button"
              layout
              onClick={() => dismiss(t.id)}
              initial={{ opacity: 0, y: 16, scale: 0.97, filter: 'blur(2px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: 8, scale: 0.97, filter: 'blur(2px)', transition: { duration: 0.25 } }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              className={`pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl px-4 py-3 text-left text-sm font-semibold shadow-lg ${
                t.tone === 'success' ? 'bg-ink text-paper' : 'bg-coral text-white'
              }`}
            >
              {t.tone === 'success' ? (
                <CircleCheck aria-hidden className="h-4.5 w-4.5 shrink-0 text-mint" />
              ) : (
                <CircleAlert aria-hidden className="h-4.5 w-4.5 shrink-0" />
              )}
              <span>{t.text}</span>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
