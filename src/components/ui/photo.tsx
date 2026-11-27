import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Imagem com proporção fixa. Troque o arquivo em /public/images por uma foto real
 * (.jpg/.webp) e ela passa a ser otimizada automaticamente pelo next/image.
 */
export function Photo({
  src,
  alt,
  ratio = "4/3",
  /** use "fill" para ocupar 100% da altura do contêiner */
  className,
  priority,
  sizes = "(min-width: 1024px) 50vw, 100vw",
}: {
  src: string;
  alt: string;
  ratio?: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-sage-100", className)} style={ratio === "fill" ? undefined : { aspectRatio: ratio }}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={src.endsWith(".svg")}
        className="object-cover"
      />
    </div>
  );
}
