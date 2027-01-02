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
    wg.addColorStop(0, 'rgba(38, 56, 78, 0.56)');
    wg.addColorStop(0.5, 'rgba(22, 35, 52, 0.72)');
    wg.addColorStop(1, 'rgba(13, 21, 34, 0.85)');
    ctx.fillStyle = wg;
    ctx.fill();

    ctx.clip();
    const minX = Math.min(q[0].x, q[1].x, q[2].x, q[3].x);
    const maxX = Math.max(q[0].x, q[1].x, q[2].x, q[3].x);
    const minY = Math.min(q[0].y, q[1].y, q[2].y, q[3].y);
    const maxY = Math.max(q[0].y, q[1].y, q[2].y, q[3].y);
    const pw = Math.max(10, maxX - minX);
    const ph = Math.max(10, maxY - minY);

    // Moving architectural glass sheen when orbiting 360°
    const shift = (((yaw * 0.42 + panelIdx * 0.29) % 1) + 1) % 1;
    const gx0 = minX + (shift * 1.35 - 0.3) * pw;
    const sheen = ctx.createLinearGradient(gx0, minY, gx0 + pw * 0.44, maxY);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.42, 'rgba(226,232,240,0.12)');
    sheen.addColorStop(0.50, 'rgba(255,255,255,0.26)');
    sheen.addColorStop(0.58, 'rgba(226,232,240,0.10)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(minX, minY, pw, ph);

    // Warm oak bounce reflection near lower glass edge
    const hg = ctx.createLinearGradient(0, minY + ph * 0.62, 0, maxY);
    hg.addColorStop(0, 'rgba(216,162,96,0)');
    hg.addColorStop(1, 'rgba(216,162,96,0.16)');
    ctx.fillStyle = hg;
    ctx.fillRect(minX, minY + ph * 0.62, pw, ph * 0.38);
    ctx.restore();

    ctx.save();
    tracePoly(ctx, q);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.56)';
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.restore();
  }

  function drawStudioWindow(ctx, CAM, p0, p1, p2, p3) {
    const q = projQuad(CAM, [p0, p1, p2, p3]);
    if (!q) return;
    ctx.save();
    tracePoly(ctx, q);
    const wg = ctx.createLinearGradient(q[0].x, q[3].y, q[2].x, q[1].y);
    wg.addColorStop(0, 'rgba(186, 230, 253, 0.52)');
    wg.addColorStop(0.48, 'rgba(125, 211, 252, 0.28)');
    wg.addColorStop(1, 'rgba(56, 130, 196, 0.16)');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4.2;
    ctx.stroke();
    // Mullion crossbars (real studio window depth!)
    const mx0 = (p0[0] + p1[0]) * 0.5, mz0 = (p0[2] + p1[2]) * 0.5;
    const my = (p0[1] + p3[1]) * 0.5;
    drawLine3(ctx, CAM, mx0, p0[1], mz0, mx0, p3[1], mz0, '#1e293b', 3.4, 0);
    drawLine3(ctx, CAM, p0[0], my, p0[2], p1[0], my, p1[2], '#1e293b', 3.4, 0);
    ctx.restore();
  }

  function drawChalkboardBay(ctx, CAM, x0, x1, yBot, yTop, zWall) {
    const q = projQuad(CAM, [[x0, yBot, zWall], [x1, yBot, zWall], [x1, yTop, zWall], [x0, yTop, zWall]]);
    if (!q) return;
    ctx.save();
    tracePoly(ctx, q);
    const cg = ctx.createLinearGradient(q[0].x, q[3].y, q[2].x, q[0].y);
    cg.addColorStop(0, '#1f4940');
    cg.addColorStop(0.55, '#173832');
    cg.addColorStop(1, '#102824');
    ctx.fillStyle = cg;
    ctx.fill();
    // Wooden chalkboard frame (tactile warm wood!)
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#d4a373';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Crisp chalk physics formulas projected onto the board
    const c = CAM.proj((x0 + x1) * 0.5, (yBot + yTop) * 0.52, zWall + 0.03);
    const l = CAM.proj(x0 + 0.25, (yBot + yTop) * 0.52, zWall + 0.03);
    const r = CAM.proj(x1 - 0.25, (yBot + yTop) * 0.52, zWall + 0.03);
    if (c && l && r && c.z > 1.2) {
      const span = Math.hypot(r.x - l.x, r.y - l.y);
      if (span > 45) {
        const ang = Math.atan2(r.y - l.y, r.x - l.x);
        const sc = Math.max(0.32, Math.min(0.95, span / 180));
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(ang);
        ctx.scale(sc, sc);
        ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
        ctx.font = '800 14px "Trebuchet MS",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('F = m · a    |    E = k·q / r²', 0, -34);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.76)';
        ctx.fillText('Φ = B · A · cosθ    |    V = I · R', 0, -6);
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.58)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let sx = -70; sx <= 70; sx += 8) {
          const sy = 26 + Math.sin(sx * 0.075) * 14;
          if (sx === -70) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.58)';
        ctx.font = '700 11px "Trebuchet MS",sans-serif';
        ctx.fillText('AYT FİZİK · MAARİF MODELİ', 0, 56);
        ctx.restore();
      }
    }
  }

  function drawLabShelvesBay(ctx, CAM, x0, x1, yBot, yTop, zWall) {
    const sy1 = yBot + (yTop - yBot) * 0.34;
    const sy2 = yBot + (yTop - yBot) * 0.70;
    const flaskCols = ['#38bdf8', '#facc15', '#34d399', '#f472b6', '#fb923c', '#a78bfa'];
    [sy1, sy2].forEach((sy, si) => {
      // Solid wooden shelf plank projecting outward into room (+Z)
      const sq = projQuad(CAM, [[x0 + 0.15, sy, zWall], [x1 - 0.15, sy, zWall], [x1 - 0.15, sy, zWall + 0.42], [x0 + 0.15, sy, zWall + 0.42]]);
      if (sq) {
        ctx.save();
        tracePoly(ctx, sq);
        ctx.fillStyle = '#7c4d28';
        ctx.fill();
        ctx.strokeStyle = '#c89258';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
      drawLine3(ctx, CAM, x0 + 0.15, sy - 0.06, zWall + 0.42, x1 - 0.15, sy - 0.06, zWall + 0.42, '#4a2c15', 5.0, 0);
      // Colorful 3D lab bottles / books standing on the wooden shelf!
      const nItems = 5;
      for (let k = 0; k < nItems; k++) {
        const bx = x0 + 0.48 + k * ((x1 - x0 - 0.96) / Math.max(1, nItems - 1));
        const bh = 0.36 + ((k * 3 + si * 2) % 3) * 0.14;
        const bw = 0.14;
        const bq = projQuad(CAM, [
          [bx - bw, sy + 0.02, zWall + 0.22],
          [bx + bw, sy + 0.02, zWall + 0.22],
          [bx + bw * 0.72, sy + bh, zWall + 0.22],
          [bx - bw * 0.72, sy + bh, zWall + 0.22]
        ]);
        if (bq) {
          ctx.save();
          tracePoly(ctx, bq);
          ctx.fillStyle = flaskCols[(k + si * 3) % flaskCols.length];
          ctx.globalAlpha = 0.72;
          ctx.fill();
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }
      }
    });
  }

  function drawBackWallNeonSign(ctx, CAM, zWall, yCenter, t) {
    const c = CAM.proj(0, yCenter, zWall);
    const l = CAM.proj(-2.25, yCenter, zWall);
    const r = CAM.proj(2.25, yCenter, zWall);
    if (!c || !l || !r || c.z < 1.0) return;
    const span = Math.hypot(r.x - l.x, r.y - l.y);
    if (span < 65) return;
    const ang = Math.atan2(r.y - l.y, r.x - l.x);
    const sc = Math.max(0.44, Math.min(1.16, span / 255));

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(ang);
    ctx.scale(sc, sc);
    ctx.globalAlpha = 0.94;

    const bw = 276, bh = 58;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 14);
    ctx.fillStyle = 'rgba(9, 17, 30, 0.92)';
    ctx.fill();
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.save();
    ctx.translate(-98, 0);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.7;
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.rotate(k * Math.PI / 3 + t * 0.35);
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARIZA FİZİK', -72, -8);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 10.8px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.fillText('360° 3B FİZİK LABORATUVARI', -72, 12);
    ctx.restore();
  }

  function drawRoom(ctx, CAM, CW, CH, t, opts) {
    const cfg = opts || {};
    const tx = cfg.tx || 4.4;
    const tz = cfg.tz || 2.6;
    const accent = cfg.accent || '#38bdf8';

    // 1. Cinematic Studio Backdrop
    const bg = ctx.createRadialGradient(CW * 0.5, CH * 0.16, 20, CW * 0.5, CH * 0.48, Math.max(CW, CH) * 0.88);
    if (STATE.mode === 'focus') {
      bg.addColorStop(0, '#142642');
      bg.addColorStop(0.55, '#091523');
      bg.addColorStop(1, '#040911');
    } else {
      bg.addColorStop(0, '#1e2c3d');
      bg.addColorStop(0.48, '#111a26');
      bg.addColorStop(1, '#070c14');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CW, CH);

    const rx = 7.2, rz = 5.2, yFloor = -2.15, yCeil = 4.85;
    const yaw = CAM.yaw || 0;

    if (STATE.mode === 'neon') {
      // 2a. Architectural Acoustic Studio Ceiling
      const ceilPts = projQuad(CAM, [[-rx, yCeil, -rz], [rx, yCeil, -rz], [rx, yCeil, rz], [-rx, yCeil, rz]]);
      if (ceilPts) {
        ctx.save();
        tracePoly(ctx, ceilPts);
        ctx.fillStyle = '#0d1522';
        ctx.fill();
        ctx.restore();
        for (let cx = -6; cx <= 6; cx += 3) {
          drawLine3(ctx, CAM, cx, yCeil - 0.02, -rz, cx, yCeil - 0.02, rz, 'rgba(148,163,184,0.18)', 1.8, 0);
        }
      }

      // 2b. ARCHITECTURAL DARK SLATE-STONE CHECKERED LAB FLOOR (strong metallic-slate 3D ground plane!)
      const nx = 8, nz = 6;
      const dxF = (rx * 2) / nx, dzF = (rz * 2) / nz;
      for (let ix = 0; ix < nx; ix++) {
        for (let iz = 0; iz < nz; iz++) {
          const x0 = -rx + ix * dxF, x1 = x0 + dxF;
          const z0 = -rz + iz * dzF, z1 = z0 + dzF;
          const tp = projQuad(CAM, [[x0, yFloor, z0], [x1, yFloor, z0], [x1, yFloor, z1], [x0, yFloor, z1]]);
          if (!tp) continue;
          const even = (ix + iz) % 2 === 0;
          ctx.save();
          tracePoly(ctx, tp);
          ctx.fillStyle = even ? '#263241' : '#18212d';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Heavy Soft Dark Cast Shadow of the wooden lab desk onto the slate floor
      const shPts = projQuad(CAM, [[-tx * 1.08, yFloor + 0.015, -tz * 1.08], [tx * 1.08, yFloor + 0.015, -tz * 1.08], [tx * 1.08, yFloor + 0.015, tz * 1.08], [-tx * 1.08, yFloor + 0.015, tz * 1.08]]);
      if (shPts) {
        ctx.save();
        tracePoly(ctx, shPts);
        ctx.fillStyle = 'rgba(3, 6, 12, 0.68)';
        ctx.fill();
        ctx.restore();
      }

      // 2c. 3-TONE REALISTIC PHYSICS CLASSROOM & STUDIO WALLS (Daylight Window + Lab Shelves + Green Chalkboard + Glass Mirrors!)
      const wallDefs = [
        { id: 'back', isBack: true,
          full: [[-rx, yFloor, -rz], [rx, yFloor, -rz], [rx, yCeil, -rz], [-rx, yCeil, -rz]],
          wallBg: ['#29374a', '#192230'],
          bays: [[-rx, -rz, -2.4, -rz], [-2.4, -rz, 2.4, -rz], [2.4, -rz, rx, -rz]],
          rail: [[-rx, -rz], [rx, -rz]], col: 'rgba(148,163,184,0.52)', railCol: '#38bdf8' },
        { id: 'front', isBack: false,
          full: [[rx, yFloor, rz], [-rx, yFloor, rz], [-rx, yCeil, rz], [rx, yCeil, rz]],
          wallBg: ['#243040', '#161e2b'],
          bays: [[rx, rz, 2.4, rz], [2.4, rz, -2.4, rz], [-2.4, rz, -rx, rz]],
          rail: [[-rx, rz], [rx, rz]], col: 'rgba(148,163,184,0.45)', railCol: '#38bdf8' },
        { id: 'left', isBack: false, isLeft: true,
          full: [[-rx, yFloor, rz], [-rx, yFloor, -rz], [-rx, yCeil, -rz], [-rx, yCeil, rz]],
          wallBg: ['#263547', '#16202d'],
          bays: [[-rx, rz, -rx, 1.7], [-rx, 1.7, -rx, -1.7], [-rx, -1.7, -rx, -rz]],
          rail: [[-rx, -rz], [-rx, rz]], col: 'rgba(148,163,184,0.45)', railCol: '#7dd3fc' },
        { id: 'right', isBack: false, isRight: true,
          full: [[rx, yFloor, -rz], [rx, yFloor, rz], [rx, yCeil, rz], [rx, yCeil, -rz]],
          wallBg: ['#313e51', '#1e2736'],
          bays: [[rx, -rz, rx, -1.7], [rx, -1.7, rx, 1.7], [rx, 1.7, rx, rz]],
          rail: [[rx, -rz], [rx, rz]], col: 'rgba(148,163,184,0.48)', railCol: '#facc15' }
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
        const wq = projQuad(CAM, w.full);
        if (wq) {
          ctx.save();
          tracePoly(ctx, wq);
          const bgW = ctx.createLinearGradient(wq[0].x, wq[3].y, wq[0].x, wq[0].y);
          bgW.addColorStop(0, w.wallBg[0]);
          bgW.addColorStop(1, w.wallBg[1]);
          ctx.fillStyle = bgW;
          ctx.fill();
          ctx.restore();
        }
        // Warm wooden classroom wainscoting / dado rail along lower wall
        drawLine3(ctx, CAM, w.rail[0][0], yFloor + 1.10, w.rail[0][1], w.rail[1][0], yFloor + 1.10, w.rail[1][1], 'rgba(184,132,76,0.62)', 4.2, 0);

        w.bays.forEach((b, bi) => {
          const x0 = b[0], z0 = b[1], x1 = b[2], z1 = b[3];
          const mx0 = x0 + (x1 - x0) * 0.08, mz0 = z0 + (z1 - z0) * 0.08;
          const mx1 = x0 + (x1 - x0) * 0.92, mz1 = z0 + (z1 - z0) * 0.92;
          if (w.isLeft && bi === 1) {
            // Real 3D daylight studio window on left wall!
            drawStudioWindow(ctx, CAM, [mx0, yFloor + 1.35, mz0], [mx1, yFloor + 1.35, mz1], [mx1, yCeil - 0.65, mz1], [mx0, yCeil - 0.65, mz0]);
          } else if (w.isBack && bi === 0) {
            // Back-left bay: real wooden physics shelves + colorful glass flasks!
            drawWallPanel(ctx, CAM, [mx0, yFloor + 1.18, mz0], [mx1, yFloor + 1.18, mz1], [mx1, yCeil - 0.55, mz1], [mx0, yCeil - 0.55, mz0], yaw, w.col, true, bi, t);
            drawLabShelvesBay(ctx, CAM, mx0, mx1, yFloor + 1.25, yCeil - 0.70, -rz + 0.05);
          } else if (w.isBack && bi === 2) {
            // Back-right bay: real framed dark-green physics chalkboard with chalk formulas!
            drawChalkboardBay(ctx, CAM, mx0, mx1, yFloor + 1.35, yCeil - 0.85, -rz + 0.06);
          } else {
            drawWallPanel(
              ctx, CAM,
              [mx0, yFloor + 1.18, mz0], [mx1, yFloor + 1.18, mz1],
              [mx1, yCeil - 0.55, mz1], [mx0, yCeil - 0.55, mz0],
              yaw, w.col, w.isBack, bi, t
            );
          }
          drawLine3(ctx, CAM, x0, yFloor, z0, x0, yCeil, z0, '#334155', 5.5, 0);
          drawLine3(ctx, CAM, x0, yFloor, z0, x0, yCeil, z0, '#94a3b8', 1.4, 0);
        });

        // Subtle LED ceiling cove strip + crisp baseboard
        drawLine3(ctx, CAM, w.rail[0][0], yCeil - 0.16, w.rail[0][1], w.rail[1][0], yCeil - 0.16, w.rail[1][1], w.railCol, 2.4, 10);
        drawLine3(ctx, CAM, w.rail[0][0], yFloor + 0.08, w.rail[0][1], w.rail[1][0], yFloor + 0.08, w.rail[1][1], '#475569', 3.6, 0);
        // Solid 3D corner architectural pillars
        drawLine3(ctx, CAM, w.rail[0][0], yFloor, w.rail[0][1], w.rail[0][0], yCeil, w.rail[0][1], '#475569', 7.5, 0);
        drawLine3(ctx, CAM, w.rail[1][0], yFloor, w.rail[1][1], w.rail[1][0], yCeil, w.rail[1][1], '#475569', 7.5, 0);
        if (w.isBack) {
          drawBackWallNeonSign(ctx, CAM, -rz + 0.10, 2.70, t);
        }
      }

      // 2d. 3 REAL 3D DOME-SHADE STUDIO PENDANT LAMPS + WARM GOLDEN VOLUMETRIC LIGHT CONES!
      const lamps = [
        { x: -3.0, z: -0.35, col: '#fef08a', rgb: '254,235,168' },
        { x:  0.0, z: -0.35, col: '#fffbeb', rgb: '255,244,196' },
        { x:  3.0, z: -0.35, col: '#fef08a', rgb: '254,235,168' }
      ];
      for (const lp of lamps) {
        const yL = 4.22;
        drawLine3(ctx, CAM, lp.x, yCeil, lp.z, lp.x, yL + 0.18, lp.z, '#1e293b', 2.8, 0);
        const cone = projQuad(CAM, [[lp.x - 0.35, yL, lp.z], [lp.x + 0.35, yL, lp.z], [lp.x + 1.85, 0.04, lp.z + 1.25], [lp.x - 1.85, 0.04, lp.z + 1.25]]);
        if (cone) {
          ctx.save();
          tracePoly(ctx, cone);
          const cg = ctx.createLinearGradient(cone[0].x, cone[0].y, cone[2].x, cone[2].y);
          cg.addColorStop(0, `rgba(${lp.rgb}, 0.16)`);
          cg.addColorStop(0.55, `rgba(${lp.rgb}, 0.045)`);
          cg.addColorStop(1, `rgba(${lp.rgb}, 0)`);
          ctx.fillStyle = cg;
          ctx.fill();
          ctx.restore();
        }
        const pBulb = CAM.proj(lp.x, yL, lp.z);
        if (pBulb && pBulb.z > 0.8) {
          const rShade = Math.max(11, Math.min(28, 175 / pBulb.z));
          ctx.save();
          // Warm bulb halo
          const bh = ctx.createRadialGradient(pBulb.x, pBulb.y + rShade * 0.2, 2, pBulb.x, pBulb.y + rShade * 0.2, rShade * 2.1);
          bh.addColorStop(0, 'rgba(255,250,220,0.92)');
          bh.addColorStop(0.35, 'rgba(254,230,138,0.36)');
          bh.addColorStop(1, 'rgba(254,230,138,0)');
          ctx.fillStyle = bh;
          ctx.beginPath(); ctx.arc(pBulb.x, pBulb.y + rShade * 0.2, rShade * 2.1, 0, Math.PI * 2); ctx.fill();
          // Matte dark industrial dome shade
          ctx.fillStyle = '#182230';
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pBulb.x, pBulb.y, rShade, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Glowing bulb filament core
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath(); ctx.ellipse(pBulb.x, pBulb.y + 2, rShade * 0.48, rShade * 0.22, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // Subtle floating golden studio dust motes (gives instant cinematic 3D air volume!)
      ctx.save();
      for (let di = 0; di < 18; di++) {
        const dx = Math.sin(di * 2.31 + t * 0.22) * 3.8;
        const dy = 0.55 + ((di * 0.73 + t * 0.14) % 3.2);
        const dz = Math.cos(di * 1.77 + t * 0.18) * 2.2;
        const dp = CAM.proj(dx, dy, dz);
        if (!dp || dp.z < 1.2) continue;
        const dr = Math.max(1.1, Math.min(2.8, 12 / dp.z));
        ctx.fillStyle = 'rgba(255, 236, 179, 0.36)';
        ctx.beginPath(); ctx.arc(dp.x, dp.y, dr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 2e. 4 HEAVY DARK-WALNUT / STEEL 3D TABLE LEGS grounded firmly on the slate floor!
      const lx = tx - 0.36, lz = tz - 0.30;
      const legCorners = [[-lx, -lz], [lx, -lz], [lx, lz], [-lx, lz]];
      for (const lc of legCorners) {
        const ft = CAM.proj(lc[0], yFloor + 0.02, lc[1]);
        if (ft && ft.z > 0.5) {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.78)';
          ctx.beginPath(); ctx.ellipse(ft.x, ft.y, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        drawLine3(ctx, CAM, lc[0], -0.34, lc[1], lc[0], yFloor + 0.04, lc[1], '#201109', 17.5, 0);
        drawLine3(ctx, CAM, lc[0], -0.34, lc[1], lc[0], yFloor + 0.04, lc[1], '#4a2a16', 10.0, 0);
        drawLine3(ctx, CAM, lc[0], -0.34, lc[1], lc[0], yFloor + 0.04, lc[1], '#9c663b', 2.6, 0);
      }
      // Solid lower wooden/steel crossbar frame
      drawLine3(ctx, CAM, -lx, -1.55, -lz, lx, -1.55, -lz, '#321c10', 6.5, 0);
      drawLine3(ctx, CAM, -lx, -1.55, lz, lx, -1.55, lz, '#4a2b17', 6.5, 0);
      drawLine3(ctx, CAM, -lx, -1.55, -lz, -lx, -1.55, lz, '#321c10', 5.8, 0);
      drawLine3(ctx, CAM, lx, -1.55, -lz, lx, -1.55, lz, '#4a2b17', 5.8, 0);
    }

    // 3. MOMENTUM3D-LEVEL LACQUERED SOLID OAK/TEAK 3D PHYSICS LAB DESK!
    const th = 0.38;
    const topPts = projQuad(CAM, [[-tx, 0, -tz], [tx, 0, -tz], [tx, 0, tz], [-tx, 0, tz]]);
    const botPts = projQuad(CAM, [[-tx, -th, -tz], [tx, -th, -tz], [tx, -th, tz], [-tx, -th, tz]]);

    if (topPts && botPts && STATE.mode === 'neon') {
      // Rich shaded DARK WALNUT WOOD apron sides (unmistakable physical 3D thickness!)
      const sides = [
        { idx: [0, 1], c0: '#4a2c17', c1: '#231309', hi: '#8c5a34' },
        { idx: [1, 2], c0: '#5e381d', c1: '#2c180c', hi: '#a86e42' },
        { idx: [2, 3], c0: '#724625', c1: '#351e0f', hi: '#c98e5b' },
        { idx: [3, 0], c0: '#54331b', c1: '#27160b', hi: '#966139' }
      ].map(sd => {
        const i0 = sd.idx[0], i1 = sd.idx[1];
        return { sd, z: (topPts[i0].z + topPts[i1].z) * 0.5 };
      }).sort((a, b) => b.z - a.z);

      for (const item of sides) {
        const i0 = item.sd.idx[0], i1 = item.sd.idx[1];
        ctx.save();
        tracePoly(ctx, [topPts[i0], topPts[i1], botPts[i1], botPts[i0]]);
        const sg = ctx.createLinearGradient(topPts[i0].x, topPts[i0].y, botPts[i0].x, botPts[i0].y);
        sg.addColorStop(0, item.sd.c0);
        sg.addColorStop(1, item.sd.c1);
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.strokeStyle = item.sd.hi;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
      // Signature Momentum3D-style razor-sharp glowing mint/cyan LED accent strip right under desk lip!
      ctx.save();
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 11;
      tracePoly(ctx, botPts);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.restore();
    }

    if (topPts) {
      ctx.save();
      tracePoly(ctx, topPts);
      const tg = ctx.createLinearGradient(topPts[0].x, topPts[0].y, topPts[2].x, topPts[2].y);
      if (STATE.mode === 'neon') {
        // Rich lacquered honey-teak wood base (deep enough so bright yellow/cyan vectors POP with 2x contrast!)
        tg.addColorStop(0, '#9c6a3a');
        tg.addColorStop(0.35, '#c28b52');
        tg.addColorStop(0.68, '#b07943');
        tg.addColorStop(1, '#84552b');
      } else {
        tg.addColorStop(0, '#12243a');
        tg.addColorStop(0.5, '#19304a');
        tg.addColorStop(1, '#0d1b2d');
      }
      ctx.fillStyle = tg;
      ctx.fill();

      ctx.clip();
      if (STATE.mode === 'neon') {
        // 8 DISTINCT NATURAL OAK/TEAK WOOD PLANKS with varied tones, grain lines & cross-joints (like Momentum3D!)
        const plankTones = [
          'rgba(186,126,68,0.42)', 'rgba(148,92,44,0.42)', 'rgba(202,142,82,0.40)', 'rgba(136,84,38,0.44)',
          'rgba(176,116,60,0.42)', 'rgba(194,132,74,0.40)', 'rgba(144,90,44,0.42)', 'rgba(180,120,64,0.42)'
        ];
        const nPlanks = 8;
        const pw3 = (tx * 2) / nPlanks;
        for (let i = 0; i < nPlanks; i++) {
          const px0 = -tx + i * pw3, px1 = px0 + pw3;
          const pq = projQuad(CAM, [[px0, 0.001, -tz], [px1, 0.001, -tz], [px1, 0.001, tz], [px0, 0.001, tz]]);
          if (pq) {
            ctx.save();
            tracePoly(ctx, pq);
            ctx.fillStyle = plankTones[i % plankTones.length];
            ctx.fill();
            ctx.restore();
          }
          // Plank beveled seam
          drawLine3(ctx, CAM, px0, 0.002, -tz, px0, 0.002, tz, 'rgba(54, 28, 10, 0.48)', 1.35, 0);
          // Natural multi-fiber wood grain lines along each plank
          drawLine3(ctx, CAM, px0 + pw3 * 0.28, 0.002, -tz, px0 + pw3 * 0.34, 0.002, tz, 'rgba(72, 38, 14, 0.22)', 1.0, 0);
          drawLine3(ctx, CAM, px0 + pw3 * 0.66, 0.002, -tz, px0 + pw3 * 0.60, 0.002, tz, 'rgba(255, 224, 178, 0.14)', 1.0, 0);
          // Cross-board carpentry joint
          const jz = -tz + ((((i * 37 + 19) % 72) + 14) / 100) * (tz * 2);
          drawLine3(ctx, CAM, px0, 0.002, jz, px1, 0.002, jz, 'rgba(54, 28, 10, 0.42)', 1.15, 0);
        }

        // Overhead warm clearcoat specular sheen + dark ambient-occlusion contact shadow under the apparatus!
        const cTop = CAM.proj(0, 0.003, 0);
        const rTop = CAM.proj(tx * 0.78, 0.003, 0);
        if (cTop && rTop) {
          const sr = Math.max(60, Math.hypot(rTop.x - cTop.x, rTop.y - cTop.y));
          const spot = ctx.createRadialGradient(cTop.x, cTop.y - sr * 0.06, 10, cTop.x, cTop.y, sr);
          spot.addColorStop(0, 'rgba(255, 246, 214, 0.36)');
          spot.addColorStop(0.52, 'rgba(255, 232, 185, 0.12)');
          spot.addColorStop(1, 'rgba(28, 14, 5, 0.30)');
          ctx.fillStyle = spot;
          ctx.fillRect(0, 0, CW, CH);

          // Realistic dark ambient-occlusion contact shadow directly beneath the experiment!
          ctx.save();
          ctx.translate(cTop.x, cTop.y);
          ctx.scale(1, 0.34);
          const cs = ctx.createRadialGradient(0, 0, 6, 0, 0, sr * 0.56);
          cs.addColorStop(0, 'rgba(22, 10, 3, 0.50)');
          cs.addColorStop(0.58, 'rgba(22, 10, 3, 0.18)');
          cs.addColorStop(1, 'rgba(22, 10, 3, 0)');
          ctx.fillStyle = cs;
          ctx.beginPath(); ctx.arc(0, 0, sr * 0.56, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // Subtle precision etched laboratory grid on the wood tabletop
      ctx.strokeStyle = STATE.mode === 'neon' ? 'rgba(48, 26, 10, 0.18)' : 'rgba(56,189,248,0.12)';
      ctx.lineWidth = 1.0;
      const gxMax = Math.floor(tx);
      const gzMax = Math.floor(tz);
      for (let gx = -gxMax; gx <= gxMax; gx++) {
        const a = CAM.proj(gx, 0.003, -tz), b = CAM.proj(gx, 0.003, tz);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      for (let gz = -gzMax; gz <= gzMax; gz++) {
        const a = CAM.proj(-tx, 0.003, gz), b = CAM.proj(tx, 0.003, gz);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      if (STATE.mode === 'neon') {
        drawLine3(ctx, CAM, -tx, 0.004, 0, tx, 0.004, 0, 'rgba(24, 48, 76, 0.34)', 1.4, 0);
        drawLine3(ctx, CAM, 0, 0.004, -tz, 0, 0.004, tz, 'rgba(24, 48, 76, 0.34)', 1.4, 0);
      }
      ctx.restore();

      // Crisp bright varnished wood chamfer rim around tabletop!
      ctx.save();
      tracePoly(ctx, topPts);
      ctx.strokeStyle = STATE.mode === 'neon' ? '#f6dfb4' : 'rgba(56,189,248,0.42)';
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
        <text x="150" y="39" text-anchor="middle" fill="#38bdf8" font-size="8.2" font-weight="900">ARIZA CETVELİ (cm) · EZBERİ BOZ, KENDİN ÖLÇ!</text>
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
      body {
        background-image:
          radial-gradient(ellipse 80% 45% at 50% -5%, rgba(56, 189, 248, 0.16), transparent 60%),
          radial-gradient(ellipse 60% 40% at 88% 18%, rgba(232, 121, 249, 0.11), transparent 58%) !important;
      }
      .stage-box, .stage-card, .viewport-card {
        border: 2px solid rgba(91, 224, 255, 0.54) !important;
        box-shadow: 0 0 34px rgba(56, 189, 248, 0.24), 0 18px 46px rgba(0, 0, 0, 0.65), inset 0 0 24px rgba(139, 92, 246, 0.12) !important;
      }
      .stick {
        border-radius: 16px;
        background: linear-gradient(165deg, rgba(13, 24, 48, 0.94), rgba(18, 13, 40, 0.94)) !important;
        border: 1.5px solid rgba(91, 224, 255, 0.34);
        box-shadow: 0 0 26px rgba(56, 189, 248, 0.18), 0 14px 32px rgba(0, 0, 0, 0.55) !important;
        padding: 8px !important;
      }
      .stick canvas {
        border: 2px solid rgba(91, 224, 255, 0.48) !important;
        box-shadow: 0 0 24px rgba(56, 189, 248, 0.22), inset 0 0 18px rgba(139, 92, 246, 0.14) !important;
      }
      .card {
        background: linear-gradient(165deg, rgba(14, 24, 46, 0.92), rgba(9, 16, 32, 0.95)) !important;
        border: 1.5px solid rgba(91, 224, 255, 0.26) !important;
      }
      .cam-bar, .cam-group { flex-wrap: nowrap !important; white-space: nowrap !important; }
      .cam-btn { padding: 4px 7px !important; font-size: .72rem !important; white-space: nowrap !important; }
      .panel {
        background: linear-gradient(165deg, rgba(16, 28, 50, 0.90), rgba(10, 18, 34, 0.94)) !important;
        backdrop-filter: blur(12px);
        border: 1.5px solid rgba(91, 224, 255, 0.26) !important;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45) !important;
      }
      .tab, .pre-btn, .act-btn, .dir-btn, .tabs button {
        transition: transform .13s cubic-bezier(.22,1,.36,1), box-shadow .16s, border-color .16s !important;
      }
      .tab:active, .pre-btn:active, .act-btn:active, .dir-btn:active { transform: scale(0.96) !important; }
      .tab.on { box-shadow: 0 0 18px rgba(139, 92, 246, 0.50), inset 0 0 12px rgba(91, 224, 255, 0.24) !important; }

      /* Arıza Ölçüm Seti Dock + Viral Growth Bar */
      .az-dock {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px;
        padding: 8px 11px; border-radius: 14px; margin-top: 6px;
        background: linear-gradient(135deg, rgba(10, 22, 44, 0.94), rgba(26, 13, 50, 0.92));
        border: 1.5px solid rgba(91, 224, 255, 0.40);
        box-shadow: 0 6px 22px rgba(0, 0, 0, 0.35);
      }
      .az-dock-grp { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .az-dock-lbl { font-size: .73rem; font-weight: 900; color: #fde047; letter-spacing: .2px; }
      .az-tbtn {
        padding: 5px 9px; border-radius: 9px; font-size: .72rem; font-weight: 900;
        background: rgba(15, 32, 58, 0.90); border: 1.5px solid rgba(56, 189, 248, 0.38);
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
        border-radius: 9px; background: rgba(7, 20, 42, 0.80);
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

      /* 0-3s Gen-Z Action Challenge Hook Pill (bottom-right so back wall ARIZA FİZİK sign stays 100% clear!) */
      .az-hook-chip {
        position: absolute; right: 12px; bottom: 44px; z-index: 22;
        display: inline-flex; align-items: center; gap: 7px; max-width: calc(100% - 24px);
        padding: 5px 11px; border-radius: 999px;
        background: linear-gradient(135deg, rgba(12, 22, 42, 0.94), rgba(38, 16, 54, 0.92));
        border: 1.8px solid #facc15; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45), 0 0 16px rgba(250, 204, 21, 0.32);
        color: #fff; font-size: .72rem; font-weight: 900;
        animation: azHookPop .45s cubic-bezier(.22,1,.36,1);
        transition: opacity .35s, transform .35s;
      }
      .az-hook-chip.out { opacity: 0; transform: translateY(10px); pointer-events: none; }
      .az-hook-btn {
        padding: 3px 9px; border-radius: 999px; border: none;
        background: linear-gradient(135deg, #facc15, #f59e0b); color: #09131e;
        font-size: .70rem; font-weight: 900; cursor: pointer; white-space: nowrap;
      }
      .az-hook-x { background: none; border: none; color: #94a3b8; font-weight: 900; cursor: pointer; font-size: 14px; padding: 0 2px; }
      @keyframes azHookPop { from { opacity: 0; transform: translateY(12px) scale(.92); } to { opacity: 1; transform: translateY(0) scale(1); } }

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

      /* Smart YouTube Conversion Toast (fires on 2nd right answer — turns players into YouTube subscribers!) */
      .az-yt-nudge {
        position: fixed; right: 16px; bottom: 16px; z-index: 99997; max-width: 340px;
        padding: 13px 15px; border-radius: 16px;
        background: linear-gradient(145deg, rgba(16, 22, 40, 0.97), rgba(62, 12, 24, 0.96));
        border: 2px solid #ef4444; box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65), 0 0 24px rgba(239, 68, 68, 0.35);
        color: #fff; font-family: "Trebuchet MS","Segoe UI",sans-serif;
        animation: azHookPop .4s cubic-bezier(.22,1,.36,1);
      }
      .az-yt-nudge h4 { margin: 0 0 4px; font-size: .90rem; color: #fde047; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .az-yt-nudge p { margin: 0 0 10px; font-size: .78rem; color: #e2e8f0; line-height: 1.38; }
      .az-yt-nudge a {
        display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%;
        padding: 8px 12px; border-radius: 10px; background: linear-gradient(135deg, #ef4444, #b91c1c);
        border: 1.5px solid #fca5a5; color: #fff; font-size: .82rem; font-weight: 900; text-decoration: none;
      }

      /* Viral Share & YouTube Subscriber Growth Bar */
      .az-viral-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px;
        padding: 8px 11px; border-radius: 14px; margin-top: 6px;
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
      .az-vbtn.yt { background: linear-gradient(135deg, #ef4444, #991b1b); border-color: #fca5a5; box-shadow: 0 0 14px rgba(239, 68, 68, 0.38); }
      .az-vbtn.ig { background: linear-gradient(135deg, #9333ea, #db2777); border-color: #f472b6; }

      /* ==================== 7. MOBILE STICKY-TOP 3D STAGE (CONTROLS SCROLL UNDERNEATH!) ==================== */
      html, body { overflow-x: clip !important; }
      @media (max-width: 980px) {
        .az-hook-chip { display: none !important; }
        .grid, .studio { display: block !important; }
        .stage-col, .leftcol, .studio-card > .stick { display: contents !important; }
        #stageBox, #stageCard, #vpCard, .studio-card .stage-box {
          position: sticky !important;
          top: 0 !important;
          z-index: 60 !important;
          border-radius: 0 0 16px 16px !important;
          margin-bottom: 8px !important;
          background: #07121e !important;
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.85), 0 2px 0 rgba(56, 189, 248, 0.65) !important;
        }
        #stageBox #cv, #stageCard #cv {
          height: min(46dvh, 385px) !important;
          min-height: 250px !important;
        }
        #vpCard canvas { max-height: 44dvh !important; }
        .studio-card .stage-box canvas { max-height: 44dvh !important; object-fit: contain; background: #07121e; }
        .audio-bar, .callout-row, .toolbar, .btnbar, .panel, .rightcol, aside.side-col, .side-panel, .az-dock, .az-viral-bar {
          position: relative;
          z-index: 2;
        }
        .rightcol, aside.side-col, .grid > .panel, .side-panel { margin-top: 8px !important; }
        .stick:not(.studio-card > .stick) {
          position: sticky !important;
          top: 0 !important;
          z-index: 60 !important;
        }
      }
      @media (max-width: 680px) {
        .topbar { gap: 4px !important; margin-bottom: 4px !important; }
        .hdr { margin-bottom: 6px !important; }
        .hdr h1 { font-size: 1.15rem !important; }
        .hdr .sub { font-size: .74rem !important; }
      }

      /* ==================== 8. FULLSCREEN MODE + COLLAPSIBLE '🧪 DENEY SETİ' DRAWER ==================== */
      body.az-fs {
        overflow: hidden !important;
        touch-action: none !important;
      }
      body.az-fs #stageBox,
      body.az-fs #stageCard,
      body.az-fs #vpCard,
      body.az-fs #azStageBox,
      body.az-fs .studio-card .stage-box {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100dvh !important;
        max-height: none !important;
        margin: 0 !important;
        padding: 0 !important;
        border-radius: 0 !important;
        border: 0 !important;
        z-index: 99990 !important;
        background: #060d18 !important;
      }
      body.az-fs #azStageBox,
      body.az-fs .studio-card .stage-box {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      body.az-fs #azStageBox .yg-wrap,
      body.az-fs #azStageBox > canvas,
      body.az-fs .studio-card .stage-box canvas {
        max-width: 100vw !important;
        max-height: 100dvh !important;
        width: auto !important;
        height: 100% !important;
        object-fit: contain !important;
      }
      body.az-fs #azStageBox .yg-wrap canvas {
        max-width: 100vw !important;
        max-height: 100dvh !important;
        width: auto !important;
        height: 100% !important;
      }

      /* ==================== 9. UNIFIED 3B STÜDYO FORMAT FOR ALL 12 CLASSIC & THREE.JS SIMS ==================== */
      body.az-classic-upgraded .wrap {
        max-width: 1380px !important;
        padding: 10px 14px 36px !important;
      }
      body.az-classic-upgraded .wrap > .back { display: none !important; }
      body.az-classic-upgraded .card.fl { display: none !important; }
      .az-topbar {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
        margin-bottom: 8px;
      }
      .az-back-pill {
        display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; border-radius: 10px;
        background: rgba(15, 29, 52, 0.92); border: 1.5px solid rgba(91, 224, 255, 0.36);
        color: #e0f2fe !important; font-size: .82rem; font-weight: 900; text-decoration: none !important;
      }
      .az-back-pill:hover { border-color: #facc15; color: #fff !important; }
      .az-top-pills { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .az-tpill {
        padding: 4px 10px; border-radius: 999px; font-size: .72rem; font-weight: 900;
        background: rgba(16, 185, 129, 0.16); border: 1.5px solid rgba(52, 211, 153, 0.55); color: #86efac;
      }
      .az-tpill.g { background: rgba(250, 204, 21, 0.15); border-color: rgba(250, 204, 21, 0.58); color: #fde047; }
      .az-tpill.c { background: rgba(56, 189, 248, 0.16); border-color: rgba(56, 189, 248, 0.58); color: #7dd3fc; }

      body.az-classic-upgraded header {
        display: flex !important; align-items: center !important; justify-content: space-between !important;
        gap: 12px; margin-bottom: 10px !important; padding: 0 2px;
      }
      body.az-classic-upgraded header h1 {
        font-size: clamp(1.22rem, 2.3vw, 1.72rem) !important; font-weight: 900 !important; margin: 0 !important;
        background: linear-gradient(90deg, #fff 0%, #bae6fd 58%, #fde047 100%);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      }
      body.az-classic-upgraded header .tag { color: #94b3cc !important; font-size: .82rem !important; margin: 2px 0 0 !important; }
      body.az-classic-upgraded .score {
        background: rgba(250, 204, 21, 0.15) !important; border: 1.8px solid rgba(250, 204, 21, 0.58) !important;
        color: #fde047 !important; padding: 6px 14px !important; border-radius: 999px !important; font-weight: 900 !important;
      }

      .az-cls-studio {
        display: grid !important;
        grid-template-columns: minmax(0, 1.48fr) minmax(350px, .92fr) !important;
        gap: 14px !important;
        align-items: start !important;
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
      }
      .az-cls-left { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
      .az-cls-stage {
        position: relative;
        border-radius: 18px;
        overflow: hidden;
        background: #07121e;
        border: 2px solid rgba(91, 224, 255, 0.56);
        border-bottom: 5px solid #8b5a2b;
        box-shadow: 0 0 32px rgba(56, 189, 248, 0.22), 0 18px 44px rgba(0, 0, 0, 0.65);
      }
      .az-cls-stage canvas { border: none !important; border-radius: 0 !important; box-shadow: none !important; width: 100%; height: auto; display: block; }
      .az-stage-emblem {
        position: absolute; top: 9px; left: 10px; z-index: 20; pointer-events: none;
        display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;
        background: rgba(8, 17, 32, 0.84); border: 1.4px solid rgba(56, 189, 248, 0.55);
        color: #e0f2fe; font-size: .68rem; font-weight: 900; letter-spacing: .3px;
        backdrop-filter: blur(6px);
      }
      .az-stage-emblem b { color: #fde047; }
      #azUnifiedFsBtn {
        position: absolute; top: 9px; right: 10px; z-index: 35;
        width: 34px; height: 34px; border-radius: 10px;
        border: 1.5px solid rgba(91, 224, 255, 0.58);
        background: rgba(8, 18, 34, 0.88); color: #f8fafc;
        font-size: 16px; font-weight: 900; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        backdrop-filter: blur(6px);
      }
      #azUnifiedFsBtn:hover { border-color: #facc15; color: #fde047; }

      .az-cls-right {
        border-radius: 18px; padding: 13px;
        background: linear-gradient(165deg, rgba(16, 28, 52, 0.94), rgba(9, 17, 34, 0.96));
        border: 1.5px solid rgba(91, 224, 255, 0.32);
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.48);
        min-width: 0;
      }
      .az-cls-rhead {
        display: flex; align-items: center; justify-content: space-between;
        font-size: .92rem; font-weight: 900; color: #fde047; margin-bottom: 9px;
        padding-bottom: 7px; border-bottom: 1px solid rgba(91, 224, 255, 0.22);
      }
      .az-cls-rhead small { color: #7dd3fc; font-size: .72rem; }
      .az-cls-right .mh { display: none !important; }
      .az-cls-right #tabs {
        display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 6px !important; margin: 0 0 10px !important;
      }
      .az-cls-right #tabs button {
        padding: 9px 8px !important; border-radius: 11px !important; font-size: .78rem !important; font-weight: 800 !important;
        background: rgba(15, 31, 56, 0.92) !important; border: 1.5px solid rgba(91, 224, 255, 0.26) !important;
        color: #e2e8f0 !important; box-shadow: none !important; text-align: left !important; line-height: 1.25 !important;
      }
      .az-cls-right #tabs button.on {
        background: linear-gradient(135deg, #0284c7, #7c3aed) !important;
        border-color: #fde047 !important; color: #fff !important;
        box-shadow: 0 0 16px rgba(56, 189, 248, 0.42) !important;
      }
      .az-cls-right #seg3 { margin: 8px 0 !important; }
      .az-cls-right .card { margin-top: 10px !important; }

      @media (max-width: 980px) {
        .az-cls-studio { display: block !important; }
        .az-cls-left { display: contents !important; }
        #azStageBox {
          position: sticky !important;
          top: 0 !important;
          z-index: 60 !important;
          border-radius: 0 0 16px 16px !important;
          margin-bottom: 8px !important;
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.85), 0 2px 0 rgba(56, 189, 248, 0.65) !important;
        }
        #azStageBox canvas { max-height: 44dvh !important; object-fit: contain; background: #07121e; }
        .az-cls-right { margin-top: 8px !important; position: relative; z-index: 2; }
        .az-top-pills { display: none !important; }
        .az-stage-emblem { display: none !important; }
      }
      body.az-fs #stageBox #cv,
      body.az-fs #stageCard #cv,
      body.az-fs #vpCard canvas {
        width: 100% !important;
        height: 100% !important;
        max-height: none !important;
      }
      body.az-fs .hud-legend,
      body.az-fs .hand-legend { bottom: 56px !important; }
      body.az-fs .az-hook-chip { display: none !important; }

      .az-fs-bar {
        display: none;
        position: absolute;
        left: 8px;
        right: 8px;
        width: fit-content;
        max-width: calc(100vw - 16px);
        bottom: calc(8px + env(safe-area-inset-bottom));
        z-index: 99996;
        flex-wrap: nowrap;
        overflow-x: auto;
        align-items: center;
        gap: 5px;
        padding: 5px 7px;
        border-radius: 13px;
        background: rgba(7, 16, 30, 0.90);
        border: 1.5px solid rgba(56, 189, 248, 0.58);
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.68);
        backdrop-filter: blur(10px);
      }
      body.az-fs .az-fs-bar { display: flex !important; }
      .az-fs-btn {
        padding: 6px 9px;
        border-radius: 9px;
        border: 1.5px solid rgba(148, 163, 184, 0.35);
        background: rgba(15, 30, 52, 0.92);
        color: #f8fafc;
        font-size: .74rem;
        font-weight: 900;
        cursor: pointer;
        white-space: nowrap;
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .az-fs-btn.pri {
        background: linear-gradient(135deg, #facc15, #f59e0b);
        border-color: #fef08a;
        color: #09131e;
        box-shadow: 0 0 16px rgba(250, 204, 21, 0.45);
      }
      .az-fs-btn.pri.open {
        background: linear-gradient(135deg, #0284c7, #7c3aed);
        border-color: #7dd3fc;
        color: #fff;
      }
      .az-fs-btn.exit {
        background: linear-gradient(135deg, #dc2626, #991b1b);
        border-color: #fca5a5;
        color: #fff;
      }

      .az-fs-drawer {
        display: none;
        position: absolute;
        top: 56px;
        right: 10px;
        bottom: calc(58px + env(safe-area-inset-bottom));
        width: min(390px, 46vw);
        z-index: 99995;
        border-radius: 16px;
        background: rgba(8, 17, 32, 0.93);
        border: 2px solid rgba(56, 189, 248, 0.58);
        box-shadow: 0 16px 46px rgba(0, 0, 0, 0.78);
        backdrop-filter: blur(14px);
        flex-direction: column;
        overflow: hidden;
      }
      body.az-fs .az-fs-drawer.open { display: flex !important; }
      .az-fs-drawer-hd {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 9px 12px;
        background: linear-gradient(135deg, rgba(14, 34, 62, 0.96), rgba(34, 16, 56, 0.94));
        border-bottom: 1px solid rgba(56, 189, 248, 0.35);
        font-size: .82rem;
        font-weight: 900;
        color: #fde047;
        flex: none;
      }
      .az-fs-drawer-x {
        padding: 4px 10px;
        border-radius: 8px;
        border: 1px solid #f87171;
        background: rgba(220, 38, 38, 0.85);
        color: #fff;
        font-size: .74rem;
        font-weight: 900;
        cursor: pointer;
      }
      .az-fs-drawer-body {
        flex: 1;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 8px;
        touch-action: pan-y;
      }
      .az-fs-drawer-body .panel,
      .az-fs-drawer-body .rightcol,
      .az-fs-drawer-body aside.side-col,
      .az-fs-drawer-body .az-cls-right,
      .az-fs-drawer-body .side-panel {
        margin: 0 !important;
        border: none !important;
        box-shadow: none !important;
        background: transparent !important;
        padding: 4px !important;
      }
      @media (max-width: 719px) {
        .az-fs-drawer {
          top: auto;
          left: 8px;
          right: 8px;
          width: auto;
          height: 45dvh;
          bottom: calc(56px + env(safe-area-inset-bottom));
        }
      }
    `;
    document.head.appendChild(st);
    setTimeout(() => { try { global.dispatchEvent(new Event('resize')); } catch (e) {} }, 60);

    // 1b. AUTOMATICALLY UPGRADE ALL 12 CLASSIC & OLDER THREE.JS SIMULATIONS INTO THE IDENTICAL FLAGSHIP 2-COLUMN 3B STÜDYO FORMAT!
    const isFlagship = !!(document.getElementById('stageBox') || document.getElementById('stageCard') || document.getElementById('vpCard') || document.querySelector('.studio-card'));
    const classicStick = !isFlagship ? document.querySelector('.wrap > .card > .stick') : null;
    let classicLeftCol = null, classicRightCol = null, classicStage = null, classicFsBtn = null;

    if (classicStick) {
      document.body.classList.add('az-classic-upgraded');
      const wrap = document.querySelector('.wrap');
      const mainCard = classicStick.parentElement;

      // Build flagship topbar with back pill + curriculum/studio pills
      if (wrap && !document.getElementById('azTopbar')) {
        const tb = document.createElement('div');
        tb.id = 'azTopbar';
        tb.className = 'az-topbar';
        tb.innerHTML = `
          <a class="az-back-pill" href="./">← Tüm Simülasyonlar</a>
          <div class="az-top-pills">
            <span class="az-tpill">🇹🇷 TYT · AYT · Maarif Modeli</span>
            <span class="az-tpill g">⚡ ARIZA ÖLÇÜM SETİ</span>
            <span class="az-tpill c">⚛ 360° 3B STÜDYO LAB</span>
          </div>
        `;
        wrap.insertBefore(tb, wrap.firstChild);
      }

      // Build identical 2-column studio grid inside mainCard (moving ORIGINAL live DOM nodes so 100% listeners stay intact!)
      mainCard.classList.add('az-cls-studio');
      classicLeftCol = document.createElement('div');
      classicLeftCol.className = 'az-cls-left';

      classicStage = document.createElement('div');
      classicStage.id = 'azStageBox';
      classicStage.className = 'az-cls-stage';

      // Move live canvas (or .yg-wrap wrapper) into pure sticky stage box
      const ygWrap = classicStick.querySelector('.yg-wrap');
      const rawCv = classicStick.querySelector('canvas');
      if (ygWrap) classicStage.appendChild(ygWrap);
      else if (rawCv) classicStage.appendChild(rawCv);

      // Add subtle ARIZA FİZİK studio emblem + unified Fullscreen button
      const emb = document.createElement('div');
      emb.className = 'az-stage-emblem';
      emb.innerHTML = '⚛ <b>ARIZA FİZİK</b> · 3B STÜDYO LAB';
      classicStage.appendChild(emb);

      classicFsBtn = document.createElement('button');
      classicFsBtn.id = 'azUnifiedFsBtn';
      classicFsBtn.type = 'button';
      classicFsBtn.title = 'Tam Ekran';
      classicFsBtn.textContent = '⛶';
      classicStage.appendChild(classicFsBtn);

      classicLeftCol.appendChild(classicStage);

      // Move playback controls below stage in left column
      ['#topline', '.bar4', '#bar', '.jmp', '#jmp', '.yg-seg'].forEach(sel => {
        const el = classicStick.querySelector(sel) || mainCard.querySelector(':scope > ' + sel);
        if (el && el.parentElement !== classicLeftCol) classicLeftCol.appendChild(el);
      });

      // Build right flagship control panel & move Deney Seç (#tabs), Ayar/Soru/Neden (#seg3, #pAyar, #pSoru, #pNeden), sliders & quiz!
      classicRightCol = document.createElement('div');
      classicRightCol.className = 'az-cls-right';
      const tabCount = document.querySelectorAll('#tabs button').length;
      const rhd = document.createElement('div');
      rhd.className = 'az-cls-rhead';
      rhd.innerHTML = `<span>🧪 Deney Seç &amp; Ayarlar</span><small>${tabCount ? tabCount + ' İnteraktif Mod' : 'Canlı Lab'}</small>`;
      classicRightCol.appendChild(rhd);

      // First pull #tabs and #seg3 from stick if they live inside stick (e.g., momentum3d, egik-duzlem, duzlem-ayna)
      ['#tabs', '#seg3'].forEach(sel => {
        const el = classicStick.querySelector(sel) || mainCard.querySelector(':scope > ' + sel);
        if (el && el.parentElement !== classicRightCol) classicRightCol.appendChild(el);
      });

      // Hide old empty .stick container
      classicStick.style.display = 'none';

      // Move all remaining children of mainCard (except classicStick) into classicRightCol
      Array.from(mainCard.children).forEach(ch => {
        if (ch === classicStick || ch === classicLeftCol || ch === classicRightCol) return;
        classicRightCol.appendChild(ch);
      });

      // Also move extra info cards (non-.fl) in .wrap right into classicRightCol so desktop stays super clean!
      if (wrap) {
        Array.from(wrap.querySelectorAll(':scope > .card')).forEach(c => {
          if (c !== mainCard && !c.classList.contains('fl')) {
            classicRightCol.appendChild(c);
          }
        });
      }

      mainCard.appendChild(classicLeftCol);
      mainCard.appendChild(classicRightCol);
      setTimeout(() => { try { global.dispatchEvent(new Event('resize')); } catch (e) {} }, 90);
    }

    // 2. Camera Bar: Inject 💡 Stüdyo toggle (only on ArizaLab3D.drawRoom sims)
    const usesRoom = document.documentElement.innerHTML.indexOf('ArizaLab3D.drawRoom') !== -1;
    let fsBtn = classicFsBtn
      || document.getElementById('camFs')
      || ((document.getElementById('vpCard') || document.querySelector('.studio-card')) ? document.getElementById('fsBtn') : null);
    const camBar = (fsBtn && fsBtn.parentElement) || document.querySelector('.cam-bar');
    if (usesRoom && camBar && !document.getElementById('camLabNeon')) {
      camBar.style.flexWrap = 'nowrap';
      const btn = document.createElement('button');
      btn.id = 'camLabNeon';
      btn.className = 'cam-btn on';
      btn.title = '3B Stüdyo Fizik Laboratuvarı Ortamını Aç/Kapat';
      btn.textContent = '💡 Stüdyo';
      btn.onclick = () => {
        STATE.mode = STATE.mode === 'neon' ? 'focus' : 'neon';
        btn.classList.toggle('on', STATE.mode === 'neon');
        btn.textContent = STATE.mode === 'neon' ? '💡 Stüdyo' : '🌙 Odak';
        SFX.click();
      };
      if (fsBtn && fsBtn.parentElement === camBar) camBar.insertBefore(btn, fsBtn);
      else camBar.appendChild(btn);
    }

    // 3. Universal Stage Container Detection (ALL 18 simulations!)
    const stageEl = classicStage
      || document.getElementById('stageBox')
      || document.getElementById('stageCard')
      || document.getElementById('vpCard')
      || document.querySelector('.stage-box, .stage-card, .viewport-card, .stick');
    if (stageEl) {
      buildToolsLayer(stageEl);

      // 3b. Unified Fullscreen + Collapsible '🧪 Deney Seti' Drawer across ALL 18 SIMULATIONS (iPhone Safari + Android + Desktop!)
      const panelEl = classicRightCol
        || document.querySelector('.rightcol')
        || document.querySelector('aside.side-col')
        || document.querySelector('.grid > .panel')
        || document.querySelector('.side-panel');
      if (fsBtn && panelEl && !document.getElementById('azFsBar')) {
        const drawer = document.createElement('div');
        drawer.id = 'azFsDrawer';
        drawer.className = 'az-fs-drawer';
        drawer.innerHTML = `
          <div class="az-fs-drawer-hd">
            <span>🧪 DENEY SETİ &amp; AYARLAR</span>
            <button type="button" class="az-fs-drawer-x" id="azFsDrawerClose">✕ Kapat</button>
          </div>
          <div class="az-fs-drawer-body" id="azFsDrawerBody"></div>
        `;
        const fsBar = document.createElement('div');
        fsBar.id = 'azFsBar';
        fsBar.className = 'az-fs-bar';
        fsBar.innerHTML = `
          <button type="button" class="az-fs-btn pri" id="azFsExpBtn">🧪 Deney Seti</button>
          <button type="button" class="az-fs-btn" id="azFsPlayBtn">⏯ Oynat/Dur</button>
          <button type="button" class="az-fs-btn" id="azFsResetBtn">↺ Sıfırla</button>
          <button type="button" class="az-fs-btn" id="azFsSndBtn">🔊 Dinle</button>
          <button type="button" class="az-fs-btn exit" id="azFsExitBtn">✕ Çık</button>
        `;
        ['pointerdown', 'touchstart', 'mousedown', 'wheel'].forEach(ev => {
          drawer.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
          fsBar.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
        });
        stageEl.appendChild(drawer);
        stageEl.appendChild(fsBar);

        const drawerBody = drawer.querySelector('#azFsDrawerBody');
        const expBtn = fsBar.querySelector('#azFsExpBtn');
        const placeholder = document.createComment('az-panel-home');
        let panelDocked = false;

        const fireResize = () => {
          try { global.dispatchEvent(new Event('resize')); } catch (e) {}
          setTimeout(() => { try { global.dispatchEvent(new Event('resize')); } catch (e) {} }, 120);
          setTimeout(() => { try { global.dispatchEvent(new Event('resize')); } catch (e) {} }, 320);
        };

        const toggleDrawer = (forceOpen) => {
          const open = typeof forceOpen === 'boolean' ? forceOpen : !drawer.classList.contains('open');
          drawer.classList.toggle('open', open);
          expBtn.classList.toggle('open', open);
          expBtn.textContent = open ? '🧪 Deney Setini Gizle' : '🧪 Deney Seti';
          SFX.click();
        };

        const enterFs = () => {
          if (document.body.classList.contains('az-fs')) return;
          if (!panelDocked && panelEl.parentNode) {
            panelEl.parentNode.insertBefore(placeholder, panelEl);
            drawerBody.appendChild(panelEl);
            panelDocked = true;
          }
          document.body.classList.add('az-fs');
          fsBtn.classList.add('on');
          fsBtn.textContent = '✕';
          fsBtn.title = 'Tam Ekrandan Çık';
          try { document.documentElement.requestFullscreen?.().catch?.(() => {}); } catch (e) {}
          fireResize();
          SFX.tool();
        };

        const exitFs = () => {
          if (!document.body.classList.contains('az-fs')) return;
          drawer.classList.remove('open');
          expBtn.classList.remove('open');
          expBtn.textContent = '🧪 Deney Seti';
          document.body.classList.remove('az-fs');
          if (panelDocked && placeholder.parentNode) {
            placeholder.parentNode.insertBefore(panelEl, placeholder);
            placeholder.remove();
            panelDocked = false;
          }
          fsBtn.classList.remove('on');
          fsBtn.textContent = '⛶';
          fsBtn.title = 'Tam Ekran';
          if (document.fullscreenElement) {
            try { document.exitFullscreen?.().catch?.(() => {}); } catch (e) {}
          }
          fireResize();
          SFX.click();
        };

        fsBtn.onclick = null;
        fsBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (document.body.classList.contains('az-fs')) exitFs();
          else enterFs();
        }, true);

        expBtn.onclick = () => toggleDrawer();
        drawer.querySelector('#azFsDrawerClose').onclick = () => toggleDrawer(false);
        fsBar.querySelector('#azFsExitBtn').onclick = () => exitFs();
        fsBar.querySelector('#azFsPlayBtn').onclick = () => {
          (document.getElementById('btnPlay') || document.getElementById('btnRun') || document.getElementById('go'))?.click();
        };
        fsBar.querySelector('#azFsResetBtn').onclick = () => {
          (document.getElementById('btnReset') || document.getElementById('reset'))?.click();
        };
        fsBar.querySelector('#azFsSndBtn').onclick = () => {
          (document.getElementById('btnAudio') || document.getElementById('btnSnd') || document.getElementById('snd'))?.click();
        };
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && document.body.classList.contains('az-fs')) exitFs();
        });
        document.addEventListener('fullscreenchange', () => {
          if (!document.fullscreenElement && document.body.classList.contains('az-fs')) exitFs();
        });
      }

      // 0-3s Gen-Z Action Challenge Hook on our 3B Studio Lab simulations (compact bottom-right pill on desktop)
      if (usesRoom && !document.getElementById('azHookChip')) {
        const chip = document.createElement('div');
        chip.id = 'azHookChip';
        chip.className = 'az-hook-chip';
        chip.innerHTML = `
          <span>⚡ 360° çevir &amp; ezberi boz!</span>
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

    // 4. Mount Catchy "ARIZA ÖLÇÜM SETİ — Ezberi Boz, Kendin Ölç!" Dock + YouTube Growth Bar on ALL 18 sims!
    const studioStick = document.querySelector('.studio-card > .stick');
    const stageHost = classicLeftCol
      || document.querySelector('.stage-col')
      || studioStick
      || (document.getElementById('stageCard') && document.getElementById('stageCard').parentElement)
      || (document.getElementById('vpCard') && document.getElementById('vpCard').parentElement)
      || (stageEl && stageEl.classList.contains('stick') ? stageEl.parentElement : null)
      || (stageEl && stageEl.closest('.stick') ? stageEl.closest('.stick') : null)
      || document.querySelector('.wrap')
      || document.body;

    if (stageHost && !document.getElementById('azToolsDock') && stageEl) {
      const dock = document.createElement('div');
      dock.id = 'azToolsDock';
      dock.className = 'az-dock';
      dock.innerHTML = `
        <div class="az-dock-grp">
          <span class="az-dock-lbl">⚡ ARIZA ÖLÇÜM SETİ · Ezberi Boz, Kendin Ölç!</span>
          <button type="button" class="az-tbtn" id="azBtnRuler">📏 Arıza Cetveli</button>
          <button type="button" class="az-tbtn" id="azBtnProt">📐 Açıölçer</button>
          <button type="button" class="az-tbtn" id="azBtnSw">⏱️ Kronometre</button>
          <button type="button" class="az-tbtn on" id="azBtnSfx" title="Arıza Fizik ses efektlerini aç/kapat">🔊 Arıza Sesi</button>
        </div>
        <div class="az-streak-pill" id="azStreakPill">🔥 Seri: 0 • Arıza Lab Aktif</div>
      `;
      if (stageEl.classList.contains('stick') && !studioStick && stageEl.nextSibling) {
        stageHost.insertBefore(dock, stageEl.nextSibling);
      } else {
        stageHost.appendChild(dock);
      }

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
          sfxBtn.textContent = STATE.sfxOn ? '🔊 Arıza Sesi' : '🔇 Sessiz';
          if (STATE.sfxOn) SFX.click();
        };
      }
    }

    if (stageHost && !document.getElementById('azViralBar')) {
      const pageTitle = document.title.replace(/\s*\|.*$/, '').trim() || 'Arıza Fizik 3B Simülasyon';
      const liveUrl = location.protocol.startsWith('http')
        ? location.href.split('#')[0]
        : 'https://5nttrwjzdb-cpu.github.io/Simulasyon/';
      const YT_SUB = 'https://www.youtube.com/@arizafizik?sub_confirmation=1';
      const makeWaHref = () => {
        const msg = STATE.solved > 0
          ? `🏆 Arıza Fizik 3B Stüdyo Lab'da (${pageTitle}) ${STATE.solved} soruyu doğru bilip 🔥 ${STATE.streak} seri yaptım! Beni geçebilir misin? 👉 ${liveUrl}`
          : `🔥 Şu 360° 3B Arıza Fizik Laboratuvarını dene (${pageTitle}) — telefonundan ücretsiz çalışıyor! 👉 ${liveUrl}`;
        return `https://wa.me/?text=${encodeURIComponent(msg)}`;
      };
      const bar = document.createElement('div');
      bar.id = 'azViralBar';
      bar.className = 'az-viral-bar';
      if (stageHost === document.body || stageHost.classList.contains('wrap')) {
        bar.style.maxWidth = '1280px';
        bar.style.margin = '10px auto 16px';
      }
      bar.innerHTML = `
        <div class="az-vb-lbl">🎬 Tam Video Çözüm &amp; Yazılı PDF YouTube'da!</div>
        <div class="az-vb-btns">
          <a class="az-vbtn yt" target="_blank" rel="noopener" href="${YT_SUB}">▶ YouTube Abone Ol (@arizafizik)</a>
          <a class="az-vbtn wa" id="azWaShare" target="_blank" rel="noopener" href="${makeWaHref()}">💬 WhatsApp Meydan Oku</a>
          <button class="az-vbtn cp" type="button" id="azCopyLink">🔗 Linki Kopyala</button>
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

    // 5. Global Arıza Sonification + Streak & Confetti + YouTube Conversion Nudge Observer!
    let ytNudgeShown = false;
    function showYoutubeNudge() {
      if (ytNudgeShown || document.getElementById('azYtNudge')) return;
      ytNudgeShown = true;
      const box = document.createElement('div');
      box.id = 'azYtNudge';
      box.className = 'az-yt-nudge';
      box.innerHTML = `
        <h4><span>🏆 Süpersin! Arıza Seri Yapıyorsun!</span><button type="button" style="background:none;border:0;color:#94a3b8;font-size:16px;cursor:pointer;font-weight:900" id="azYtNudgeX">×</button></h4>
        <p>Bu konunun <b>FULL 3B Video Çözümü</b>, <b>ücretsiz PDF çalışma kağıdı</b> ve AYT sınav tuzakları YouTube kanalında seni bekliyor!</p>
        <a target="_blank" rel="noopener" href="https://www.youtube.com/@arizafizik?sub_confirmation=1">▶ YouTube'da Ücretsiz Abone Ol (@arizafizik)</a>
      `;
      document.body.appendChild(box);
      box.querySelector('#azYtNudgeX').onclick = () => box.remove();
      setTimeout(() => { if (document.getElementById('azYtNudge')) box.remove(); }, 12000);
    }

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
      if (btn.classList.contains('q-opt') || btn.closest('#qOpts') || btn.closest('.qopts') || btn.closest('#qBox')) {
        setTimeout(() => {
          const isOk = btn.classList.contains('ok') || btn.classList.contains('correct') || btn.classList.contains('good');
          const isBad = btn.classList.contains('bad') || btn.classList.contains('wrong');
          const pill = document.getElementById('azStreakPill');
          if (isOk) {
            STATE.streak++;
            STATE.solved++;
            SFX.win(STATE.streak);
            const badge = STATE.streak >= 5 ? '👑 ARIZA FİZİK EFSANESİ!' : (STATE.streak >= 3 ? `🔥 ${STATE.streak}× KOMBO!` : '✅ HARİKA! DOĞRU!');
            fireConfetti(`${badge} (Seri: ${STATE.streak})`);
            if (pill) pill.textContent = `🔥 Seri: ${STATE.streak} • Doğru: ${STATE.solved}`;
            global.__azRefreshWa?.();
            if (STATE.solved === 2) setTimeout(showYoutubeNudge, 1400);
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

  /* ==================== 6. REAL WEBGL THREE.JS 3D PHYSICS STUDIO ROOM (ALL 5 THREE.JS SIMS) ==================== */
  function decorateThreeScene(T, scene, opts) {
    if (!T || !scene || scene.userData.__arizaNeonRoom) return;
    scene.userData.__arizaNeonRoom = true;
    const cfg = opts || {};
    const yF = typeof cfg.floorY === 'number' ? cfg.floorY : -2.24;
    const backZ = typeof cfg.backZ === 'number' ? cfg.backZ : -6.6;
    const sideX = typeof cfg.sideX === 'number' ? cfg.sideX : 8.5;
    const ceilY = typeof cfg.ceilY === 'number' ? cfg.ceilY : 5.4;

    try {
      scene.background = new T.Color(0x131d29);
      if (scene.fog && scene.fog.color) scene.fog.color.setHex(0x131d29);

      const grp = new T.Group();

      // 1) Architectural Matte Slate Back & Side Walls + Warm Wooden Dado Rail
      const wallMat = new T.MeshStandardMaterial({ color: 0x1e2c3d, roughness: 0.78, metalness: 0.08 });
      const wallH = ceilY - yF + 0.6;
      const wallY = yF + wallH * 0.5;

      const backWall = new T.Mesh(new T.PlaneGeometry(sideX * 2.2, wallH), wallMat);
      backWall.position.set(0, wallY, backZ);
      grp.add(backWall);

      const leftW = new T.Mesh(new T.PlaneGeometry(16, wallH), wallMat);
      leftW.position.set(-sideX, wallY, 0); leftW.rotation.y = Math.PI / 2; grp.add(leftW);
      const rightW = new T.Mesh(new T.PlaneGeometry(16, wallH), wallMat);
      rightW.position.set(sideX, wallY, 0); rightW.rotation.y = -Math.PI / 2; grp.add(rightW);

      // Warm Wooden Acoustic Slats flanking the studio back wall (instant high-end YouTube STEM studio!)
      const slatMat = new T.MeshStandardMaterial({ color: 0x6f4524, roughness: 0.55, metalness: 0.05 });
      for (let sx = -7.6; sx <= 7.6; sx += 0.42) {
        if (Math.abs(sx) < 2.8) continue;
        const slat = new T.Mesh(new T.BoxGeometry(0.14, wallH - 1.2, 0.08), slatMat);
        slat.position.set(sx, wallY, backZ + 0.05);
        grp.add(slat);
      }

      // Warm Wooden Dado Rail across back wall
      const dado = new T.Mesh(new T.BoxGeometry(sideX * 2.1, 0.12, 0.10), slatMat);
      dado.position.set(0, yF + 1.25, backZ + 0.06);
      grp.add(dado);

      // 2) Left Bay: Glowing Daylight Studio Window + Mullions (cool directional key contrast!)
      const winCv = document.createElement('canvas');
      winCv.width = 256; winCv.height = 256;
      const wx = winCv.getContext('2d');
      const wg = wx.createLinearGradient(0, 0, 256, 256);
      wg.addColorStop(0, '#bae6fd'); wg.addColorStop(0.55, '#60a5fa'); wg.addColorStop(1, '#1e3a5f');
      wx.fillStyle = wg; wx.fillRect(0, 0, 256, 256);
      wx.strokeStyle = '#0f172a'; wx.lineWidth = 14;
      wx.strokeRect(7, 7, 242, 242);
      wx.beginPath(); wx.moveTo(128, 0); wx.lineTo(128, 256); wx.moveTo(0, 128); wx.lineTo(256, 128); wx.stroke();
      const winMesh = new T.Mesh(
        new T.PlaneGeometry(2.5, 1.8),
        new T.MeshBasicMaterial({ map: new T.CanvasTexture(winCv), transparent: true, opacity: 0.80 })
      );
      winMesh.position.set(-4.3, 0.55, backZ + 0.14);
      grp.add(winMesh);

      // 3) Right Bay: Framed Dark-Green Physics Chalkboard with Crisp Equations!
      const cbCv = document.createElement('canvas');
      cbCv.width = 512; cbCv.height = 320;
      const cx = cbCv.getContext('2d');
      cx.fillStyle = '#183c35'; cx.fillRect(0, 0, 512, 320);
      cx.strokeStyle = '#8b5a2b'; cx.lineWidth = 22; cx.strokeRect(11, 11, 490, 298);
      cx.fillStyle = 'rgba(241,245,249,0.88)'; cx.font = 'bold 34px "Trebuchet MS",sans-serif';
      cx.fillText('F = m · a    |    p = m · v', 42, 92);
      cx.fillStyle = '#fde047';
      cx.fillText('F_m = m·v² / r    |    W = ΔE', 42, 156);
      cx.strokeStyle = '#7dd3fc'; cx.lineWidth = 5;
      cx.beginPath();
      for (let ix = 44; ix <= 460; ix += 12) {
        const iy = 230 + Math.sin(ix * 0.032) * 28;
        if (ix === 44) cx.moveTo(ix, iy); else cx.lineTo(ix, iy);
      }
      cx.stroke();
      const cbMesh = new T.Mesh(
        new T.PlaneGeometry(2.65, 1.65),
        new T.MeshBasicMaterial({ map: new T.CanvasTexture(cbCv) })
      );
      cbMesh.position.set(4.3, 0.55, backZ + 0.14);
      grp.add(cbMesh);

      // 4) Center Eye-Level Backlit "ARIZA FİZİK · 360° 3B FİZİK LABORATUVARI" Studio Sign!
      const scv = document.createElement('canvas');
      scv.width = 1024; scv.height = 220;
      const sx2 = scv.getContext('2d');
      sx2.fillStyle = 'rgba(9, 17, 30, 0.94)';
      sx2.beginPath(); sx2.roundRect(12, 12, 1000, 196, 36); sx2.fill();
      sx2.strokeStyle = '#38bdf8'; sx2.lineWidth = 8; sx2.stroke();
      sx2.save(); sx2.translate(120, 110);
      sx2.strokeStyle = '#38bdf8'; sx2.lineWidth = 5;
      for (let k = 0; k < 3; k++) {
        sx2.save(); sx2.rotate(k * Math.PI / 3);
        sx2.beginPath(); sx2.ellipse(0, 0, 56, 20, 0, 0, Math.PI * 2); sx2.stroke();
        sx2.restore();
      }
      sx2.fillStyle = '#facc15'; sx2.beginPath(); sx2.arc(0, 0, 16, 0, Math.PI * 2); sx2.fill();
      sx2.restore();
      sx2.shadowColor = '#38bdf8'; sx2.shadowBlur = 16;
      sx2.fillStyle = '#ffffff'; sx2.font = '900 72px "Trebuchet MS",sans-serif';
      sx2.textBaseline = 'middle'; sx2.fillText('ARIZA FİZİK', 215, 84);
      sx2.shadowColor = '#facc15'; sx2.shadowBlur = 12;
      sx2.fillStyle = '#fde047'; sx2.font = '800 36px "Trebuchet MS",sans-serif';
      sx2.fillText('360° 3B FİZİK LABORATUVARI', 215, 152);

      const sign = new T.Mesh(
        new T.PlaneGeometry(4.2, 0.92),
        new T.MeshBasicMaterial({ map: new T.CanvasTexture(scv), transparent: true, opacity: 0.95 })
      );
      sign.position.set(0, 0.52, backZ + 0.16);
      grp.add(sign);

      // Subtle architectural cyan cove rail along upper wall & floor trim
      const addTube = (x, y, z, len, rotZ, rotY, hex) => {
        const m = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, len, 10), new T.MeshBasicMaterial({ color: hex }));
        m.position.set(x, y, z); m.rotation.z = rotZ; m.rotation.y = rotY; grp.add(m);
      };
      addTube(0, 1.52, backZ + 0.10, sideX * 2, Math.PI / 2, 0, 0x38bdf8);
      addTube(0, yF + 0.14, backZ + 0.10, sideX * 2, Math.PI / 2, 0, 0x38bdf8);

      // Warm key + cool rim lighting to enhance real 3D form separation
      const lWarm = new T.PointLight(0xffe6b3, 1.2, 22, 1.6); lWarm.position.set(3.2, 3.6, -1.8); grp.add(lWarm);
      const lCool = new T.PointLight(0x7dd3fc, 1.0, 22, 1.6); lCool.position.set(-4.2, 2.8, -2.5); grp.add(lCool);

      scene.add(grp);
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceUI);
  } else {
    enhanceUI();
  }

  global.ArizaLab3D = {
    drawRoom,
    decorateThreeScene,
    enhanceUI,
    sfx: SFX,
    confetti: fireConfetti,
    setMode(m) { STATE.mode = m === 'focus' ? 'focus' : 'neon'; },
    getMode() { return STATE.mode; }
  };
})(window);

