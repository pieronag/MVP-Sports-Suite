import React from "react";
import { SoccerIcon, PadelIcon, TennisIcon, BasketballIcon, VolleyballIcon } from "../icons/SportsIcons";
import Image from "next/image";
import SectionHeading from "./SectionHeading";

const featured = [
  { name: "Futbolito", kicker: "Pasto sintético · noche", src: "/landing/futbolito-noche.webp", alt: "Cancha de futbolito iluminada de noche", accent: "text-lime-400" },
  { name: "Pádel", kicker: "Canchas de vidrio", src: "/landing/padel-jugadores.webp", alt: "Cancha de pádel con paletas junto a la red al atardecer", accent: "text-blue-400" },
];

const sports = [
  { name: "Fútbol", icon: SoccerIcon, accent: "text-emerald-400", glow: "hover:shadow-[0_0_30px_-8px_rgba(16,185,129,0.5)]", ring: "border-emerald-500/20" },
  { name: "Futbolito", icon: SoccerIcon, accent: "text-lime-400", glow: "hover:shadow-[0_0_30px_-8px_rgba(132,204,22,0.5)]", ring: "border-lime-500/20" },
  { name: "Pádel", icon: PadelIcon, accent: "text-blue-400", glow: "hover:shadow-[0_0_30px_-8px_rgba(59,130,246,0.5)]", ring: "border-blue-500/20" },
  { name: "Tenis", icon: TennisIcon, accent: "text-amber-400", glow: "hover:shadow-[0_0_30px_-8px_rgba(245,158,11,0.5)]", ring: "border-amber-500/20" },
  { name: "Básquetbol", icon: BasketballIcon, accent: "text-orange-400", glow: "hover:shadow-[0_0_30px_-8px_rgba(249,115,22,0.5)]", ring: "border-orange-500/20" },
  { name: "Vóleibol", icon: VolleyballIcon, accent: "text-purple-400", glow: "hover:shadow-[0_0_30px_-8px_rgba(168,85,247,0.5)]", ring: "border-purple-500/20" },
];

export default function SupportedSports() {
  return (
    <section id="deportes" className="scroll-mt-24 py-16 md:py-24 lg:py-28 relative z-10 border-y border-slate-800/50 bg-slate-900/30">
      <div className="container mx-auto px-4 md:px-6">
        <SectionHeading
          align="center"
          eyebrow="Ecosistema deportivo"
          title={
            <>
              UN DEPORTE, <span className="text-gradient">UNA PLATAFORMA.</span>
            </>
          }
          description="Futbolito, pádel y más: cada recinto publica sus canchas, horarios y precios, y tú reservas todo desde la misma app."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {featured.map((f) => (
            <figure key={f.name} className="relative overflow-hidden rounded-md border border-white/10 aspect-video group">
              <Image
                quality={95}
                src={f.src}
                alt={f.alt}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
              <figcaption className="absolute bottom-0 left-0 p-5 md:p-6">
                <span className={`block text-[10px] font-black uppercase tracking-[0.2em] ${f.accent}`}>{f.kicker}</span>
                <span className="block text-xl md:text-2xl font-black text-white uppercase tracking-tight">{f.name}</span>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {sports.map((sport) => {
            const Icon = sport.icon;
            return (
              <div
                key={sport.name}
                className={`group flex flex-col items-center justify-center gap-4 p-6 rounded-md bg-slate-900/50 border ${sport.ring} hover:border-white/20 transition-all duration-300 hover:-translate-y-1.5 ${sport.glow}`}
              >
                <Icon className={`w-12 h-12 ${sport.accent} transition-transform duration-300 group-hover:scale-110`} />
                <span className="text-slate-300 font-black text-xs sm:text-sm tracking-wider uppercase group-hover:text-white transition-colors text-center">
                  {sport.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
