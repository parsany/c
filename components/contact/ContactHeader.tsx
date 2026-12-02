"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, PhoneCall } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export function ContactHeader() {
  const { t } = useLanguage();

  return (
    <>
      <Link
        href="/"
        className="inline-flex items-center space-x-2 text-xs font-mono text-theme-muted hover:text-theme-text transition-colors mb-8 group"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
        <span>{t.common.backToHome}</span>
      </Link>

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 border-b border-theme-border pb-7">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-theme-text">
            {t.contact.pageTitle}
          </h1>
          <p className="text-theme-secondary text-sm md:text-base leading-relaxed">
            {t.contact.pageSubtitle}
          </p>
        </div>

        <a
          href="tel:+37433877067"
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-theme-btnExploreBg hover:bg-theme-border border border-theme-border text-theme-text font-semibold text-xs transition-all shadow-xs shrink-0 self-start sm:self-auto"
        >
          <PhoneCall className="h-3.5 w-3.5 text-theme-accent" />
          <span>{t.contact.callMe}</span>
        </a>
      </header>
    </>
  );
}
