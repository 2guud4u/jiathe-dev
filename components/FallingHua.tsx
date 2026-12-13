"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "next-themes";

const FLICKER_MS = 3200;
const HANG_MS = 1400;
const FALL_MS = 1400;
const SNAP_RADIUS = 80;

type Phase =
  | "inplace"
  | "hanging"
  | "falling"
  | "fallen"
  | "dragging"
  | "restored";


export function FallingHua() {
  const [phase, setPhase] = useState<Phase>("inplace");
  const [piece, setPiece] = useState({ left: 0, top: 0 });
  const [font, setFont] = useState<React.CSSProperties>({});
  const [origin, setOrigin] = useState("left bottom");
  const { resolvedTheme } = useTheme();
  // The server cannot know the stored theme; theme-dependent output waits
  // for mount so hydration matches the server HTML.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === "dark";
  const slotRef = useRef<HTMLSpanElement>(null);
  const pieceRef = useRef<HTMLSpanElement>(null);
  const mirrorRef = useRef<HTMLSpanElement>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (phase !== "inplace" || !isDark) return;
    const t = setTimeout(() => {
      const el = slotRef.current;
      if (!el) return;
      const cs = getComputedStyle(el);
      setFont({ font: cs.font, letterSpacing: cs.letterSpacing });
      setPhase("hanging");
    }, FLICKER_MS);
    return () => clearTimeout(t);
  }, [phase, isDark]);

  // Align the detached piece's text with the in-heading slot before paint.
  // The mirror's offsets are layout-only (unrotated), so the piece lands
  // exactly over the slot whatever line-height the wrapper inherits.
  useLayoutEffect(() => {
    if (phase !== "hanging") return;
    const slot = slotRef.current?.getBoundingClientRect();
    const wrapper = pieceRef.current;
    const mirror = mirrorRef.current;
    if (!slot || !wrapper || !mirror) return;
    setPiece({
      left: slot.left - mirror.offsetLeft,
      top: slot.top - mirror.offsetTop,
    });
    // Pivot stays where it always was relative to the text.
    setOrigin(`0px ${mirror.offsetTop + wrapper.offsetHeight}px`);
  }, [phase]);

  useEffect(() => {
    if (isDark || phase === "inplace") return;
    setPhase("inplace");
  }, [isDark, phase]);

  useEffect(() => {
    if (phase !== "hanging") return;
    const t = setTimeout(() => setPhase("falling"), HANG_MS);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== "falling") return;
    const t = setTimeout(() => {
      const h = pieceRef.current?.offsetHeight ?? 0;
      // The animation's forwards fill is discarded when it drops, so the
      // off-screen position must become real layout.
      setPiece((p) => ({ ...p, top: window.innerHeight + h }));
      setPhase("fallen");
    }, FALL_MS);
    return () => clearTimeout(t);
  }, [phase]);

  const falling =
    phase === "hanging" ||
    phase === "falling" ||
    phase === "fallen" ||
    phase === "dragging";

  const onPointerDown = (e: React.PointerEvent<HTMLSpanElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    // Anchor to the rotated, on-screen rect — not the unrotated left/top —
    // or the piece teleports on grab.
    const rect = e.currentTarget.getBoundingClientRect();
    dragOffset.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    setPiece({ left: rect.left, top: rect.top });
    setPhase("dragging");
  };

  const onPointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (phase !== "dragging") return;
    setPiece({
      left: e.clientX - dragOffset.current.x,
      top: e.clientY - dragOffset.current.y,
    });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (phase !== "dragging") return;
    const slot = slotRef.current?.getBoundingClientRect();
    if (slot) {
      const dx = e.clientX - (slot.left + slot.width / 2);
      const dy = e.clientY - (slot.top + slot.height / 2);
      if (Math.hypot(dx, dy) < SNAP_RADIUS) {
        setPhase("restored");
        return;
      }
    }
    setPhase("fallen");
  };

  return (
    <>
      <span
        ref={slotRef}
        className={`font-normal ${phase === "restored" ? "neon-ignite" : phase === "inplace" && isDark ? "neon-flicker" : ""}`}
        style={{ opacity: falling ? 0.05 : undefined }}
      >
        hua
      </span>
      {falling &&
        createPortal(
          <span
            ref={pieceRef}
            aria-hidden="true"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="fixed z-50 cursor-grab select-none touch-none text-[var(--foreground)] active:cursor-grabbing"
            style={{
              ...font,
              opacity: 0.3,
              left: piece.left,
              top: piece.top,
              width: "max-content",
              whiteSpace: "nowrap",
              animation:
                phase === "hanging"
                  ? `hua-hang ${HANG_MS}ms ease-in-out forwards`
                  : phase === "falling"
                    ? `hua-fall ${FALL_MS}ms cubic-bezier(0.5, 0, 1, 0.5) forwards`
                    : undefined,
              transformOrigin: origin,
              transform:
                phase === "hanging" || phase === "falling"
                  ? undefined
                  : phase === "dragging"
                    ? "none"
                    : "rotate(12deg)",
            }}
          >
            <span ref={mirrorRef}>hua</span>
          </span>,
          document.body,
        )}
    </>
  );
}
