import type { Metadata } from "next";
import VenueLanding from "@/components/landing/VenueLanding";

export const metadata: Metadata = {
  title: "MVP Sports para recintos | Software de reservas de canchas sin comisión",
  description:
    "Reservas y pagos online para tu recinto de futbolito y pádel. Cuota mensual fija sin comisión por reserva, 14 días gratis y 60 días de garantía.",
  alternates: { canonical: "/recintos" },
};

export default function RecintosPage() {
  return <VenueLanding />;
}
