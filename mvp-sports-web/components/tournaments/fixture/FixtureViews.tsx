"use client";
// Vistas del flujo del fixture: pasos, mesa del sorteo, emparejamientos y revisión (cuadro, calendario, posiciones).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon, ArrowRight01Icon, BarChartIcon, Cancel01Icon, CheckmarkCircle02Icon, RefreshIcon, ShieldCheckIcon, TrophyIcon, UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { stageName, standings } from "@/utils/fixture";
import { initials, leftover, pairComplete, drawFinished, type DrawRequirement, type DrawState } from "@/utils/fixtureDraw";
import { sportIcon, sportStyle, formatCLP } from "../sport";

export type Step = "validation" | "draw" | "review";
export type ReviewView = "calendar" | "bracket" | "standings";
export interface ReelState { phase: "idle" | "spinning" | "blink"; name: string | null }

type IconType = typeof TrophyIcon;
const Ico = ({ icon, className = "w-4 h-4" }: { icon: IconType; className?: string }) => <HugeiconsIcon icon={icon} className={className} strokeWidth={1.8} />;

const STEPS: { key: Step; label: string; icon: IconType }[] = [
  { key: "validation", label: "Validación", icon: ShieldCheckIcon },
  { key: "draw", label: "Sorteo", icon: RefreshIcon },
  { key: "review", label: "Fixture", icon: TrophyIcon },
];

export function Stepper({ step }: { step: Step }) {
  const current = STEPS.findIndex((s) => s.key === step);
  return (
    <ol className="flex items-center gap-4 px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/40 dark:bg-white/1" aria-label="Pasos del fixture">
      {STEPS.map((s, i) => {
        const cur = i === current, done = i < current;
        return (
          <li key={s.key} aria-current={cur ? "step" : undefined} className="flex items-center gap-3 flex-1 last:flex-none">
            <div className={`flex items-center gap-2.5 ${cur ? "text-amber-500" : done ? "text-emerald-600 dark:text-[#00df82]" : "text-slate-400"}`}>
              <span className={`w-9 h-9 rounded-md flex items-center justify-center border ${done ? "bg-emerald-500 border-emerald-500 text-white" : cur ? "bg-amber-500 border-amber-500 text-white" : "bg-white dark:bg-white/5 border-slate-200 dark:border-white/10"}`}>
                {done ? <Ico icon={CheckmarkCircle02Icon} /> : <Ico icon={s.icon} />}
              </span>
              <span className="leading-tight">
                <span className={`block text-[11px] font-black uppercase tracking-widest ${cur || done ? "text-slate-900 dark:text-white" : "text-slate-400"}`}>{s.label}</span>
                <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">{done ? "Completado" : cur ? "En curso" : `Paso ${i + 1}`}</span>
              </span>
            </div>
            {i < STEPS.length - 1 && <span className={`flex-1 h-px ${done ? "bg-emerald-500" : "bg-slate-200 dark:bg-white/10"}`} />}
          </li>
        );
      })}
    </ol>
  );
}

