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

export function CardProductImage({ src, alt, sizes, className, onLoad }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [processed, setProcessed] = useState(false);

  function processImage(image: HTMLImageElement) {
    try {
      const canvas = canvasRef.current;
      if (!canvas || !image.naturalWidth || !image.naturalHeight) return;
      const scale = Math.min(1, 720 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      if (!clearWhiteImageBackground(pixels.data, canvas.width, canvas.height)) return;
      context.putImageData(pixels, 0, 0);
      setProcessed(true);
    } catch {
      // Unreadable external images (for example CORS) keep their original rendering.
    } finally {
      onLoad?.();
    }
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
