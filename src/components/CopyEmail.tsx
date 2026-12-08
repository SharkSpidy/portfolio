import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy } from "lucide-react";

/** Copies text, with a fallback for browsers or contexts where the Clipboard API is unavailable. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * CopyEmail: clicking copies the address instead of opening a mail app.
 * Shows a check mark on the button and a small toast at the bottom of the screen.
 * Pass a render function as children to lay the button out your own way.
 */
export default function CopyEmail({
  email,
  className = "",
  children,
}: {
  email: string;
  className?: string;
  children?: (state: { copied: boolean }) => ReactNode;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function onClick() {
    const ok = await copyText(email);
    setState(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2400);
  }

  const copied = state === "copied";

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-label={`Copy email address ${email}`}
        title="Click to copy"
        className={className}
      >
        {children ? (
          children({ copied })
        ) : (
          <>
            <span>{email}</span>
            <span className="ml-3 inline-flex align-middle text-accent" aria-hidden>
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </span>
          </>
        )}
      </button>

      {/* Portalled to the body so no transformed ancestor can displace it */}
      {createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[300] flex justify-center px-4" role="status" aria-live="polite">
          <AnimatePresence>
            {state !== "idle" && (
              <motion.div
                key={state}
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className="flex items-center gap-3 rounded-full border border-line bg-surface px-5 py-3 font-mono text-xs text-fg shadow-[0_18px_40px_-16px_rgb(0_0_0/0.6)]"
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-full ${copied ? "bg-accent text-on-accent" : "bg-hot text-on-accent"}`}>
                  {copied ? <Check size={12} strokeWidth={3} /> : "!"}
                </span>
                {copied ? "Email copied to clipboard" : `Couldn't copy, it's ${email}`}
              </motion.div>
            )}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </>
  );
}
