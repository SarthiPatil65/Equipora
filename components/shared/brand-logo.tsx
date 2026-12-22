import Link from "next/link";
import { cn } from "cn";

interface BrandLogoProps {
  href?: string;
  subtitle?: string;
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({
  href = "/",
  subtitle,
  collapsed = false,
  className,
}: BrandLogoProps) {
  const inner = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5V4z" />
        </svg>
      </span>
      {!collapsed && (
        <span className="flex flex-col leading-none">
          <span className="text-base font-semibold tracking-tight text-foreground">
            Equipora
          </span>
          {subtitle && (
            <span className="mt-0.5 text-[10px] font-semibold tracking-wider text-primary uppercase">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="inline-flex items-center focus-visible:outline-none">
      {inner}
    </Link>
  );
}
