export const MATERIALS = [
  "PLA",
  "PETG",
  "TPU",
  "ABS",
  "ASA",
  "PA",
  "PC",
  "PLA-CF",
  "PETG-CF",
  "PA-CF",
] as const;

export type Material = (typeof MATERIALS)[number];

/** Shop defaults in USD per kilogram. Replace these when the owner gives real spool prices. */
export const FILAMENT_USD_PER_KG: Record<Material, number> = {
  PLA: 18,
  PETG: 20,
  TPU: 28,
  ABS: 20,
  ASA: 24,
  PA: 45,
  PC: 40,
  "PLA-CF": 35,
  "PETG-CF": 38,
  "PA-CF": 55,
};

export const PRICING_DEFAULTS = {
  printerCostUsd: 549,
  printerLifeHours: 4000,
  powerKw: 0.2,
  electricityUsdPerKwh: 0.16,
  maintenanceUsdPerHour: 0.3,
  laborUsdPerHour: 35,
  designUsdPerHour: 60,
  setupMinutes: 15,
  minutesPerPlate: 8,
  failureRate: 0.08,
  baseWastePercent: 8,
  wastePercentPerColorChange: 3,
  maxWastePercent: 35,
  markup: 2.2,
  minimumOrderUsd: 25,
  rushMultiplier: 1.5,
  buildVolumeMm: 256,
} as const;

export type QuoteInput = {
  grams: number;
  printHours: number;
  material: Material;
  quantity: number;
  plates: number;
  rush: boolean;
  designHours: number;
  postProcessMinutes: number;
  colorChanges: number;
  filamentUsdPerKg?: number;
  printerCostUsd?: number;
  electricityUsdPerKwh?: number;
};

export type QuoteResult = {
  currency: "USD";
  material: Material;
  quantity: number;
  plates: number;
  rush: boolean;
  filamentGrams: number;
  wastePercent: number;
  costUsd: number;
  priceUsd: number;
  minimumApplied: boolean;
  breakdown: {
    materialUsd: number;
    failureAllowanceUsd: number;
    electricityUsd: number;
    depreciationUsd: number;
    maintenanceUsd: number;
    laborUsd: number;
    designUsd: number;
  };
  assumptions: {
    filamentUsdPerKg: number;
    printerCostUsd: number;
    electricityUsdPerKwh: number;
    powerKw: number;
    laborUsdPerHour: number;
    markup: number;
    minimumOrderUsd: number;
    buildVolumeMm: number;
  };
  notes: string[];
};

function money(value: number): number {
  return Math.round(value * 100) / 100;
}

export function quoteJob(input: QuoteInput): QuoteResult {
  if (!(input.grams > 0) || !(input.printHours > 0)) {
    throw new Error("grams and printHours must be greater than 0.");
  }
  if (!(input.quantity >= 1) || !(input.plates >= 1)) {
    throw new Error("quantity and plates must be at least 1.");
  }

  const filamentUsdPerKg = input.filamentUsdPerKg ?? FILAMENT_USD_PER_KG[input.material];
  const printerCostUsd = input.printerCostUsd ?? PRICING_DEFAULTS.printerCostUsd;
  const electricityUsdPerKwh =
    input.electricityUsdPerKwh ?? PRICING_DEFAULTS.electricityUsdPerKwh;
  const wastePercent = Math.min(
    PRICING_DEFAULTS.maxWastePercent,
    PRICING_DEFAULTS.baseWastePercent +
      input.colorChanges * PRICING_DEFAULTS.wastePercentPerColorChange,
  );
  const filamentGrams = input.grams * (1 + wastePercent / 100);
  const materialUsd = filamentGrams * (filamentUsdPerKg / 1000);
  const failureAllowanceUsd = materialUsd * PRICING_DEFAULTS.failureRate;
  const billedHours = input.printHours * (1 + PRICING_DEFAULTS.failureRate);
  const electricityUsd = PRICING_DEFAULTS.powerKw * billedHours * electricityUsdPerKwh;
  const depreciationUsd =
    (printerCostUsd / PRICING_DEFAULTS.printerLifeHours) * billedHours;
  const maintenanceUsd = PRICING_DEFAULTS.maintenanceUsdPerHour * billedHours;
  const laborMinutes =
    PRICING_DEFAULTS.setupMinutes +
    PRICING_DEFAULTS.minutesPerPlate * input.plates +
    input.postProcessMinutes;
  const laborUsd = (laborMinutes / 60) * PRICING_DEFAULTS.laborUsdPerHour;
  const designUsd = input.designHours * PRICING_DEFAULTS.designUsdPerHour;
  const costUsd =
    materialUsd +
    failureAllowanceUsd +
    electricityUsd +
    depreciationUsd +
    maintenanceUsd +
    laborUsd +
    designUsd;
  const markedUp = costUsd * PRICING_DEFAULTS.markup * (input.rush ? PRICING_DEFAULTS.rushMultiplier : 1);
  const minimumApplied = markedUp < PRICING_DEFAULTS.minimumOrderUsd;
  const priceUsd = Math.ceil(Math.max(markedUp, PRICING_DEFAULTS.minimumOrderUsd));

  const notes = [
    "Price uses total sliced grams and total machine hours for the whole job.",
    "Filament prices, printer cost, and power are planning defaults until the owner replaces them.",
    `A P2S build volume is a ${PRICING_DEFAULTS.buildVolumeMm} mm cube. Parts larger than that need a split and a fit check.`,
  ];
  if (input.colorChanges > 0) {
    notes.push("Color changes add purge waste. Confirm the slicer's flushed grams before promising this price.");
  }
  if (input.rush) {
    notes.push("Rush adds 50% and only applies when the shop can start within 24 hours.");
  }
  if (minimumApplied) {
    notes.push(`The $${PRICING_DEFAULTS.minimumOrderUsd} minimum order was applied.`);
  }

  return {
    currency: "USD",
    material: input.material,
    quantity: input.quantity,
    plates: input.plates,
    rush: input.rush,
    filamentGrams: money(filamentGrams),
    wastePercent,
    costUsd: money(costUsd),
    priceUsd,
    minimumApplied,
    breakdown: {
      materialUsd: money(materialUsd),
      failureAllowanceUsd: money(failureAllowanceUsd),
      electricityUsd: money(electricityUsd),
      depreciationUsd: money(depreciationUsd),
      maintenanceUsd: money(maintenanceUsd),
      laborUsd: money(laborUsd),
      designUsd: money(designUsd),
    },
    assumptions: {
      filamentUsdPerKg,
      printerCostUsd,
      electricityUsdPerKwh,
      powerKw: PRICING_DEFAULTS.powerKw,
      laborUsdPerHour: PRICING_DEFAULTS.laborUsdPerHour,
      markup: PRICING_DEFAULTS.markup,
      minimumOrderUsd: PRICING_DEFAULTS.minimumOrderUsd,
      buildVolumeMm: PRICING_DEFAULTS.buildVolumeMm,
    },
    notes,
  };
}
