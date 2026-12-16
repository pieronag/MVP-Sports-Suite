"use client";
import Image from "next/image";
import SectionHeading from "./SectionHeading";
import { usePlans } from "./usePlans";
import { PLAN_CAPACITY, PLAN_INCLUDES } from "./plans";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";

const WHATSAPP_NUMBER = "56950194398";

const formatPrice = (n: number) => new Intl.NumberFormat("es-CL").format(n);

export default function Pricing() {
  const { plans } = usePlans();

  const openWhatsApp = (planName: string, price: number) => {
    const msg = encodeURIComponent(
      `Hola, quiero información sobre el ${planName} ($${formatPrice(price)}/mes)`
    );
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank", "noopener,noreferrer");
  };

  return (
    <section id="planes" className="py-16 md:py-24 lg:py-28 relative overflow-hidden bg-slate-950/40">
      <Image quality={90} src="/landing/textura-pasto.webp" alt="" fill sizes="100vw" className="object-cover opacity-20 pointer-events-none" />
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-slate-950 via-slate-950/70 to-slate-950 pointer-events-none" />
      <div className="absolute top-1/3 right-0 w-[600px] h-[600px] bg-[#00df82]/5 blur-[120px] rounded-full pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-emerald-500/5 blur-[100px] rounded-full pointer-events-none" aria-hidden="true" />

      <div className="container relative z-10 px-4 md:px-6">
        <SectionHeading
          eyebrow="Planes"
          title={
            <>
              ELIGE TU <span className="text-gradient">PLAN</span>
            </>
          }
          description="Elige el plan que se ajuste a tu recinto. Precios claros, sin sorpresas. Todos incluyen panel de administración, app para jugadores y soporte técnico."
        />

        <div className="flex md:grid md:grid-cols-3 md:max-w-5xl md:mx-auto gap-4 md:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-4 px-4 pt-4 pb-4 md:mx-0 md:px-0 md:pt-0 md:pb-0 [scrollbar-width:none]">
          {plans.map((plan, idx) => {
            // El plan Pro es el recomendado: es el que incluye la prueba gratis de 14 días
            const isRecommended = plan.id === "pro";
            const capacity = PLAN_CAPACITY[plan.id];
            const includes = PLAN_INCLUDES[plan.id];
            return (
              <div
                key={plan.id}
                style={{ animationDelay: `${idx * 80}ms` }}
                className={`relative w-[84%] sm:w-[60%] md:w-auto shrink-0 snap-center rounded-md p-6 md:p-7 transition-all duration-300 group hover:-translate-y-1 flex flex-col animate-in fade-in slide-in-from-bottom-6 ${
                  isRecommended
                    ? "bg-linear-to-b from-emerald-500/15 to-slate-900 border-2 border-emerald-500/40 shadow-[0_0_40px_rgba(16,185,129,0.15)]"
                    : "bg-slate-900/50 backdrop-blur-sm border border-white/5 hover:border-white/20"
                }`}
              >
                {isRecommended && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-md bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-emerald-500/30">
                    Recomendado
                  </div>
                )}

                <div className="pt-2">
                  <h3 className="text-base font-black text-white uppercase tracking-wider mb-2">
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white font-mono">${formatPrice(plan.price)}</span>
                    <span className="text-xs text-slate-500 font-semibold">/mes</span>
                  </div>
                  <p className="text-[11px] font-bold tracking-wide mt-1 text-emerald-400">
                    Sin comisión por reserva
                  </p>
                  {capacity && (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {[capacity.venues, capacity.courts].map((text) => (
                        <span
                          key={text}
                          className="rounded-md bg-white/5 border border-white/10 px-2.5 py-2 text-[11px] font-bold text-white text-center leading-tight"
                        >
                          {text}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="h-px bg-white/5 my-6" />

                <div className="mb-7 flex-1">
                  {includes?.intro && (
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-3">{includes.intro}</p>
                  )}
                  <ul className="space-y-3">
                    {(includes?.items ?? []).map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 bg-emerald-500/20 text-emerald-400">
                          <HugeiconsIcon icon={Tick02Icon} className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </span>
                        <span className="text-xs font-medium text-slate-200 leading-5">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => openWhatsApp(plan.name, plan.price)}
                  className={`w-full py-3.5 rounded-md text-[11px] font-black uppercase tracking-[0.15em] transition-all active:scale-[0.98] cursor-pointer ${
                    isRecommended
                      ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30 hover:bg-emerald-400"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  Contratar
                </button>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-10 space-y-2">
          <p className="text-sm text-slate-200 font-semibold">14 días gratis en cualquier plan, sin pagar cuota.</p>
          <p className="text-xs text-slate-400 font-medium">Garantía de 60 días al terminar la prueba: si no ahorras tiempo ni sube tu ocupación, no pagas el mes siguiente. Se usa una vez por recinto.</p>
        </div>

        <p className="text-center text-xs text-slate-500 font-medium mt-12 max-w-xl mx-auto leading-relaxed">
          ¿Dudas?{" "}
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#00df82] hover:underline font-bold"
          >
            Escríbenos a WhatsApp
          </a>
        </p>
      </div>
    </section>
  );
}
