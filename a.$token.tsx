import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Download, Link2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ScanReportView } from "@/components/scan-report";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { getApkMeta } from "@/lib/vault";
import { formatBytes, timeAgo } from "@/lib/utils";

export const Route = createFileRoute("/a/$token")({
  loader: async ({ params }) => {
    const item = await getApkMeta({ data: { token: params.token } });
    if (!item) throw notFound();
    return item;
  },
  notFoundComponent: ApkMissing,
  component: ApkPage,
});

function ApkMissing() {
  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader solid />
      <main className="mx-auto flex max-w-lg flex-col items-center px-5 pt-32 text-center">
        <p className="text-sm text-muted">Không có APK tại địa chỉ này.</p>
        <Link
          to="/"
          hash="apk"
          className="mt-6 text-sm text-foreground underline-offset-4 hover:underline"
        >
          Về ngăn APK
        </Link>
      </main>
    </div>
  );
}

function ApkPage() {
  const item = Route.useLoaderData();
  const [copied, setCopied] = useState(false);
  const href = `/api/apk/${item.token}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("Đã sao chép URL");
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      toast.error("Không sao chép được");
    }
  }

  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader solid />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-24 sm:px-8">
        <Link
          to="/"
          hash="apk"
          className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Ngăn APK
        </Link>
        <header className="mt-8">
          <p className="text-xs tracking-[0.22em] text-subtle uppercase">APK riêng</p>
          <h1 className="font-display mt-2 break-all text-2xl font-medium tracking-tight sm:text-3xl">
            {item.filename}
          </h1>
          <p className="mt-2 font-mono text-xs tabular-nums text-subtle">
            {formatBytes(item.sizeBytes)} · {timeAgo(item.createdAt)}
          </p>
        </header>

        <div className="mt-8 flex flex-col gap-2 sm:flex-row">
          <Button asChild className="sm:flex-1">
            <a href={href}>
              <Download className="size-4" />
              Tải APK
            </a>
          </Button>
          <Button variant="outline" onClick={copyLink} className="sm:flex-1">
            <Link2 className="size-4" />
            {copied ? "Đã chép URL" : "Sao chép URL"}
          </Button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted">
          Trang này không nằm trên bảng tin công khai. Chỉ người có đúng URL mới vào được.
        </p>

        <div className="surface mt-10 rounded-[28px] p-5 sm:p-7">
          <ScanReportView report={item.scanReport} />
        </div>
      </main>
    </div>
  );
}