export function Hero({ tournament }: { tournament: any }) {
  const type = tournament?.type === "liga" ? "Liga" : tournament?.type === "eliminacion" ? "Eliminación directa" : "Grupos + Playoffs";
  return (
    <div className={`relative overflow-hidden rounded-md bg-linear-to-br ${sportStyle(tournament?.sport).gradient} p-6 mb-6 shrink-0`}>
      <div className="absolute -right-6 -bottom-10 opacity-10">{sportIcon(tournament?.sport, "w-32 h-32 text-white")}</div>
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/80 mb-1">Fixture del torneo</p>
          <h2 className="text-lg font-black uppercase text-white tracking-tight font-heading">{tournament?.name}</h2>
          <p className="text-[10px] font-bold text-white/90 uppercase mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <span className="flex items-center gap-1.5"><Ico icon={TrophyIcon} className="w-3 h-3" /> {tournament?.sport || "Deporte"}</span>
            <span className="flex items-center gap-1.5"><Ico icon={BarChartIcon} className="w-3 h-3" /> {type}</span>
            <span className="flex items-center gap-1.5"><Ico icon={UserGroupIcon} className="w-3 h-3" /> {tournament?.teams?.length || 0} equipos</span>
          </p>
        </div>
        <div className="flex gap-2.5">
          <div className="px-4 py-2.5 rounded-md bg-white/15 border border-white/25 text-center min-w-[90px]">
            <p className="text-[9px] font-black uppercase text-white/80 tracking-widest">Premio 1°</p>
            <p className="text-[11px] font-black text-white truncate max-w-[140px] uppercase">{tournament?.prize1 || "---"}</p>
          </div>
          <div className="px-4 py-2.5 rounded-md bg-white/15 border border-white/25 text-center min-w-[90px]">
            <p className="text-[9px] font-black uppercase text-white/80 tracking-widest">Inscripción</p>
            <p className="text-[11px] font-black text-white font-mono">${formatCLP(Number(tournament?.price) || 0)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ValidationStep({ tournament, requirements, onStart }: { tournament: any; requirements: DrawRequirement[]; onStart: () => void }) {
  const ready = requirements.every((r) => r.ok);
  return (
    <div className="flex-1 flex flex-col justify-center max-w-2xl mx-auto w-full space-y-6 py-4">
      <div className="text-center space-y-1.5">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-500">Estado del torneo</p>
        <h4 className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white font-heading">Antes de sortear</h4>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {requirements.map((r) => (
          <li key={r.key} className={`relative p-4 rounded-md border text-center ${r.ok ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"}`}>
            <span className={`mx-auto mb-2 w-9 h-9 rounded-md flex items-center justify-center ${r.ok ? "bg-emerald-500/10 text-emerald-600 dark:text-[#00df82]" : "bg-amber-500/10 text-amber-600"}`}>
              <Ico icon={r.ok ? CheckmarkCircle02Icon : ShieldCheckIcon} />
            </span>
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">{r.label}</p>
            <p className="text-[11px] font-semibold text-slate-500 mt-1 truncate">{r.detail}</p>
          </li>
        ))}
      </ul>
      {!ready && <p role="status" className="text-center text-xs font-semibold text-amber-600 dark:text-amber-400">Completa lo que falta para iniciar el sorteo.</p>}
      <button disabled={!ready} onClick={onStart}
        className="w-full bg-amber-500 text-white py-4 rounded-md text-[11px] font-black uppercase tracking-[0.2em] shadow-xl shadow-amber-500/25 hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5">
        <Ico icon={RefreshIcon} /> Iniciar sorteo de bolillas
      </button>
    </div>
  );
}

function Slot({ team, placeholder }: { team: { name: string } | null; placeholder: string }) {
  return (
    <div className={`rounded-lg border-2 p-5 text-center transition-all duration-300 ${team ? "border-white/70 bg-white text-slate-900 shadow-xl" : "border-dashed border-white/40 bg-white/10"}`}>
      {team ? (
        <div className="space-y-2">
          <div className="w-14 h-14 mx-auto rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-black font-heading">{initials(team.name)}</div>
          <p className="font-black uppercase text-sm truncate font-heading">{team.name}</p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="w-14 h-14 mx-auto rounded-full border-2 border-dashed border-white/40 flex items-center justify-center text-white/50 text-xl font-black">?</div>
          <p className="text-white/70 font-black uppercase text-[10px] tracking-widest">{placeholder}</p>
        </div>
      )}
    </div>
  );
}

