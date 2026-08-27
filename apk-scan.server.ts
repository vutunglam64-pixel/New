import { createHash } from "node:crypto";
import type { ScanCheck, ScanReport, ScanVerdict } from "@/lib/apk-types";

export type { ScanCheck, ScanReport, ScanVerdict };

const DANGEROUS_PERMS = [
  "SEND_SMS",
  "READ_SMS",
  "RECEIVE_SMS",
  "READ_CONTACTS",
  "RECORD_AUDIO",
  "CAMERA",
  "ACCESS_FINE_LOCATION",
  "RECEIVE_BOOT_COMPLETED",
  "BIND_ACCESSIBILITY_SERVICE",
  "REQUEST_INSTALL_PACKAGES",
  "SYSTEM_ALERT_WINDOW",
  "QUERY_ALL_PACKAGES",
  "WRITE_SECURE_SETTINGS",
  "BIND_DEVICE_ADMIN",
  "READ_CALL_LOG",
  "PROCESS_OUTGOING_CALLS",
  "REQUEST_IGNORE_BATTERY_OPTIMIZATIONS",
];

const SUSPICIOUS_NAMES = [
  /payload/i,
  /stage\d/i,
  /dropper/i,
  /exploit/i,
  /inject/i,
  /\.\.(\/|\\)/,
  /^\/?data\/local/i,
];

type ZipEntry = {
  name: string;
  compressed: number;
  uncompressed: number;
};

function findEocd(buf: Buffer): number {
  const min = Math.max(0, buf.length - 22 - 65535);
  for (let i = buf.length - 22; i >= min; i--) {
    if (
      buf[i] === 0x50 &&
      buf[i + 1] === 0x4b &&
      buf[i + 2] === 0x05 &&
      buf[i + 3] === 0x06
    ) {
      return i;
    }
  }
  return -1;
}

