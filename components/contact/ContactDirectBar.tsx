"use client";

import React, { useState, useEffect } from "react";
import {
  Mail,
  Copy,
  Check,
  Github,
  Linkedin,
  Send,
  ArrowUpRight,
  Phone,
  QrCode,
  X,
  ExternalLink,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { SITE_EMAIL } from "@/lib/config";

interface ContactDirectBarProps {
  email?: string;
}

interface ActiveQr {
  name: string;
  label: string;
  href: string;
  qrSrc: string;
}

export function ContactDirectBar({ email = SITE_EMAIL }: ContactDirectBarProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [activeQr, setActiveQr] = useState<ActiveQr | null>(null);

  useEffect(() => {
    if (!activeQr) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveQr(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeQr]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy email: ", err);
    }
  };

  const socials = [
    {
      name: "WhatsApp",
      href: "https://wa.me/37433877067",
      icon: <Phone className="h-4 w-4" />,
      label: "+374 33 877 067",
      qrSrc: "/qr/whatsapp.png",
    },
    {
      name: "Telegram",
      href: "https://t.me/parsanid",
      icon: <Send className="h-4 w-4" />,
      label: "@parsanid",
      qrSrc: "/qr/telegram.png",
    },
    {
      name: "LinkedIn",
      href: "https://www.linkedin.com/in/parsany/",
      icon: <Linkedin className="h-4 w-4" />,
      label: "parsany",
      qrSrc: "/qr/linkedin.png",
    },
    {
      name: "GitHub",
      href: "https://github.com/parsany",
      icon: <Github className="h-4 w-4" />,
      label: "parsany",
      qrSrc: "/qr/github.png",
    },
  ];

  return (
    <div className="space-y-3 mb-8">
      <div className="p-4 rounded-lg bg-theme-btnExploreBg border border-theme-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3 min-w-0">
          <div className="p-2 rounded bg-theme-bg border border-theme-border text-theme-accent shrink-0">
            <Mail className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-mono text-theme-muted uppercase tracking-wider">
              {t.contact.directEmail}
            </p>
            <a
              href={`mailto:${email}`}
              className="text-xs sm:text-sm font-mono text-theme-text hover:text-theme-accent transition-colors truncate block"
            >
              {email}
            </a>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyEmail}
            className="flex-1 sm:flex-none inline-flex items-center justify-center space-x-2 px-3 py-1.5 rounded bg-theme-bg border border-theme-border hover:border-theme-accent/50 text-theme-secondary hover:text-theme-text text-xs font-mono transition-colors shrink-0 select-none cursor-pointer"
            title="Copy email address"
          >
            {copied ? (
              <span className="inline-flex items-center space-x-1.5 text-theme-accent font-medium">
                <Check className="h-3.5 w-3.5" />
                <span>Copied</span>
              </span>
            ) : (
              <span className="inline-flex items-center space-x-1.5">
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Email</span>
              </span>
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
            className="p-1.5 rounded bg-theme-bg border border-theme-border hover:border-theme-accent/50 text-theme-muted hover:text-theme-accent transition-colors cursor-pointer"
            aria-label="Show email QR code"
            title="Show QR code"
          >
            <QrCode className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {socials.map((s) => (
          <div
            key={s.name}
            className="group flex items-center justify-between gap-2 p-3.5 rounded-lg bg-theme-btnExploreBg border border-theme-border hover:border-theme-accent/60 transition-all"
          >
            <a
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-3 min-w-0 flex-1"
            >
              <div className="p-2 rounded bg-theme-bg border border-theme-border text-theme-muted group-hover:text-theme-accent transition-colors shrink-0">
                {s.icon}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-theme-muted uppercase tracking-wider">
                  {s.name}
                </p>
                <p className="text-xs sm:text-sm font-mono font-medium text-theme-text group-hover:text-theme-accent transition-colors truncate flex items-center gap-1">
                  <span className="truncate">{s.label}</span>
                  <ArrowUpRight className="h-3 w-3 opacity-60 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                </p>
              </div>
            </a>

            <button
              type="button"
              onClick={() =>
                setActiveQr({
                  name: s.name,
                  label: s.label,
                  href: s.href,
                  qrSrc: s.qrSrc,
                })
              }
              className="p-2 rounded hover:bg-theme-bg text-theme-muted hover:text-theme-accent transition-colors shrink-0 cursor-pointer"
              aria-label={`Show ${s.name} QR code`}
              title={`Show ${s.name} QR code`}
            >
              <QrCode className="h-4 w-4" />
            </button>
          </div>
        ))}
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
              rel={
                activeQr.href.startsWith("mailto:")
                  ? undefined
                  : "noopener noreferrer"
              }
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-theme-accent hover:underline"
            >
              <span>Open {activeQr.name}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
