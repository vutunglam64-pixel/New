import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { createGlyph } from "@/lib/vault";

const MAX = 24000;

export function GlyphComposer() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const count = [...body].length;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) {
      toast.error("Dán nội dung trước");
      return;
    }
    setBusy(true);
    try {
      await createGlyph({ data: { title, body } });
      setTitle("");
      setBody("");
      toast.success("Đã cất vào kho");
      await router.invalidate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không lưu được");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="surface rounded-[28px] p-5 sm:p-7">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-medium tracking-tight">Dán ký tự</h2>
          <p className="mt-1 text-sm text-muted">
            Công khai — mọi người xem, sao chép, tải về.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-subtle">
          {count.toLocaleString("vi-VN")} / {MAX.toLocaleString("vi-VN")}
        </span>
      </div>
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value.slice(0, 80))}
        placeholder="Tiêu đề (không bắt buộc)"
        maxLength={80}
        className="mb-3"
      />
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value.slice(0, MAX))}
        placeholder="Dán văn bản, unicode, khung kẻ, bộ gõ…"
        className="min-h-44 font-mono text-[13px]"
      />
      <div className="mt-4 flex justify-end">
        <Button type="submit" disabled={busy || !body.trim()}>
          {busy ? "Đang cất…" : "Cất vào kho"}
        </Button>
      </div>
    </form>
  );
}
