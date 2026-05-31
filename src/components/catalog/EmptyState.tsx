type EmptyStateProps = {
  icon?: string;
  title: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

/**
 * EmptyState — branded empty state for catalog pages.
 * Matches the reference's centered card aesthetic with serif headings and gold accents.
 */
export function EmptyState({
  icon = "✂️",
  title,
  description,
  ctaLabel,
  ctaHref,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 px-8 text-center">
      {/* Icon */}
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-stitch-cream border border-stitch-gold-light text-4xl mb-6">
        {icon}
      </div>

      {/* Title */}
      <h3 className="font-heading text-2xl font-medium text-stitch-ink tracking-tight mb-2">
        {title}
      </h3>

      {/* Description */}
      {description && (
        <p className="text-sm text-stitch-muted max-w-sm leading-relaxed mb-6">
          {description}
        </p>
      )}

      {/* CTA */}
      {ctaLabel && ctaHref && (
        <a
          href={ctaHref}
          className="inline-flex items-center gap-2 rounded-full bg-stitch-ink-dark text-white px-6 py-3 text-sm font-medium transition-all duration-200 hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg"
        >
          {ctaLabel}
        </a>
      )}
    </div>
  );
}
