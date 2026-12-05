"use client";

import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface Props {
  photos: string[];
  index: number;
  title: string;
  onChangeIndex: (next: number) => void;
  onClose: () => void;
}

export function PhotoLightbox({ photos, index, title, onChangeIndex, onClose }: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && photos.length > 1) {
        onChangeIndex((index - 1 + photos.length) % photos.length);
      }
      if (e.key === "ArrowRight" && photos.length > 1) {
        onChangeIndex((index + 1) % photos.length);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, photos.length, onChangeIndex, onClose]);

  const src = photos[index];
  if (!src) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="safe-top fixed right-4 top-4 rounded-full bg-slate-800/80 p-2 text-white hover:bg-slate-700"
      >
        <X className="h-5 w-5" />
      </button>

      {photos.length > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChangeIndex((index - 1 + photos.length) % photos.length);
          }}
          aria-label="Previous"
          className="fixed left-3 rounded-full bg-slate-800/80 p-2 text-white hover:bg-slate-700"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      <img
        src={src}
        alt={title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[82dvh] min-w-[min(86vw,340px)] max-w-full rounded-2xl object-contain shadow-2xl"
      />

      {photos.length > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChangeIndex((index + 1) % photos.length);
          }}
          aria-label="Next"
          className="fixed right-3 rounded-full bg-slate-800/80 p-2 text-white hover:bg-slate-700"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
