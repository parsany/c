"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

export interface LightboxImage {
  src: string;
  alt?: string;
}

interface ImageLightboxProps {
  images: LightboxImage[];
  initialIndex: number;
  onClose: () => void;
}

export default function ImageLightbox({
  images,
  initialIndex,
  onClose,
}: ImageLightboxProps) {
  const [activeIndex, setActiveIndex] = useState(
    Math.max(0, Math.min(initialIndex, Math.max(0, images.length - 1)))
  );
  const [direction, setDirection] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [zoomOffset, setZoomOffset] = useState({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const offsetStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const resetZoom = useCallback(() => {
    setZoomScale(1);
    setZoomOffset({ x: 0, y: 0 });
  }, []);

  const handlePrev = useCallback(() => {
    if (images.length <= 1) return;
    resetZoom();
    setDirection(-1);
    setActiveIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }, [images.length, resetZoom]);

  const handleNext = useCallback(() => {
    if (images.length <= 1) return;
    resetZoom();
    setDirection(1);
    setActiveIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }, [images.length, resetZoom]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      } else if (e.key === "ArrowRight") {
        handleNext();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, handlePrev, handleNext]);

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (zoomScale > 1) {
      resetZoom();
    } else {
      setZoomScale(2);
      setZoomOffset({ x: 0, y: 0 });
    }
  };

  const handlePointerDown = (clientX: number, clientY: number) => {
    if (zoomScale > 1) {
      setIsInteracting(true);
      pointerStartRef.current = { x: clientX, y: clientY };
      offsetStartRef.current = { ...zoomOffset };
    } else {
      swipeStartRef.current = { x: clientX, y: clientY };
    }
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (zoomScale > 1 && pointerStartRef.current) {
      setZoomOffset({
        x: offsetStartRef.current.x + (clientX - pointerStartRef.current.x),
        y: offsetStartRef.current.y + (clientY - pointerStartRef.current.y),
      });
    }
  };

  const handlePointerUp = (clientX?: number, clientY?: number) => {
    setIsInteracting(false);
    pointerStartRef.current = null;
    if (
      zoomScale === 1 &&
      swipeStartRef.current &&
      clientX !== undefined &&
      clientY !== undefined &&
      images.length > 1
    ) {
      const dx = clientX - swipeStartRef.current.x;
      const dy = clientY - swipeStartRef.current.y;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 45) {
        if (dx < 0) handleNext();
        else handlePrev();
      }
    }
    swipeStartRef.current = null;
  };

  const current = images[activeIndex];
  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm select-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
    >
      <div className="absolute top-6 left-6 flex items-center gap-3 text-xs font-mono text-zinc-400 select-none z-50">
        <span>
          {activeIndex + 1} / {images.length}
        </span>
        {current.alt && (
          <span className="hidden sm:inline text-zinc-300 truncate max-w-md">
            • {current.alt}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 right-5 p-2.5 bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors z-50 focus:outline-none rounded-full cursor-pointer"
        aria-label="Close image viewer"
      >
        <X className="h-6 w-6" />
      </button>

      {images.length > 1 && zoomScale === 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            onDoubleClick={(e) => e.stopPropagation()}
            className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-50 flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/45 hover:bg-black/75 border border-white/10 text-white/80 hover:text-white hover:scale-105 active:scale-95 transition-all focus:outline-none cursor-pointer"
            aria-label="Previous image"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            onDoubleClick={(e) => e.stopPropagation()}
            className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-50 flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/45 hover:bg-black/75 border border-white/10 text-white/80 hover:text-white hover:scale-105 active:scale-95 transition-all focus:outline-none cursor-pointer"
            aria-label="Next image"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      <div
        ref={containerRef}
        className="relative w-[90vw] h-[80vh] flex items-center justify-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => handlePointerDown(e.clientX, e.clientY)}
        onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
        onMouseUp={(e) => handlePointerUp(e.clientX, e.clientY)}
        onMouseLeave={() => handlePointerUp()}
        onTouchStart={(e) =>
          handlePointerDown(e.touches[0].clientX, e.touches[0].clientY)
        }
        onTouchMove={(e) =>
          handlePointerMove(e.touches[0].clientX, e.touches[0].clientY)
        }
        onTouchEnd={(e) => {
          const t = e.changedTouches[0];
          handlePointerUp(t?.clientX, t?.clientY);
        }}
        onDoubleClick={handleDoubleClick}
      >
        <div
          className="relative w-full h-full flex items-center justify-center select-none"
          style={{
            transform: `translate(${zoomOffset.x}px, ${zoomOffset.y}px) scale(${zoomScale})`,
            transformOrigin: "center center",
            transition: isInteracting ? "none" : "transform 0.15s ease-out",
          }}
        >
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.div
              key={activeIndex}
              custom={direction}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 w-full h-full flex items-center justify-center"
            >
              <img
                src={current.src}
                alt={current.alt || "Post image preview"}
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                className={`max-w-full max-h-full object-contain select-none ${
                  zoomScale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
                }`}
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {images.length > 1 && zoomScale === 1 && (
        <div className="absolute bottom-6 md:bottom-4 left-1/2 -translate-x-1/2 z-50 flex gap-1.5 w-full max-w-xl px-4">
          {images.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (idx !== activeIndex) {
                  setDirection(idx > activeIndex ? 1 : -1);
                  setActiveIndex(idx);
                }
              }}
              onDoubleClick={(e) => e.stopPropagation()}
              className="h-1 flex-1 relative rounded-full overflow-hidden bg-white/20 hover:bg-white/40 focus:outline-none transition-colors cursor-pointer"
              aria-label={`Go to image ${idx + 1}`}
            >
              {idx === activeIndex ? (
                <div className="h-full w-full bg-theme-accent" />
              ) : idx < activeIndex ? (
                <div className="h-full w-full bg-white/70" />
              ) : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
