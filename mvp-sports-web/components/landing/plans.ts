export interface PlanFeatures {
  topPosition?: boolean;
  marketing?: boolean;
  multiRecinto?: boolean;
  analytics?: boolean;
  support?: boolean;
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
    features: {},
  },
  {
    id: "pro",
    name: "Pro",
    price: 34990,
    commission: 0,
    priorityScore: 60,
    // Pro: reportes avanzados, cupones y prioridad en búsquedas (marketing y prioridad no están en el texto de la oferta)
    features: { analytics: true, marketing: true, topPosition: true },
  },
  {
    id: "elite",
    name: "Club",
    price: 54990,
    commission: 0,
    priorityScore: 100,
    // Club: todo Pro + multisede y soporte prioritario
    features: { analytics: true, marketing: true, topPosition: true, multiRecinto: true, support: true },
  },
];

export const sortPlans = (plans: PlanConfig[]) =>
  [...plans].sort((a, b) => a.price - b.price);