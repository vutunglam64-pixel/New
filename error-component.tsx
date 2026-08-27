import type { ErrorComponentProps } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";

export function AppErrorComponent({ error }: ErrorComponentProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-6 text-center text-foreground">
      <span className="text-danger" aria-hidden="true">
        <TriangleAlert className="size-10" strokeWidth={1.6} />
      </span>
      <h1 className="text-lg font-semibold tracking-tight">Có lỗi xảy ra</h1>
      <p className="max-w-md text-sm break-words text-muted">
        {error.message || "Không tải được trang. Thử tải lại."}
      </p>
    </main>
  );
}
