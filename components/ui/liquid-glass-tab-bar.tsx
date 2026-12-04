"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

export interface LiquidGlassTabItem {
  id: string;
  label: string;
  icon: ReactNode;
  tabId?: string;
  panelId?: string;
}

export interface LiquidGlassTabBarProps {
  items?: LiquidGlassTabItem[];
  value?: string;
  onChange?: (id: string) => void;
  className?: string;
  ariaLabel?: string;
}

const iconAttributes = {
  viewBox: "0 0 24 24",
  className: "size-[22px] shrink-0",
  fill: "currentColor",
  "aria-hidden": true,
} as const;

const HomeIcon = () => (
  <svg {...iconAttributes}>
    <path d="M11.18 3.22a1.3 1.3 0 0 1 1.64 0l7.4 6.18c.49.41.78 1.02.78 1.66v7.44A2.5 2.5 0 0 1 18.5 21h-3.75a1 1 0 0 1-1-1v-4.25a1.75 1.75 0 0 0-3.5 0V20a1 1 0 0 1-1 1H5.5A2.5 2.5 0 0 1 3 18.5v-7.44c0-.64.29-1.25.78-1.66l7.4-6.18Z" />
  </svg>
);

const ExploreIcon = () => (
  <svg {...iconAttributes}>
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2.75a9.25 9.25 0 1 0 0 18.5 9.25 9.25 0 0 0 0-18.5Zm3.85 5.4L13.85 13.85 8.15 15.85 10.15 10.15 15.85 8.15ZM12 10.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z" />
  </svg>
);

const InboxIcon = () => (
  <svg {...iconAttributes}>
    <path fillRule="evenodd" clipRule="evenodd" d="M6 4H18A3 3 0 0 1 21 7V17A3 3 0 0 1 18 20H6A3 3 0 0 1 3 17V7A3 3 0 0 1 6 4ZM5.2 6.7V12.6H9.4A2.6 2.6 0 0 0 14.6 12.6H18.8V6.7A0.5 0.5 0 0 0 18.3 6.2H5.7A0.5 0.5 0 0 0 5.2 6.7Z" />
  </svg>
);

const SavedIcon = () => (
  <svg {...iconAttributes}>
    <path d="M6.75 3.5h10.5A2.25 2.25 0 0 1 19.5 5.75v14.32a.85.85 0 0 1-1.36.68L12 16.15l-6.14 4.6a.85.85 0 0 1-1.36-.68V5.75A2.25 2.25 0 0 1 6.75 3.5Z" />
  </svg>
);

const ProfileIcon = () => (
  <svg {...iconAttributes}>
    <circle cx="12" cy="7.75" r="4" />
    <path d="M4.25 19.25c0-3.38 3.47-5.75 7.75-5.75s7.75 2.37 7.75 5.75c0 .83-.67 1.5-1.5 1.5H5.75c-.83 0-1.5-.67-1.5-1.5Z" />
  </svg>
);

const DEFAULT_ITEMS: LiquidGlassTabItem[] = [
  { id: "home", label: "Home", icon: <HomeIcon /> },
  { id: "explore", label: "Explore", icon: <ExploreIcon /> },
  { id: "inbox", label: "Inbox", icon: <InboxIcon /> },
  { id: "saved", label: "Saved", icon: <SavedIcon /> },
  { id: "profile", label: "Profile", icon: <ProfileIcon /> },
];

export const LiquidGlassIcons = { home: HomeIcon, explore: ExploreIcon, inbox: InboxIcon, saved: SavedIcon, profile: ProfileIcon };

const PADDING = 5;
const GLASS_EDGE = "linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.28) 50%, rgba(255,255,255,0.85) 100%)";

function tabCenter(index: number, slotWidth: number) {
  return PADDING + (index + 0.5) * slotWidth;
}

function rubberBandClamp(x: number, min: number, max: number) {
  if (x < min) return min - 14 * (1 - Math.exp(-(min - x) / 42));
  if (x > max) return max + 14 * (1 - Math.exp(-(x - max) / 42));
  return x;
}