export function DrawStep(props: {
  tournament: any; draw: DrawState; reel: ReelState; saving: boolean; saveError: string | null;
  onPick: () => void; onNextPair: () => void; onFinalize: () => void; onOpenPairs: () => void;
}) {
  const { tournament, draw, reel, saving, saveError, onPick, onNextPair, onFinalize, onOpenPairs } = props;
  const st = sportStyle(tournament?.sport);
  const total = draw.drawn.length + draw.remaining.length;
  const confirmed = pairComplete(draw);
  const finished = drawFinished(draw);
  const odd = leftover(draw);
  const spinning = reel.phase !== "idle";
  return (
    <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-500">Sorteo de bolillas</p>
          <h4 className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white font-heading mt-1">Emparejamiento en vivo</h4>
        </div>
        <div className="flex items-center gap-2.5 text-[10px] font-black uppercase">
          <span className="px-3 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-[#00df82]">{draw.pairs.length} emparejados</span>
          <span className="px-3 py-2 rounded-md bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300">{draw.remaining.length} por sortear</span>
        </div>
      </div>
      <div className="w-full h-2 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={draw.drawn.length} aria-label="Bolillas sacadas">
        <div className="h-full bg-linear-to-r from-amber-500 to-orange-500 transition-all duration-500" style={{ width: `${total ? (draw.drawn.length / total) * 100 : 0}%` }} />
      </div>

      <div className={`relative overflow-hidden rounded-md border border-white/20 bg-linear-to-br ${st.gradient} p-6 shadow-2xl`}>
        <div className="relative z-10 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white font-heading">Mesa de sorteo</p>
            <span className="px-3 py-1.5 rounded-md bg-white/15 border border-white/25 text-white text-[10px] font-black uppercase tracking-widest">{draw.drawn.length} / {total} bolillas</span>
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-6">
            <Slot team={draw.pair[0]} placeholder="Esperando equipo" />
            <div className="flex flex-col items-center gap-2"><span className="w-12 h-12 rounded-full bg-white text-slate-900 font-black text-sm flex items-center justify-center shadow-xl">VS</span></div>
            <Slot team={draw.pair[1]} placeholder="Esperando equipo" />
          </div>

          {confirmed && !finished ? (
            <div className="flex flex-col items-center gap-3.5" role="status">
              <p className="px-6 py-3 rounded-md bg-white/15 border border-white/30 text-white text-[11px] font-black uppercase tracking-widest">¡Partido #{draw.pairs.length + 1} formado!</p>
              <button onClick={onNextPair} className="px-12 py-4 rounded-full bg-white text-slate-900 font-black text-[11px] uppercase tracking-[0.25em] shadow-xl active:scale-95 flex items-center gap-3">
                Siguiente sorteo <Ico icon={ArrowRight01Icon} className="w-5 h-5" />
              </button>
            </div>
          ) : !finished ? (
            <div className="flex flex-col items-center gap-4 w-full">
              <div className="relative w-full max-w-md rounded-lg border-2 border-white/30 bg-black/50 px-6 py-4 text-center" aria-live="polite">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/60 mb-1">Bolillero</p>
                <div className="h-16 flex items-center justify-center">
                  {reel.phase === "spinning" ? <span className="text-3xl font-black uppercase text-white font-heading">{reel.name || "•••"}</span>
                    : reel.phase === "blink" ? <span className="text-3xl font-black uppercase text-white font-heading animate-pulse">{reel.name}</span>
                    : <span className="text-3xl font-black uppercase text-white/25 font-heading">?</span>}
                </div>
              </div>
              <button onClick={onPick} disabled={spinning}
                className="px-14 py-4 rounded-full bg-white text-slate-900 font-black text-[11px] uppercase tracking-[0.25em] shadow-[0_0_45px_rgba(255,255,255,0.4)] active:scale-95 transition-all disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed flex items-center gap-3">
                <Ico icon={RefreshIcon} className="w-5 h-5" />
                {reel.phase === "spinning" ? "Sorteando…" : reel.phase === "blink" ? `¡${reel.name} confirmado!` : "Sacar bolilla"}
              </button>
            </div>
          ) : (
            <p className="text-center text-xs font-black uppercase text-white/80 tracking-widest">Todas las bolillas fueron sacadas{odd ? ` · ${odd.name} queda libre` : ""}</p>
          )}
        </div>
      </div>

      <button onClick={onOpenPairs} className="w-full flex items-center justify-between px-5 py-4 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 hover:border-amber-400/50 transition-all">
        <span className="text-left">
          <span className="block text-[11px] font-black uppercase text-slate-900 dark:text-white tracking-tight">Emparejamientos formados</span>
          <span className="block text-[10px] font-bold uppercase text-slate-400 tracking-widest">Ver los partidos del sorteo</span>
        </span>
        <span className="flex items-center gap-2"><span className="px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-500 text-xs font-black font-mono">{draw.pairs.length}</span><Ico icon={ArrowRight01Icon} className="w-4 h-4 text-slate-400" /></span>
      </button>

      {finished && (
        <div className="space-y-2">
          <button onClick={onFinalize} disabled={saving} className="w-full max-w-xl mx-auto block bg-emerald-500 dark:bg-[#00df82] text-white dark:text-black py-4 rounded-md text-[11px] font-black uppercase tracking-[0.2em] shadow-2xl hover:brightness-110 active:scale-95 transition-all disabled:opacity-60">
            {saving ? "Guardando fixture…" : "Confirmar fixture y lanzar torneo"}
          </button>
          {saveError && <p role="alert" className="text-center text-xs font-semibold text-red-500">{saveError}</p>}
        </div>
      )}
    </div>
  );
}

