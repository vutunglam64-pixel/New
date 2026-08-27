import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/apk/$token")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { getSql } = await import("@/lib/db");
        const sql = await getSql();
        const rows = await sql<{ filename: string; payload_b64: string }>`
          select filename, payload_b64 from apks where token = ${params.token} limit 1
        `;
        const row = rows[0];
        if (!row) {
          return new Response("Not found", { status: 404 });
        }
        const buf = Buffer.from(row.payload_b64, "base64");
        const safeName = row.filename.replace(/[^\w.\- ()[\]]+/g, "_");
        return new Response(buf, {
          headers: {
            "content-type": "application/vnd.android.package-archive",
            "content-disposition": `attachment; filename="${safeName}"`,
            "content-length": String(buf.length),
            "cache-control": "private, no-store",
          },
        });
      },
    },
  },
});
