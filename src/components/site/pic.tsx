import Image from "next/image";
/**
 * A photo that fills its box. Photos stored in two sizes go straight from storage to the visitor, so our server
 * does no work for them. Older ones are resized by the server.
 */
export function Pic({
  src,
  alt,
  sizes,
  priority,
  className = "",
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!src.endsWith("-1200.webp"))
    return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      srcSet={`${src.replace(/-1200\.webp$/, "-400.webp")} 400w, ${src} 1200w`}
      sizes={sizes}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={`absolute inset-0 size-full ${className}`}
    />
  );
}
