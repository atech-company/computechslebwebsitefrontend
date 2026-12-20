"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { clearWhiteImageBackground } from "@/lib/catalog-image-background";
import { cn } from "@/lib/utils";

interface Props {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  onLoad?: () => void;
}

function isWordPressUpload(src: string) {
  try {
    const url = new URL(src);
    return url.origin === "https://wp.computechsleb.com" &&
      url.pathname.startsWith("/wp-content/uploads/") && !url.search && !url.hash;
  } catch {
    return false;
  }
}

export function CardProductImage({ src, alt, sizes, className, onLoad }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const attempted = useRef<string | null>(null);
  const [processed, setProcessed] = useState(false);

  // A fresh canvas avoids retaining the security taint of a failed attempt.
  function draw(image: HTMLImageElement, alreadyProcessed = false): "done" | "unchanged" | "unreadable" {
    const target = canvasRef.current;
    if (!target || !image.naturalWidth || !image.naturalHeight) return "unchanged";
    try {
      const scale = Math.min(1, 720 / Math.max(image.naturalWidth, image.naturalHeight));
      const scratch = document.createElement("canvas");
      scratch.width = Math.max(1, Math.round(image.naturalWidth * scale));
      scratch.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = scratch.getContext("2d", { willReadFrequently: true });
      if (!context) return "unreadable";
      context.drawImage(image, 0, 0, scratch.width, scratch.height);
      if (!alreadyProcessed) {
        const pixels = context.getImageData(0, 0, scratch.width, scratch.height);
        if (!clearWhiteImageBackground(pixels.data, scratch.width, scratch.height)) return "unchanged";
        context.putImageData(pixels, 0, 0);
      }
      target.width = scratch.width;
      target.height = scratch.height;
      const output = target.getContext("2d");
      if (!output) return "unreadable";
      output.drawImage(scratch, 0, 0);
      setProcessed(true);
      return "done";
    } catch {
      return "unreadable";
    }
  }

  function tryServerFallback() {
    if (!canvasRef.current || !isWordPressUpload(src)) return;
    const derivative = new window.Image();
    derivative.onload = () => { draw(derivative, true); };
    derivative.src = `/api/catalog/card-image?v=2&src=${encodeURIComponent(src)}`;
  }

  function processImage(image: HTMLImageElement) {
    onLoad?.();
    const current = image.currentSrc || image.src;
    if (!current || attempted.current === current) return;
    attempted.current = current;
    if (draw(image) !== "unreadable") return;
    // A normal cross-origin <img> can display but cannot be read by canvas.
    // Retry with CORS before using the bounded same-origin derivative endpoint.
    const readable = new window.Image();
    readable.crossOrigin = "anonymous";
    readable.onload = () => {
      if (draw(readable) === "unreadable") tryServerFallback();
    };
    readable.onerror = tryServerFallback;
    readable.src = current;
  }

  return (
    <span className={cn("absolute inset-0 block transition-opacity duration-200 motion-reduce:transition-none", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className={cn("object-contain object-center", processed && "opacity-0")}
        onLoad={(event) => processImage(event.currentTarget)}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0 h-full w-full object-contain object-center", !processed && "invisible")}
      />
    </span>
  );
}
