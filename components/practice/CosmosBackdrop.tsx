"use client";

import { useEffect, useRef } from "react";

type Star = {
  r: number;
  a: number;
  size: number;
  depth: number;
  tw: number;
  tint: number;
};

/**
 * The living sky behind every public page.
 * - Stars sit on a slowly turning sky, circling a pole off the top-right corner, as the real sky does.
 * - Three depths: near stars move a little more with scroll and with the pointer (parallax).
 * - A shooting star crosses now and then; nebula light drifts; a soft light follows the pointer.
 * - Sections rise into view as they arrive (data-in on each [data-section]).
 * Reduced motion: one still frame, no drift, no shooting stars.
 */
export function CosmosBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const glow = glowRef.current;
    if (!canvas || !glow) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scroller = canvas.closest<HTMLElement>(".pr");
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let raf = 0;
    let px = 0.5;
    let py = 0.5;
    let spx = 0.5;
    let spy = 0.5;
    let shoot: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
    } | null = null;
    let nextShoot = performance.now() + 4000;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const reach = Math.hypot(w, h) * 1.35;
      const count = Math.round(Math.min(1100, (w * h) / 1500));
      stars = Array.from({ length: count }, () => {
        const depth = Math.random();
        return {
          r: Math.sqrt(Math.random()) * reach,
          a: Math.random() * Math.PI * 2,
          size: 0.45 + depth * depth * 1.6,
          depth,
          tw: Math.random() * Math.PI * 2,
          tint: Math.random(),
        };
      });
      if (reduce) draw(0);
    };

    const color = (s: Star, alpha: number) =>
      s.tint < 0.14
        ? `rgba(255,222,170,${alpha})`
        : s.tint < 0.32
          ? `rgba(196,212,255,${alpha})`
          : `rgba(246,242,232,${alpha})`;

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const scroll = scroller ? scroller.scrollTop : 0;
      // The pole the sky turns around: off the top-right corner.
      const cx = w * 0.82;
      const cy = -h * 0.18;
      const turn = t * 0.0000042;
      spx += (px - spx) * 0.04;
      spy += (py - spy) * 0.04;
      for (const s of stars) {
        const ang = s.a + turn;
        const ox = (spx - 0.5) * 18 * s.depth;
        const oy =
          (spy - 0.5) * 12 * s.depth - scroll * 0.035 * (0.3 + s.depth);
        const x = cx + Math.cos(ang) * s.r + ox;
        const y = cy + Math.sin(ang) * s.r + oy;
        if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;
        const twinkle = reduce
          ? 0.8
          : 0.62 + 0.38 * Math.sin(t * 0.0012 * (0.4 + s.depth) + s.tw);
        const alpha = Math.min(1, (0.3 + s.depth * 0.75) * twinkle);
        ctx.fillStyle = color(s, alpha);
        if (s.size < 1) {
          ctx.fillRect(x, y, s.size * 1.4, s.size * 1.4);
        } else {
          ctx.beginPath();
          ctx.arc(x, y, s.size * 0.75, 0, Math.PI * 2);
          ctx.fill();
          if (s.depth > 0.94) {
            // The brightest stars get a soft halo and a faint cross of light.
            ctx.fillStyle = color(s, alpha * 0.12);
            ctx.beginPath();
            ctx.arc(x, y, s.size * 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = color(s, alpha * 0.35);
            ctx.fillRect(x - s.size * 3, y - 0.35, s.size * 6, 0.7);
            ctx.fillRect(x - 0.35, y - s.size * 3, 0.7, s.size * 6);
          }
        }
      }

      if (reduce) return;
      if (!shoot && t > nextShoot) {
        const fromLeft = Math.random() < 0.5;
        shoot = {
          x: fromLeft
            ? w * (0.1 + Math.random() * 0.4)
            : w * (0.5 + Math.random() * 0.45),
          y: h * (0.05 + Math.random() * 0.3),
          vx: (fromLeft ? 1 : -1) * (7 + Math.random() * 4),
          vy: 2.6 + Math.random() * 2,
          life: 1,
        };
      }
      if (shoot) {
        const tail = 16;
        const g = ctx.createLinearGradient(
          shoot.x,
          shoot.y,
          shoot.x - shoot.vx * tail,
          shoot.y - shoot.vy * tail,
        );
        g.addColorStop(0, `rgba(255,240,215,${0.9 * shoot.life})`);
        g.addColorStop(1, "rgba(255,240,215,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(shoot.x, shoot.y);
        ctx.lineTo(shoot.x - shoot.vx * tail, shoot.y - shoot.vy * tail);
        ctx.stroke();
        shoot.x += shoot.vx;
        shoot.y += shoot.vy;
        shoot.life -= 0.018;
        if (shoot.life <= 0) {
          shoot = null;
          nextShoot = t + 7000 + Math.random() * 9000;
        }
      }
    };

    const loop = (t: number) => {
      draw(t);
      raf = requestAnimationFrame(loop);
    };

    const onPointer = (e: PointerEvent) => {
      px = e.clientX / w;
      py = e.clientY / h;
      glow.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      glow.style.opacity = "1";
    };
    const onLeave = () => {
      glow.style.opacity = "0";
    };
    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener("resize", resize);
    if (!reduce) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("pointerleave", onLeave);
      document.addEventListener("visibilitychange", onVisible);
      raf = requestAnimationFrame(loop);
    }

    // Sections rise into view as they arrive. Fail-safe: whatever is already on screen shows at once,
    // and if the browser never reports visibility, the effect switches itself off so nothing stays hidden.
    let io: IntersectionObserver | null = null;
    let safety = 0;
    if (scroller && !reduce && "IntersectionObserver" in window) {
      const sections = Array.from(scroller.querySelectorAll("[data-section]"));
      const showVisible = () => {
        for (const s of sections) {
          const r = s.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0)
            s.setAttribute("data-in", "");
        }
      };
      showVisible();
      scroller.setAttribute("data-reveal", "");
      let fired = false;
      io = new IntersectionObserver(
        (entries) => {
          fired = true;
          for (const en of entries)
            if (en.isIntersecting) en.target.setAttribute("data-in", "");
        },
        { root: scroller, threshold: 0.12 },
      );
      sections.forEach((s) => io!.observe(s));
      safety = window.setTimeout(() => {
        if (!fired) scroller.removeAttribute("data-reveal");
      }, 1500);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisible);
      io?.disconnect();
      window.clearTimeout(safety);
      scroller?.removeAttribute("data-reveal");
    };
  }, []);

  return (
    <div className="cosmos" aria-hidden="true">
      <div className="cosmos-nebula" />
      <canvas ref={canvasRef} className="cosmos-stars" />
      <div ref={glowRef} className="cosmos-glow" />
      <div className="cosmos-grain" />
      <div className="cosmos-vignette" />
    </div>
  );
}
