import Image from "next/image";
import { preload } from "react-dom";
const W = [480, 800, 1200, 1800],
  SIZES = "(max-width:768px) 60vw, 65vw",
  SET = W.map((w) => `/images/clock-tower-${w}.avif ${w}w`).join(", ");
/** The ready-made homepage photo comes straight from a file near the visitor. An uploaded photo is resized on request. */
export function HeroPhoto({ src, alt, className }: { src?: string; alt: string; className: string }) {
  if (src) return <Image src={src} alt={alt} fill priority sizes={SIZES} quality={70} className={className} />;
  preload("/images/clock-tower-800.avif", {
    as: "image",
    type: "image/avif",
    imageSrcSet: SET,
    imageSizes: SIZES,
    fetchPriority: "high",
  });
  return (
    <picture>
      <source type="image/avif" srcSet={SET} sizes={SIZES} />
      <img
        src="/images/lacenterra-clock-tower.jpg"
        alt={alt}
        width={2000}
        height={1125}
        fetchPriority="high"
        className={`absolute inset-0 h-full w-full ${className}`}
      />
    </picture>
  );
}