export function LiquidGlassTabBar({
  items = DEFAULT_ITEMS,
  value,
  onChange,
  className = "",
  ariaLabel = "App Navigation",
}: LiquidGlassTabBarProps) {
  const [internalId, setInternalId] = useState(items[0]?.id);
  const matchingIndex = items.findIndex((item) => item.id === (value ?? internalId));
  const activeIndex = value === undefined ? Math.max(0, matchingIndex) : matchingIndex;
  const barRef = useRef<HTMLDivElement>(null);
  const baseLayerRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const restFillRef = useRef<HTMLDivElement>(null);
  const glassShellRef = useRef<HTMLDivElement>(null);
  const blueLayerRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ pointerId: number; downX: number; downTime: number; moved: boolean; center: number } | null>(null);
  const physics = useRef({
    x: 0,
    vx: 0,
    targetX: 0,
    lift: 0,
    vLift: 0,
    targetLift: 0,
    initialized: false,
    width: 0,
    height: 64,
    slot: 0,
    reducedMotion: false,
    visible: false,
  });
  const frame = useRef<number | null>(null);
  const settleTimer = useRef<number | null>(null);

  const updateGeometry = useCallback(() => {
    const bounds = barRef.current?.getBoundingClientRect();
    if (!bounds || bounds.width <= PADDING * 2) return null;
    const p = physics.current;
    p.width = bounds.width;
    p.height = bounds.height || 64;
    p.slot = (p.width - PADDING * 2) / Math.max(1, items.length);
    return bounds;
  }, [items.length]);

  const paint = useCallback(() => {
    const p = physics.current;
    const lens = lensRef.current;
    if (!p.slot || !lens) return;
    if (!p.visible) {
      lens.style.opacity = "0";
      if (baseLayerRef.current) baseLayerRef.current.style.clipPath = "";
      return;
    }

    const springLift = Math.max(0, Math.min(1.18, p.lift));
    const visualLift = Math.min(1, springLift);
    const speed = p.reducedMotion ? 0 : Math.min(1, Math.abs(p.vx) / 1150);
    const restHeight = p.height - 8;
    const width = (p.slot + 24 * springLift) * (1 + speed * 0.28 * visualLift);
    const height = Math.max(restHeight, (restHeight + 26 * springLift) * (1 - speed * 0.14 * visualLift));
    const left = p.x - width / 2;
    const top = (p.height - height) / 2;

    lens.style.opacity = "1";
    lens.style.width = `${width.toFixed(2)}px`;
    lens.style.height = `${height.toFixed(2)}px`;
    lens.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;

    if (restFillRef.current) {
      restFillRef.current.style.opacity = String(Math.max(0, 1 - visualLift * 1.9));
    }
    if (glassShellRef.current) {
      glassShellRef.current.style.opacity = String(Math.min(1, visualLift * 1.25));
    }
    if (blueLayerRef.current) {
      const zoom = p.reducedMotion ? 1 : 1 + 0.16 * visualLift;
      const x = width / 2 - p.x * zoom;
      const y = height / 2 - (p.height / 2) * zoom;
      blueLayerRef.current.style.width = `${p.width}px`;
      blueLayerRef.current.style.height = `${p.height}px`;
      blueLayerRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${zoom})`;
    }
    if (baseLayerRef.current) {
      const radius = Math.min(width, height) / 2;
      const start = left + radius;
      const end = left + width - radius;
      const bottom = top + height;
      const outer = `M -120 -120 H ${p.width + 120} V ${p.height + 120} H -120 Z`;
      const inner = `M ${start} ${top} H ${end} A ${radius} ${radius} 0 0 1 ${end} ${bottom} H ${start} A ${radius} ${radius} 0 0 1 ${start} ${top} Z`;
      baseLayerRef.current.style.clipPath = `path(evenodd, "${outer} ${inner}")`;
    }
  }, []);

  const animate = useCallback(() => {
    const p = physics.current;
    if (p.reducedMotion) {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      p.x = p.targetX;
      p.vx = p.lift = p.vLift = 0;
      paint();
      return;
    }
    if (frame.current !== null) return;

    let lastTime = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const dragging = gesture.current !== null;
      const posForce = (p.targetX - p.x) * (dragging ? 540 : 280);
      p.vx += (posForce - p.vx * (dragging ? 31 : 20.5)) * dt;
      p.x += p.vx * dt;
      const rising = p.targetLift > p.lift;
      const liftForce = (p.targetLift - p.lift) * (rising ? 420 : 280);
      p.vLift += (liftForce - p.vLift * (rising ? 23 : 22)) * dt;
      p.lift = Math.max(0, p.lift + p.vLift * dt);

      const settled = !dragging &&
        Math.abs(p.targetX - p.x) < 0.06 && Math.abs(p.vx) < 0.35 &&
        Math.abs(p.targetLift - p.lift) < 0.002 && Math.abs(p.vLift) < 0.015;
      if (settled) {
        p.x = p.targetX;
        p.lift = p.targetLift;
        p.vx = p.vLift = 0;
      }

      paint();
      frame.current = settled ? null : requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [paint]);

  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!preference) return;
    function syncMotion(event: MediaQueryList | MediaQueryListEvent) {
      physics.current.reducedMotion = event.matches;
      animate();
    }
    syncMotion(preference);
    preference.addEventListener?.("change", syncMotion);
    return () => preference.removeEventListener?.("change", syncMotion);
  }, [animate]);

  useEffect(() => {
    const sync = () => {
      if (!updateGeometry() || gesture.current) return;
      const p = physics.current;
      p.visible = activeIndex >= 0;
      p.targetX = tabCenter(Math.max(0, activeIndex), p.slot);
      if (!p.initialized || !p.visible) {
        p.x = p.targetX;
        p.initialized = true;
        paint();
      } else {
        animate();
      }
    };
    sync();
    if (!barRef.current) return;
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", sync);
      return () => window.removeEventListener("resize", sync);
    }
    const observer = new ResizeObserver(sync);
    observer.observe(barRef.current);
    return () => observer.disconnect();
  }, [activeIndex, animate, paint, updateGeometry]);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    if (settleTimer.current !== null) window.clearTimeout(settleTimer.current);
    frame.current = null;
    settleTimer.current = null;
    gesture.current = null;
    physics.current.initialized = false;
  }, []);

  const clearSettleTimer = () => {
    if (settleTimer.current !== null) window.clearTimeout(settleTimer.current);
    settleTimer.current = null;
  };

  const nearestTab = (x: number) => {
    const rawIndex = Math.round((x - PADDING) / Math.max(1, physics.current.slot) - 0.5);
    return Math.max(0, Math.min(items.length - 1, rawIndex));
  };

  const selectTab = (index: number, lift: boolean) => {
    const item = items[index];
    if (!item) return;
    const p = physics.current;
    clearSettleTimer();
    p.visible = value === undefined || activeIndex >= 0;
    p.targetX = tabCenter(value === undefined ? index : Math.max(0, activeIndex), p.slot);
    p.targetLift = lift && !p.reducedMotion ? 1 : 0;
    if (p.targetLift) {
      settleTimer.current = window.setTimeout(() => {
        settleTimer.current = null;
        p.targetLift = 0;
        animate();
      }, 210);
    }

    if (value === undefined) setInternalId(item.id);
    if (index !== activeIndex) onChange?.(item.id);
    animate();
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    const bounds = updateGeometry();
    if (!bounds) return;
    const p = physics.current;
    clearSettleTimer();
    const center = tabCenter(nearestTab(event.clientX - bounds.left), p.slot);
    gesture.current = { pointerId: event.pointerId, downX: event.clientX, downTime: performance.now(), moved: false, center };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    p.visible = true;
    p.targetLift = p.reducedMotion ? 0 : 1;
    p.targetX = center;
    animate();
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.downX;
    if (!current.moved && Math.abs(dx) <= 3) return;
    current.moved = true;
    const p = physics.current;
    p.targetX = rubberBandClamp(current.center + dx, tabCenter(0, p.slot), tabCenter(items.length - 1, p.slot));
    animate();
  };

  const endGesture = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    gesture.current = null;
    const p = physics.current;
    if (cancelled) {
      p.targetLift = 0;
      p.visible = activeIndex >= 0;
      p.targetX = tabCenter(Math.max(0, activeIndex), p.slot);
      animate();
      return;
    }
    const target = current.moved ? p.targetX + p.vx * 0.03 : p.targetX;
    selectTab(nearestTab(target), !current.moved && performance.now() - current.downTime < 240);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % items.length; break;
      case "ArrowLeft": next = (index - 1 + items.length) % items.length; break;
      case "Home": next = 0; break;
      case "End": next = items.length - 1; break;
      default: return;
    }
    event.preventDefault();
    barRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    selectTab(next, true);
  };

  if (!items.length) return null;

  const grid = { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` };
  const edgeStyle: CSSProperties = {
    background: GLASS_EDGE,
    padding: 1.5,
    WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
    WebkitMaskComposite: "xor",
    maskComposite: "exclude",
  };

  const renderLabels = (color: string) => items.map((item) => (
    <div key={item.id} className={`flex h-full min-w-0 flex-col items-center justify-center gap-[3px] px-0.5 ${color}`}>
      <span className="flex size-[22px] items-center justify-center [&>svg]:size-[22px]">{item.icon}</span>
      <span className="max-w-full truncate text-[11px] font-semibold leading-[12px] tracking-[-0.01em]">{item.label}</span>
    </div>
  ));

  return (
    <div className={`relative inline-flex w-full max-w-[450px] select-none ${className}`}>
      <div
        ref={barRef}
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation="horizontal"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => endGesture(event, false)}
        onPointerCancel={(event) => endGesture(event, true)}
        onLostPointerCapture={(event) => endGesture(event, true)}
        className="relative isolate flex h-[64px] w-full cursor-grab touch-pan-y items-center rounded-full px-[5px] active:cursor-grabbing"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
          style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.78), rgba(242,250,255,0.65) 55%, rgba(255,255,255,0.72))",
            backdropFilter: "blur(24px) saturate(1.85)",
            WebkitBackdropFilter: "blur(24px) saturate(1.85)",
            boxShadow: "0 14px 36px -10px rgba(19,65,109,0.25), 0 2px 8px rgba(19,65,109,0.10), inset 0 1.5px 1.5px rgba(255,255,255,0.94), inset 0 -1.5px 2px rgba(255,255,255,0.65), 0 0 0 1px rgba(32,82,129,0.10)",
          }}
        >
          <div className="absolute inset-0 rounded-full opacity-50" style={edgeStyle} />
        </div>

        <div ref={baseLayerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center px-[5px]">
          <div className="grid h-full w-full items-center" style={grid}>{renderLabels("text-slate-900")}</div>
        </div>

        <div ref={lensRef} aria-hidden="true" style={{ opacity: 0 }} className="pointer-events-none absolute left-0 top-0 z-20 overflow-hidden rounded-full will-change-transform">
          <div
            ref={restFillRef}
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: "rgba(20,100,173,0.10)", boxShadow: "inset 0 1px 1px rgba(255,255,255,0.65)" }}
          />
          <div ref={blueLayerRef} style={{ transformOrigin: "0 0" }} className="absolute left-0 top-0 flex items-center px-[5px] will-change-transform">
            <div className="grid h-full w-full items-center" style={grid}>{renderLabels("text-[#005bbd]")}</div>
          </div>
          <div
            ref={glassShellRef}
            className="absolute inset-0 rounded-full opacity-0"
            style={{
              backdropFilter: "saturate(1.75) contrast(1.05) brightness(1.04)",
              WebkitBackdropFilter: "saturate(1.75) contrast(1.05) brightness(1.04)",
              background: "radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.02) 45%, rgba(255,255,255,0.12) 86%, rgba(255,255,255,0.24) 100%)",
              boxShadow: "0 8px 22px rgba(0,0,0,0.16), 0 0 0 0.75px rgba(0,0,0,0.08), inset 0 1.5px 2px rgba(255,255,255,0.96), inset 0 -1.5px 2px rgba(255,255,255,0.82)",
            }}
          >
            <div className="absolute inset-0 rounded-full opacity-80" style={edgeStyle} />
          </div>
        </div>

        <div role="presentation" className="relative z-30 grid h-full w-full items-stretch py-1" style={grid}>
          {items.map((item, index) => (
            <button
              key={item.id}
              id={item.tabId}
              type="button"
              role="tab"
              aria-label={item.label}
              aria-controls={item.panelId}
              aria-selected={index === activeIndex}
              tabIndex={index === Math.max(0, activeIndex) ? 0 : -1}
              onKeyDown={(event) => handleKeyDown(event, index)}
              onClick={(event) => { if (event.detail === 0) selectTab(index, true); }}
              className="relative h-full min-w-0 cursor-inherit touch-pan-y rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#005bbd]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
