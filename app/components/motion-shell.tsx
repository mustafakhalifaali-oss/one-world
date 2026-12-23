"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function MotionShell({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cleanups: Array<() => void> = [];
    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((node) => {
        gsap.fromTo(node, { autoAlpha: 0, y: 26 }, {
          autoAlpha: 1, y: 0, duration: 0.72, ease: "power3.out",
          scrollTrigger: { trigger: node, start: "top 88%", once: true },
        });
      });
      gsap.utils.toArray<HTMLElement>("[data-tilt], [data-magnetic]").forEach((node) => {
        const move = (event: PointerEvent) => {
          if (event.pointerType === "touch") return;
          const rect = node.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - 0.5;
          const y = (event.clientY - rect.top) / rect.height - 0.5;
          gsap.to(node, {
            rotateX: node.hasAttribute("data-tilt") ? -y * 7 : 0,
            rotateY: node.hasAttribute("data-tilt") ? x * 7 : 0,
            x: node.hasAttribute("data-magnetic") ? x * 7 : 0,
            y: node.hasAttribute("data-magnetic") ? y * 7 - 3 : -2,
            transformPerspective: 900, duration: 0.28, ease: "power2.out",
          });
        };
        const reset = () => gsap.to(node, { rotateX: 0, rotateY: 0, x: 0, y: 0, duration: 0.45, ease: "power3.out" });
        node.addEventListener("pointermove", move);
        node.addEventListener("pointerleave", reset);
        cleanups.push(() => { node.removeEventListener("pointermove", move); node.removeEventListener("pointerleave", reset); });
      });
    }, element);
    return () => { cleanups.forEach((cleanup) => cleanup()); context.revert(); };
  }, []);
  return <div ref={root} className="motion-root">{children}</div>;
}
