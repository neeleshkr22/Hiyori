import { useEffect, useRef } from "react";

// The drawing sits above the still artwork. Keep the simulation clock independent
// of the refresh rate so pause, tab changes and offscreen time don't skip ahead.
export function Atmosphere({
  paused,
  scene,
}: {
  paused: boolean;
  scene: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  useEffect(() => {
    const node = canvas.current!;
    const hero = node.parentElement!;
    const ctx = node.getContext("2d");
    if (!ctx) return;
    let w = 0,
      h = 0,
      visible = false,
      frame = 0,
      last = 0;
    let cursor = { x: 0, y: 0, at: -10 };
    const { sin, cos, PI } = Math;
    const dusk = scene === "dusk";
    const night = scene === "midnight";
    const portrait = matchMedia("(max-aspect-ratio: 3/4)");
    const flecks = Array.from({ length: 72 }, (_, i) => ({
      u: (i * 0.61803) % 1,
      v: (i * 0.754879) % 1,
      phase: i * 1.63,
      scale: 0.5 + 0.5 * sin(i * 431),
    }));
    function draw(c: CanvasRenderingContext2D, t: number) {
      c.clearRect(0, 0, w, h);
      // Distant birds glide in a loose formation, with a separate wingbeat for each.
      if (!night) {
        const progress = ((t + 5) % 34) / 29;
        const lead = progress * (w + 340) - 90;
        const elevation =
          (w < 720 ? 0.478 : 0.49) * h + h * 0.029 * sin(2 * PI * progress);
        for (let i = 0; i < 6; i++) {
          const scale = (0.63 + (i % 3) * 0.15) * Math.min(1.18, h / 780);
          const x = lead - i * 33 + 10 * sin(t * 0.4 + i * 9);
          const y = elevation + sin(t * 0.7 + i) * 5 + cos(i * 2.6) * i * 5;
          const wing =
            sin(t * 6.8 + i * 4) * (0.5 + 0.5 * cos(t * 1.94 + i)) * 7 - 2;
          c.save();
          c.translate(x, y);
          c.scale(scale, scale);
          c.rotate(0.18 * cos(t * 0.9 + i));
          c.fillStyle = "rgba(35,41,38,.79)";
          c.beginPath();
          c.moveTo(-11, wing);
          c.quadraticCurveTo(-4, wing * 0.74 - 2, 0, 0);
          c.quadraticCurveTo(6, wing * 0.85 - 3, 11, wing - 0.5);
          c.quadraticCurveTo(5, wing * 0.9, 0, 2.2);
          c.quadraticCurveTo(-4, wing * 0.65, -11, wing);
          c.fill();
          c.restore();
        }
      }
      // Animated foreground seed heads bend from the root as a gust travels through.
      if (dusk) {
        c.lineCap = "round";
        const count = Math.floor(w * 0.34);
        for (let i = 0; i < count; i++) {
          const x = ((i * 0.618034) % 1) * w;
          const length = (0.025 + 0.084 * (0.5 + 0.5 * sin(i * 71.8))) * h;
          const sway = sin(t * 1.9 - x * 0.016) + 0.4 * sin(t * 3.1 + x * 0.03);
          const bend = length * (0.2 + 0.15 * sway + 0.16 * cos(i * 13));
          const tip = h + 4 - length;
          c.strokeStyle =
            i % 6 === 0 ? "rgba(195,179,81,.26)" : "rgba(11,46,30,.52)";
          c.lineWidth = i % 6 === 0 ? 0.85 : 1.6;
          c.beginPath();
          c.moveTo(x, h + 3);
          c.quadraticCurveTo(x + bend * 0.15, h - length * 0.52, x + bend, tip);
          c.stroke();
          if (i % 6 === 0) {
            c.lineWidth = 2.4;
            c.beginPath();
            c.moveTo(x + bend, tip);
            c.lineTo(x + bend * 1.32, tip - length * 0.14);
            c.stroke();
          }
        }
      }
      // Backlit pollen follows the breeze. A touch or pointer movement draws nearby
      // motes into a brief spiral, without trapping touch scroll.
      const strength = Math.exp(-1.65 * (t - cursor.at));
      c.save();
      c.globalCompositeOperation = "lighter";
      for (const { u, v, phase, scale } of flecks) {
        if (w < 720 && phase > 62) break;
        const cycle = (v + t * (0.025 + scale * 0.03)) % 1;
        let x = u * w + sin(t + phase) * 21 + cos(0.44 * t + phase) * 35;
        let y = h * (1.03 - cycle * 0.53) + 8 * cos(t + phase);
        const dist = Math.hypot(x - cursor.x, y - cursor.y);
        const force = Math.max(0, 1 - dist / 172) * strength;
        x += force * (cursor.x - x + 38 * cos(phase + t * 4));
        y += force * (cursor.y - y + 32 * sin(phase + t * 4));
        const glow = 0.5 + 0.5 * sin(phase + 2.2 * t);
        const radius = 0.6 + scale * 1.35 + force;
        c.globalAlpha = Math.min(
          1,
          (0.22 + 0.78 * glow) * sin(PI * cycle) + force,
        );
        const halo = c.createRadialGradient(x, y, 0, x, y, radius * 6);
        halo.addColorStop(0, night ? "#74caff" : "#ffde80");
        halo.addColorStop(0.16, night ? "#4995da70" : "#ffc24670");
        halo.addColorStop(1, "transparent");
        c.fillStyle = halo;
        c.fillRect(x - 6 * radius, y - 6 * radius, 12 * radius, 12 * radius);
        c.fillStyle = night ? "#c6e7ff" : "#fff8b5";
        c.beginPath();
        c.arc(x, y, 0.75 * radius, 0, 2 * PI);
        c.fill();
      }
      c.restore();
      // Match the cover position of each painting to keep the glow on the CRT.
      if (dusk) {
        const [iw, ih, cx, cy, anchor, r] = portrait.matches
          ? [863, 1823, 491, 1123, 0.65, 25]
          : [1672, 941, 882, 557, 0.55, 17];
        const scale = Math.max(w / iw, h / ih);
        const x = (w - iw * scale) / 2 + cx * scale;
        const y = (h - ih * scale) * anchor + cy * scale;
        const radius = r * scale;
        c.save();
        c.globalCompositeOperation = "screen";
        c.globalAlpha = 0.42 + 0.23 * sin(t * 2) + 0.09 * sin(t * 10);
        const phosphor = c.createRadialGradient(x, y, 0, x, y, radius * 2.5);
        phosphor.addColorStop(0, "#d8ffd3");
        phosphor.addColorStop(0.48, "#8fff9f78");
        phosphor.addColorStop(1, "#00ff8300");
        c.fillStyle = phosphor;
        c.fillRect(x - radius * 2.5, y - radius * 2.5, radius * 5, radius * 5);
        c.restore();
      }
    }
    const resize = () => {
      w = node.clientWidth;
      h = node.clientHeight;
      const ratio = Math.min(window.devicePixelRatio, 2, 2560 / Math.max(w, 1));
      node.width = Math.round(w * ratio);
      node.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(ctx, time.current);
    };
    const pointer = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      cursor = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        at: time.current,
      };
    };
    const tick = (now: number) => {
      if (now - last >= 1000 / 32) {
        if (last) time.current += Math.min((now - last) / 1000, 0.075);
        last = now;
        draw(ctx, time.current);
      }
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !paused && !document.hidden)
        frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(hero);
    const bounds = new ResizeObserver(resize);
    bounds.observe(node);
    document.addEventListener("visibilitychange", update);
    hero.addEventListener("pointermove", pointer);
    hero.addEventListener("pointerdown", pointer);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      bounds.disconnect();
      document.removeEventListener("visibilitychange", update);
      hero.removeEventListener("pointermove", pointer);
      hero.removeEventListener("pointerdown", pointer);
    };
  }, [paused, scene]);
  return <canvas ref={canvas} className="atmosphere" aria-hidden="true" />;
}
