export type ScanVerdict = "clean" | "suspicious" | "blocked";

export type ScanCheck = {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
};

export type ScanReport = {
  verdict: ScanVerdict;
  summary: string;
  sha256: string;
  sizeBytes: number;
  fileCount: number;
  packageHint: string | null;
  permissions: string[];
  checks: ScanCheck[];
};
