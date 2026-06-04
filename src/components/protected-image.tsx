"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

// Imagem com zoom e protecção básica contra download directo
// (sem menu de contexto nem arrastar). A protecção forte fica para a Fase 4.
export function ProtectedImage({
  src,
  caption,
}: {
  src: string;
  caption: string | null;
}) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <>
      <figure className="overflow-hidden rounded-lg border border-slate-200">
        <img
          src={src}
          alt={caption ?? "Imagem da questão"}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => setZoomed(true)}
          className="w-full cursor-zoom-in select-none bg-slate-50 object-contain"
        />
        {caption && (
          <figcaption className="px-2 py-1 text-xs text-slate-500">
            {caption}
          </figcaption>
        )}
      </figure>

      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomed(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <img
            src={src}
            alt={caption ?? "Imagem da questão"}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            className="max-h-full max-w-full cursor-zoom-out select-none object-contain"
          />
          <button
            type="button"
            onClick={() => setZoomed(false)}
            className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 text-sm font-medium text-slate-800"
          >
            Fechar ✕
          </button>
        </div>
      )}
    </>
  );
}
