// 60fps HTML5 canvas ambient lighting: drifting starlight & golden dawn dust motes,
// emerald banker's lamp desk cone, and expanding golden seal shockwaves.

export class AtmosphereRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.pulses = [];
    this.motes = Array.from({ length: 44 }, (_, idx) => ({
      x: ((idx * 173 + 47) % 1280),
      y: ((idx * 97 + 31) % 720),
      r: 1.0 + (idx % 4) * 0.55,
      vx: ((idx % 5) - 2) * 0.11,
      vy: -0.12 - (idx % 4) * 0.06,
      phase: idx * 0.7,
    }));
  }

  triggerSealPulseWave(normX = 0.5, normY = 0.53, color = 'rgba(80, 239, 184, 0.85)') {
    this.pulses.push({
      x: normX * 1280,
      y: normY * 720,
      radius: 14,
      alpha: 0.9,
      color,
    });
  }

  renderAtmosphereFrame(state, timeSec) {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!state.vaultUnsealed && state.lampLit) {
      // Emerald Banker's Lamp warm-emerald pool over the drafting table (calibrated ~1004, 434 in 1280x720)
      const lampGrad = ctx.createRadialGradient(1004, 430, 8, 1004, 470, 210);
      lampGrad.addColorStop(0, 'rgba(130, 255, 195, 0.20)');
      lampGrad.addColorStop(0.45, 'rgba(245, 206, 120, 0.10)');
      lampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = lampGrad;
      ctx.fillRect(780, 240, 440, 380);
    }

    if (state.vaultUnsealed) {
      // Warm golden-emerald aurora dawn beams streaming from the open archway (x: 620..980)
      const dawnGrad = ctx.createRadialGradient(785, 360, 24, 760, 390, 430);
      dawnGrad.addColorStop(0, 'rgba(255, 232, 168, 0.24)');
      dawnGrad.addColorStop(0.55, 'rgba(116, 242, 204, 0.10)');
      dawnGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = dawnGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // Floating dust & starlight motes
    for (const m of this.motes) {
      m.x = (m.x + m.vx + w) % w;
      m.y = (m.y + m.vy + h) % h;
      const twinkle = 0.35 + 0.45 * Math.sin(timeSec * 1.9 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = state.vaultUnsealed
        ? `rgba(255, 230, 165, ${twinkle.toFixed(3)})`
        : `rgba(218, 234, 255, ${(twinkle * 0.68).toFixed(3)})`;
      ctx.fill();
    }

    // Seal unlock shockwave rings
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += 5.4;
      p.alpha *= 0.94;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.strokeStyle = p.color.replace(/[\d.]+\)$/, `${p.alpha.toFixed(3)})`);
      ctx.lineWidth = 2.6;
      ctx.stroke();
      if (p.alpha < 0.03) this.pulses.splice(i, 1);
    }
  }
}
