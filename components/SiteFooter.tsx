"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export default function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="max-w-5xl mx-auto px-4 sm:px-6 pb-10 pt-2">
      <div className="border-t border-theme-border pt-6 text-xs font-mono text-theme-muted flex flex-col sm:flex-row items-center justify-between gap-4">
        <p>© {new Date().getFullYear()} Parsa. {t.common.allRightsOpen}</p>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-4">
          <Link href="/#projects" className="hover:text-theme-text transition-colors">
            {t.projects.tabProjects}
          </Link>
          <Link href="/posts" className="hover:text-theme-text transition-colors">
            {t.writings.pageTitle}
          </Link>
          <Link href="/about" className="hover:text-theme-text transition-colors">
            {t.about.title}
          </Link>
          <Link href="/cv" className="hover:text-theme-text transition-colors">
            CV
          </Link>
          <Link href="/contact" className="hover:text-theme-text transition-colors">
            {t.contact.pageTitle}
          </Link>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="hover:text-theme-text transition-colors cursor-pointer"
          >
            {t.common.backToTop}
          </button>
        </nav>
      </div>
    </footer>
  );
}
