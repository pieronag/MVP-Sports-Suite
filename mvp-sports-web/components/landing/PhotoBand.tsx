import Image from "next/image";

type Props = {
  src: string;
  alt: string;
  caption: string;
  /** object-position para encuadrar lo importante en el recorte panorámico */
  focus?: string;
};

// Foto panorámica con leyenda, usada sobre las grillas de funciones de cada landing
export default function PhotoBand({ src, alt, caption, focus = "center" }: Props) {
  return (
    <figure className="relative mb-3 md:mb-4 overflow-hidden rounded-md border border-white/5 aspect-16/10 sm:aspect-21/9">
      <Image
        src={src}
        alt={alt}
        fill
        quality={95}
        sizes="(min-width: 1280px) 1200px, 100vw"
        className="object-cover"
        style={{ objectPosition: focus }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-slate-950/85 via-slate-950/10 to-transparent" />
      <figcaption className="absolute bottom-4 left-4 right-4 md:bottom-6 md:left-6 text-sm md:text-lg font-black text-white uppercase tracking-tight max-w-xl">
        {caption}
      </figcaption>
    </figure>
  );
}
