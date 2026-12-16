// Versiones pregeneradas por scripts/resize-phone-screens.cjs (más el original a 1170px).
// El navegador elige la que calza con la pantalla: achicar 4x una captura animada la deja borrosa.
const SCREEN_WIDTHS = [300, 600, 900, 1170];
const ORIGINAL_WIDTH = 1170;

function withWidth(src: string, w: number): string {
  return w === ORIGINAL_WIDTH ? src : src.replace(/\.webp$/, `-${w}.webp`);
}

type Screen = { src: string; alt: string };

type Props = {
  screens: Screen[];
  width: number;
  height: number;
};

// Cada pantalla se muestra este tiempo; el ciclo completo es screens.length × SCREEN_SECONDS
const SCREEN_SECONDS = 4;

// Barra de estado de un celular: hora a la izquierda; señal, wifi y batería a la derecha
function StatusBar() {
  return (
    <div aria-hidden="true" className="relative z-10 flex items-center justify-between h-9 px-6 bg-[#050a14] text-white">
      <span className="text-[12px] font-semibold tracking-tight tabular-nums">20:30</span>
      <span className="flex items-center gap-1.5">
        {/* Señal */}
        <svg viewBox="0 0 18 12" className="h-2.5 w-auto" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="0.8" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="0.8" />
          <rect x="10" y="3" width="3" height="9" rx="0.8" />
          <rect x="15" y="0" width="3" height="12" rx="0.8" />
        </svg>
        {/* Wifi */}
        <svg viewBox="0 0 16 12" className="h-2.5 w-auto" fill="currentColor">
          <path d="M8 2.2c2.4 0 4.6.9 6.3 2.5l1.2-1.3A10.6 10.6 0 0 0 8 .4 10.6 10.6 0 0 0 .5 3.4l1.2 1.3A8.8 8.8 0 0 1 8 2.2Z" />
          <path d="M8 5.6c1.5 0 2.8.5 3.9 1.5l1.2-1.3A7.4 7.4 0 0 0 8 3.8a7.4 7.4 0 0 0-5.1 2l1.2 1.3c1.1-1 2.4-1.5 3.9-1.5Z" />
          <path d="M8 9a2 2 0 0 1 1.5.6L8 11.3 6.5 9.6A2 2 0 0 1 8 9Z" />
        </svg>
        {/* Batería */}
        <span className="flex items-center">
          <span className="relative h-[11px] w-[22px] rounded-[3px] border border-white/60 p-[1.5px]">
            <span className="block h-full w-[80%] rounded-[1.5px] bg-white" />
          </span>
          <span className="ml-[1px] h-1 w-[1.5px] rounded-r bg-white/60" />
        </span>
      </span>
    </div>
  );
}

// Marco de celular para mostrar una captura real de la app (no una pantalla inventada)
export default function PhoneMockup({ screens, width, height }: Props) {
  const cycle = screens.length * SCREEN_SECONDS;
  return (
    <div className="relative mx-auto w-[250px] sm:w-[270px] lg:w-[290px]">
      <div aria-hidden="true" className="absolute -inset-10 rounded-full bg-[#00df82]/20 blur-[90px]" />
      {/* Botones laterales */}
      <span aria-hidden="true" className="absolute -left-[3px] top-28 h-8 w-[3px] rounded-l bg-slate-600" />
      <span aria-hidden="true" className="absolute -left-[3px] top-40 h-12 w-[3px] rounded-l bg-slate-600" />
      <span aria-hidden="true" className="absolute -right-[3px] top-36 h-16 w-[3px] rounded-r bg-slate-600" />
      <div className="relative rounded-[2.8rem] p-[10px] bg-linear-to-b from-slate-600 via-slate-800 to-slate-900 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(255,255,255,0.12)]">
        <div className="relative overflow-hidden rounded-[2.2rem] bg-slate-950 ring-1 ring-black">
          <StatusBar />
          {/* Isla dinámica */}
          <div aria-hidden="true" className="absolute top-2 left-1/2 -translate-x-1/2 z-20 h-[22px] w-[84px] rounded-full bg-black" />
          {/* Pantallas reales de la app que se van turnando */}
          <div className="relative" style={{ aspectRatio: `${width} / ${height}` }}>
            {screens.map((s, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- srcset propio: versiones sin pérdida a 1x/2x/3x
              <img
                key={s.src}
                src={withWidth(s.src, 600)}
                srcSet={SCREEN_WIDTHS.map((w) => `${withWidth(s.src, w)} ${w}w`).join(", ")}
                // Ancho visible de la pantalla: el marco menos sus 10px de borde por lado
                sizes="(min-width: 1024px) 270px, (min-width: 640px) 250px, 230px"
                alt={s.alt}
                width={width}
                height={height}
                decoding="async"
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                className="phone-screen absolute inset-0 h-full w-full object-cover object-top"
                style={{
                  animationDuration: `${cycle}s`,
                  animationDelay: `${i * SCREEN_SECONDS - SCREEN_SECONDS * 0.15}s`,
                  opacity: i === 0 ? 1 : 0,
                }}
              />
            ))}
          </div>
          {/* Franja inferior con la barra de inicio, para que no tape el menú de la app */}
          <div aria-hidden="true" className="relative h-5 bg-[#060a14] grid place-items-center">
            <span className="h-1 w-24 rounded-full bg-white/70" />
          </div>
        </div>
      </div>
    </div>
  );
}