export function PairsPanel({ draw, onClose }: { draw: DrawState; onClose: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Emparejamientos" className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md" onClick={onClose}>
      <div className="bg-white dark:bg-[#0B0F19] w-full max-w-lg rounded-md shadow-2xl border border-slate-200 dark:border-white/10 flex flex-col max-h-[80vh]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 pt-6 pb-5 border-b border-slate-100 dark:border-white/5">
          <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight font-heading">Emparejamientos</h3>
          <button aria-label="Cerrar" onClick={onClose} className="p-2 bg-slate-100 dark:bg-white/5 rounded-md text-slate-400"><Ico icon={Cancel01Icon} className="w-4 h-4" /></button>
        </div>
        <ol className="flex-1 overflow-y-auto p-5 space-y-2">
          {draw.pairs.map(([a, b], i) => (
            <li key={i} className="flex items-center gap-3 p-3.5 rounded-md border border-slate-100 dark:border-white/10 text-[11px] font-black uppercase">
              <span className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-500 flex items-center justify-center font-mono shrink-0">{i + 1}</span>
              <span className="truncate flex-1 text-slate-900 dark:text-white">{a.name}</span>
              <span className="text-amber-500 italic shrink-0">VS</span>
              <span className="truncate flex-1 text-right text-slate-900 dark:text-white">{b.name}</span>
            </li>
          ))}
          {draw.pairs.length === 0 && <li className="py-12 text-center text-[11px] font-black uppercase text-slate-400 tracking-widest">Aún no hay emparejamientos</li>}
        </ol>
      </div>
    </div>
  );
}

