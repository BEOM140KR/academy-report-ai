export const MAX_MEMO_LENGTH = 1000;

export const REPORT_TONES = ["default", "warm", "concise"] as const;
export type ReportTone = (typeof REPORT_TONES)[number];
export const TONE_LABELS: Record<ReportTone, string> = {
  default: "기본",
  warm: "다정하게",
  concise: "간결하게",
};
