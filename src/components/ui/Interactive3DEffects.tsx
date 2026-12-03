"use client";

import { useEffect } from "react";

const MAGNETIC_SELECTOR = ".liquid-btn-primary, .liquid-glass-pill, [data-magnetic]";
const TILT_SELECTOR = ".liquid-glass, [data-tilt-3d]";

export function Interactive3DEffects() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let activeMagnetic: HTMLElement | null = null;
    let activeTilt: HTMLElement | null = null;
    let rafId = 0;

    const resetMagnetic = () => {
      if (activeMagnetic) {
        activeMagnetic.style.transform = "";
        activeMagnetic = null;
      }
    };

    const resetTilt = () => {
      if (activeTilt) {
        activeTilt.style.transform = "";
        activeTilt.style.removeProperty("--mx");
        activeTilt.style.removeProperty("--my");
        activeTilt = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target = e.target as Element | null;
      if (!target) return;

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const mag = target.closest(MAGNETIC_SELECTOR) as HTMLElement | null;
        if (activeMagnetic && activeMagnetic !== mag) {
          activeMagnetic.style.transform = "";
        }
        if (mag) {
          const rect = mag.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
            const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
            const dx = Math.max(-1, Math.min(1, nx)) * 8;
            const dy = Math.max(-1, Math.min(1, ny)) * 6;
            mag.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 12px) scale(1.03)`;
          }
          activeMagnetic = mag;
        } else {
          resetMagnetic();
        }

        const tilt = target.closest(TILT_SELECTOR) as HTMLElement | null;
        if (activeTilt && activeTilt !== tilt) {
          activeTilt.style.transform = "";
          activeTilt.style.removeProperty("--mx");
          activeTilt.style.removeProperty("--my");
        }
        if (tilt) {
          const rect = tilt.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
            const isCard = tilt.hasAttribute("data-tilt-3d");
            const maxDeg = isCard ? 7 : 3.5;
            const rx = (0.5 - py) * maxDeg * 2;
            const ry = (px - 0.5) * maxDeg * 2;
            tilt.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(${isCard ? 10 : 4}px)`;
            tilt.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
            tilt.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
          }
          activeTilt = tilt;
        } else {
          resetTilt();
        }
      });
    };

    const handleLeave = () => {
      cancelAnimationFrame(rafId);
      resetMagnetic();
      resetTilt();
    };

    document.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handleLeave);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handleLeave);
      resetMagnetic();
      resetTilt();
    };
  }, []);

  return null;
}
