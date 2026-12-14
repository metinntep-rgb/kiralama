import Image, { type ImageProps } from "next/image";

export function SafeImage({ src, alt, ...rest }: ImageProps) {
  const s = typeof src === "string" ? src : "";
  const needsUnoptimized =
    s.startsWith("data:") ||
    s.startsWith("blob:") ||
    s.startsWith("/api/") ||
    s.startsWith("/uploads/");

  return <Image src={src} alt={alt} unoptimized={needsUnoptimized} {...rest} />;
}
