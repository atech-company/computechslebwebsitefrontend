"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface Props {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  onLoad?: () => void;
}

export function CardProductImage({ src, alt, sizes, className, onLoad }: Props) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className={cn("object-contain object-center", className)}
      onLoad={onLoad}
    />
  );
}
