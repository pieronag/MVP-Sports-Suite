import SectionHeading from "./SectionHeading";

type Item = { q: string; a: string };
type Group = { title: string; items: Item[] };

// Respuestas alineadas con /terms: si cambian los términos, actualizar aquí también
const GROUPS: Group[] = [
  {
    title: "Para recintos",
    items: [
      {
        q: "¿MVP Sports cobra comisión por reserva?",
        a: "No. Pagas una cuota mensual fija según tu plan y nada más, ni por las reservas que haces tú ni por las que llegan desde la app.",
      },
      {
        q: "¿Cuándo me llega la plata de las reservas?",
        a: "El pago va directo a la cuenta de Mercado Pago de tu recinto. MVP Sports no recibe ni retiene ese dinero; los plazos de liberación son los de tu cuenta de Mercado Pago.",
      },
      {
        q: "¿Cómo funciona la prueba gratis?",
        a: "Los primeros 14 días desde que creas tu recinto no se cobra cuota. La primera factura descuenta la parte del mes que cubrió la prueba.",
      },
      {
        q: "¿Y si no me sirve?",
        a: "Tienes garantía: durante los 60 días siguientes a la prueba puedes pedirla desde Pagos y Planes si MVP Sports no te ahorró tiempo ni subió tu ocupación, y ese mes siguiente no se cobra. Se usa una vez por recinto.",
      },
      {
        q: "¿Puedo sacar una cancha de la venta?",
        a: "Sí. Desde Canchas la bloqueas, por ejemplo por mantenimiento, y esas horas dejan de ofrecerse en la app. Antes de bloquear, el panel te avisa si hay reservas vigentes.",
      },
      {
        q: "¿Necesito instalar algo?",
        a: "No. El panel funciona en el navegador del computador, la tablet o el celular de recepción, y el QR se valida con la cámara del mismo equipo.",
      },
    ],
  },
  {
    title: "Para jugadores",
    items: [
      {
        q: "¿Cuánto cuesta usar la app?",
        a: "Crear tu cuenta es gratis. Solo pagas la cancha que reservas, al precio que publica el recinto.",
      },
      {
        q: "¿Cómo pago?",
        a: "Online con Mercado Pago, con débito, crédito o saldo. Los datos de tu tarjeta van directo a Mercado Pago: MVP Sports nunca los ve.",
      },
      {
        q: "¿Puedo cancelar?",
        a: "Sí, desde la app, hasta 24 horas antes del partido: te devolvemos lo pagado menos un 3% de costos de procesamiento. Dentro de las 24 horas previas ya no se puede cancelar. Si el recinto cancela, se devuelve todo.",
      },
      {
        q: "¿Qué deportes puedo reservar?",
        a: "Futbolito y pádel, en los recintos que ya están en MVP Sports. Ves sus canchas, horarios libres y precios antes de pagar.",
      },
      {
        q: "¿Tengo que descargar una app?",
        a: "No es necesario. MVP Sports funciona desde el navegador del celular y, si quieres, lo agregas a tu pantalla de inicio para abrirlo como una app.",
      },
      {
        q: "¿Cómo entro al recinto?",
        a: "Muestras el QR de tu ticket en recepción y listo. Lo encuentras en Reservas dentro de la app.",
      },
    ],
  },
];

export default function Faq({ audience }: { audience: "players" | "venues" }) {
  const title = audience === "venues" ? "Para recintos" : "Para jugadores";
  const items = GROUPS.find((g) => g.title === title)?.items ?? [];
  return (
    <section id="preguntas" className="scroll-mt-24 py-16 md:py-24 lg:py-28 relative">
      <div className="container px-4 md:px-6">
        <SectionHeading
          eyebrow="Preguntas frecuentes"
          title={
            <>
              LO QUE TE VAS A <br />
              <span className="text-gradient">PREGUNTAR.</span>
            </>
          }
          description="Las respuestas cortas. El detalle completo está en los Términos."
        />

        {/* Dos columnas independientes: las preguntas van de a pares (mitad y mitad) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 lg:gap-x-6 items-start">
          {[items.slice(0, Math.ceil(items.length / 2)), items.slice(Math.ceil(items.length / 2))].map((list, col) => (
            <div key={`${title}-${col}`}>
              <div className="space-y-2">
                {list.map((it) => (
                  <details
                    key={it.q}
                    name="faq" /* acordeón: abrir una cierra la otra (comportamiento nativo de <details name>) */
                    className="group rounded-md border border-white/10 bg-slate-900/50 open:border-[#00df82]/30 open:bg-slate-900/80 transition-colors"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm md:text-[15px] font-bold text-white [&::-webkit-details-marker]:hidden">
                      {it.q}
                      <span
                        aria-hidden="true"
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-white/15 text-slate-300 transition-transform duration-300 group-open:rotate-45 group-open:border-[#00df82]/50 group-open:text-[#00df82]"
                      >
                        +
                      </span>
                    </summary>
                    <p className="px-5 pb-5 -mt-1 text-sm text-slate-400 leading-relaxed">{it.a}</p>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
