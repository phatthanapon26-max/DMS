"use client";

import type { ReactNode } from "react";
import { LazyMotion, domAnimation, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: ReactNode;
}

export interface LiquidGlassBreadcrumbProps {
  items: readonly BreadcrumbItem[];
  className?: string;
  separator?: ReactNode;
  ariaLabel?: string;
}

export function LiquidGlassBreadcrumb({
  items,
  className,
  separator = <ChevronRight size={14} />,
  ariaLabel = "Breadcrumb",
}: LiquidGlassBreadcrumbProps) {
  const reduceMotion = useReducedMotion();
  if (!items.length) return null;

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "liquid-glass-breadcrumb glass-blur-sm glass-surface glass-border inline-flex max-w-full rounded-xl px-3 py-1",
        className,
      )}
    >
      <LazyMotion features={domAnimation} strict>
        <ol className="m-0 flex min-w-0 list-none flex-wrap items-center gap-x-1.5 p-0" role="list">
          {items.map((item, index) => {
            const current = index === items.length - 1 ? "page" : undefined;
            const icon = item.icon ?? (index === 0 ? <Home size={14} /> : null);
            const content = (
              <>
                {icon && <span className="inline-flex shrink-0" aria-hidden="true">{icon}</span>}
                <span className="min-w-0 wrap-anywhere">{item.label}</span>
              </>
            );

            return (
              <li key={index} className="flex min-w-0 max-w-full items-center gap-1.5">
                {index > 0 && <span className="breadcrumb-separator inline-flex shrink-0" aria-hidden="true">{separator}</span>}
                {item.href ? (
                  <m.a
                    href={item.href}
                    aria-current={current}
                    whileHover={reduceMotion ? undefined : { scale: 1.03 }}
                    className="breadcrumb-link flex min-h-11 min-w-0 items-center gap-1.5 rounded-md px-1 text-sm"
                  >
                    {content}
                  </m.a>
                ) : (
                  <span
                    aria-current={current}
                    className={cn(
                      "flex min-w-0 items-center gap-1.5 py-2 text-sm",
                      current && "font-semibold",
                    )}
                  >
                    {content}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </LazyMotion>
    </nav>
  );
}

export default LiquidGlassBreadcrumb;
