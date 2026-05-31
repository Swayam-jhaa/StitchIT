"use client";

import { useState, useRef } from "react";
import { SafeImage } from "@/components/ui/SafeImage";
import { animate } from "animejs";

interface ProductImageGalleryProps {
  images: Array<{
    id: string;
    url: string;
    altText: string | null;
  }>;
  productName: string;
  isFeatured?: boolean;
}

export function ProductImageGallery({
  images,
  productName,
  isFeatured = false,
}: ProductImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomStyle, setZoomStyle] = useState<React.CSSProperties>({});
  const mainImageRef = useRef<HTMLDivElement>(null);

  if (images.length === 0) {
    return (
      <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden border border-stitch-border bg-white flex items-center justify-center text-stitch-muted">
        👗 No Image
      </div>
    );
  }

  const mainImage = images[activeIndex];

  const handleThumbnailClick = (index: number) => {
    if (index === activeIndex) return;

    const el = mainImageRef.current;
    if (!el) {
      setActiveIndex(index);
      return;
    }

    // Elegant luxury tailor transition: quick scale out & fade out, swap image, scale & fade back in
    animate(el, {
      opacity: [1, 0],
      scale: [1, 0.98],
      duration: 150,
      easing: "easeOutQuad",
      onComplete: () => {
        setActiveIndex(index);
        animate(el, {
          opacity: [0, 1],
          scale: [0.98, 1],
          duration: 350,
          easing: "easeOutExpo",
        });
      },
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomStyle({
      transformOrigin: `${x}% ${y}%`,
      transform: "scale(1.15)",
    });
  };

  const handleMouseLeave = () => {
    setZoomStyle({
      transformOrigin: "center center",
      transform: "scale(1)",
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Main image container with hover zoom */}
      <div
        ref={mainImageRef}
        className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden border border-stitch-border bg-white cursor-zoom-in group select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div
          className="w-full h-full relative transition-transform duration-300 ease-out"
          style={zoomStyle}
        >
          <SafeImage
            src={mainImage?.url}
            alt={mainImage?.altText || productName}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 50vw"
            priority
          />
        </div>

        {/* Featured badge */}
        {isFeatured && (
          <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-stitch-ink-dark text-white px-4 py-1.5 text-xs font-semibold tracking-wide uppercase shadow-sm select-none pointer-events-none">
            ✦ Featured
          </div>
        )}
      </div>

      {/* Thumbnail strip */}
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin">
          {images.map((img, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={img.id}
                onClick={() => handleThumbnailClick(idx)}
                className={`relative w-20 h-20 shrink-0 rounded-lg overflow-hidden border bg-white transition-all duration-300 ease-out hover:border-stitch-gold-dark ${
                  isActive
                    ? "border-stitch-gold-dark ring-2 ring-stitch-gold/20"
                    : "border-stitch-border"
                }`}
                aria-label={`View product image ${idx + 1}`}
              >
                <SafeImage
                  src={img.url}
                  alt={img.altText || productName}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
                {isActive && (
                  <div className="absolute inset-0 bg-stitch-gold/5 pointer-events-none" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
