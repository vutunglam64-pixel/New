import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl bg-card-2 px-3.5 text-sm text-foreground placeholder:text-subtle",
        "shadow-[0_0_0_1px_rgb(244_241_234_/_0.1)] transition-[box-shadow] duration-150",
        "focus:shadow-[0_0_0_1px_rgb(244_241_234_/_0.28)] focus:outline-none",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-40 w-full resize-y rounded-[20px] bg-card-2 px-4 py-3.5 text-[15px] leading-relaxed text-foreground placeholder:text-subtle",
        "shadow-[0_0_0_1px_rgb(244_241_234_/_0.1)] transition-[box-shadow] duration-150",
        "focus:shadow-[0_0_0_1px_rgb(244_241_234_/_0.28)] focus:outline-none",
        className,
      )}
      {...props}
    />
  );
}
