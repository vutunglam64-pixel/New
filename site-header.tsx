import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function SiteHeader({ solid = false }: { solid?: boolean }) {
  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-30 transition-[background-color,box-shadow] duration-300",
        solid
          ? "bg-background/85 shadow-[0_1px_0_0_rgb(244_241_234_/_0.08)] backdrop-blur-md"
          : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:h-16 sm:px-8">
        <Link
          to="/"
          className="font-display text-[15px] font-semibold tracking-[0.22em] text-foreground"
        >
          KHO
        </Link>
        <nav className="flex items-center gap-1 text-sm text-muted">
          <Link
            to="/"
            hash="ky-tu"
            className="rounded-lg px-3 py-2 transition-colors duration-150 hover:text-foreground"
          >
            Ký tự
          </Link>
          <Link
            to="/"
            hash="apk"
            className="rounded-lg px-3 py-2 transition-colors duration-150 hover:text-foreground"
          >
            APK
          </Link>
        </nav>
      </div>
    </header>
  );
}
