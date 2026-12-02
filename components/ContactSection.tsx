"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Send, Linkedin, Github, Check, Copy, Phone, PhoneCall, QrCode, X, ExternalLink } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { SITE_EMAIL, SITE_URL } from "@/lib/config";

interface ActiveQr {
  name: string;
  label: string;
  href: string;
  qrSrc: string;
}

export default function ContactSection() {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [isBurning, setIsBurning] = useState(false);
  const [activeQr, setActiveQr] = useState<ActiveQr | null>(null);
  const email = SITE_EMAIL;

  React.useEffect(() => {
    const handleToggle = (e: Event) => {
      const ce = e as CustomEvent;
      setIsBurning(ce.detail !== undefined ? ce.detail : !isBurning);
    };
    window.addEventListener("toggle-burning-state", handleToggle);
    return () => window.removeEventListener("toggle-burning-state", handleToggle);
  }, [isBurning]);


  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  React.useEffect(() => {
    if (!activeQr) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveQr(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeQr]);

  const socials = [
    {
      name: "WhatsApp",
      href: "https://wa.me/37433877067",
      icon: <Phone className="h-5 w-5" />,
      username: "+374 33 877 067",
      qrSrc: "/qr/whatsapp.png",
    },
    {
      name: "Telegram",
      href: "https://t.me/parsanid",
      icon: <Send className="h-5 w-5" />,
      username: "@parsanid",
      qrSrc: "/qr/telegram.png",
    },
    {
      name: "LinkedIn",
      href: "https://www.linkedin.com/in/parsany/",
      icon: <Linkedin className="h-5 w-5" />,
      username: "parsany",
      qrSrc: "/qr/linkedin.png",
    },
    {
      name: "GitHub",
      href: "https://github.com/parsany",
      icon: <Github className="h-5 w-5" />,
      username: "parsany",
      qrSrc: "/qr/github.png",
    },
  ];

  return (
    <section className="pt-8 md:pt-12 pb-12 md:pb-20 w-full" id="contact">
      <div className="w-full mb-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-theme-text mb-2">{t.contact.sectionTitle}</h2>
            <p className="text-theme-muted text-sm md:text-base">
              {t.contact.sectionSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={() =>
                setActiveQr({
                  name: "Website",
                  label: SITE_URL.replace(/^https?:\/\//, ""),
                  href: SITE_URL,
                  qrSrc: "/qr/website.png",
                })
              }
              className="order-last sm:order-first inline-flex items-center justify-center p-2 rounded-lg bg-theme-btnExploreBg hover:bg-theme-border border border-theme-border text-theme-text transition-all shadow-sm cursor-pointer"
              aria-label="Show website QR code"
              title="Share website QR code"
            >
              <QrCode className="h-3.5 w-3.5 text-theme-accent" />
            </button>
            <a
              href="tel:+37433877067"
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-theme-btnExploreBg hover:bg-theme-border border border-theme-border text-theme-text font-semibold text-xs transition-all shadow-sm"
            >
              <PhoneCall className="h-3.5 w-3.5 text-theme-accent" />
              <span>{t.contact.callMe}</span>
            </a>
            <Link
              href="/contact"
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-theme-accent hover:bg-theme-accentHover text-white dark:text-slate-950 font-semibold text-xs transition-all shadow-sm"
            >
              <span>{t.contact.sendMessage}</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <article
            className="sm:col-span-2 flex items-center justify-between p-4 rounded-lg bg-theme-btnExploreBg border border-theme-border focus-within:ring-2 focus-within:ring-theme-accent/50"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded bg-theme-bg border border-theme-border text-theme-secondary">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-mono text-theme-muted uppercase">{t.contact.directEmail}</p>
                <a
                  href={`mailto:${email}`}
                  className="text-sm font-mono text-theme-text hover:text-theme-accent transition-colors focus:outline-none"
                >
                  {email}
                </a>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="p-2 rounded hover:bg-theme-bg text-theme-muted hover:text-theme-text transition-colors focus:ring-1 focus:ring-theme-accent focus:outline-none cursor-pointer"
                aria-label="Copy email address"
                title="Copy email address"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-theme-accent" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveQr({
                    name: t.contact.directEmail,
                    label: email,
                    href: `mailto:${email}`,
                    qrSrc: "/qr/email.png",
                  })
                }
                className="p-2 rounded hover:bg-theme-bg text-theme-muted hover:text-theme-accent transition-colors focus:ring-1 focus:ring-theme-accent focus:outline-none cursor-pointer"
                aria-label="Show email QR code"
                title="Show QR code"
              >
                <QrCode className="h-4 w-4" />
              </button>
            </div>
          </article>

          {socials.map((social) => (
            <div
              key={social.name}
              className="group flex items-center justify-between gap-2 p-4 rounded-lg bg-theme-btnExploreBg border border-theme-border hover:border-theme-accent/60 transition-all focus-within:ring-2 focus-within:ring-theme-accent/50"
            >
              <a
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 min-w-0 flex-1 focus:outline-none"
              >
                <div className="p-2 rounded bg-theme-bg border border-theme-border text-theme-secondary shrink-0">
                  {social.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-mono text-theme-muted uppercase">{social.name}</p>
                  <span className="text-sm font-mono text-theme-text group-hover:text-theme-accent truncate block">
                    {social.username}
                  </span>
                </div>
              </a>

              <button
                type="button"
                onClick={() =>
                  setActiveQr({
                    name: social.name,
                    label: social.username,
                    href: social.href,
                    qrSrc: social.qrSrc,
                  })
                }
                className="p-2 rounded hover:bg-theme-bg text-theme-muted hover:text-theme-accent transition-colors focus:ring-1 focus:ring-theme-accent focus:outline-none shrink-0 cursor-pointer"
                aria-label={`Show ${social.name} QR code`}
                title={`Show ${social.name} QR code`}
              >
                <QrCode className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="text-xs font-mono text-theme-muted flex flex-col sm:flex-row items-center justify-between border-t border-theme-border pt-6 gap-4">
        <p>© {new Date().getFullYear()} Parsa. {t.common.allRightsOpen}</p>
        <div className="flex items-center gap-6">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="hover:text-theme-text transition-colors cursor-pointer"
          >
            {t.common.backToTop}
          </button>
        </div>
      </div>
      {activeQr && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none"
          onClick={() => setActiveQr(null)}
        >
          <div
            className="relative w-full max-w-xs rounded-2xl bg-theme-cardBg border border-theme-cardBorder shadow-2xl p-6 flex flex-col items-center gap-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveQr(null)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-theme-muted hover:text-theme-text hover:bg-theme-btnExploreBg transition-colors cursor-pointer"
              aria-label="Close QR modal"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="space-y-0.5 pt-1">
              <p className="text-[11px] font-mono text-theme-muted uppercase tracking-wider">
                {activeQr.name}
              </p>
              <p className="text-sm font-mono font-semibold text-theme-text">
                {activeQr.label}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-white border border-theme-border shadow-xs">
              <img
                src={activeQr.qrSrc}
                alt={`${activeQr.name} QR Code`}
                width={200}
                height={200}
                className="w-48 h-48 object-contain"
                style={{ imageRendering: "pixelated" }}
              />
            </div>

            <a
              href={activeQr.href}
              target={activeQr.href.startsWith("mailto:") ? undefined : "_blank"}
              rel={activeQr.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-theme-accent hover:underline"
            >
              <span>Open {activeQr.name}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}

