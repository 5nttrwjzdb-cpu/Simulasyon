/* ============================================================================
   ARIZA FİZİK — 360° 3B NEON & AYNALI FİZİK LABORATUVARI MOTORU (v2.0)
   Arıza Milimetrik Ölçüm Aletleri × Z Kuşağı Siber-Neon & Oyunlaştırma
   Gökhan Ökkaya (@arizafizik · @gokhanokkaya)
   Features automatically activated across ALL Arıza Fizik simulations:
     1) Fixed 360° 3D Mirrored Glass Walls, ARIZA FİZİK Wall Sign, Ceiling Neon Tubes,
        Volumetric Spotlights, Solid 3D Bench w/ Metallic Legs & Floor Reflection
     2) Arıza Milimetrik Draggable Neon Tools: Ruler (Rotatable), 360° Protractor, Digital Stopwatch
     3) Arıza Web Audio Sonification Engine: Tactile clicks, pitch-mapped slider glide, combo chimes
     4) Gen-Z Gamification: Live Streak (Kombo), Neon Confetti Burst, 0-3s Action Challenge Hook
     5) 1-Tap Viral Growth Bar: WhatsApp Challenge, Copy Link, YouTube & Instagram CTAs
   ============================================================================ */
(function (global) {
  'use strict';

  const STATE = {
    mode: 'neon',        // 'neon' | 'focus'
    sfxOn: true,
    uiEnhanced: false,
    streak: 0,
    solved: 0,
    lastScoreNum: 0
  };

  /* ==================== 1. ARIZA WEB AUDIO SONIFICATION ENGINE ==================== */
  const SFX = {
    ctx: null,
    lastSlideAt: 0,
    ensure() {
      if (!STATE.sfxOn) return null;
      try {
        if (!this.ctx) {
          const AC = global.AudioContext || global.webkitAudioContext;
          if (!AC) return null;
          this.ctx = new AC();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return this.ctx;
      } catch (e) { return null; }
    },
    tone(freq, dur, type, vol, slideTo) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.06, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    click() { this.tone(560, 0.055, 'triangle', 0.045, 780); },
    slide(frac) {
      const now = performance.now();
      if (now - this.lastSlideAt < 55) return;
      this.lastSlideAt = now;
      const f = 240 + Math.max(0, Math.min(1, frac)) * 540;
      this.tone(f, 0.048, 'sine', 0.032);
    },
    tool() { this.tone(420, 0.09, 'triangle', 0.05, 680); },
    win(streak) {
      const base = 523.25 * Math.pow(1.06, Math.min(6, Math.max(0, (streak || 1) - 1)));
      [1, 1.25, 1.5, 2].forEach((m, i) => {
        setTimeout(() => this.tone(base * m, 0.19, 'triangle', 0.065), i * 55);
      });
    },
    wrong() { this.tone(210, 0.16, 'sawtooth', 0.038, 130); }
  };

  /* ==================== 2. 360° 3D MIRRORED NEON LAB RENDERER ==================== */
  function getCamEye(CAM) {
    if (typeof CAM.ex === 'number' && typeof CAM.ez === 'number' && (CAM.ex !== 0 || CAM.ez !== 0 || CAM.ey !== 0)) {
      return { x: CAM.ex, y: CAM.ey, z: CAM.ez };
    }
    const cx = CAM.cx || 0, cy = CAM.cy || 1.2, cz = CAM.cz || 0;
    const dist = CAM.dist || 8.2;
    const cp = Math.cos(CAM.pitch || 0.28), sp = Math.sin(CAM.pitch || 0.28);
    const sy = Math.sin(CAM.yaw || 0), cyw = Math.cos(CAM.yaw || 0);
    return {
      x: cx - dist * sy * cp,
      y: cy - dist * sp,
      z: cz - dist * cyw * cp
    };
  }

  function projQuad(CAM, pts3) {
    const out = [];
    for (let i = 0; i < pts3.length; i++) {
      const p = CAM.proj(pts3[i][0], pts3[i][1], pts3[i][2]);
      if (!p || p.z < 0.45) return null;
      out.push(p);
    }
    return out;
  }

  function tracePoly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }

  function drawLine3(ctx, CAM, x0, y0, z0, x1, y1, z1, col, lw, glow) {
    const a = CAM.proj(x0, y0, z0), b = CAM.proj(x1, y1, z1);
    if (!a || !b || a.z < 0.45 || b.z < 0.45) return;
    ctx.save();
    if (glow) { ctx.shadowColor = col; ctx.shadowBlur = glow; }
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.restore();
  }

  function drawWallPanel(ctx, CAM, p0, p1, p2, p3, yaw, accentCol, isBackWall, panelIdx, t) {
    const q = projQuad(CAM, [p0, p1, p2, p3]);
    if (!q) return;
    ctx.save();
    tracePoly(ctx, q);
    const wg = ctx.createLinearGradient(q[0].x, q[0].y, q[2].x, q[2].y);
    wg.addColorStop(0, 'rgba(18, 34, 62, 0.72)');
    wg.addColorStop(0.45, 'rgba(26, 20, 58, 0.68)');
    wg.addColorStop(1, 'rgba(9, 20, 38, 0.78)');
    ctx.fillStyle = wg;
    ctx.fill();

    ctx.clip();
    const minX = Math.min(q[0].x, q[1].x, q[2].x, q[3].x);
    const maxX = Math.max(q[0].x, q[1].x, q[2].x, q[3].x);
    const minY = Math.min(q[0].y, q[1].y, q[2].y, q[3].y);
    const maxY = Math.max(q[0].y, q[1].y, q[2].y, q[3].y);
    const pw = Math.max(10, maxX - minX);
    const ph = Math.max(10, maxY - minY);

    // Dynamic mirror glint shifts smoothly as the user orbits 360°!
    const shift = (((yaw * 0.45 + panelIdx * 0.31 + Math.sin(t * 0.35) * 0.04) % 1) + 1) % 1;
    const gx0 = minX + (shift * 1.4 - 0.35) * pw;
    const sheen = ctx.createLinearGradient(gx0, minY, gx0 + pw * 0.42, maxY);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.42, 'rgba(125,211,252,0.14)');
    sheen.addColorStop(0.50, 'rgba(255,255,255,0.24)');
    sheen.addColorStop(0.58, 'rgba(232,121,249,0.12)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(minX, minY, pw, ph);

    const hg = ctx.createLinearGradient(0, minY + ph * 0.55, 0, maxY);
    hg.addColorStop(0, 'rgba(56,189,248,0)');
    hg.addColorStop(0.6, 'rgba(56,189,248,0.09)');
    hg.addColorStop(1, 'rgba(232,121,249,0.16)');
    ctx.fillStyle = hg;
    ctx.fillRect(minX, minY + ph * 0.55, pw, ph * 0.45);

    // Holographic live oscilloscope waveform etched into side mirror panels!
    if (!isBackWall && pw > 44 && ph > 50) {
      ctx.strokeStyle = 'rgba(56,189,248,0.26)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const midY = minY + ph * 0.58;
      for (let s = 0; s <= 18; s++) {
        const fx = minX + (s / 18) * pw;
        const fy = midY + Math.sin(s * 0.75 + t * 2.2 + panelIdx) * Math.min(13, ph * 0.08);
        if (s === 0) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
      }
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    tracePoly(ctx, q);
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 1.65;
    ctx.stroke();
    ctx.restore();
  }

  function drawBackWallNeonSign(ctx, CAM, zWall, yCenter, t) {
    const c = CAM.proj(0, yCenter, zWall);
    const l = CAM.proj(-2.35, yCenter, zWall);
    const r = CAM.proj(2.35, yCenter, zWall);
    if (!c || !l || !r || c.z < 1.0) return;
    const span = Math.hypot(r.x - l.x, r.y - l.y);
    if (span < 70) return;
    const ang = Math.atan2(r.y - l.y, r.x - l.x);
    const sc = Math.max(0.45, Math.min(1.15, span / 260));

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(ang);
    ctx.scale(sc, sc);
    ctx.globalAlpha = 0.80;

    const bw = 264, bh = 54;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 14);
    ctx.fillStyle = 'rgba(7, 15, 29, 0.78)';
    ctx.fill();
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.save();
    ctx.translate(-96, 0);
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.rotate(k * Math.PI / 3 + t * 0.38);
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '900 18px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARIZA FİZİK', -70, -7);
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fde047';
    ctx.font = '800 11px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.fillText('360° 3B NEON LABORATUVARI', -70, 12);
    ctx.restore();
  }

  function drawRoom(ctx, CAM, CW, CH, t, opts) {
    const cfg = opts || {};
    const tx = cfg.tx || 4.4;
    const tz = cfg.tz || 2.6;
    const accent = cfg.accent || '#38bdf8';
    const accent2 = cfg.accent2 || '#e879f9';

    const bg = ctx.createRadialGradient(CW * 0.5, CH * 0.18, 20, CW * 0.5, CH * 0.48, Math.max(CW, CH) * 0.88);
    if (STATE.mode === 'focus') {
      bg.addColorStop(0, '#142642');
      bg.addColorStop(0.55, '#091523');
      bg.addColorStop(1, '#040911');
    } else {
      bg.addColorStop(0, '#1f1d4e');
      bg.addColorStop(0.36, '#10213d');
      bg.addColorStop(0.72, '#081224');
      bg.addColorStop(1, '#040812');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CW, CH);

    const rx = 7.4, rz = 5.4, yFloor = -2.15, yCeil = 4.95;
    const yaw = CAM.yaw || 0;
    const eye = getCamEye(CAM);

    if (STATE.mode === 'neon') {
      const topWash = ctx.createRadialGradient(CW * 0.5, 0, 10, CW * 0.5, CH * 0.14, CW * 0.62);
      topWash.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      topWash.addColorStop(0.45, 'rgba(232, 121, 249, 0.11)');
      topWash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = topWash;
      ctx.fillRect(0, 0, CW, CH * 0.58);

      const flPts = projQuad(CAM, [[-rx, yFloor, -rz], [rx, yFloor, -rz], [rx, yFloor, rz], [-rx, yFloor, rz]]);
      if (flPts) {
        ctx.save();
        tracePoly(ctx, flPts);
        const fg = ctx.createLinearGradient(flPts[0].x, flPts[0].y, flPts[2].x, flPts[2].y);
        fg.addColorStop(0, 'rgba(12, 22, 44, 0.88)');
        fg.addColorStop(0.5, 'rgba(20, 30, 62, 0.82)');
        fg.addColorStop(1, 'rgba(7, 13, 28, 0.92)');
        ctx.fillStyle = fg;
        ctx.fill();
        ctx.restore();
      }
      for (let gx = -6; gx <= 6; gx += 2) {
        drawLine3(ctx, CAM, gx, yFloor + 0.01, -rz, gx, yFloor + 0.01, rz, 'rgba(56,189,248,0.16)', 1.1, 0);
      }
      for (let gz = -4; gz <= 4; gz += 2) {
        drawLine3(ctx, CAM, -rx, yFloor + 0.01, gz, rx, yFloor + 0.01, gz, 'rgba(232,121,249,0.14)', 1.1, 0);
      }

      const fpC = CAM.proj(0, yFloor + 0.02, 0);
      const fpR = CAM.proj(tx * 0.85, yFloor + 0.02, 0);
      if (fpC && fpR) {
        const rad = Math.max(40, Math.hypot(fpR.x - fpC.x, fpR.y - fpC.y));
        ctx.save();
        ctx.translate(fpC.x, fpC.y);
        ctx.scale(1, 0.34);
        const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, rad);
        pg.addColorStop(0, 'rgba(56, 189, 248, 0.30)');
        pg.addColorStop(0.55, 'rgba(232, 121, 249, 0.15)');
        pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      const wallDefs = [
        { id: 'back',  vis: (eye.z > -rz + 1.2), isBack: true,
          bays: [[-rx, -rz, -2.5, -rz], [-2.5, -rz, 2.5, -rz], [2.5, -rz, rx, -rz]],
          rail: [[-rx, -rz], [rx, -rz]], col: 'rgba(56,189,248,0.46)', railCol: '#38bdf8' },
        { id: 'front', vis: (eye.z < rz - 1.2), isBack: false,
          bays: [[rx, rz, 2.5, rz], [2.5, rz, -2.5, rz], [-2.5, rz, -rx, rz]],
          rail: [[-rx, rz], [rx, rz]], col: 'rgba(56,189,248,0.34)', railCol: '#38bdf8' },
        { id: 'left',  vis: (eye.x > -rx + 1.2), isBack: false,
          bays: [[-rx, rz, -rx, 1.8], [-rx, 1.8, -rx, -1.8], [-rx, -1.8, -rx, -rz]],
          rail: [[-rx, -rz], [-rx, rz]], col: 'rgba(232,121,249,0.42)', railCol: '#e879f9' },
        { id: 'right', vis: (eye.x < rx - 1.2), isBack: false,
          bays: [[rx, -rz, rx, -1.8], [rx, -1.8, rx, 1.8], [rx, 1.8, rx, rz]],
          rail: [[rx, -rz], [rx, rz]], col: 'rgba(250,204,21,0.40)', railCol: '#facc15' }
      ];

      const visibleWalls = [];
      for (const w of wallDefs) {
        const midX = (w.rail[0][0] + w.rail[1][0]) * 0.5;
        const midZ = (w.rail[0][1] + w.rail[1][1]) * 0.5;
        const pm = CAM.proj(midX, 1.2, midZ);
        if (!pm || pm.z < (CAM.dist || 8.0) * 0.85) continue;
        visibleWalls.push({ w, z: pm.z });
      }
      visibleWalls.sort((a, b) => b.z - a.z);

      for (const item of visibleWalls) {
        const w = item.w;
        w.bays.forEach((b, bi) => {
          const x0 = b[0], z0 = b[1], x1 = b[2], z1 = b[3];
          const mx0 = x0 + (x1 - x0) * 0.06, mz0 = z0 + (z1 - z0) * 0.06;
          const mx1 = x0 + (x1 - x0) * 0.94, mz1 = z0 + (z1 - z0) * 0.94;
          drawWallPanel(
            ctx, CAM,
            [mx0, yFloor + 0.35, mz0], [mx1, yFloor + 0.35, mz1],
            [mx1, yCeil - 0.42, mz1], [mx0, yCeil - 0.42, mz0],
            yaw, w.col, w.isBack, bi, t
          );
        });
        drawLine3(ctx, CAM, w.rail[0][0], yFloor + 0.14, w.rail[0][1], w.rail[1][0], yFloor + 0.14, w.rail[1][1], w.railCol, 2.6, 12);
        drawLine3(ctx, CAM, w.rail[0][0], yCeil - 0.15, w.rail[0][1], w.rail[1][0], yCeil - 0.15, w.rail[1][1], w.railCol, 2.4, 12);
        drawLine3(ctx, CAM, w.rail[0][0], yFloor, w.rail[0][1], w.rail[0][0], yCeil, w.rail[0][1], 'rgba(148,163,184,0.38)', 2.2, 0);
        drawLine3(ctx, CAM, w.rail[1][0], yFloor, w.rail[1][1], w.rail[1][0], yCeil, w.rail[1][1], 'rgba(148,163,184,0.38)', 2.2, 0);
        if (w.isBack) {
          drawBackWallNeonSign(ctx, CAM, -rz + 0.08, 2.72, t);
        }
      }

      const lamps = [
        { x0: -4.2, x1: -1.7, z: -0.6, col: '#38bdf8', rgb: '56,189,248' },
        { x0: -1.25, x1: 1.25, z: -0.6, col: '#facc15', rgb: '250,204,21' },
        { x0: 1.7, x1: 4.2, z: -0.6, col: '#e879f9', rgb: '232,121,249' }
      ];
      for (const lp of lamps) {
        const yL = 4.45;
        drawLine3(ctx, CAM, lp.x0 + 0.25, yCeil, lp.z, lp.x0 + 0.25, yL, lp.z, 'rgba(148,163,184,0.45)', 1.4, 0);
        drawLine3(ctx, CAM, lp.x1 - 0.25, yCeil, lp.z, lp.x1 - 0.25, yL, lp.z, 'rgba(148,163,184,0.45)', 1.4, 0);
        const cone = projQuad(CAM, [[lp.x0, yL, lp.z], [lp.x1, yL, lp.z], [lp.x1 * 1.18, 0.05, lp.z + 1.2], [lp.x0 * 1.18, 0.05, lp.z + 1.2]]);
        if (cone) {
          ctx.save();
          tracePoly(ctx, cone);
          const cg = ctx.createLinearGradient(cone[0].x, cone[0].y, cone[2].x, cone[2].y);
          cg.addColorStop(0, `rgba(${lp.rgb}, 0.14)`);
          cg.addColorStop(0.55, `rgba(${lp.rgb}, 0.045)`);
          cg.addColorStop(1, `rgba(${lp.rgb}, 0)`);
          ctx.fillStyle = cg;
          ctx.fill();
          ctx.restore();
        }
        drawLine3(ctx, CAM, lp.x0, yL, lp.z, lp.x1, yL, lp.z, lp.col, 6.2, 20);
        drawLine3(ctx, CAM, lp.x0, yL, lp.z, lp.x1, yL, lp.z, '#ffffff', 2.2, 6);
      }

      ctx.save();
      for (let i = 0; i < 26; i++) {
        const px = ((i * 113 + t * (9 + (i % 4) * 3)) % CW);
        const py = ((i * 67 + Math.sin(t * 0.9 + i) * 18) % (CH * 0.78));
        ctx.fillStyle = i % 3 === 0 ? 'rgba(56,189,248,0.28)' : (i % 3 === 1 ? 'rgba(250,204,21,0.24)' : 'rgba(232,121,249,0.24)');
        ctx.beginPath(); ctx.arc(px, py, 1.2 + (i % 3) * 0.65, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      const lx = tx - 0.38, lz = tz - 0.32;
      const legCorners = [[-lx, -lz], [lx, -lz], [lx, lz], [-lx, lz]];
      for (const lc of legCorners) {
        const ft = CAM.proj(lc[0], yFloor + 0.02, lc[1]);
        if (ft && ft.z > 0.5) {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath(); ctx.ellipse(ft.x, ft.y, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(56,189,248,0.45)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }
        drawLine3(ctx, CAM, lc[0], -0.24, lc[1], lc[0], yFloor + 0.03, lc[1], '#334155', 7.5, 0);
        drawLine3(ctx, CAM, lc[0], -0.24, lc[1], lc[0], yFloor + 0.03, lc[1], '#94a3b8', 2.0, 0);
      }
      drawLine3(ctx, CAM, -lx, -1.55, -lz, lx, -1.55, -lz, 'rgba(71,85,105,0.75)', 3.2, 0);
      drawLine3(ctx, CAM, -lx, -1.55, lz, lx, -1.55, lz, 'rgba(71,85,105,0.75)', 3.2, 0);
    }

    const th = 0.28;
    const topPts = projQuad(CAM, [[-tx, 0, -tz], [tx, 0, -tz], [tx, 0, tz], [-tx, 0, tz]]);
    const botPts = projQuad(CAM, [[-tx, -th, -tz], [tx, -th, -tz], [tx, -th, tz], [-tx, -th, tz]]);

    if (topPts && botPts && STATE.mode === 'neon') {
      const sides = [
        { idx: [0, 1], col: '#0f1f36' },
        { idx: [1, 2], col: '#172e4c' },
        { idx: [2, 3], col: '#1b385a' },
        { idx: [3, 0], col: '#132742' }
      ].map(sd => {
        const i0 = sd.idx[0], i1 = sd.idx[1];
        return { sd, z: (topPts[i0].z + topPts[i1].z) * 0.5 };
      }).sort((a, b) => b.z - a.z);

      for (const item of sides) {
        const i0 = item.sd.idx[0], i1 = item.sd.idx[1];
        ctx.save();
        tracePoly(ctx, [topPts[i0], topPts[i1], botPts[i1], botPts[i0]]);
        ctx.fillStyle = item.sd.col;
        ctx.fill();
        ctx.strokeStyle = 'rgba(56,189,248,0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.shadowColor = accent2;
      ctx.shadowBlur = 10;
      tracePoly(ctx, botPts);
      ctx.strokeStyle = 'rgba(232,121,249,0.55)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    if (topPts) {
      ctx.save();
      tracePoly(ctx, topPts);
      const tg = ctx.createLinearGradient(topPts[0].x, topPts[0].y, topPts[2].x, topPts[2].y);
      if (STATE.mode === 'neon') {
        tg.addColorStop(0, '#122645');
        tg.addColorStop(0.48, '#1b365d');
        tg.addColorStop(1, '#0d1c36');
      } else {
        tg.addColorStop(0, '#12243a');
        tg.addColorStop(0.5, '#19304a');
        tg.addColorStop(1, '#0d1b2d');
      }
      ctx.fillStyle = tg;
      ctx.fill();

      ctx.clip();
      const cTop = CAM.proj(0, 0.002, 0);
      const rTop = CAM.proj(tx * 0.72, 0.002, 0);
      if (cTop && rTop && STATE.mode === 'neon') {
        const sr = Math.max(50, Math.hypot(rTop.x - cTop.x, rTop.y - cTop.y));
        const spot = ctx.createRadialGradient(cTop.x, cTop.y, 8, cTop.x, cTop.y, sr);
        spot.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
        spot.addColorStop(0.45, 'rgba(250, 204, 21, 0.09)');
        spot.addColorStop(0.8, 'rgba(232, 121, 249, 0.06)');
        spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, CW, CH);

        const minX = Math.min(topPts[0].x, topPts[1].x, topPts[2].x, topPts[3].x);
        const maxX = Math.max(topPts[0].x, topPts[1].x, topPts[2].x, topPts[3].x);
        const minY = Math.min(topPts[0].y, topPts[1].y, topPts[2].y, topPts[3].y);
        const maxY = Math.max(topPts[0].y, topPts[1].y, topPts[2].y, topPts[3].y);
        const sh = (((yaw * 0.35 + 0.4) % 1) + 1) % 1;
        const sx = minX + sh * (maxX - minX);
        const gloss = ctx.createLinearGradient(sx - 90, minY, sx + 120, maxY);
        gloss.addColorStop(0, 'rgba(255,255,255,0)');
        gloss.addColorStop(0.5, 'rgba(255,255,255,0.10)');
        gloss.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gloss;
        ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
      }

      ctx.strokeStyle = STATE.mode === 'neon' ? 'rgba(56,189,248,0.20)' : 'rgba(56,189,248,0.12)';
      ctx.lineWidth = 1.05;
      const gxMax = Math.floor(tx);
      const gzMax = Math.floor(tz);
      for (let gx = -gxMax; gx <= gxMax; gx++) {
        const a = CAM.proj(gx, 0.002, -tz), b = CAM.proj(gx, 0.002, tz);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      for (let gz = -gzMax; gz <= gzMax; gz++) {
        const a = CAM.proj(-tx, 0.002, gz), b = CAM.proj(tx, 0.002, gz);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      if (STATE.mode === 'neon') {
        drawLine3(ctx, CAM, -tx, 0.004, 0, tx, 0.004, 0, 'rgba(250,204,21,0.32)', 1.6, 0);
        drawLine3(ctx, CAM, 0, 0.004, -tz, 0, 0.004, tz, 'rgba(56,189,248,0.34)', 1.6, 0);
      }
      ctx.restore();

      ctx.save();
      if (STATE.mode === 'neon') { ctx.shadowColor = accent; ctx.shadowBlur = 16; }
      tracePoly(ctx, topPts);
      ctx.strokeStyle = STATE.mode === 'neon' ? '#5be0ff' : 'rgba(56,189,248,0.42)';
      ctx.lineWidth = STATE.mode === 'neon' ? 2.6 : 1.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ==================== 3. NEON CONFETTI & STREAK TOAST ==================== */
  function fireConfetti(toastText) {
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:99998;';
    cv.width = global.innerWidth;
    cv.height = global.innerHeight;
    document.body.appendChild(cv);
    const c = cv.getContext('2d');
    const cols = ['#38bdf8', '#facc15', '#e879f9', '#a3e635', '#fb7185', '#ffffff'];
    const parts = Array.from({ length: 68 }, () => ({
      x: cv.width * (0.35 + Math.random() * 0.3),
      y: cv.height * 0.42,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 11,
      w: 5 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.32,
      col: cols[Math.floor(Math.random() * cols.length)],
      life: 1.0
    }));
    let fr = 0;
    function tick() {
      fr++;
      c.clearRect(0, 0, cv.width, cv.height);
      let alive = false;
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.34; p.rot += p.vr; p.life -= 0.016;
        if (p.life > 0) {
          alive = true;
          c.save();
          c.globalAlpha = Math.max(0, p.life);
          c.translate(p.x, p.y);
          c.rotate(p.rot);
          c.fillStyle = p.col;
          c.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
          c.restore();
        }
      }
      if (alive && fr < 95) requestAnimationFrame(tick);
      else cv.remove();
    }
    requestAnimationFrame(tick);

    if (toastText) {
      const old = document.getElementById('azStreakToast');
      if (old) old.remove();
      const t = document.createElement('div');
      t.id = 'azStreakToast';
      t.className = 'az-streak-toast';
      t.textContent = toastText;
      document.body.appendChild(t);
      setTimeout(() => t.classList.add('out'), 1900);
      setTimeout(() => t.remove(), 2350);
    }
  }

  /* ==================== 4. ARIZA MILIMETRIK DRAGGABLE NEON INSTRUMENTS ==================== */
  function makeDraggable(el, handleEl) {
    let dragging = false, sx = 0, sy = 0, bx = 0, by = 0;
    const h = handleEl || el;
    h.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || e.target.closest('.az-rot-h')) return;
      dragging = true;
      sx = e.clientX; sy = e.clientY;
      bx = parseFloat(el.dataset.x || '24');
      by = parseFloat(el.dataset.y || '76');
      h.setPointerCapture?.(e.pointerId);
      e.stopPropagation();
    });
    h.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const nx = bx + (e.clientX - sx);
      const ny = by + (e.clientY - sy);
      el.dataset.x = nx; el.dataset.y = ny;
      const ang = parseFloat(el.dataset.ang || '0');
      el.style.transform = `translate(${nx}px, ${ny}px) rotate(${ang}deg)`;
      e.stopPropagation();
    });
    h.addEventListener('pointerup', () => { dragging = false; });
    h.addEventListener('pointercancel', () => { dragging = false; });
  }

  function makeRotatable(el, rotBtn) {
    let rotating = false, cx = 0, cy = 0, startAng = 0, baseAng = 0;
    rotBtn.addEventListener('pointerdown', (e) => {
      rotating = true;
      const r = el.getBoundingClientRect();
      cx = r.left + r.width * 0.5;
      cy = r.top + r.height * 0.5;
      startAng = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
      baseAng = parseFloat(el.dataset.ang || '0');
      rotBtn.setPointerCapture?.(e.pointerId);
      e.stopPropagation();
    });
    rotBtn.addEventListener('pointermove', (e) => {
      if (!rotating) return;
      const cur = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
      const ang = Math.round(baseAng + (cur - startAng));
      el.dataset.ang = ang;
      const nx = parseFloat(el.dataset.x || '24');
      const ny = parseFloat(el.dataset.y || '76');
      el.style.transform = `translate(${nx}px, ${ny}px) rotate(${ang}deg)`;
      const degLbl = el.querySelector('.az-deg-lbl');
      if (degLbl) degLbl.textContent = `${((ang % 360) + 360) % 360}°`;
      e.stopPropagation();
    });
    rotBtn.addEventListener('pointerup', () => { rotating = false; });
    rotBtn.addEventListener('pointercancel', () => { rotating = false; });
  }

  function buildToolsLayer(stageEl) {
    if (!stageEl || document.getElementById('azToolsLayer')) return;
    if (getComputedStyle(stageEl).position === 'static') stageEl.style.position = 'relative';

    const layer = document.createElement('div');
    layer.id = 'azToolsLayer';
    layer.className = 'az-tools-layer';

    // A) Arıza Milimetrik Neon Ruler (0–20 cm, rotatable!)
    let ticks = '';
    for (let i = 0; i <= 40; i++) {
      const x = 14 + i * 6.8;
      const major = i % 5 === 0;
      const h = major ? 16 : (i % 2 === 0 ? 11 : 7);
      ticks += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="${major ? '#fde047' : '#7dd3fc'}" stroke-width="${major ? 1.6 : 1}"/>`;
      if (i % 5 === 0) ticks += `<text x="${x}" y="27" text-anchor="middle" fill="#e0f2fe" font-size="9" font-weight="800">${i / 2}</text>`;
    }
    const ruler = document.createElement('div');
    ruler.id = 'azToolRuler';
    ruler.className = 'az-tool az-ruler hide';
    ruler.dataset.x = '24'; ruler.dataset.y = '92'; ruler.dataset.ang = '0';
    ruler.style.transform = 'translate(24px, 92px) rotate(0deg)';
    ruler.innerHTML = `
      <svg width="300" height="44" viewBox="0 0 300 44" style="display:block;pointer-events:none;">
        ${ticks}
        <text x="150" y="39" text-anchor="middle" fill="#38bdf8" font-size="8.5" font-weight="900">ARIZA NEON CETVEL (cm) · SÜRÜKLE</text>
      </svg>
      <span class="az-rot-h" title="Cetveli Döndür">↻</span>
      <span class="az-deg-lbl">0°</span>
      <button class="az-tool-x" type="button" title="Kapat">×</button>
    `;

    // B) Arıza Neon 180° Protractor (Açıölçer!)
    let pticks = '';
    for (let deg = 0; deg <= 180; deg += 5) {
      const rad = (180 - deg) * Math.PI / 180;
      const major = deg % 30 === 0;
      const mid = deg % 15 === 0;
      const rOuter = 86, rIn = major ? 70 : (mid ? 76 : 80);
      const x1 = 96 + rOuter * Math.cos(rad), y1 = 94 - rOuter * Math.sin(rad);
      const x2 = 96 + rIn * Math.cos(rad), y2 = 94 - rIn * Math.sin(rad);
      pticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${major ? '#fde047' : '#7dd3fc'}" stroke-width="${major ? 1.6 : 1}"/>`;
      if (major) {
        const tx = 96 + 58 * Math.cos(rad), ty = 94 - 58 * Math.sin(rad) + 3;
        pticks += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" fill="#fff" font-size="8.5" font-weight="900">${deg}°</text>`;
      }
    }
    const prot = document.createElement('div');
    prot.id = 'azToolProt';
    prot.className = 'az-tool az-prot hide';
    prot.dataset.x = '360'; prot.dataset.y = '92'; prot.dataset.ang = '0';
    prot.style.transform = 'translate(360px, 92px) rotate(0deg)';
    prot.innerHTML = `
      <svg width="192" height="106" viewBox="0 0 192 106" style="display:block;pointer-events:none;">
        <path d="M 10 94 A 86 86 0 0 1 182 94 Z" fill="rgba(10,24,48,0.62)" stroke="#38bdf8" stroke-width="2"/>
        <line x1="10" y1="94" x2="182" y2="94" stroke="#facc15" stroke-width="1.6"/>
        <circle cx="96" cy="94" r="4" fill="#facc15"/>
        ${pticks}
      </svg>
      <span class="az-rot-h" title="Açıölçeri Döndür">↻</span>
      <span class="az-deg-lbl">0°</span>
      <button class="az-tool-x" type="button" title="Kapat">×</button>
    `;

    // C) Arıza Neon Millisecond Stopwatch (Kronometre!)
    const sw = document.createElement('div');
    sw.id = 'azToolSw';
    sw.className = 'az-tool az-sw hide';
    sw.dataset.x = '24'; sw.dataset.y = '172'; sw.dataset.ang = '0';
    sw.style.transform = 'translate(24px, 172px)';
    sw.innerHTML = `
      <div class="az-sw-hd"><span>⏱️ KRONOMETRE</span><button class="az-tool-x" type="button">×</button></div>
      <div class="az-sw-time" id="azSwTime">00:00.00</div>
      <div class="az-sw-btns">
        <button type="button" id="azSwGo">▶ Başlat</button>
        <button type="button" id="azSwRst">↺ Sıfırla</button>
      </div>
    `;

    layer.appendChild(ruler);
    layer.appendChild(prot);
    layer.appendChild(sw);
    stageEl.appendChild(layer);

    makeDraggable(ruler); makeRotatable(ruler, ruler.querySelector('.az-rot-h'));
    makeDraggable(prot);  makeRotatable(prot, prot.querySelector('.az-rot-h'));
    makeDraggable(sw, sw.querySelector('.az-sw-hd'));

    ruler.querySelector('.az-tool-x').onclick = () => { ruler.classList.add('hide'); document.getElementById('azBtnRuler')?.classList.remove('on'); SFX.click(); };
    prot.querySelector('.az-tool-x').onclick  = () => { prot.classList.add('hide');  document.getElementById('azBtnProt')?.classList.remove('on'); SFX.click(); };
    sw.querySelector('.az-tool-x').onclick    = () => { sw.classList.add('hide');    document.getElementById('azBtnSw')?.classList.remove('on'); SFX.click(); };

    let swRun = false, swElapsed = 0, swStart = 0, swRaf = 0;
    const swTimeEl = sw.querySelector('#azSwTime');
    const swGoBtn = sw.querySelector('#azSwGo');
    function fmtSw(ms) {
      const m = Math.floor(ms / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      const cs = Math.floor((ms % 1000) / 10);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    }
    function swLoop() {
      if (!swRun) return;
      swTimeEl.textContent = fmtSw(swElapsed + (performance.now() - swStart));
      swRaf = requestAnimationFrame(swLoop);
    }
    swGoBtn.onclick = () => {
      SFX.click();
      if (!swRun) {
        swRun = true; swStart = performance.now();
        swGoBtn.textContent = '⏸ Durdur';
        swLoop();
      } else {
        swElapsed += performance.now() - swStart;
        swRun = false; cancelAnimationFrame(swRaf);
        swGoBtn.textContent = '▶ Devam';
      }
    };
    sw.querySelector('#azSwRst').onclick = () => {
      SFX.click();
      swRun = false; swElapsed = 0; cancelAnimationFrame(swRaf);
      swTimeEl.textContent = '00:00.00';
      swGoBtn.textContent = '▶ Başlat';
    };
  }

  /* ==================== 5. ENHANCE UI (ARIZA TOOLS + SONIFICATION + STREAK + VIRAL BAR) ==================== */
  function enhanceUI() {
    if (STATE.uiEnhanced) return;
    STATE.uiEnhanced = true;

    const st = document.createElement('style');
    st.id = 'arizaLabNeonCSS';
    st.textContent = `
      .stage-box, .stage-card {
        border: 2px solid rgba(91, 224, 255, 0.52) !important;
        box-shadow: 0 0 34px rgba(56, 189, 248, 0.24), 0 18px 46px rgba(0, 0, 0, 0.65), inset 0 0 24px rgba(139, 92, 246, 0.12) !important;
      }
      .cam-bar, .cam-group { flex-wrap: nowrap !important; white-space: nowrap !important; }
      .cam-btn { padding: 4px 7px !important; font-size: .72rem !important; white-space: nowrap !important; }
      .panel {
        background: linear-gradient(165deg, rgba(16, 28, 50, 0.90), rgba(10, 18, 34, 0.94)) !important;
        backdrop-filter: blur(12px);
        border: 1.5px solid rgba(91, 224, 255, 0.26) !important;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45) !important;
      }
      .tab, .pre-btn, .act-btn, .dir-btn {
        transition: transform .13s cubic-bezier(.22,1,.36,1), box-shadow .16s, border-color .16s !important;
      }
      .tab:active, .pre-btn:active, .act-btn:active, .dir-btn:active { transform: scale(0.96) !important; }
      .tab.on { box-shadow: 0 0 18px rgba(139, 92, 246, 0.50), inset 0 0 12px rgba(91, 224, 255, 0.24) !important; }

      /* Arıza Ölçüm Aletleri Dock + Viral Growth Bar */
      .az-dock {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px;
        padding: 7px 11px; border-radius: 14px; margin-top: 2px;
        background: linear-gradient(135deg, rgba(10, 22, 44, 0.94), rgba(24, 14, 48, 0.92));
        border: 1.5px solid rgba(91, 224, 255, 0.36);
        box-shadow: 0 6px 22px rgba(0, 0, 0, 0.35);
      }
      .az-dock-grp { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .az-dock-lbl { font-size: .72rem; font-weight: 900; color: #7dd3fc; letter-spacing: .2px; }
      .az-tbtn {
        padding: 5px 9px; border-radius: 9px; font-size: .72rem; font-weight: 900;
        background: rgba(15, 32, 58, 0.90); border: 1.5px solid rgba(56, 189, 248, 0.36);
        color: #e0f2fe; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
        transition: transform .12s, background .15s, border-color .15s;
      }
      .az-tbtn:hover { border-color: #facc15; color: #fff; }
      .az-tbtn.on { background: linear-gradient(135deg, #0284c7, #7c3aed); border-color: #fde047; color: #fff; box-shadow: 0 0 12px rgba(56,189,248,.45); }
      .az-streak-pill {
        padding: 4px 10px; border-radius: 999px; font-size: .72rem; font-weight: 900;
        background: rgba(250, 204, 21, 0.16); border: 1.5px solid #facc15; color: #fde047;
      }

      /* Draggable Arıza Neon Instruments inside stage */
      .az-tools-layer { position: absolute; inset: 0; pointer-events: none; z-index: 25; overflow: hidden; }
      .az-tool {
        position: absolute; top: 0; left: 0; pointer-events: auto; cursor: grab; user-select: none; touch-action: none;
        transform-origin: center center;
      }
      .az-tool:active { cursor: grabbing; }
      .az-tool.hide { display: none !important; }
      .az-ruler {
        border-radius: 9px; background: rgba(7, 20, 42, 0.78);
        border: 1.8px solid #38bdf8; box-shadow: 0 0 16px rgba(56, 189, 248, 0.38);
        backdrop-filter: blur(5px);
      }
      .az-prot { filter: drop-shadow(0 0 10px rgba(56, 189, 248, 0.42)); }
      .az-rot-h {
        position: absolute; right: -12px; top: 50%; transform: translateY(-50%);
        width: 24px; height: 24px; border-radius: 50%;
        background: linear-gradient(135deg, #facc15, #f59e0b); color: #09131e;
        font-size: 13px; font-weight: 900; display: flex; align-items: center; justify-content: center;
        cursor: ew-resize; box-shadow: 0 0 10px rgba(250,204,21,.6);
      }
      .az-deg-lbl {
        position: absolute; left: 6px; bottom: -16px; padding: 1px 6px; border-radius: 6px;
        background: rgba(7,15,30,0.88); border: 1px solid #38bdf8; color: #fde047; font-size: 10px; font-weight: 900;
      }
      .az-tool-x {
        position: absolute; top: -9px; right: -9px; width: 20px; height: 20px; border-radius: 50%;
        background: #dc2626; border: 1.5px solid #fca5a5; color: #fff; font-weight: 900; font-size: 12px;
        cursor: pointer; line-height: 1; display: flex; align-items: center; justify-content: center;
      }
      .az-sw {
        width: 174px; border-radius: 14px; padding: 8px 10px;
        background: rgba(8, 18, 38, 0.90); border: 2px solid #a855f7;
        box-shadow: 0 0 18px rgba(168, 85, 247, 0.42); backdrop-filter: blur(8px);
      }
      .az-sw-hd { display: flex; justify-content: space-between; align-items: center; font-size: 10px; font-weight: 900; color: #d8b4fe; margin-bottom: 4px; cursor: grab; }
      .az-sw-hd .az-tool-x { position: static; width: 18px; height: 18px; }
      .az-sw-time { font-family: ui-monospace, monospace; font-size: 22px; font-weight: 900; color: #fde047; text-align: center; text-shadow: 0 0 10px rgba(250,204,21,.45); margin: 2px 0 6px; }
      .az-sw-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
      .az-sw-btns button { padding: 4px 6px; border-radius: 8px; border: 1px solid #38bdf8; background: rgba(14,165,233,.24); color: #fff; font-size: 11px; font-weight: 900; cursor: pointer; }

      /* 0-3s Gen-Z Action Challenge Hook Pill */
      .az-hook-chip {
        position: absolute; left: 50%; top: 54px; transform: translateX(-50%); z-index: 22;
        display: inline-flex; align-items: center; gap: 8px; max-width: 92%;
        padding: 6px 12px; border-radius: 999px;
        background: linear-gradient(135deg, rgba(16, 26, 54, 0.92), rgba(44, 14, 64, 0.92));
        border: 1.8px solid #facc15; box-shadow: 0 0 20px rgba(250, 204, 21, 0.40);
        color: #fff; font-size: .74rem; font-weight: 900;
        animation: azHookPop .45s cubic-bezier(.22,1,.36,1);
        transition: opacity .35s, transform .35s;
      }
      .az-hook-chip.out { opacity: 0; transform: translate(-50%, -10px); pointer-events: none; }
      .az-hook-btn {
        padding: 3px 9px; border-radius: 999px; border: none;
        background: linear-gradient(135deg, #facc15, #f59e0b); color: #09131e;
        font-size: .70rem; font-weight: 900; cursor: pointer; white-space: nowrap;
      }
      .az-hook-x { background: none; border: none; color: #94a3b8; font-weight: 900; cursor: pointer; font-size: 14px; padding: 0 2px; }
      @keyframes azHookPop { from { opacity: 0; transform: translate(-50%, -14px) scale(.92); } to { opacity: 1; transform: translate(-50%, 0) scale(1); } }

      /* Streak Toast */
      .az-streak-toast {
        position: fixed; left: 50%; top: 18%; transform: translateX(-50%); z-index: 99999;
        padding: 12px 24px; border-radius: 999px;
        background: linear-gradient(135deg, #059669, #0284c7 55%, #7c3aed);
        border: 2.5px solid #fde047; color: #fff; font-size: 1.05rem; font-weight: 900;
        box-shadow: 0 0 32px rgba(250, 204, 21, 0.65);
        transition: opacity .4s, transform .4s;
      }
      .az-streak-toast.out { opacity: 0; transform: translate(-50%, -18px); }

      /* Viral Share & Channel Growth Bar */
      .az-viral-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px;
        padding: 8px 11px; border-radius: 14px; margin-top: 2px;
        background: linear-gradient(135deg, rgba(14, 24, 48, 0.94), rgba(32, 14, 56, 0.90));
        border: 1.5px solid rgba(91, 224, 255, 0.38);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
      }
      .az-vb-lbl { font-size: .74rem; font-weight: 900; color: #fde047; display: flex; align-items: center; gap: 6px; }
      .az-vb-btns { display: flex; flex-wrap: wrap; gap: 6px; }
      .az-vbtn {
        padding: 6px 10px; border-radius: 9px; font-size: .73rem; font-weight: 900;
        text-decoration: none; cursor: pointer; border: 1.5px solid transparent;
        display: inline-flex; align-items: center; gap: 5px; color: #fff;
        transition: transform .13s, filter .15s;
      }
      .az-vbtn:hover { transform: translateY(-1px); filter: brightness(1.1); text-decoration: none; }
      .az-vbtn.wa { background: linear-gradient(135deg, #16a34a, #15803d); border-color: #4ade80; }
      .az-vbtn.cp { background: rgba(14, 165, 233, 0.22); border-color: #38bdf8; color: #bae6fd; }
      .az-vbtn.yt { background: linear-gradient(135deg, #dc2626, #991b1b); border-color: #f87171; }
      .az-vbtn.ig { background: linear-gradient(135deg, #9333ea, #db2777); border-color: #f472b6; }
    `;
    document.head.appendChild(st);

    // 2. Camera Bar: Inject 💡 Neon (only on ArizaLab3D.drawRoom sims)
    const usesRoom = document.documentElement.innerHTML.indexOf('ArizaLab3D.drawRoom') !== -1;
    const fsBtn = document.getElementById('camFs');
    const camBar = (fsBtn && fsBtn.parentElement) || document.querySelector('.cam-bar');
    if (usesRoom && camBar && !document.getElementById('camLabNeon')) {
      camBar.style.flexWrap = 'nowrap';
      const btn = document.createElement('button');
      btn.id = 'camLabNeon';
      btn.className = 'cam-btn on';
      btn.title = '3B Neon & Aynalı Laboratuvar Ortamını Aç/Kapat';
      btn.textContent = '💡 Neon';
      btn.onclick = () => {
        STATE.mode = STATE.mode === 'neon' ? 'focus' : 'neon';
        btn.classList.toggle('on', STATE.mode === 'neon');
        btn.textContent = STATE.mode === 'neon' ? '💡 Neon' : '🌙 Odak';
        SFX.click();
      };
      if (fsBtn && fsBtn.parentElement === camBar) camBar.insertBefore(btn, fsBtn);
      else camBar.appendChild(btn);
    }

    // 3. Stage Container + Arıza Ölçüm Layer + 0-3s Gen-Z Hook Chip
    const stageEl = document.getElementById('stageBox') || document.getElementById('stageCard') || document.querySelector('.stage-box, .stage-card');
    if (stageEl) {
      buildToolsLayer(stageEl);

      // 0-3s Gen-Z Instant Action Challenge Hook (auto-fades cleanly after 7s or on tap!)
      if (usesRoom && !document.getElementById('azHookChip')) {
        const chip = document.createElement('div');
        chip.id = 'azHookChip';
        chip.className = 'az-hook-chip';
        chip.innerHTML = `
          <span>⚡ 3 SN MEYDAN OKUMA: Sahneyi 360° çevir &amp; hızlı deneyi ateşle!</span>
          <button type="button" class="az-hook-btn" id="azHookGo">▶ Canlı Dene!</button>
          <button type="button" class="az-hook-x" id="azHookClose">×</button>
        `;
        stageEl.appendChild(chip);
        const dismiss = () => { chip.classList.add('out'); setTimeout(() => chip.remove(), 400); };
        chip.querySelector('#azHookClose').onclick = () => { SFX.click(); dismiss(); };
        chip.querySelector('#azHookGo').onclick = () => {
          SFX.win(1);
          const act = document.getElementById('btnAction');
          const auto = document.getElementById('camAuto');
          if (act) act.click();
          else if (auto) auto.click();
          dismiss();
        };
        setTimeout(() => { if (document.getElementById('azHookChip')) dismiss(); }, 7500);
      }
    }

    // 4. Mount Arıza Ölçüm Aletleri Dock + Viral Growth Bar
    const stageHost = document.querySelector('.stage-col')
      || (document.getElementById('stageCard') && document.getElementById('stageCard').parentElement)
      || document.querySelector('.wrap')
      || document.body;

    if (stageHost && !document.getElementById('azToolsDock') && stageEl) {
      const dock = document.createElement('div');
      dock.id = 'azToolsDock';
      dock.className = 'az-dock';
      dock.innerHTML = `
        <div class="az-dock-grp">
          <span class="az-dock-lbl">🧪 Arıza Ölçüm Aletleri:</span>
          <button type="button" class="az-tbtn" id="azBtnRuler">📏 Arıza Cetveli</button>
          <button type="button" class="az-tbtn" id="azBtnProt">📐 Açıölçer</button>
          <button type="button" class="az-tbtn" id="azBtnSw">⏱️ Kronometre</button>
          <button type="button" class="az-tbtn on" id="azBtnSfx" title="Fizik ses efektlerini aç/kapat">🔊 Fizik Sesi</button>
        </div>
        <div class="az-streak-pill" id="azStreakPill">🔥 Seri: 0 • Fizik Lab Aktif</div>
      `;
      stageHost.appendChild(dock);

      const togTool = (btnId, toolId) => {
        const b = document.getElementById(btnId), tEl = document.getElementById(toolId);
        if (!b || !tEl) return;
        b.onclick = () => {
          const hc = document.getElementById('azHookChip');
          if (hc) hc.remove();
          const open = tEl.classList.toggle('hide');
          b.classList.toggle('on', !open);
          SFX.tool();
        };
      };
      togTool('azBtnRuler', 'azToolRuler');
      togTool('azBtnProt', 'azToolProt');
      togTool('azBtnSw', 'azToolSw');
      const sfxBtn = document.getElementById('azBtnSfx');
      if (sfxBtn) {
        sfxBtn.onclick = () => {
          STATE.sfxOn = !STATE.sfxOn;
          sfxBtn.classList.toggle('on', STATE.sfxOn);
          sfxBtn.textContent = STATE.sfxOn ? '🔊 Fizik Sesi' : '🔇 Sessiz';
          if (STATE.sfxOn) SFX.click();
        };
      }
    }

    if (stageHost && !document.getElementById('azViralBar')) {
      const pageTitle = document.title.replace(/\s*\|.*$/, '').trim() || 'Arıza Fizik 3B Simülasyon';
      const liveUrl = location.protocol.startsWith('http')
        ? location.href.split('#')[0]
        : 'https://5nttrwjzdb-cpu.github.io/Simulasyon/';
      const makeWaHref = () => {
        const msg = STATE.solved > 0
          ? `🏆 Arıza Fizik 3B Neon Lab'da (${pageTitle}) ${STATE.solved} soruyu doğru bilip 🔥 ${STATE.streak} seri yaptım! Beni geçebilir misin? 👉 ${liveUrl}`
          : `🔥 Şu 360° 3B Neon fizik laboratuvarını dene (${pageTitle}) — telefonundan ücretsiz çalışıyor! 👉 ${liveUrl}`;
        return `https://wa.me/?text=${encodeURIComponent(msg)}`;
      };
      const bar = document.createElement('div');
      bar.id = 'azViralBar';
      bar.className = 'az-viral-bar';
      if (stageHost === document.body || stageHost.classList.contains('wrap')) {
        bar.style.maxWidth = '1280px';
        bar.style.margin = '12px auto 16px';
      }
      bar.innerHTML = `
        <div class="az-vb-lbl">⚡ ARIZA FİZİK 3B LAB • Arkadaşına meydan oku!</div>
        <div class="az-vb-btns">
          <a class="az-vbtn wa" id="azWaShare" target="_blank" rel="noopener" href="${makeWaHref()}">💬 WhatsApp Meydan Oku</a>
          <button class="az-vbtn cp" type="button" id="azCopyLink">🔗 Linki Kopyala</button>
          <a class="az-vbtn yt" target="_blank" rel="noopener" href="https://www.youtube.com/@arizafizik">▶ @arizafizik</a>
          <a class="az-vbtn ig" target="_blank" rel="noopener" href="https://www.instagram.com/gokhanokkaya">📷 @gokhanokkaya</a>
        </div>
      `;
      stageHost.appendChild(bar);
      const cpBtn = document.getElementById('azCopyLink');
      if (cpBtn) {
        cpBtn.onclick = () => {
          SFX.click();
          navigator.clipboard?.writeText(liveUrl).catch(() => {});
          const old = cpBtn.textContent;
          cpBtn.textContent = '✅ Kopyalandı!';
          setTimeout(() => { cpBtn.textContent = old; }, 1800);
        };
      }
      global.__azRefreshWa = () => {
        const wa = document.getElementById('azWaShare');
        if (wa) wa.href = makeWaHref();
      };
    }

    // 5. Global Arıza Sonification + Streak & Confetti Observer!
    document.addEventListener('input', (e) => {
      if (e.target && e.target.type === 'range') {
        const mn = parseFloat(e.target.min) || 0, mx = parseFloat(e.target.max) || 100;
        const v = parseFloat(e.target.value) || 0;
        SFX.slide((v - mn) / Math.max(1e-6, mx - mn));
      }
    }, true);

    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn || btn.id === 'azBtnSfx') return;
      if (btn.classList.contains('q-opt') || btn.closest('#qOpts')) {
        setTimeout(() => {
          const isOk = btn.classList.contains('ok') || btn.classList.contains('correct');
          const isBad = btn.classList.contains('bad') || btn.classList.contains('wrong');
          const pill = document.getElementById('azStreakPill');
          if (isOk) {
            STATE.streak++;
            STATE.solved++;
            SFX.win(STATE.streak);
            const badge = STATE.streak >= 5 ? '👑 FİZİK EFSANESİ!' : (STATE.streak >= 3 ? `🔥 ${STATE.streak}× KOMBO!` : '✅ HARİKA! DOĞRU!');
            fireConfetti(`${badge} (Seri: ${STATE.streak})`);
            if (pill) pill.textContent = `🔥 Seri: ${STATE.streak} • Doğru: ${STATE.solved}`;
            global.__azRefreshWa?.();
          } else if (isBad) {
            STATE.streak = 0;
            SFX.wrong();
            if (pill) pill.textContent = `⚡ Seri Sıfırlandı • Tekrar Dene!`;
          }
        }, 45);
      } else {
        SFX.click();
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceUI);
  } else {
    enhanceUI();
  }

  global.ArizaLab3D = {
    drawRoom,
    enhanceUI,
    sfx: SFX,
    confetti: fireConfetti,
    setMode(m) { STATE.mode = m === 'focus' ? 'focus' : 'neon'; },
    getMode() { return STATE.mode; }
  };
})(window);
