import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { getGlyph } from "@/lib/vault";
import { downloadBlob, slugFilename, timeAgo } from "@/lib/utils";

export const Route = createFileRoute("/g/$id")({
  loader: async ({ params }) => {
    const item = await getGlyph({ data: { id: params.id } });
    if (!item) throw notFound();
    return item;
  },
  notFoundComponent: GlyphMissing,
  component: GlyphPage,
});

function GlyphMissing() {
  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader solid />
      <main className="mx-auto flex max-w-lg flex-col items-center px-5 pt-32 text-center">
        <p className="text-sm text-muted">Không tìm thấy ký tự này.</p>
        <Link to="/" className="mt-6 text-sm text-foreground underline-offset-4 hover:underline">
          Về kho
        </Link>
      </main>
    </div>
  );
}

function GlyphPage() {
  const item = Route.useLoaderData();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(item.body);
      setCopied(true);
      toast.success("Đã sao chép");
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      toast.error("Không sao chép được");
    }
  }

  function download() {
    downloadBlob(
      slugFilename(item.title, `kho-${item.id}`),
      new Blob([item.body], { type: "text/plain;charset=utf-8" }),
    );
    toast.success("Đang tải về");
  }

  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader solid />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-24 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Kho
        </Link>
        <header className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-medium tracking-tight">
              {item.title || "Không tiêu đề"}
            </h1>
            <p className="mt-2 font-mono text-xs tabular-nums text-subtle">
              {item.charCount.toLocaleString("vi-VN")} ký tự · {timeAgo(item.createdAt)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={copy}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Đã chép" : "Sao chép"}
            </Button>
            <Button onClick={download}>
              <Download className="size-4" />
              Tải về
            </Button>
          </div>
        </header>
        <pre className="surface mt-10 overflow-x-auto whitespace-pre-wrap break-all rounded-[28px] p-5 font-mono text-[13px] leading-relaxed text-foreground sm:p-7">
          {item.body}
        </pre>
      </main>
    </div>
  );
}
