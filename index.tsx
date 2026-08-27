import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ApkDropzone } from "@/components/apk-dropzone";
import { GlyphCard } from "@/components/glyph-card";
import { GlyphComposer } from "@/components/glyph-composer";
import { ScrollHero } from "@/components/scroll-hero";
import { SiteHeader } from "@/components/site-header";
import { listGlyphs } from "@/lib/vault";

export const Route = createFileRoute("/")({
  loader: () => listGlyphs(),
  component: Home,
});

const MARQUEE =
  "▲ △ ◆ ◇ ○ ● ─ │ ┌ ┐ 𝗞𝗛𝗢  ă â ê ô ơ ư  ░▒▓█  ╱╲  ▢▣  ◐ ◑  ky tu  apk  ▴ ▵  □ ■";

function Home() {
  const glyphs = Route.useLoaderData();
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader solid={solid} />
      <ScrollHero />

      <div className="relative -mt-4 overflow-hidden border-y border-border py-4">
        <div className="marquee-track font-mono text-xs tracking-[0.22em] text-subtle">
          <span>{MARQUEE}</span>
          <span>{MARQUEE}</span>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <section id="ky-tu" className="scroll-mt-24">
          <p className="view-line mb-3 text-xs tracking-[0.28em] text-subtle uppercase">
            Kho ký tự
          </p>
          <h2 className="view-line font-display max-w-xl text-3xl font-medium tracking-tight sm:text-4xl">
            Dán một lần. Mọi người cùng xem.
          </h2>
          <p className="view-line mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            Văn bản, unicode, khung kẻ, bộ gõ — cất công khai, sao chép hoặc tải
            file .txt về máy.
          </p>
          <div className="mt-10">
            <GlyphComposer />
          </div>
          {glyphs.length === 0 ? (
            <p className="mt-10 text-sm text-muted">Kho còn trống. Dán dòng đầu tiên.</p>
          ) : (
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {glyphs.map((g) => (
                <GlyphCard key={g.id} item={g} />
              ))}
            </div>
          )}
        </section>

        <section id="apk" className="mt-28 scroll-mt-24 sm:mt-36">
          <p className="view-line mb-3 text-xs tracking-[0.28em] text-subtle uppercase">
            Ngăn APK
          </p>
          <h2 className="view-line font-display max-w-xl text-3xl font-medium tracking-tight sm:text-4xl">
            Tải lên, quét, nhận URL riêng.
          </h2>
          <p className="view-line mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            APK không xuất hiện trên bảng tin. Chỉ mở được khi nhập đúng liên kết.
            Máy chủ đọc cấu trúc gói, zip bomb, file nhúng và quyền nhạy cảm.
          </p>
          <div className="mt-10">
            <ApkDropzone />
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-5 pb-16 pt-4 text-xs text-subtle sm:px-8">
        <div className="flex flex-col gap-2 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
          <span className="tracking-[0.22em]">KHO</span>
          <span>Ký tự công khai · APK theo URL · Quét heuristic, không phải antivirus đầy đủ.</span>
        </div>
      </footer>
    </div>
  );
}
