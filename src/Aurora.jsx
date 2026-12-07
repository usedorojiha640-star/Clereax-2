import React, { useEffect, useRef } from 'react';

// Рисуем сияние программно: его оттенки меняются вместе с темой сайта.
export default function Aurora({ hue, secondaryHue }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let width = 0;
    let height = 0;
    let scale = 1;
    let layers = [];
    let previousTime = 0;

    function makeRibbon(index) {
      const layer = document.createElement('canvas');
      layer.width = Math.ceil(width * scale);
      layer.height = Math.ceil(height * scale);
      const ctx = layer.getContext('2d');
      ctx.scale(scale, scale);
      const center = [0.21, 0.39, 0.63, 0.84][index] * height;
      const spread = Math.min(Math.max(width * 0.35, 145), 300);
      const direction = index % 2 === 0 ? 1 : -1;

      // Полупрозрачные ленты образуют широкую складку и тонкий светящийся край.
      for (let line = 0; line < 145; line++) {
        const depth = line / 144;
        const offset = Math.pow(depth, 1.7) * spread;
        const opacity = 0.024 + Math.pow(1 - depth, 3) * 0.26;
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, `hsla(${hue}, 100%, 58%, 0)`);
        gradient.addColorStop(0.15, `hsla(${hue}, 100%, 56%, ${opacity})`);
        gradient.addColorStop(0.32, `hsla(${secondaryHue}, 100%, 68%, ${opacity * 1.1})`);
        gradient.addColorStop(0.51, `hsla(${hue}, 100%, 65%, ${opacity * 1.5})`);
        gradient.addColorStop(0.78, `hsla(${hue + 12}, 100%, 55%, ${opacity})`);
        gradient.addColorStop(1, `hsla(${hue}, 100%, 60%, 0)`);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2.5 + depth * 5;
        ctx.beginPath();
        for (let step = 0; step <= 100; step++) {
          const x = -0.12 + step * 0.0124;
          const wave = Math.sin(x * 6 + index * 1.3) * spread * 0.24;
          const fold = 0.7 + Math.sin(x * 7 + index * 1.8) * 0.28;
          const y = center + direction * spread * (0.65 - x * 1.3) + wave - offset * fold;
          if (step === 0) ctx.moveTo(x * width, y);
          else ctx.lineTo(x * width, y);
        }
        ctx.stroke();
      }
      return layer;
    }

    function paint(time = 0) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      layers.forEach((layer, index) => {
        const drift = motion.matches ? 0 : Math.sin(time * 0.00019 + index * 1.9) * 12;
        context.globalAlpha = motion.matches ? 1 : 0.90 + Math.sin(time * 0.00023 + index) * 0.1;
        context.drawImage(layer, 0, drift * scale);
      });
      context.globalAlpha = 1;
    }

    function animate(time) {
      if (time - previousTime > 33) {
        paint(time);
        previousTime = time;
      }
      frame = requestAnimationFrame(animate);
    }

    function resume() {
      cancelAnimationFrame(frame);
      paint();
      if (!document.hidden && !motion.matches) frame = requestAnimationFrame(animate);
    }

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      scale = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.ceil(width * scale);
      canvas.height = Math.ceil(height * scale);
      layers = [0, 1, 2, 3].map(makeRibbon);
      resume();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motion.addEventListener('change', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', resume);
      document.removeEventListener('visibilitychange', resume);
      layers = [];
    };
  }, [hue, secondaryHue]);

  return <canvas className="aurora-canvas" ref={canvasRef} aria-hidden="true" />;
}
