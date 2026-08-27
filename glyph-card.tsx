import { Link } from "@tanstack/react-router";
import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { GlyphListItem } from "@/lib/vault";
import { downloadBlob, slugFilename, timeAgo } from "@/lib/utils";

export function GlyphCard({
  item,
  body,
}: {
  item: GlyphListItem;
  body?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      if (body) {
        await navigator.clipboard.writeText(body);
      } else {
        const { getGlyph } = await import("@/lib/vault");
        const full = await getGlyph({ data: { id: item.id } });
        if (!full) throw new Error("Không tìm thấy");
        await navigator.clipboard.writeText(full.body);
      }
      setCopied(true);
      toast.success("Đã sao chép");
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      toast.error("Không sao chép được");
    }
  }

  async function download() {
    try {
      let content = body;
      if (!content) {
        const { getGlyph } = await import("@/lib/vault");
        const full = await getGlyph({ data: { id: item.id } });
        if (!full) throw new Error("Không tìm thấy");
        content = full.body;
      }
      downloadBlob(
        slugFilename(item.title, `kho-${item.id}`),
        new Blob([content], { type: "text/plain;charset=utf-8" }),
      );
      toast.success("Đang tải về");
    } catch {
      toast.error("Không tải được");
    }
  }

  return (
    <article className="surface surface-hover flex flex-col rounded-[28px] p-5 sm:p-6">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="truncate text-sm font-medium text-foreground">
          {item.title || "Không tiêu đề"}
        </h3>
        <span className="shrink-0 font-mono text-[11px] tabular-nums text-subtle">
          {item.charCount.toLocaleString("vi-VN")} kt · {timeAgo(item.createdAt)}
        </span>
      </div>
      <Link
        to="/g/$id"
        params={{ id: item.id }}
        className="fade-mask mb-5 block max-h-36 overflow-hidden font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-all text-muted"
      >
        {item.preview}
      </Link>
      <div className="mt-auto flex gap-2">
        <Button variant="outline" size="sm" onClick={copy} className="flex-1">
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Đã chép" : "Sao chép"}
        </Button>
        <Button variant="ghost" size="sm" onClick={download} className="flex-1">
          <Download className="size-3.5" />
          Tải về
        </Button>
      </div>
    </article>
  );
}
