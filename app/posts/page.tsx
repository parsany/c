"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Calendar, Clock, ArrowLeft } from "lucide-react";
import Posts from "@/public/content/materials/PostsPage.json";
import { useLanguage } from "@/context/LanguageContext";

export default function BlogArchive() {
  const { t, locale } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const activePosts = Posts.filter((post) => post.active !== false);

  const estimateReadTime = (body: string) => {
    const words = (body || "").split(/\s+/).length;
    return Math.max(1, Math.ceil(words / 200));
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const dateLocale =
      locale === "ru" ? "ru-RU" : locale === "am" ? "hy-AM" : locale === "de" ? "de-DE" : "en-US";
    return d.toLocaleDateString(dateLocale, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getFirstPostImage = (body: string) => {
    const match = (body || "").match(/!\[[^\]]*\]\((\/[^)\s]+)\)/);
    return match ? match[1] : null;
  };

  const allTags = Array.from(new Set(activePosts.flatMap((post) => post.tags)));

  const filteredPosts = activePosts.filter((post) => {
    const matchesSearch =
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTag = !selectedTag || post.tags.includes(selectedTag);
    return matchesSearch && matchesTag;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="max-w-2xl mx-auto py-12">
      <Link
        href="/"
        className="inline-flex items-center space-x-2 text-xs font-mono text-theme-muted hover:text-theme-text transition-colors mb-8"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{t.common.backToHome}</span>
      </Link>

      <header className="space-y-4 mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-theme-text">{t.writings.pageTitle}</h1>
        <p className="text-theme-secondary text-sm">
          {t.writings.pageSubtitle}
        </p>
      </header>

      {activePosts.length > 0 && (
        <div className="space-y-6 mb-10">
          <div className="relative flex items-center">
            <Search className="absolute left-3 h-4 w-4 text-theme-muted pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.writings.searchPlaceholder}
              className="w-full pl-9 pr-4 py-2 text-sm bg-theme-btnExploreBg border border-theme-border rounded-lg text-theme-text placeholder-theme-muted outline-none focus:border-theme-accent transition-colors"
            />
          </div>
          <div className="relative">
            <div className="flex flex-nowrap sm:flex-wrap gap-1.5 select-none overflow-x-auto pb-1.5 sm:overflow-visible sm:pb-0 pr-6 sm:pr-0">
              <button
                onClick={() => setSelectedTag(null)}
                className={`px-2.5 py-1 text-xs font-mono rounded transition-all border cursor-pointer shrink-0 whitespace-nowrap ${selectedTag === null
                  ? "bg-theme-accent text-white dark:text-theme-bg border-theme-accent font-bold"
                  : "bg-theme-btnExploreBg text-theme-muted border-theme-border hover:border-theme-accent/60"
                  }`}
              >
                {t.writings.allTag}
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`px-2.5 py-1 text-xs font-mono rounded transition-all border cursor-pointer shrink-0 whitespace-nowrap ${selectedTag === tag
                    ? "bg-theme-accent text-white dark:text-theme-bg border-theme-accent font-bold"
                    : "bg-theme-btnExploreBg text-theme-muted border-theme-border hover:border-theme-accent/60"
                    }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            <div className="sm:hidden pointer-events-none absolute right-0 top-0 bottom-1.5 w-8 bg-gradient-to-l from-theme-bg to-transparent" />
          </div>
        </div>
      )}

      <div className="space-y-8">
        {filteredPosts.length === 0 ? (
          <p className="text-sm font-mono text-theme-muted py-8 text-center border border-dashed border-theme-border rounded-lg">
            {t.writings.stayTuned}
          </p>
        ) : (
          filteredPosts.map((post) => {
            const readTime = estimateReadTime(post.body);
            const coverImage = getFirstPostImage(post.body);
            return (
              <article
                key={post.id}
                className="group pb-6 border-b border-theme-border last:border-0"
              >
                <Link
                  href={`/posts/${post.slug}`}
                  className="flex flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 cursor-pointer select-none touch-manipulation active:opacity-80 transition-opacity"
                >
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center space-x-2 text-[10px] font-mono text-theme-muted">
                      <span className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(post.date)}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{readTime} {t.writings.minRead}</span>
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-theme-text group-hover:text-theme-accent transition-colors leading-tight">
                      {post.title}
                    </h2>

                    <p className="text-theme-secondary text-sm leading-relaxed line-clamp-2">
                      {post.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 text-[9px] font-mono font-semibold rounded bg-theme-accentLight text-theme-accentText border border-theme-border"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {coverImage && (
                    <div className="w-20 h-20 sm:w-36 sm:h-auto sm:aspect-video rounded-lg overflow-hidden border border-theme-border bg-theme-cardBg shrink-0">
                      <img
                        src={coverImage}
                        alt={post.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </Link>
              </article>
            );
          })
        )}
      </div>

      <footer className="mt-16 pt-8 border-t border-theme-border flex items-center justify-between text-xs font-mono text-theme-muted">
        <Link href="/" className="hover:text-theme-text transition-colors">
          &larr; {t.common.backToHome}
        </Link>
        <Link href="/contact" className="hover:text-theme-text transition-colors">
          {t.contact.pageTitle} &rarr;
        </Link>
      </footer>
    </div>
  );
}

