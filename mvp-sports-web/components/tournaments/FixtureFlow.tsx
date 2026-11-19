"use client";
// Flujo del fixture de un torneo: validación, sorteo animado y revisión (cuadro, calendario y posiciones).
// El sorteo es lógica pura en utils/fixtureDraw; las vistas están en ./fixture/FixtureViews.
import { useEffect, useRef, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/services/client/firebase";
import ModalPortal from "@/components/ui/ModalPortal";
import { generateFixture } from "@/utils/fixture";
import { beginDraw, clearPair, drawFinished, drawNext, drawRequirements, pairComplete, type DrawState } from "@/utils/fixtureDraw";
import { DrawStep, Hero, PairsPanel, ReviewStep, Stepper, ValidationStep, type ReelState, type ReviewView, type Step } from "./fixture/FixtureViews";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function FixtureFlow({ tournament, onClose, onSaved }: { tournament: any; onClose: () => void; onSaved: () => void }) {
  const [step, setStep] = useState<Step>(tournament.fixture ? "review" : "validation");
  const [fixture, setFixture] = useState<any>(tournament.fixture || null);
  const [draw, setDraw] = useState<DrawState | null>(null);
  const [reel, setReel] = useState<ReelState>({ phase: "idle", name: null });
  const [pairsOpen, setPairsOpen] = useState(false);
  const [view, setView] = useState<ReviewView>("calendar");
  const [round, setRound] = useState(1);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  // Al cerrar, se cancelan el giro y las pausas del bolillero
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((id) => { window.clearTimeout(id); window.clearInterval(id); });
  }, []);

  const requirements = drawRequirements(tournament);

  const startDrawing = () => {
    setDraw(beginDraw(tournament.teams || []));
    setSaveError(null);
    setStep("draw");
  };

  // Giro (~5 s), pausa con el nombre (~5 s) y luego el equipo va a su lugar en el VS
  const pickBall = () => {
    if (!draw || reel.phase !== "idle" || drawFinished(draw) || pairComplete(draw)) return;
    const names = draw.remaining.map((t) => t.name);
    const ball = draw.remaining[0];
    let i = 0;
    setReel({ phase: "spinning", name: null });
    const spin = window.setInterval(() => { setReel({ phase: "spinning", name: names[i % names.length] }); i++; }, 130);
    const stop = window.setTimeout(() => {
      window.clearInterval(spin);
      setReel({ phase: "blink", name: ball.name });
      const place = window.setTimeout(() => {
        setDraw((prev) => (prev ? drawNext(prev) : prev));
        setReel({ phase: "idle", name: null });
      }, 5000);
      timers.current.push(place);
    }, 5000);
    timers.current.push(spin, stop);
  };

  // El fixture se guarda antes de mostrarlo: si falla, el sorteo queda como estaba y se puede reintentar
  const finalize = async () => {
    if (!draw || !drawFinished(draw) || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const result = generateFixture(tournament.type, draw.drawn);
      await updateDoc(doc(db, "tournaments", tournament.id), { fixture: result, status: "active" });
      setFixture(result);
      setStep("review");
      setRound(1);
      setView("calendar");
      onSaved();
    } catch (e) {
      console.error("Guardar fixture", e);
      setSaveError("No se pudo guardar el fixture. Revisa tu conexión y vuelve a intentar.");
    } finally {
      setSaving(false);
    }
  };

  const stepOrder: Step[] = ["validation", "draw", "review"];
  const stepIndex = stepOrder.indexOf(step);

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md" onClick={onClose}>
        <div role="dialog" aria-modal="true" aria-label={`Fixture de ${tournament?.name || "torneo"}`} onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-[#0B0F19] w-full max-w-6xl rounded-md shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col max-h-[92vh]">
          <header className="flex items-center justify-between gap-3 px-6 pt-6 pb-5 border-b border-slate-100 dark:border-white/5">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-500 mb-0.5">Panel de competición</p>
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight font-heading">{tournament?.name}</h3>
            </div>
            <button aria-label="Cerrar" onClick={onClose} className="p-2 bg-slate-100 dark:bg-white/5 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white">✕</button>
          </header>

          <Stepper step={step} />

          <div className="flex-1 overflow-y-auto p-6 min-h-[540px] flex flex-col">
            {step === "validation" && (
              <>
                <Hero tournament={tournament} />
                <ValidationStep tournament={tournament} requirements={requirements} onStart={startDrawing} />
              </>
            )}

            {step === "draw" && draw && (
              <DrawStep tournament={tournament} draw={draw} reel={reel} saving={saving} saveError={saveError}
                onPick={pickBall}
                onNextPair={() => setDraw((d) => (d ? clearPair(d) : d))}
                onFinalize={finalize}
                onOpenPairs={() => setPairsOpen(true)} />
            )}

            {step === "review" && fixture && (
              <ReviewStep tournament={tournament} fixture={fixture} view={view} round={round} onView={setView} onRound={setRound} />
            )}
          </div>

          <footer className="flex items-center justify-between px-6 py-3 border-t border-slate-100 dark:border-white/5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            <span>Paso {stepIndex + 1} de 3</span>
            {step === "draw" && draw && <span>{draw.pairs.length} partidos formados</span>}
          </footer>
        </div>
      </div>
      {pairsOpen && draw && <PairsPanel draw={draw} onClose={() => setPairsOpen(false)} />}
    </ModalPortal>
  );
}
