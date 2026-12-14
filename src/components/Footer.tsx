import type { ReactNode } from "react";
import { Download, Github, Linkedin, Mail, Phone } from "lucide-react";
import { SITE } from "../config/siteConfig";
import { RESUME_HREF } from "../config/resumeConfig";
import Reveal from "./Reveal";
import SectionLabel from "./SectionLabel";
import WordReveal from "./WordReveal";
import CopyEmail from "./CopyEmail";
import FooterArm from "./FooterArm";

export default function Footer() {
  return (
    <footer id="contact" className="relative overflow-hidden border-t border-line px-6 py-20 sm:px-10 sm:py-24 lg:px-16">
      <div aria-hidden className="absolute -bottom-40 right-0 h-80 w-[36rem] rounded-full bg-accent/10 blur-3xl animate-drift" />
      <FooterArm />
      <div className="relative z-10 mx-auto max-w-4xl">
        <div>
          <SectionLabel as="p">04 / Contact</SectionLabel>
          <h2 className="mt-6 font-display text-4xl font-semibold leading-tight text-fg sm:text-6xl">
            <WordReveal delay={0.15}>Got a project in mind?</WordReveal>
            <br />
            <WordReveal className="text-accent" delay={0.5}>Let's build it.</WordReveal>
          </h2>
        </div>

        <Reveal variant="scale" delay={0.2}>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <CopyEmail
              email={SITE.email}
              className="link-underline break-all text-left font-mono text-base text-fg sm:text-2xl"
            />
            <a href={RESUME_HREF} download className="btn btn-primary">
              <Download size={14} />
              Resume (PDF)
            </a>
          </div>
        </Reveal>

        <div>
          <div className="mt-16 grid grid-cols-1 gap-8 border-t border-line pt-10 sm:grid-cols-3">
            <Reveal variant="swing">
              <CopyEmail email={SITE.email} className="group flex flex-col gap-2 text-left transition-transform duration-500 hover:translate-x-1">
                {({ copied }) => (
                  <>
                    <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest2 text-muted">
                      <Mail size={16} />
                      Email
                      <span className="ml-1 normal-case tracking-normal text-accent">{copied ? "copied!" : "tap to copy"}</span>
                    </span>
                    <span className="break-all font-display text-lg text-fg transition-colors group-hover:text-accent">{SITE.email}</span>
                  </>
                )}
              </CopyEmail>
            </Reveal>
            <ContactItem index={1} icon={<Phone size={16} />} label="Phone" value={SITE.phone} href={`tel:${SITE.phone.replace(/\s/g, "")}`} />
            <Reveal variant="swing" delay={0.24} className="flex flex-col gap-4">
              <span className="font-mono text-[11px] uppercase tracking-widest2 text-muted">Elsewhere</span>
              <a
                href={SITE.github.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-muted transition-[color,transform] duration-500 hover:translate-x-1 hover:text-accent"
              >
                <Github size={18} aria-hidden />
                <span className="font-mono text-sm">{SITE.github.handle}</span>
              </a>
              <a
                href={SITE.linkedin.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-muted transition-[color,transform] duration-500 hover:translate-x-1 hover:text-accent"
              >
                <Linkedin size={18} aria-hidden />
                <span className="font-mono text-sm">{SITE.linkedin.handle}</span>
              </a>
            </Reveal>
          </div>
        </div>

        <p className="mt-16 font-mono text-[11px] text-muted">
          © {new Date().getFullYear()} {SITE.name}. Built with ❤️
        </p>
      </div>
    </footer>
  );
}

function ContactItem({ index, icon, label, value, href }: { index: number; icon: ReactNode; label: string; value: string; href: string }) {
  return (
    <Reveal variant="swing" delay={index * 0.12}>
    <a href={href} className="group flex flex-col gap-2 transition-transform duration-500 hover:translate-x-1">
      <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest2 text-muted">
        {icon}
        {label}
      </span>
      <span className="break-words font-display text-lg text-fg transition-colors group-hover:text-accent">{value}</span>
    </a>
    </Reveal>
  );
}
