import { createFileRoute } from "@tanstack/react-router";

const MAX_BYTES = 8 * 1024 * 1024;

export const Route = createFileRoute("/api/apk/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { getSql } = await import("@/lib/db");
        const { scanApk } = await import("@/lib/apk-scan.server");
        const { randomToken } = await import("@/lib/utils");

        const form = await request.formData();
        const file = form.get("file");
        if (!(file instanceof File)) {
          return Response.json({ error: "Thiếu file." }, { status: 400 });
        }
        if (file.size <= 0) {
          return Response.json({ error: "File rỗng." }, { status: 400 });
        }
        if (file.size > MAX_BYTES) {
          return Response.json(
            { error: "APK tối đa 8 MB trên kho này." },
            { status: 413 },
          );
        }

        const filename = file.name || "app.apk";
        const buf = Buffer.from(await file.arrayBuffer());
        const report = scanApk(buf, filename);

        if (report.verdict === "blocked") {
          return Response.json({
            stored: false,
            token: null,
            report,
          });
        }

        const token = randomToken(22);
        const sql = await getSql();
        await sql`
          insert into apks (
            token, filename, size_bytes, sha256, package_hint, scan_status, scan_report, payload_b64
          ) values (
            ${token},
            ${filename.slice(0, 180)},
            ${buf.length},
            ${report.sha256},
            ${report.packageHint},
            ${report.verdict},
            ${JSON.stringify(report)}::jsonb,
            ${buf.toString("base64")}
          )
        `;

        return Response.json({
          stored: true,
          token,
          report,
        });
      },
    },
  },
});
