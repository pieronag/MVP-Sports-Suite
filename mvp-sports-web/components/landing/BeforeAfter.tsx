import Image from "next/image";
import SectionHeading from "./SectionHeading";

type Panel = {
  src: string;
  alt: string;
  focus: string; // encuadre de la foto (object-position)
  label: string;
  title: string;
  points: string[];
  tone: "before" | "after";
};

const panels: Panel[] = [
  {
    src: "/landing/problema-whatsapp.webp",
    alt: "Encargado de un recinto con el celular lleno de mensajes y un cuaderno de reservas con horas tachadas",
    focus: "object-[center_45%]",
    label: "Hoy",
    title: "WhatsApp, cuaderno y llamadas",
    points: [
      "Mensajes sin responder a las 11 de la noche",
      "Horas tachadas y reservas que se cruzan",
      "Jugadores que reservan, no llegan y no pagaron",
    ],
    tone: "before",
  },
  {
    src: "/landing/recepcion.webp",
    alt: "Recepción ordenada con una tablet que muestra la agenda de reservas frente a la cancha iluminada",
    focus: "object-[center_72%]",
    label: "Con MVP Sports",
    title: "Una agenda que se llena sola",
    points: [
      "El jugador reserva y paga online, a cualquier hora",
      "Cada hora se vende una sola vez: cero choques",
      "Recepción valida la entrada con el QR del ticket",
    ],
    tone: "after",
  },
];

export default function BeforeAfter() {
  return (
    <section id="antes-ahora" className="py-16 md:py-24 lg:py-28 relative">
      <div className="container px-4 md:px-6">
        <SectionHeading
          eyebrow="Para el recinto"
          title={
            <>
              DEJA EL CUADERNO. <br />
              <span className="text-gradient">LA AGENDA TRABAJA POR TI.</span>
            </>
          }
          description="Lo que hoy te quita las noches, resuelto en un solo panel."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {panels.map((p) => {
            const isAfter = p.tone === "after";
            return (
              <article
                key={p.label}
                className={`overflow-hidden rounded-md border bg-slate-900/60 flex flex-col ${
                  isAfter ? "border-[#00df82]/35" : "border-white/10"
                }`}
              >
                <div className="relative aspect-16/10">
                  <Image
                    src={p.src}
                    alt={p.alt}
                    fill
                    quality={95}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className={`object-cover ${p.focus}`}
                  />
                  <span
                    className={`absolute top-4 left-4 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-[0.2em] shadow-lg ${
                      isAfter ? "bg-[#00df82] text-slate-950" : "bg-slate-950/85 text-slate-200 border border-white/10"
                    }`}
                  >
                    {p.label}
                  </span>
                </div>
                <div className="p-5 md:p-7 space-y-3 flex-1">
                  <h3 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight">{p.title}</h3>
                  <ul className="space-y-2">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex gap-2.5 text-sm md:text-[15px] text-slate-300 leading-snug">
                        <span aria-hidden="true" className={`font-black ${isAfter ? "text-[#00df82]" : "text-rose-400"}`}>
                          {isAfter ? "✓" : "✕"}
                        </span>
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
