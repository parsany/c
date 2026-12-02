"use client";

import React, { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, ExternalLink } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import ImageLightbox, { LightboxImage } from "./ImageLightbox";

interface PostDetailClientProps {
  post: {
    id: string;
    slug: string;
    name: string;
    title: string;
    description: string;
    date: string;
    link?: string;
    tags: string[];
    body: string;
  };
}

export default function PostDetailClient({ post }: PostDetailClientProps) {
  const { t, locale } = useLanguage();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const postImages = useMemo<LightboxImage[]>(() => {
    const imgs: LightboxImage[] = [];
    const seen = new Set<string>();
    const pattern = /!\[([^\]]*)\]\(([^)\s]+)\)|<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(post.body || "")) !== null) {
      if (match[2]) {
        const src = match[2];
        if (!seen.has(src)) {
          seen.add(src);
          imgs.push({ src, alt: match[1] || undefined });
        }
      } else if (match[3]) {
        const src = match[3];
        const altMatch = match[0].match(/alt=["']([^"']*)["']/i);
        if (!seen.has(src)) {
          seen.add(src);
          imgs.push({ src, alt: altMatch?.[1] || undefined });
        }
      }
    }
    return imgs;
  }, [post.body]);

  const openImageAt = (src?: string) => {
    if (!src) return;
    const idx = postImages.findIndex((item) => item.src === src);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  const estimateReadTime = (body: string) => {
    const words = (body || "").split(/\s+/).length;
    return Math.max(1, Math.ceil(words / 200));
  };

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
      month: "long",
      day: "numeric",
    });
  };

  const isGithubLink = post.link?.includes("github.com");

  return (
    <article className="max-w-2xl mx-auto py-12">
      <div className="flex items-center justify-between mb-8 gap-4">
        <Link
          href="/posts"
          className="inline-flex items-center space-x-2 text-xs font-mono text-theme-muted hover:text-theme-text transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.writings.backToPosts}</span>
        </Link>

        {post.link && (
          <a
            href={post.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-theme-btnExploreBg hover:border-theme-accent border border-theme-border text-xs font-mono font-semibold text-theme-text hover:text-theme-accent transition-colors"
          >
            <span>{isGithubLink ? t.common.githubRepo : t.common.live}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <header className="space-y-4 mb-8">
        <div className="flex items-center space-x-2 text-xs font-mono text-theme-muted">
          <span className="flex items-center space-x-1">
            <Calendar className="h-3.5 w-3.5" />
            <span>{formatDate(post.date)}</span>
          </span>
          <span>•</span>
          <span className="flex items-center space-x-1">
            <Clock className="h-3.5 w-3.5" />
            <span>
              {estimateReadTime(post.body)} {t.writings.minRead}
            </span>
          </span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-theme-text">
          {post.title}
        </h1>

        <div className="flex flex-wrap gap-1.5 pt-2">
          {post.tags.map((tag: string) => (
            <span
              key={tag}
              className="px-2.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-theme-accentLight text-theme-accentText border border-theme-border"
            >
              {tag}
            </span>
          ))}
        </div>
      </header>

      <div className="max-w-none text-theme-secondary text-sm md:text-base leading-relaxed space-y-6">
        <ReactMarkdown
          rehypePlugins={[rehypeRaw, rehypeSlug]}
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ node: _node, ...props }) => (
              <h1
                className="text-xl font-bold text-theme-text mt-8 mb-4 border-b border-theme-border pb-2"
                {...props}
              />
            ),
            h2: ({ node: _node, ...props }) => (
              <h2
                className="text-lg font-semibold text-theme-text mt-7 mb-3"
                {...props}
              />
            ),
            h3: ({ node: _node, ...props }) => (
              <h3
                className="text-base font-semibold text-theme-text mt-5 mb-2"
                {...props}
              />
            ),
            p: ({ node: _node, ...props }) => (
              <p
                className="mb-4 text-theme-secondary leading-relaxed"
                {...props}
              />
            ),
            blockquote: ({ node: _node, ...props }) => (
              <blockquote
                className="border-l-2 border-theme-accent bg-theme-btnExploreBg/80 px-4 py-3 rounded-r-lg my-5 text-xs sm:text-sm text-theme-secondary [&>p]:mb-0"
                {...props}
              />
            ),
            ul: ({ node: _node, ...props }) => (
              <ul
                className="list-disc pl-5 mb-4 space-y-2 text-theme-secondary"
                {...props}
              />
            ),
            ol: ({ node: _node, ...props }) => (
              <ol
                className="list-decimal pl-5 mb-4 space-y-2 text-theme-secondary"
                {...props}
              />
            ),
            li: ({ node: _node, ...props }) => <li className="pl-1" {...props} />,
            a: ({ node: _node, ...props }) => (
              <a
                className="text-theme-accent hover:underline font-medium"
                target={props.href?.startsWith("/") ? undefined : "_blank"}
                rel={
                  props.href?.startsWith("/") ? undefined : "noopener noreferrer"
                }
                {...props}
              />
            ),
            table: ({ node: _node, ...props }) => (
              <div className="my-6 overflow-x-auto rounded-lg border border-theme-border">
                <table
                  className="w-full text-left border-collapse text-xs sm:text-sm font-mono"
                  {...props}
                />
              </div>
            ),
            thead: ({ node: _node, ...props }) => (
              <thead
                className="bg-theme-btnExploreBg border-b border-theme-border text-theme-text"
                {...props}
              />
            ),
            tbody: ({ node: _node, ...props }) => (
              <tbody className="divide-y divide-theme-border/60" {...props} />
            ),
            tr: ({ node: _node, ...props }) => (
              <tr
                className="hover:bg-theme-btnExploreBg/40 transition-colors"
                {...props}
              />
            ),
            th: ({ node: _node, ...props }) => (
              <th
                className="px-3.5 py-2.5 font-semibold whitespace-nowrap"
                {...props}
              />
            ),
            td: ({ node: _node, ...props }) => (
              <td className="px-3.5 py-2 text-theme-secondary" {...props} />
            ),
            img: ({ node: _node, className, src, alt, ...props }) => (
              <img
                src={src}
                alt={alt || ""}
                onClick={() =>
                  openImageAt(typeof src === "string" ? src : undefined)
                }
                className={`${
                  className ||
                  "max-w-full max-h-[560px] w-auto mx-auto rounded-xl my-6 shadow-sm"
                } border border-theme-border bg-theme-cardBg cursor-zoom-in transition-transform duration-200 hover:scale-[1.01]`}
                loading="lazy"
                {...props}
              />
            ),
            code: ({ node: _node, className, ...props }) => {
              const isBlock = Boolean(className?.includes("language-"));
              if (isBlock) {
                return <code className={className} {...props} />;
              }
              return (
                <code
                  className="bg-theme-btnExploreBg text-theme-text border border-theme-border px-1.5 py-0.5 rounded text-xs font-mono"
                  {...props}
                />
              );
            },
            pre: ({ node: _node, ...props }) => (
              <pre
                className="bg-theme-btnExploreBg border border-theme-border rounded-lg p-4 overflow-x-auto text-xs font-mono my-4 leading-relaxed"
                {...props}
              />
            ),
          }}
        >
          {post.body}
        </ReactMarkdown>
      </div>

      <footer className="mt-16 pt-8 border-t border-theme-border flex items-center justify-between text-xs font-mono text-theme-muted">
        <Link href="/" className="hover:text-theme-text transition-colors">
          &larr; {t.common.backToHome}
        </Link>
        <Link href="/posts" className="hover:text-theme-text transition-colors">
          {t.writings.viewAll} &rarr;
        </Link>
      </footer>

      {lightboxIndex !== null && postImages.length > 0 && (
        <ImageLightbox
          images={postImages}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </article>
  );
}
