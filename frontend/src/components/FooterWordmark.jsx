import { useEffect, useRef } from "react";

export default function FooterWordmark({ text = "lihua" }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let rafId;
    let width = 0;
    let height = 0;
    let visibleHeight = 0;
    let time = 0;

    const mouse = { x: -9999, y: -9999, active: false };
    const particles = [];

    const buildParticles = () => {
      particles.length = 0;
      width = container.clientWidth || 1000;

      const off = document.createElement("canvas");
      const octx = off.getContext("2d");
      const baseSize = 200;
      octx.font = `700 ${baseSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;
      const measured = octx.measureText(text).width || baseSize;
      const fontSize = Math.min(((width * 0.98) / measured) * baseSize, 520);

      // Beri ruang atas supaya ujung l/i/h & partikel magnetik tidak terpotong
      const topPad = Math.max(24, Math.round(fontSize * 0.1));
      const textTopY = topPad - Math.round(fontSize * 0.02);

      height = Math.max(280, Math.round(fontSize * 0.95) + topPad);
      visibleHeight = Math.round(fontSize * 0.62) + topPad;
      container.style.height = `${visibleHeight}px`;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(visibleHeight * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${visibleHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      off.width = width;
      off.height = height;
      octx.font = `700 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;
      octx.textAlign = "center";
      octx.textBaseline = "top";
      octx.fillStyle = "#ffffff";
      octx.fillText(text, width / 2, textTopY);

      const img = octx.getImageData(0, 0, width, visibleHeight).data;

      const gap = width < 640 ? 4 : 6;
      for (let y = 0; y < visibleHeight; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const alpha = img[(y * width + x) * 4 + 3];
          if (alpha > 110) {
            particles.push({
              x,
              y,
              ox: x,
              oy: y,
              vx: 0,
              vy: 0,
              size: width < 640 ? 1.3 : 1.65,
              phase: Math.random() * Math.PI * 2,
              energy: 0,
            });
          }
        }
      }
    };

    const handleMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const handleLeave = () => {
      mouse.active = false;
    };

    buildParticles();
    window.addEventListener("resize", buildParticles);
    canvas.addEventListener("pointermove", handleMove);
    canvas.addEventListener("pointerleave", handleLeave);

    const draw = () => {
      ctx.clearRect(0, 0, width, visibleHeight);

      const radius = 150;
      const spring = 0.085;
      const friction = 0.78;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);

          if (dist < radius && dist > 0.001) {
            const force = 1 - dist / radius;
            const push = force * force * 7.5;
            p.vx += (dx / dist) * push;
            p.vy += (dy / dist) * push;
            p.energy = Math.min(1, p.energy + force * 0.25);
          } else {
            p.energy *= 0.92;
          }
        } else {
          p.energy *= 0.92;
        }

        const idleY = Math.sin(time + p.phase) * 0.35;
        p.vx += (p.ox - p.x) * spring;
        p.vy += (p.oy + idleY - p.y) * spring;

        p.vx *= friction;
        p.vy *= friction;

        p.x += p.vx;
        p.y += p.vy;

        // Mulai memudar di paruh bawah agar seluruh bagian atas tetap tajam
        const vNorm = Math.max(0, Math.min(1, p.y / visibleHeight));
        const verticalFade = vNorm < 0.45 ? 1 : 1 - Math.pow((vNorm - 0.45) / 0.55, 1.3);

        const shimmer = 0.78 + 0.22 * Math.sin(time * 0.9 + p.phase);
        const alpha = Math.min(1, (0.55 + p.energy * 0.45) * shimmer * verticalFade);
        if (alpha < 0.02) continue;

        const r = Math.round(255 - p.energy * 26);
        const g = 255;
        const b = Math.round(255 - p.energy * 12);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        const drawSize = p.size + p.energy * 0.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, drawSize, 0, Math.PI * 2);
        ctx.fill();
      }

      time += 0.024;
      rafId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", buildParticles);
      canvas.removeEventListener("pointermove", handleMove);
      canvas.removeEventListener("pointerleave", handleLeave);
      cancelAnimationFrame(rafId);
    };
  }, [text]);

  return (
    <div
      ref={containerRef}
      className="footer-wordmark"
      style={{
        cursor: "crosshair",
        touchAction: "none",
        overflow: "hidden",
        margin: "8px 0 0",
        WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 55%, rgba(0,0,0,0) 100%)",
        maskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 55%, rgba(0,0,0,0) 100%)",
      }}
    >
      <canvas ref={canvasRef} style={{ display: "block" }} />
    </div>
  );
}
