export interface PlanFeatures {
  topPosition?: boolean;
  marketing?: boolean;
  multiRecinto?: boolean;
  analytics?: boolean;
  support?: boolean;
  staff?: boolean;
  tournaments?: boolean;
  academy?: boolean;
}

export interface PlanConfig {
  id: string;
  name: string;
  price: number;
  commission: number;
  priorityScore: number;
  features: PlanFeatures;
}

export const FEATURE_LABELS: { key: keyof PlanFeatures; label: string }[] = [
  { key: "topPosition", label: "Prioridad en búsquedas" },
  { key: "multiRecinto", label: "Multi-recinto" },
  { key: "analytics", label: "Análisis de datos" },
  { key: "marketing", label: "Cupones y marketing" },
  { key: "support", label: "Soporte 24/7" },
];

// Oferta v3 (founder/offer.md): cuota fija mensual, 0% de comisión en todos los planes.
// El id "elite" se mantiene porque los recintos ya contratados lo tienen guardado; se muestra como "Club".
export const DEFAULT_PLANS: PlanConfig[] = [
  {
    id: "basic",
    name: "Básico",
    price: 24990,
    commission: 0,
    priorityScore: 30,
    features: { staff: false, tournaments: false, academy: false },
  },
  {
    id: "pro",
    name: "Pro",
    price: 34990,
    commission: 0,
    priorityScore: 60,
    // Pro: reportes avanzados, cupones y prioridad en búsquedas (marketing y prioridad no están en el texto de la oferta)
    features: { analytics: true, marketing: true, topPosition: true, staff: true, tournaments: false, academy: false },
  },
  {
    id: "elite",
    name: "Club",
    price: 54990,
    commission: 0,
    priorityScore: 100,
    // Club: todo Pro + multisede y soporte prioritario
    features: { analytics: true, marketing: true, topPosition: true, multiRecinto: true, support: true, staff: true, tournaments: true, academy: true },
  },
];

// Para qué tamaño de recinto es cada plan (founder/offer.md v3). Va por id porque los planes guardados en Firestore no traen este dato.
export const PLAN_CAPACITY: Record<string, { venues: string; courts: string }> = {
  basic: { venues: "1 recinto", courts: "Hasta 4 canchas" },
  pro: { venues: "1 recinto", courts: "De 5 a 8 canchas" },
  elite: { venues: "Varios recintos", courts: "9 canchas o más" },
};

// Lo que incluye cada plan en la landing (founder/offer.md v3). Cada plan suma sobre el anterior.
export const PLAN_INCLUDES: Record<string, { intro?: string; items: string[] }> = {
  basic: {
    items: [
      "Calendario de reservas por cancha",
      "Reservas y pagos online 24/7",
      "Check-in con código QR",
      "Precios por horario y día",
      "Caja diaria y facturas",
      "Reportes básicos",
      "App para tus jugadores",
    ],
  },
  pro: {
    intro: "Todo lo del Básico, más:",
    items: [
      "Personal y roles (recepción, mánager)",
      "Reportes avanzados y análisis de datos",
      "Cupones y promociones",
      "Prioridad en búsquedas de la app",
    ],
  },
  elite: {
    intro: "Todo lo del Pro, más:",
    items: [
      "Torneos e inscripciones online",
      "Academias y clases",
      "Varios recintos en un solo panel",
      "Personal sin límite",
      "Soporte prioritario 24/7",
    ],
  },
};

export const sortPlans = (plans: PlanConfig[]) =>
  [...plans].sort((a, b) => a.price - b.price);