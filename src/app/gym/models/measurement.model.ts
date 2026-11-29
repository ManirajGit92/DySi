export interface BodyMeasurementEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPct: number;
  muscleMassKg: number;
  bmi: number;
  chestCm: number;
  waistCm: number;
  hipCm: number;
  bicepsCm: number;
  thighCm: number;
  forearmCm: number;
  neckCm: number;
  calfCm: number;
  visceralFat?: number | null;
  bodyWaterPct?: number | null;
  verifiedMedicalData?: boolean;
  notes?: string;
}

export interface ProgressPhoto {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  label: string;
  imageUrl: string;
  notes?: string;
}
