type Props = {
  image: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Shared-element name for view transitions (card ↔ detail). */
  transitionName?: string;
};

const srcSet = (image: string, ext: string) =>
  `/images/${image}-320.${ext} 320w, /images/${image}-640.${ext} 640w`;

/** Responsive AVIF → WebP → JPEG with fixed 3:2 box so layout never shifts. */
export function ProductImage({ image, alt, sizes, priority = false, className, transitionName }: Props) {
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={srcSet(image, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(image, 'webp')} sizes={sizes} />
      <img
        src={`/images/${image}-640.jpg`}
        srcSet={srcSet(image, 'jpg')}
        sizes={sizes}
        alt={alt}
        width={640}
        height={427}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        style={transitionName ? { viewTransitionName: transitionName } : undefined}
      />
    </picture>
  );
}
