"use client";

import { useState } from "react";
import Image from "next/image";

interface ProductImageProps {
  src?: string | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}

/** Product photo that fills its (relative) parent, with one fallback for missing image URLs and image requests that fail to load. */
export default function ProductImage({ src, alt, sizes, className, priority }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src?.trim() || failedSrc === src) {
    return (
      <div
        className="absolute inset-0 bg-neutral-raised text-text-muted [container-type:inline-size]"
        role={alt ? "img" : undefined}
        aria-label={alt ? `Chưa có ảnh: ${alt}` : undefined}
        aria-hidden={alt ? undefined : true}
      >
        <div className="flex h-full w-full flex-col items-center justify-center gap-[clamp(2px,5cqi,8px)] p-1 text-center" aria-hidden="true">
          <span className="material-symbols-outlined shrink-0 leading-none" style={{ fontSize: "clamp(20px,40cqi,42px)" }}>local_florist</span>
          <span className="w-full font-sans text-[clamp(8px,14cqi,12px)] leading-tight tracking-wide">CHƯA CÓ ẢNH</span>
        </div>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      style={{ objectFit: "cover" }}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}
