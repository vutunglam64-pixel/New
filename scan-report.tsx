import { Check, Minus, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import type { ScanReport } from "@/lib/apk-types";
import { cn, formatBytes } from "@/lib/utils";

const ICONS = {
  clean: ShieldCheck,
  suspicious: ShieldAlert,
  blocked: ShieldX,
};

const TONE = {
  clean: "text-safe",
  suspicious: "text-warn",
  blocked: "text-danger",
};

export function ScanReportView({ report }: { report: ScanReport }) {
  const Icon = ICONS[report.verdict];
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 size-5 shrink-0", TONE[report.verdict])} strokeWidth={1.7} />
        <div>
          <p className={cn("text-sm font-medium", TONE[report.verdict])}>
            {report.verdict === "clean"
              ? "Sạch cấu trúc"
              : report.verdict === "suspicious"
                ? "Đáng ngờ"
                : "Bị chặn"}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{report.summary}</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <Meta label="Kích thước" value={formatBytes(report.sizeBytes)} />
        <Meta label="File trong gói" value={String(report.fileCount)} />
        <Meta label="Gói" value={report.packageHint ?? "—"} />
        <Meta label="SHA-256" value={`${report.sha256.slice(0, 12)}…`} mono />
      </dl>
      <ul className="space-y-2">
        {report.checks.map((c) => (
          <li
            key={c.id}
            className="flex gap-3 rounded-xl bg-card-2 px-3.5 py-2.5 shadow-[0_0_0_1px_rgb(244_241_234_/_0.06)]"
          >
            {c.ok ? (
              <Check className="mt-0.5 size-4 shrink-0 text-safe" strokeWidth={1.8} />
            ) : (
              <Minus className="mt-0.5 size-4 shrink-0 text-warn" strokeWidth={1.8} />
            )}
            <div className="min-w-0">
              <p className="text-sm text-foreground">{c.label}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      {report.permissions.length > 0 ? (
        <p className="text-xs leading-relaxed text-subtle">
          Quyền đọc được: {report.permissions.join(" · ")}
        </p>
      ) : null}
    </div>
  );
}

function Meta({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl bg-card-2 px-3 py-2.5 shadow-[0_0_0_1px_rgb(244_241_234_/_0.06)]">
      <dt className="text-[10px] tracking-[0.16em] text-subtle uppercase">{label}</dt>
      <dd className={cn("mt-1 truncate text-foreground", mono && "font-mono")}>{value}</dd>
    </div>
  );
}