function parseCentralDirectory(buf: Buffer): ZipEntry[] | null {
  const eocd = findEocd(buf);
  if (eocd < 0) return null;
  const count = buf.readUInt16LE(eocd + 10);
  const cdSize = buf.readUInt32LE(eocd + 12);
  const cdOff = buf.readUInt32LE(eocd + 16);
  if (cdOff + cdSize > buf.length) return null;
  const entries: ZipEntry[] = [];
  let p = cdOff;
  for (let i = 0; i < count && p + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) return null;
    const compressed = buf.readUInt32LE(p + 20);
    const uncompressed = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    entries.push({ name, compressed, uncompressed });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function extractAsciiStrings(buf: Buffer, min = 8): string[] {
  const out: string[] = [];
  let cur = "";
  for (let i = 0; i < buf.length; i++) {
    const c = buf[i]!;
    if (c >= 32 && c < 127) {
      cur += String.fromCharCode(c);
    } else {
      if (cur.length >= min) out.push(cur);
      cur = "";
    }
  }
  if (cur.length >= min) out.push(cur);
  return out;
}

function extractUtf16Strings(buf: Buffer, min = 8): string[] {
  const out: string[] = [];
  let cur = "";
  for (let i = 0; i + 1 < buf.length; i += 2) {
    const c = buf[i]!;
    const hi = buf[i + 1]!;
    if (hi === 0 && c >= 32 && c < 127) {
      cur += String.fromCharCode(c);
    } else {
      if (cur.length >= min) out.push(cur);
      cur = "";
    }
  }
  if (cur.length >= min) out.push(cur);
  return out;
}

export function scanApk(buf: Buffer, filename: string): ScanReport {
  const sha256 = createHash("sha256").update(buf).digest("hex");
  const checks: ScanCheck[] = [];
  const sizeBytes = buf.length;

  const isZip =
    buf.length >= 4 &&
    buf[0] === 0x50 &&
    buf[1] === 0x4b &&
    (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07);

  checks.push({
    id: "magic",
    label: "Chữ ký ZIP / APK",
    ok: isZip,
    detail: isZip
      ? "File bắt đầu bằng PK — đúng định dạng nén Android."
      : "Không phải ZIP. APK phải là gói ZIP.",
  });

  const entries = isZip ? parseCentralDirectory(buf) : null;
  checks.push({
    id: "zip",
    label: "Cấu trúc ZIP",
    ok: Boolean(entries),
    detail: entries
      ? `Đọc được ${entries.length} mục trong central directory.`
      : "Không đọc được central directory — file hỏng hoặc zip64.",
  });

  const names = (entries ?? []).map((e) => e.name.replace(/\\/g, "/"));
  const hasManifest = names.some(
    (n) => n.toLowerCase() === "androidmanifest.xml",
  );
  const hasDex = names.some((n) => /\.dex$/i.test(n));
  const hasMeta = names.some((n) => n.toUpperCase().startsWith("META-INF/"));

  checks.push({
    id: "manifest",
    label: "AndroidManifest.xml",
    ok: hasManifest,
    detail: hasManifest
      ? "Tìm thấy AndroidManifest.xml."
      : "Thiếu AndroidManifest.xml — không phải APK Android.",
  });
  checks.push({
    id: "dex",
    label: "Mã DEX",
    ok: hasDex,
    detail: hasDex
      ? "Có classes.dex / mã bytecode."
      : "Không thấy file .dex — APK rỗng hoặc đóng gói lạ.",
  });
  checks.push({
    id: "meta",
    label: "Chữ ký META-INF",
    ok: hasMeta,
    detail: hasMeta
      ? "Có thư mục META-INF (chữ ký gói)."
      : "Thiếu META-INF — gói chưa ký hoặc bị tách.",
  });

  const totalUncomp = (entries ?? []).reduce((a, e) => a + e.uncompressed, 0);
  const ratio = sizeBytes > 0 ? totalUncomp / sizeBytes : 0;
  const zipBomb = totalUncomp > 400 * 1024 * 1024 || ratio > 80;
  checks.push({
    id: "bomb",
    label: "Zip bomb",
    ok: !zipBomb,
    detail: zipBomb
      ? `Tỷ lệ giải nén ${ratio.toFixed(1)}× / ${(totalUncomp / (1024 * 1024)).toFixed(0)} MB — nguy hiểm.`
      : `Tỷ lệ giải nén ${ratio.toFixed(1)}× — bình thường.`,
  });

  const traversal = names.some((n) => n.includes("..") || n.startsWith("/"));
  checks.push({
    id: "path",
    label: "Đường dẫn an toàn",
    ok: !traversal,
    detail: traversal
      ? "Có mục dùng .. hoặc đường dẫn tuyệt đối."
      : "Không có path traversal.",
  });

  const nestedApk = names.filter((n) => /\.(apk|xapk|apks)$/i.test(n));
  const suspiciousHits = names.filter((n) =>
    SUSPICIOUS_NAMES.some((re) => re.test(n)),
  );
  const nestedBad = nestedApk.length > 0 || suspiciousHits.length > 0;
  checks.push({
    id: "nested",
    label: "File nhúng / dropper",
    ok: !nestedBad,
    detail: nestedBad
      ? `Phát hiện: ${[...nestedApk, ...suspiciousHits].slice(0, 4).join(", ")}`
      : "Không thấy APK lồng hoặc tên file kiểu payload.",
  });

  const tooMany = names.length > 8000;
  checks.push({
    id: "count",
    label: "Số lượng file",
    ok: !tooMany,
    detail: tooMany
      ? `${names.length} mục — bất thường.`
      : `${names.length} mục.`,
  });

  const strings = [
    ...extractAsciiStrings(buf.subarray(0, Math.min(buf.length, 2_000_000))),
    ...extractUtf16Strings(buf.subarray(0, Math.min(buf.length, 2_000_000))),
  ];
  const permSet = new Set<string>();
  for (const s of strings) {
    const m = s.match(/android\.permission\.([A-Z0-9_]+)/g);
    if (m) {
      for (const p of m) permSet.add(p.replace("android.permission.", ""));
    }
  }
  const permissions = [...permSet].sort();
  const dangerous = permissions.filter((p) => DANGEROUS_PERMS.includes(p));
  checks.push({
    id: "perms",
    label: "Quyền nhạy cảm",
    ok: dangerous.length === 0,
    detail:
      dangerous.length === 0
        ? permissions.length
          ? `Đọc được ${permissions.length} quyền, không có nhóm nguy hiểm.`
          : "Không trích được bảng quyền (AXML đóng gói)."
        : `Quyền nhạy cảm: ${dangerous.slice(0, 6).join(", ")}`,
  });

  let packageHint: string | null = null;
  for (const s of strings) {
    const m = s.match(/\b([a-zA-Z][\w]*\.){2,}[a-zA-Z][\w]*\b/);
    if (m && /^(com|org|net|io|app|vn)\./.test(m[0]) && m[0].length < 80) {
      packageHint = m[0];
      break;
    }
  }

  const extOk = /\.apk$/i.test(filename);
  checks.push({
    id: "name",
    label: "Phần mở rộng .apk",
    ok: extOk,
    detail: extOk ? filename : "Tên file không kết thúc bằng .apk.",
  });

  const hardFail = checks.filter(
    (c) =>
      !c.ok &&
      ["magic", "zip", "manifest", "bomb", "path", "count", "name"].includes(
        c.id,
      ),
  );
  const softFail = checks.filter((c) => !c.ok && !hardFail.includes(c));

  let verdict: ScanVerdict = "clean";
  let summary = "Không thấy dấu hiệu cấu trúc độc. Gói trông như APK hợp lệ.";
  if (hardFail.length) {
    verdict = "blocked";
    summary = "File bị chặn — không phải APK an toàn để lưu.";
  } else if (softFail.length) {
    verdict = "suspicious";
    summary =
      "Lưu được, nhưng có tín hiệu đáng ngờ. Chỉ mở trên thiết bị bạn tin.";
  }

  return {
    verdict,
    summary,
    sha256,
    sizeBytes,
    fileCount: names.length,
    packageHint,
    permissions: dangerous.length ? dangerous : permissions.slice(0, 12),
    checks,
  };
}