export function ReviewStep(props: { tournament: any; fixture: any; view: ReviewView; round: number; onView: (v: ReviewView) => void; onRound: (r: number) => void }) {
  const { tournament, fixture, view, round, onView, onRound } = props;
  const knockout = tournament?.type === "eliminacion";
  const matches: any[] = fixture?.matches || [];
  const totalRounds: number = fixture?.totalRounds || 1;
  const inRound = (r: number) => matches.filter((m) => m.round === r);
  const st = sportStyle(tournament?.sport);
  const tabs: { key: ReviewView; label: string; count: number }[] = [
    { key: "calendar", label: "Calendario", count: inRound(round).length },
    { key: "bracket", label: knockout ? "Cuadro" : "Rondas", count: matches.length },
    { key: "standings", label: "Posiciones", count: standings(matches).length },
  ];
  return (
    <div className="flex-1 flex flex-col space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-white/2">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className={`w-11 h-11 rounded-md bg-linear-to-br ${st.gradient} flex items-center justify-center text-white shrink-0`}>{sportIcon(tournament?.sport, "w-6 h-6")}</div>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-500 mb-0.5">Fixture del torneo</p>
            <h3 className="text-sm font-black uppercase text-slate-900 dark:text-white truncate font-heading">{tournament?.name}</h3>
          </div>
        </div>
        <span className="px-3 py-1.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[10px] font-black uppercase">{tournament?.prize1 || "Sin premio"}</span>
      </div>

      <div role="tablist" aria-label="Vista del fixture" className="flex gap-1 border-b border-slate-100 dark:border-white/10">
        {tabs.map((t) => (
          <button key={t.key} role="tab" aria-selected={view === t.key} onClick={() => onView(t.key)}
            className={`pb-2.5 px-5 text-[11px] font-black uppercase tracking-widest border-b-2 flex items-center gap-2 ${view === t.key ? "border-amber-500 text-amber-500" : "border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-white"}`}>
            {t.label}<span className="px-1.5 py-0.5 rounded-md text-[9px] font-black font-mono bg-slate-100 dark:bg-white/5 text-slate-400">{t.count}</span>
          </button>
        ))}
      </div>

      {view === "bracket" && (
        <div className="flex gap-5 overflow-x-auto pb-4 pt-2 custom-scrollbar items-stretch">
          {Array.from({ length: totalRounds }).map((_, ri) => {
            const r = ri + 1, ms = inRound(r);
            return (
              <section key={r} aria-label={knockout ? stageName(totalRounds, r) : `Jornada ${r}`} className={`min-w-[240px] shrink-0 flex flex-col ${ri > 0 ? "border-l-2 border-dashed border-amber-200/50 dark:border-amber-500/20 pl-5" : ""}`}>
                <p className="text-center mb-4 text-[10px] font-black uppercase tracking-widest text-amber-600">{knockout ? stageName(totalRounds, r) : `Jornada ${r}`}</p>
                <div className="flex-1 flex flex-col justify-center gap-3">
                  {ms.map((m, i) => (
                    <div key={i} className="bg-white dark:bg-[#0B0F19] rounded-md border border-slate-200 dark:border-white/10 p-3 space-y-2 text-[11px] font-bold uppercase">
                      <div className="flex justify-between gap-2"><span className="truncate">{m.team1_name}</span><span className="font-mono">{m.score1 ?? "-"}</span></div>
                      <div className="h-px bg-slate-100 dark:bg-white/10" />
                      <div className="flex justify-between gap-2"><span className="truncate">{m.team2_name}</span><span className="font-mono">{m.score2 ?? "-"}</span></div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {view === "calendar" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {inRound(round).map((m, idx) => (
              <article key={idx} className="bg-white dark:bg-[#0B0F19] p-5 rounded-md border border-slate-200 dark:border-white/10 space-y-4">
                <div className="flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest font-mono">
                  <span>#{idx + 1}{m.stage ? ` · ${m.stage}` : ""}{m.group ? ` · ${m.group}` : ""}</span>
                  <span className={m.status === "finished" ? "text-emerald-600" : "text-amber-600"}>{m.status === "finished" ? "Finalizado" : "Próximamente"}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-center">
                  <p className="flex-1 text-[10px] font-bold uppercase truncate text-slate-900 dark:text-white">{m.team1_name}</p>
                  <p className="text-xl font-black font-mono text-slate-950 dark:text-white shrink-0">{m.score1 ?? "-"} <span className="text-slate-300 text-xs italic">VS</span> {m.score2 ?? "-"}</p>
                  <p className="flex-1 text-[10px] font-bold uppercase truncate text-slate-900 dark:text-white">{m.team2_name}</p>
                </div>
              </article>
            ))}
          </div>
          <nav aria-label="Jornadas" className="flex items-center justify-center gap-5 pt-6 border-t border-slate-100 dark:border-white/5">
            <button aria-label="Jornada anterior" onClick={() => onRound(Math.max(1, round - 1))} disabled={round <= 1} className="p-3 rounded-md bg-slate-100 dark:bg-white/5 disabled:opacity-20"><Ico icon={ArrowLeft01Icon} className="w-5 h-5" /></button>
            <div className="flex items-center gap-2">
              {Array.from({ length: totalRounds }).map((_, i) => (
                <button key={i} aria-current={round === i + 1 ? "true" : undefined} onClick={() => onRound(i + 1)}
                  className={`w-9 h-9 rounded-md text-[11px] font-black ${round === i + 1 ? "bg-amber-500 text-white" : "bg-slate-100 dark:bg-white/5 text-slate-400"}`}>{i + 1}</button>
              ))}
            </div>
            <button aria-label="Jornada siguiente" onClick={() => onRound(Math.min(totalRounds, round + 1))} disabled={round >= totalRounds} className="p-3 rounded-md bg-slate-100 dark:bg-white/5 disabled:opacity-20"><Ico icon={ArrowRight01Icon} className="w-5 h-5" /></button>
          </nav>
        </>
      )}

      {view === "standings" && (() => {
        const names = [...new Set(matches.map((m) => m.group).filter(Boolean))] as string[];
        const sections = names.length ? names.map((g) => ({ title: g, ms: matches.filter((m) => m.group === g) })) : [{ title: "", ms: matches }];
        return (
          <div className="space-y-6">
            {sections.map((sec) => {
              const table = standings(sec.ms);
              return (
                <div key={sec.title || "tabla"} className="max-w-2xl mx-auto w-full space-y-2">
                  {sec.title && <p className="text-[11px] font-black uppercase tracking-widest text-amber-600">{sec.title}</p>}
                  <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-white/10">
                    <table className="w-full text-left text-[11px] font-bold uppercase min-w-[420px]">
                      <caption className="sr-only">Tabla de posiciones {sec.title}</caption>
                      <thead className="bg-slate-50/50 dark:bg-white/2 text-[10px] font-black text-slate-400 tracking-widest">
                        <tr><th scope="col" className="px-4 py-3">#</th><th scope="col" className="px-4 py-3">Equipo</th><th scope="col" className="px-3 py-3 text-center">PJ</th><th scope="col" className="px-3 py-3 text-center">G</th><th scope="col" className="px-3 py-3 text-center">E</th><th scope="col" className="px-3 py-3 text-center">P</th><th scope="col" className="px-3 py-3 text-center">DG</th><th scope="col" className="px-4 py-3 text-center">Pts</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {table.length === 0 ? (
                          <tr><td colSpan={8} className="px-4 py-14 text-center text-[10px] text-slate-400 tracking-widest">Sin resultados registrados aún</td></tr>
                        ) : table.map((s, i) => (
                          <tr key={s.id} className={i < 3 ? "bg-amber-500/5" : ""}>
                            <td className="px-4 py-3 font-mono font-black text-slate-400">{i + 1}</td>
                            <td className="px-4 py-3 truncate max-w-[180px] text-slate-900 dark:text-white">{s.name}</td>
                            <td className="px-3 py-3 text-center font-mono">{s.pj}</td>
                            <td className="px-3 py-3 text-center font-mono">{s.pg}</td>
                            <td className="px-3 py-3 text-center font-mono">{s.pe}</td>
                            <td className="px-3 py-3 text-center font-mono">{s.pp}</td>
                            <td className="px-3 py-3 text-center font-mono">{s.gf - s.gc}</td>
                            <td className="px-4 py-3 text-center font-mono font-black text-amber-600 dark:text-amber-400">{s.pts}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}
    </div>
  );
}
