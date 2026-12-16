"use client";
import { useState } from "react";
import SectionHeading from "./SectionHeading";
import { usePlans } from "./usePlans";

const formatPrice = (n: number) => new Intl.NumberFormat("es-CL").format(n);

// Modelo v3: la cuota es fija y no hay comisión por reserva. Lo que cambia con el volumen es el costo por reserva.
export default function PlanSimulator() {
  const { plans } = usePlans();
  const [reservas, setReservas] = useState(300);

  const costoPorReserva = (cuota: number) => (reservas > 0 ? Math.round(cuota / reservas) : cuota);

  return (
    <section className="py-16 md:py-24 lg:py-28 relative overflow-hidden bg-slate-950/40">
      <div className="absolute top-1/2 left-0 w-[500px] h-[500px] bg-emerald-500/5 blur-[120px] rounded-full -translate-y-1/2 pointer-events-none" aria-hidden="true" />

      <div className="container relative z-10 px-4 md:px-6">
        <SectionHeading
          eyebrow="Simulador"
          title={
            <>
              ¿CUÁNTO TE <span className="text-gradient">CUESTA</span> CADA RESERVA?
            </>
          }
          description="Pagas la misma cuota sin importar cuántas reservas recibas. Mueve el control para ver cuánto te cuesta cada reserva en cada plan."
        />

        <div className="max-w-2xl mx-auto mb-6 md:mb-12 p-4 md:p-8 rounded-md bg-slate-900/50 backdrop-blur-sm border border-white/5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <label htmlFor="reservas" className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Reservas al mes
              </label>
              <span className="text-base font-black text-white font-mono">{reservas}</span>
            </div>
            <input
              id="reservas"
              type="range"
              min="10"
              max="1000"
              step="10"
              value={reservas}
              onChange={(e) => setReservas(Number(e.target.value))}
              className="w-full h-2 rounded-md appearance-none cursor-pointer bg-slate-700/50 accent-emerald-500 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-md [&::-webkit-slider-thumb]:bg-emerald-500 [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-emerald-500/40"
            />
            <div className="flex justify-between text-[10px] text-slate-600 font-bold mt-2 font-mono">
              <span>10</span><span>250</span><span>500</span><span>750</span><span>1000</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 max-w-5xl mx-auto">
          {plans.map((plan) => {
            const cuota = Number(plan.price || 0);
            return (
              <div key={plan.id} className="rounded-md p-4 md:p-6 border bg-slate-900/40 border-white/5">
                <div className="flex items-center justify-between mb-2.5 md:mb-4">
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">{plan.name}</h3>
                </div>
                <div className="space-y-1.5 md:space-y-2.5 text-xs md:text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400 text-xs">Cuota mensual</span>
                    <span className="text-white font-bold font-mono">${formatPrice(cuota)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 text-xs">Comisión por reserva</span>
                    <span className="text-emerald-400 font-bold font-mono">0%</span>
                  </div>
                  <div className="h-px bg-white/5" />
                  <div className="flex justify-between">
                    <span className="text-slate-400 text-xs">Costo por reserva</span>
                    <span className="font-black font-mono text-emerald-400">${formatPrice(costoPorReserva(cuota))}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs md:text-sm text-slate-400 font-medium mt-5 md:mt-8">
          Con <span className="text-white font-black font-mono">{reservas}</span> reservas al mes, el plan Básico te cuesta{" "}
          <span className="text-emerald-400 font-black font-mono">${formatPrice(costoPorReserva(Number(plans.find((p) => p.id === "basic")?.price || 0)))}</span>{" "}
          por reserva.
        </p>
      </div>
    </section>
  );
}
