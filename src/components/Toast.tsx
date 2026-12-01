import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Zap } from "lucide-react";
import { useUI } from "../store/ui";

const VISIBLE_MS = 2400;

/** Notice pill that drops in under the navbar and fades out on its own. */
export function Toast() {
  const toast = useUI((s) => s.toast);
  const hideToast = useUI((s) => s.hideToast);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(hideToast, VISIBLE_MS);
    return () => window.clearTimeout(id);
  }, [toast, hideToast]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-[55] flex justify-center px-4">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-3 rounded-full border border-border bg-surface py-2 pl-2 pr-5 text-sm font-medium text-text shadow-lg shadow-black/20"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-on-primary">
              <Zap size={16} fill="currentColor" />
            </span>
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
