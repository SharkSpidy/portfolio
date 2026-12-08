import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Download, Menu, X } from "lucide-react";
import { SITE } from "../config/siteConfig";
import CopyEmail from "./CopyEmail";
import { RESUME_HREF } from "../config/resumeConfig";
import ThemeToggle from "./ThemeToggle";
import Hang from "./Hang";
import type { Theme } from "../hooks/useTheme";

const NAV_LINKS = [
  { label: "About", href: "#about" },
  { label: "Experience", href: "#experience" },
  { label: "Work", href: "#work" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock page scroll and close on Escape while the mobile menu is open
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const onResize = () => window.innerWidth >= 768 && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || menuOpen ? "border-b border-line bg-bg/85 backdrop-blur-md" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 sm:px-10 lg:px-16">
        <Hang index={0}>
          <a href="#" className="block font-display text-lg font-semibold tracking-tight text-fg">
            JS<span className="text-accent">.</span>
          </a>
        </Hang>

        <div className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link, i) => (
            <Hang key={link.href} index={i + 1}>
              <a
                href={link.href}
                className="link-underline font-mono text-xs uppercase tracking-widest2 text-muted transition-colors hover:text-fg"
              >
                {link.label}
              </a>
            </Hang>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Hang index={NAV_LINKS.length + 1} className="hidden sm:block">
            <a href={RESUME_HREF} download className="btn btn-ghost !py-2.5">
              <Download size={14} />
              Resume
            </a>
          </Hang>
          <Hang index={NAV_LINKS.length + 2}>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </Hang>
          <Hang index={NAV_LINKS.length + 3} className="md:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              className="flex h-11 w-11 items-center justify-center rounded-md border border-line text-muted transition-colors hover:border-accent hover:text-accent"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </Hang>
        </div>
      </nav>
      <motion.div
        aria-hidden
        style={{ scaleX: progress }}
        className="h-0.5 origin-left bg-accent"
      />

    </header>

      {createPortal(
        <>
      {/* Phone menu: a full-screen sheet of large links */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="menu"
            className="fixed inset-x-0 bottom-0 top-[3.9rem] z-[45] overflow-y-auto bg-bg/95 px-6 pb-10 pt-8 backdrop-blur-xl md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <ul className="flex flex-col">
              {NAV_LINKS.map((link, i) => (
                <motion.li
                  key={link.href}
                  className="border-b border-line"
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.08 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                >
                  <a
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-baseline gap-4 py-5 font-display text-4xl font-semibold text-fg active:text-accent"
                  >
                    <span className="font-mono text-xs text-accent">{String(i + 1).padStart(2, "0")}</span>
                    {link.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <motion.div
              className="mt-8 flex flex-col gap-4"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <a href={RESUME_HREF} download className="btn btn-primary justify-center">
                <Download size={14} />
                Download resume
              </a>
              <CopyEmail
                email={SITE.email}
                className="break-all rounded-md border border-line px-4 py-3 text-left font-mono text-xs text-muted"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
        </>,
        document.body
      )}
    </>
  );
}
