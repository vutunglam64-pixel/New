import { useNavigate } from "@tanstack/react-router";
import { FileArchive, Link2, LoaderCircle, Upload } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ScanReportView } from "@/components/scan-report";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ScanReport } from "@/lib/apk-types";
import { cn } from "@/lib/utils";

type UploadResult = {
  stored: boolean;
  token: string | null;
  report: ScanReport;
};

export function ApkDropzone() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [phase, setPhase] = useState<"idle" | "uploading" | "scanning" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [lookup, setLookup] = useState("");
  const [copied, setCopied] = useState(false);

  function extractToken(raw: string) {
    const t = raw.trim();
    const m = t.match(/\/a\/([A-Za-z0-9]+)/);
    if (m) return m[1];
    if (/^[A-Za-z0-9]{12,}$/.test(t)) return t;
    return null;
  }

  function openLookup(e: FormEvent) {
    e.preventDefault();
    const token = extractToken(lookup);
    if (!token) {
      toast.error("Dán URL hoặc mã APK");
      return;
    }
    void navigate({ to: "/a/$token", params: { token } });
  }

  function pick(file: File | undefined) {
    if (!file) return;
    if (!/\.apk$/i.test(file.name)) {
      toast.error("Chỉ nhận file .apk");
      return;
    }
    void upload(file);
  }

  function upload(file: File) {
    setResult(null);
    setPhase("uploading");
    setProgress(0);
    const fd = new FormData();
    fd.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/apk/upload");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setProgress(Math.round((ev.loaded / ev.total) * 86));
      }
    };
    xhr.onload = () => {
      setPhase("scanning");
      setProgress(94);
      window.setTimeout(() => {
        try {
          const json = JSON.parse(xhr.responseText) as UploadResult & { error?: string };
          if (xhr.status >= 400) {
            throw new Error(json.error || "Tải lên thất bại");
          }
          setResult(json);
          setPhase("done");
          setProgress(100);
          if (json.stored) toast.success("Đã khóa APK — giữ URL cẩn thận");
          else toast.error("File bị chặn sau khi quét");
        } catch (err) {
          setPhase("idle");
          toast.error(err instanceof Error ? err.message : "Tải lên thất bại");
        }
      }, 480);
    };
    xhr.onerror = () => {
      setPhase("idle");
      toast.error("Mất kết nối khi tải lên");
    };
    xhr.send(fd);
  }

  const shareUrl =
    result?.token && typeof window !== "undefined"
      ? `${window.location.origin}/a/${result.token}`
      : result?.token
        ? `/a/${result.token}`
        : "";

  async function copyUrl() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Đã sao chép URL");
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      toast.error("Không sao chép được");
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={openLookup} className="flex gap-2">
        <Input
          value={lookup}
          onChange={(e) => setLookup(e.target.value)}
          placeholder="Dán URL APK riêng để mở"
          className="flex-1"
        />
        <Button type="submit" variant="outline" className="shrink-0 px-4">
          Mở
        </Button>
      </form>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files[0]);
        }}
        className={cn(
          "relative overflow-hidden rounded-[28px] px-5 py-10 text-center transition-[box-shadow,background-color] duration-200 sm:px-8 sm:py-12",
          "bg-card",
          drag
            ? "shadow-[0_0_0_1px_rgb(244_241_234_/_0.28)]"
            : "shadow-[0_0_0_1px_rgb(244_241_234_/_0.08)]",
        )}
      >
        {phase === "uploading" || phase === "scanning" ? (
          <div className="mx-auto flex max-w-sm flex-col items-center">
            <div className="relative mb-5 size-16">
              <div className="scan-ring absolute inset-0 rounded-full opacity-80" />
              <div className="absolute inset-[3px] rounded-full bg-card" />
              <LoaderCircle className="absolute inset-0 m-auto size-6 animate-spin text-foreground" />
            </div>
            <p className="text-sm font-medium">
              {phase === "uploading" ? "Đang đưa file lên" : "Đang quét virus"}
            </p>
            <p className="mt-1 text-xs text-muted">
              {phase === "scanning"
                ? "Cấu trúc ZIP · Manifest · Zip bomb · Quyền nguy hiểm"
                : `${progress}%`}
            </p>
            <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-foreground/10">
              <div
                className="h-full rounded-full bg-foreground transition-[width] duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <FileArchive className="mx-auto mb-4 size-8 text-muted" strokeWidth={1.4} />
            <h2 className="font-display text-xl font-medium tracking-tight">Thả file APK</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Không hiện trên bảng tin. Sau khi quét, bạn nhận URL riêng — chỉ ai có
              liên kết mới mở và tải được.
            </p>
            <div className="mt-6 flex justify-center">
              <Button type="button" onClick={() => inputRef.current?.click()}>
                <Upload className="size-4" />
                Chọn file .apk
              </Button>
            </div>
            <p className="mt-3 text-xs text-subtle">Tối đa 8 MB · quét heuristic trên máy chủ</p>
            <input
              ref={inputRef}
              type="file"
              accept=".apk,application/vnd.android.package-archive"
              className="hidden"
              onChange={(e) => {
                pick(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </>
        )}
      </div>

      {result ? (
        <div className="surface rounded-[28px] p-5 sm:p-7">
          <ScanReportView report={result.report} />
          {result.stored && result.token ? (
            <div className="mt-6 rounded-[20px] bg-card-2 p-4 shadow-[0_0_0_1px_rgb(244_241_234_/_0.08)]">
              <p className="text-xs tracking-[0.16em] text-subtle uppercase">URL riêng</p>
              <p className="mt-2 break-all font-mono text-sm text-foreground">{shareUrl}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Liên kết này không xuất hiện trước cộng đồng. Giữ nó, hoặc gửi đúng người cần.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button onClick={copyUrl} className="sm:flex-1">
                  <Link2 className="size-4" />
                  {copied ? "Đã chép URL" : "Sao chép URL"}
                </Button>
                <Button
                  variant="outline"
                  className="sm:flex-1"
                  onClick={() =>
                    void navigate({ to: "/a/$token", params: { token: result.token! } })
                  }
                >
                  Mở trang APK
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-5 text-sm text-danger">File không được lưu.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
