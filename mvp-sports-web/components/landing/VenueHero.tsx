import Link from "next/link";
import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";

const trustPoints = ["Sin comisión por reserva", "14 días gratis", "60 días de garantía"];

// Hero de la landing de recintos (/recintos)
export default function VenueHero() {
  return (
    <section className="relative min-h-[88vh] flex items-center overflow-hidden pt-32 md:pt-36 pb-16">
      <Image
        src="/landing/futbolito-noche.webp"
        alt=""
        fill
        priority
        quality={90}
        sizes="100vw"
        className="object-cover object-center opacity-70"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-slate-950/95 via-slate-950/75 to-slate-950/30" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-slate-950 to-transparent" />

      <div className="container relative z-10 px-4 md:px-6">
        <div className="max-w-2xl space-y-6 md:space-y-8 text-center md:text-left mx-auto md:mx-0">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white/3 border border-white/10 backdrop-blur-xl">
            <span className="h-1.5 w-1.5 rounded-full bg-[#00df82]" />
            <span className="text-[10px] md:text-[11px] font-bold tracking-[0.22em] text-slate-300 uppercase">
              Para recintos · Temporada 2027
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-black text-white leading-[0.95] md:leading-[0.9] tracking-tighter font-heading uppercase">
            TU RECINTO,
            <br />
            <span className="text-gradient">RESERVADO SOLO.</span>
          </h1>

          <p className="text-sm md:text-base lg:text-lg text-slate-300 max-w-xl mx-auto md:mx-0 font-medium leading-relaxed">
            Los jugadores ven tus horarios libres, reservan y pagan online a cualquier hora. Tú dejas el cuaderno y el
            WhatsApp, y la plata llega directo a tu Mercado Pago.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-4">
            <Link
              href="#planes"
              className="w-full sm:w-auto px-8 md:px-10 py-3.5 md:py-4 bg-[#00df82] text-slate-950 font-black rounded-md hover:bg-[#3affa0] hover:scale-[1.03] active:scale-95 transition-all shadow-[0_0_40px_rgba(0,223,130,0.35)] uppercase tracking-[0.18em] text-[11px] text-center"
            >
              Probar 14 días gratis
            </Link>
            <Link
              href="#owners"
              className="w-full sm:w-auto px-8 md:px-10 py-3.5 md:py-4 bg-white/3 text-white font-black rounded-md border border-white/12 hover:bg-white/8 transition-all uppercase tracking-[0.18em] text-[11px] backdrop-blur-xl text-center"
            >
              Ver el panel
            </Link>
          </div>

          <ul className="flex flex-col md:flex-row md:flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 pt-1">
            {trustPoints.map((point) => (
              <li key={point} className="flex items-center gap-2 text-[10px] md:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <HugeiconsIcon icon={Tick02Icon} className="w-3.5 h-3.5 text-[#00df82] shrink-0" strokeWidth={2.5} aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
