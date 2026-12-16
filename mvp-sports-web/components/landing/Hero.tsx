"use client";
import Link from "next/link";
import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import PhoneMockup from "./PhoneMockup";

const trustPoints = ["Pagas con Mercado Pago", "Confirmación al instante", "Entras con tu QR"];

// Capturas reales de la app con datos de prueba (se regeneran con scripts/capture-landing.cjs)
const APP_SHOT = { width: 390, height: 844 };
const APP_SCREENS = [
  { src: "/landing/app-recinto-hd.webp", alt: "Recinto en la app de MVP Sports con sus canchas y horarios disponibles" },
  { src: "/landing/app-reservas-hd.webp", alt: "Lista de reservas del jugador en la app de MVP Sports" },
  { src: "/landing/app-ticket-hd.webp", alt: "Ticket de reserva en la app de MVP Sports con el código QR para entrar al recinto" },
];

export default function Hero({ onRegisterClick }: { onRegisterClick: () => void }) {
  return (
    <section className="relative min-h-screen lg:h-screen flex items-start lg:items-center justify-center overflow-hidden pt-32 md:pt-36 lg:pt-16 pb-12 md:pb-16 lg:pb-12">
      {/* Foto de fondo: cancha de futbolito de noche */}
      <Image
        src="/landing/hero-jugadores.webp"
        alt=""
        fill
        priority
        quality={95}
        sizes="100vw"
        className="object-cover object-center opacity-75"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-slate-950/95 via-slate-950/65 to-slate-950/30" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-slate-950 to-transparent" />

      <div className="container relative z-10 px-4 md:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12 items-center">
          {/* LEFT */}
          <div className="space-y-6 md:space-y-8 text-center md:text-left">
            <div className="inline-flex items-center gap-2 md:gap-3 px-3 md:px-3.5 py-1.5 md:py-2 rounded-md bg-white/3 border border-white/10 backdrop-blur-xl animate-in fade-in slide-in-from-top-4 duration-700">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00df82] opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#00df82]" />
              </span>
              <span className="text-[10px] md:text-[11px] font-bold tracking-[0.2em] md:tracking-[0.22em] text-slate-300 uppercase">
                Temporada 2027 · Futbolito y pádel
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-black text-white leading-[0.95] md:leading-[0.9] tracking-tighter font-heading animate-in fade-in slide-in-from-left-8 duration-700 uppercase">
              TU CANCHA,
              <br />
              <span className="text-gradient">A UN CLIC.</span>
            </h1>

            <p className="text-sm md:text-base lg:text-lg text-slate-300 max-w-xl mx-auto md:mx-0 font-medium leading-relaxed animate-in fade-in slide-in-from-left-8 duration-700 stagger-2">
              Elige el horario, paga online y llega a jugar con tu QR. Sin llamar al recinto ni esperar que te respondan
              el WhatsApp.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-4 animate-in fade-in slide-in-from-bottom-8 duration-700 stagger-3">
              <button
                onClick={onRegisterClick}
                className="w-full sm:w-auto px-8 md:px-10 py-3.5 md:py-4 bg-[#00df82] text-slate-950 font-black rounded-md hover:bg-[#3affa0] hover:scale-[1.03] active:scale-95 transition-all shadow-[0_0_40px_rgba(0,223,130,0.35)] uppercase tracking-[0.18em] text-[11px] cursor-pointer"
              >
                Crear cuenta gratis
              </button>
              <Link
                href="/recintos"
                className="w-full sm:w-auto px-8 md:px-10 py-3.5 md:py-4 bg-white/3 text-white font-black rounded-md border border-white/12 hover:bg-white/8 transition-all uppercase tracking-[0.18em] text-[11px] backdrop-blur-xl text-center"
              >
                Tengo un recinto
              </Link>
            </div>

            <ul className="flex flex-col md:flex-row md:flex-wrap items-center justify-center md:justify-start gap-x-4 md:gap-x-6 gap-y-2 pt-2 md:pt-1">
              {trustPoints.map((point) => (
                <li key={point} className="flex items-center gap-2 text-[10px] md:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <HugeiconsIcon icon={Tick02Icon} className="w-3 md:w-3.5 h-3 md:h-3.5 text-[#00df82] shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* RIGHT — captura real de la app en un celular */}
          <div className="relative animate-in fade-in slide-in-from-bottom-8 duration-700 stagger-2 py-6">{/* Vertical, sin rotar: rotarlo remuestrea los píxeles y la captura pierde nitidez */}
            <PhoneMockup
              screens={APP_SCREENS}
              width={APP_SHOT.width}
              height={APP_SHOT.height}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
