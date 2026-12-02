"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Posts from "@/public/content/materials/PostsPage.json";
import { useLanguage } from "@/context/LanguageContext";

interface Post {
  id: string;
  slug: string;
  name: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  body: string;
  active?: boolean;
}

export default function LatestWritings() {
  const { t, locale } = useLanguage();

  const recentPosts = React.useMemo(() => {
    return [...Posts]
      .filter((post) => post.active !== false)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 3) as Post[];
  }, []);

  if (recentPosts.length === 0) {
    return null;
  }

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const dateLocale =
      locale === "ru"
        ? "ru-RU"
        : locale === "am"
        ? "hy-AM"
        : locale === "de"
        ? "de-DE"
        : "en-US";
    return d.toLocaleDateString(dateLocale, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <section
      className="pt-8 md:pt-12 pb-12 border-b border-theme-border"
      id="writings"
    >
      <div className="flex items-baseline justify-between mb-5">
        <h2 className="text-xl font-bold tracking-tight text-theme-text">
          {t.writings.sectionTitle}
        </h2>
        <Link
          href="/posts"
          className="inline-flex items-center space-x-1 text-xs font-mono font-bold text-theme-accent hover:text-theme-accentHover transition-colors"
        >
          <span>{t.writings.viewAll}</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <ul className="divide-y divide-theme-border/40">
        {recentPosts.map((post) => (
          <li key={post.id}>
            <Link
              href={`/posts/${post.slug}`}
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-3.5 transition-colors"
            >
              <div className="flex items-start space-x-3 min-w-0">
                <span className="text-theme-accent text-[8px] mt-2 select-none shrink-0">
                  ■
                </span>
                <span className="text-theme-secondary group-hover:text-theme-accent transition-colors leading-relaxed text-sm md:text-base font-medium">
                  {post.title}
                </span>
              </div>

              <div className="flex items-center space-x-2 pl-5 sm:pl-0 text-[11px] font-mono text-theme-muted shrink-0">
                <span>{formatDate(post.date)}</span>
                <ArrowRight className="h-3 w-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-theme-accent transition-all hidden sm:inline-block" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
