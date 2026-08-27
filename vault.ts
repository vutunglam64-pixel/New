import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ScanReport } from "@/lib/apk-types";

export type GlyphListItem = {
  id: string;
  title: string;
  preview: string;
  charCount: number;
  createdAt: string;
};

export type GlyphDetail = {
  id: string;
  title: string;
  body: string;
  charCount: number;
  createdAt: string;
};

export type ApkMeta = {
  token: string;
  filename: string;
  sizeBytes: number;
  sha256: string;
  packageHint: string | null;
  scanStatus: "clean" | "suspicious" | "blocked";
  scanReport: ScanReport;
  createdAt: string;
};

const PREVIEW_LEN = 220;
const MAX_BODY = 24_000;
const MAX_TITLE = 80;

function asIso(value: string | Date) {
  return typeof value === "string" ? value : value.toISOString();
}

export const listGlyphs = createServerFn({ method: "GET" }).handler(
  async () => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    const rows = await sql<{
      id: string;
      title: string;
      body: string;
      char_count: number;
      created_at: string | Date;
    }>`
      select id, title, body, char_count, created_at
      from glyphs
      order by created_at desc
      limit 80
    `;
    return rows.map(
      (r): GlyphListItem => ({
        id: r.id,
        title: r.title,
        preview:
          r.body.length > PREVIEW_LEN
            ? `${r.body.slice(0, PREVIEW_LEN)}…`
            : r.body,
        charCount: r.char_count,
        createdAt: asIso(r.created_at),
      }),
    );
  },
);

export const getGlyph = createServerFn({ method: "GET" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }) => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    const rows = await sql<{
      id: string;
      title: string;
      body: string;
      char_count: number;
      created_at: string | Date;
    }>`
      select id, title, body, char_count, created_at
      from glyphs
      where id = ${data.id}
      limit 1
    `;
    const r = rows[0];
    if (!r) return null;
    const item: GlyphDetail = {
      id: r.id,
      title: r.title,
      body: r.body,
      charCount: r.char_count,
      createdAt: asIso(r.created_at),
    };
    return item;
  });

export const createGlyph = createServerFn({ method: "POST" })
  .validator(
    z.object({
      title: z.string().max(MAX_TITLE),
      body: z.string().min(1).max(MAX_BODY),
    }),
  )
  .handler(async ({ data }) => {
    const body = data.body.trim();
    if (!body) throw new Error("Nội dung trống.");
    const { randomToken } = await import("@/lib/utils");
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    const id = randomToken(14);
    const title = data.title.trim().slice(0, MAX_TITLE);
    const charCount = [...body].length;
    await sql`
      insert into glyphs (id, title, body, char_count)
      values (${id}, ${title}, ${body}, ${charCount})
    `;
    const item: GlyphDetail = {
      id,
      title,
      body,
      charCount,
      createdAt: new Date().toISOString(),
    };
    return item;
  });

export const getApkMeta = createServerFn({ method: "GET" })
  .validator(z.object({ token: z.string().min(8).max(64) }))
  .handler(async ({ data }) => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    const rows = await sql<{
      token: string;
      filename: string;
      size_bytes: number;
      sha256: string;
      package_hint: string | null;
      scan_status: "clean" | "suspicious" | "blocked";
      scan_report: unknown;
      created_at: string | Date;
    }>`
      select token, filename, size_bytes, sha256, package_hint, scan_status, scan_report, created_at
      from apks
      where token = ${data.token}
      limit 1
    `;
    const r = rows[0];
    if (!r) return null;
    const meta: ApkMeta = {
      token: r.token,
      filename: r.filename,
      sizeBytes: r.size_bytes,
      sha256: r.sha256,
      packageHint: r.package_hint,
      scanStatus: r.scan_status,
      scanReport: r.scan_report as ScanReport,
      createdAt: asIso(r.created_at),
    };
    return meta;
  });
