"use client";

import { useState } from "react";
import Image from "next/image";

interface SafeImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
  sizes?: string;
}

export function SafeImage({
  src,
  alt,
  className = "",
  fill = false,
  width,
  height,
  priority = false,
  sizes,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Fallback visual display for missing or broken images
  if (!src || hasError) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-stitch-cream to-stitch-gold-light/40 text-stitch-gold-dark font-light ${
          fill ? "absolute inset-0 w-full h-full" : className
        }`}
        style={!fill && (width || height) ? { width, height } : undefined}
      >
        <div className="flex flex-col items-center gap-1 text-center p-2">
          <span className="text-2xl opacity-75">👗</span>
          <span className="text-[10px] uppercase tracking-wider text-stitch-muted select-none">
            No Image
          </span>
        </div>
      </div>
    );
  }

  const isExternal = src.startsWith("http://") || src.startsWith("https://");

  const shimmerClass = isLoading ? "animate-pulse bg-stitch-cream/50" : "";

  if (isExternal) {
    // External images use the standard HTML <img> element to bypass Next.js hostname checks
    return (
      <img
        src={src}
        alt={alt}
        className={`${className} ${shimmerClass} transition-opacity duration-500 ${isLoading ? 'opacity-0' : 'opacity-100'} ${fill ? "absolute inset-0 w-full h-full object-cover" : ""}`}
        width={!fill ? width : undefined}
        height={!fill ? height : undefined}
        onError={() => setHasError(true)}
        onLoad={() => setIsLoading(false)}
      />
    );
  }

  // Relative path images leverage Next.js Image component for full responsive optimization
  return (
    <div className={`relative overflow-hidden ${fill ? "absolute inset-0 w-full h-full" : ""}`}>
      {isLoading && (
        <div className={`absolute inset-0 bg-stitch-cream/80 animate-pulse ${className}`} style={{ borderRadius: 'inherit' }} />
      )}
      <Image
        src={src}
        alt={alt}
        className={`${className} transition-opacity duration-500 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        fill={fill}
        width={width}
        height={height}
        priority={priority}
        sizes={sizes}
        onError={() => setHasError(true)}
        onLoad={() => setIsLoading(false)}
      />
    </div>
  );
}
