/* ============================================================================
   ARIZA FİZİK — SABİT 360° 3B NEON & AYNALI FİZİK LABORATUVARI MOTORU (v1.0)
   Gökhan Ökkaya (@arizafizik · @gokhanokkaya)
   Shared across all Arıza Fizik 3D simulations for unified Gen-Z Cyber-Neon,
   Mirrored Glass Walls, Volumetric Ceiling Neon Tubes, Solid 3D Lab Bench,
   and 1-tap viral sharing & channel growth UI.
   ============================================================================ */
(function (global) {
  'use strict';

  const STATE = {
    mode: 'neon', // 'neon' (Full 3D Mirrored Neon Lab) | 'focus' (Minimal Dark Focus)
    uiEnhanced: false
  };

  function getCamEye(CAM) {
    if (typeof CAM.ex === 'number' && typeof CAM.ez === 'number' && (CAM.ex !== 0 || CAM.ez !== 0 || CAM.ey !== 0)) {
      return { x: CAM.ex, y: CAM.ey, z: CAM.ez };
    }
    const cx = CAM.cx || 0, cy = CAM.cy || 1.2, cz = CAM.cz || 0;
    const dist = CAM.dist || 8.2;
    const cp = Math.cos(CAM.pitch || 0.28), sp = Math.sin(CAM.pitch || 0.28);
    const sy = Math.sin(CAM.yaw || 0), cyw = Math.cos(CAM.yaw || 0);
    // For kutle-merkezi / dc-ac CAM.proj: x1 = dx*cos - dz*sin, z1 = dx*sin + dz*cos, z2 = dy*sp + z1*cp + dist
    // Camera sits at -forward * dist where forward = (sin*cp, sp, cos*cp) -> eye = c - dist*(sy*cp, sp, cyw*cp)
    // Wait: z2 increases with +z1*cp and +dy*sp, so eye is along (-sy*cp, -sp, -cyw*cp)? No: z2 = +dist at origin,
    // closer to camera means SMALLER z2, i.e. moving in (-sy*cp, -sp, -cyw*cp)!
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
    // Mirror-glass wall fill
    ctx.save();
    tracePoly(ctx, q);
    const wg = ctx.createLinearGradient(q[0].x, q[0].y, q[2].x, q[2].y);
    wg.addColorStop(0, 'rgba(18, 34, 62, 0.72)');
    wg.addColorStop(0.45, 'rgba(26, 20, 58, 0.68)');
    wg.addColorStop(1, 'rgba(9, 20, 38, 0.78)');
    ctx.fillStyle = wg;
    ctx.fill();

    // Clip inside panel for realistic moving diagonal mirror sheen + reflection bands!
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
    sheen.addColorStop(0.42, 'rgba(125,211,252,0.13)');
    sheen.addColorStop(0.50, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(0.58, 'rgba(232,121,249,0.11)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(minX, minY, pw, ph);

    // Subtle reflected horizon glow inside mirror panel
    const hg = ctx.createLinearGradient(0, minY + ph * 0.55, 0, maxY);
    hg.addColorStop(0, 'rgba(56,189,248,0)');
    hg.addColorStop(0.6, 'rgba(56,189,248,0.08)');
    hg.addColorStop(1, 'rgba(232,121,249,0.14)');
    ctx.fillStyle = hg;
    ctx.fillRect(minX, minY + ph * 0.55, pw, ph * 0.45);

    // Subtle sci-fi holographic wave / oscilloscope accent on side mirror panels
    if (!isBackWall && pw > 44 && ph > 50) {
      ctx.strokeStyle = 'rgba(56,189,248,0.22)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      const midY = minY + ph * 0.58;
      for (let s = 0; s <= 18; s++) {
        const fx = minX + (s / 18) * pw;
        const fy = midY + Math.sin(s * 0.75 + t * 2.2 + panelIdx) * Math.min(12, ph * 0.08);
        if (s === 0) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Metallic titanium + neon panel bezel
    ctx.save();
    tracePoly(ctx, q);
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 1.6;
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
    ctx.globalAlpha = 0.78;

    // Frosted neon sign plaque
    const bw = 264, bh = 54;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 14);
    ctx.fillStyle = 'rgba(7, 15, 29, 0.76)';
    ctx.fill();
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Mini glowing neon atom on left side of sign
    ctx.save();
    ctx.translate(-96, 0);
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.rotate(k * Math.PI / 3 + t * 0.35);
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // ARIZA FİZİK · 3B NEON LAB glowing typography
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

    // 1. Rich Cyber-Studio Ambient Backdrop
    const bg = ctx.createRadialGradient(CW * 0.5, CH * 0.18, 20, CW * 0.5, CH * 0.48, Math.max(CW, CH) * 0.88);
    if (STATE.mode === 'focus') {
      bg.addColorStop(0, '#142642');
      bg.addColorStop(0.55, '#091523');
      bg.addColorStop(1, '#040911');
    } else {
      bg.addColorStop(0, '#1d1d4b');
      bg.addColorStop(0.36, '#10213d');
      bg.addColorStop(0.72, '#081224');
      bg.addColorStop(1, '#040812');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CW, CH);

    const rx = 7.4, rz = 5.4, yFloor = -2.15, yCeil = 4.95;
    const yaw = CAM.yaw || 0;
    const eye = getCamEye(CAM);

    // 2. FULL 3D MIRRORED NEON LABORATORY ROOM (when Neon Lab mode is active)
    if (STATE.mode === 'neon') {
      // Soft atmospheric ceiling neon wash
      const topWash = ctx.createRadialGradient(CW * 0.5, 0, 10, CW * 0.5, CH * 0.14, CW * 0.62);
      topWash.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      topWash.addColorStop(0.45, 'rgba(232, 121, 249, 0.10)');
      topWash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = topWash;
      ctx.fillRect(0, 0, CW, CH * 0.58);

      // 2a. Reflective Perspective Lab Floor (y = yFloor)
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
      // Floor neon perspective tile grid
      for (let gx = -6; gx <= 6; gx += 2) {
        drawLine3(ctx, CAM, gx, yFloor + 0.01, -rz, gx, yFloor + 0.01, rz, 'rgba(56,189,248,0.16)', 1.1, 0);
      }
      for (let gz = -4; gz <= 4; gz += 2) {
        drawLine3(ctx, CAM, -rx, yFloor + 0.01, gz, rx, yFloor + 0.01, gz, 'rgba(232,121,249,0.14)', 1.1, 0);
      }

      // Reflected neon light pool directly under the bench on the glossy floor
      const fpC = CAM.proj(0, yFloor + 0.02, 0);
      const fpR = CAM.proj(tx * 0.85, yFloor + 0.02, 0);
      if (fpC && fpR) {
        const rad = Math.max(40, Math.hypot(fpR.x - fpC.x, fpR.y - fpC.y));
        ctx.save();
        ctx.translate(fpC.x, fpC.y);
        ctx.scale(1, 0.34);
        const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, rad);
        pg.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        pg.addColorStop(0.55, 'rgba(232, 121, 249, 0.14)');
        pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 2b. 3D Mirrored Architectural Walls (only render far walls behind bench relative to camera!)
      const wallDefs = [
        // Back wall (-Z, inward normal +Z)
        { id: 'back',  vis: (eye.z > -rz + 1.2), isBack: true,
          bays: [[-rx, -rz, -2.5, -rz], [-2.5, -rz, 2.5, -rz], [2.5, -rz, rx, -rz]],
          rail: [[-rx, -rz], [rx, -rz]], col: 'rgba(56,189,248,0.44)', railCol: '#38bdf8' },
        // Front wall (+Z, inward normal -Z) — visible when rotated 180° around!
        { id: 'front', vis: (eye.z < rz - 1.2), isBack: false,
          bays: [[rx, rz, 2.5, rz], [2.5, rz, -2.5, rz], [-2.5, rz, -rx, rz]],
          rail: [[-rx, rz], [rx, rz]], col: 'rgba(56,189,248,0.34)', railCol: '#38bdf8' },
        // Left wall (-X, inward normal +X)
        { id: 'left',  vis: (eye.x > -rx + 1.2), isBack: false,
          bays: [[-rx, rz, -rx, 1.8], [-rx, 1.8, -rx, -1.8], [-rx, -1.8, -rx, -rz]],
          rail: [[-rx, -rz], [-rx, rz]], col: 'rgba(232,121,249,0.40)', railCol: '#e879f9' },
        // Right wall (+X, inward normal -X)
        { id: 'right', vis: (eye.x < rx - 1.2), isBack: false,
          bays: [[rx, -rz, rx, -1.8], [rx, -1.8, rx, 1.8], [rx, 1.8, rx, rz]],
          rail: [[rx, -rz], [rx, rz]], col: 'rgba(250,204,21,0.38)', railCol: '#facc15' }
      ];

      // Determine camera-facing depth of each wall so we ONLY draw the 2-3 walls BEHIND the table (never blocking the camera!)
      const visibleWalls = [];
      for (const w of wallDefs) {
        const midX = (w.rail[0][0] + w.rail[1][0]) * 0.5;
        const midZ = (w.rail[0][1] + w.rail[1][1]) * 0.5;
        const pm = CAM.proj(midX, 1.2, midZ);
        if (!pm || pm.z < (CAM.dist || 8.0) * 0.85) continue; // Skip any wall closer than the bench center!
        visibleWalls.push({ w, z: pm.z });
      }
      visibleWalls.sort((a, b) => b.z - a.z);

      for (const item of visibleWalls) {
        const w = item.w;
        // Mirror panels along each bay
        w.bays.forEach((b, bi) => {
          const x0 = b[0], z0 = b[1], x1 = b[2], z1 = b[3];
          // Inset mirror panel cleanly between architectural ribs
          const mx0 = x0 + (x1 - x0) * 0.06, mz0 = z0 + (z1 - z0) * 0.06;
          const mx1 = x0 + (x1 - x0) * 0.94, mz1 = z0 + (z1 - z0) * 0.94;
          drawWallPanel(
            ctx, CAM,
            [mx0, yFloor + 0.35, mz0], [mx1, yFloor + 0.35, mz1],
            [mx1, yCeil - 0.42, mz1], [mx0, yCeil - 0.42, mz0],
            yaw, w.col, w.isBack, bi, t
          );
        });
        // Baseboard & Ceiling cornice glowing neon strips!
        drawLine3(ctx, CAM, w.rail[0][0], yFloor + 0.14, w.rail[0][1], w.rail[1][0], yFloor + 0.14, w.rail[1][1], w.railCol, 2.6, 12);
        drawLine3(ctx, CAM, w.rail[0][0], yCeil - 0.15, w.rail[0][1], w.rail[1][0], yCeil - 0.15, w.rail[1][1], w.railCol, 2.4, 12);
        // Vertical glowing corner pillars
        drawLine3(ctx, CAM, w.rail[0][0], yFloor, w.rail[0][1], w.rail[0][0], yCeil, w.rail[0][1], 'rgba(148,163,184,0.38)', 2.2, 0);
        drawLine3(ctx, CAM, w.rail[1][0], yFloor, w.rail[1][1], w.rail[1][0], yCeil, w.rail[1][1], 'rgba(148,163,184,0.38)', 2.2, 0);
        if (w.isBack) {
          drawBackWallNeonSign(ctx, CAM, -rz + 0.08, 2.72, t);
        }
      }

      // 2c. Ceiling Neon Light Tubes + Soft Volumetric Spotlight Cones onto Lab Bench!
      const lamps = [
        { x0: -4.2, x1: -1.7, z: -0.6, col: '#38bdf8', rgb: '56,189,248' },
        { x0: -1.25, x1: 1.25, z: -0.6, col: '#facc15', rgb: '250,204,21' },
        { x0: 1.7, x1: 4.2, z: -0.6, col: '#e879f9', rgb: '232,121,249' }
      ];
      for (const lp of lamps) {
        const yL = 4.45;
        // Suspension rods
        drawLine3(ctx, CAM, lp.x0 + 0.25, yCeil, lp.z, lp.x0 + 0.25, yL, lp.z, 'rgba(148,163,184,0.45)', 1.4, 0);
        drawLine3(ctx, CAM, lp.x1 - 0.25, yCeil, lp.z, lp.x1 - 0.25, yL, lp.z, 'rgba(148,163,184,0.45)', 1.4, 0);
        // Volumetric light cone down to bench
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
        // Bright glowing neon tube itself!
        drawLine3(ctx, CAM, lp.x0, yL, lp.z, lp.x1, yL, lp.z, lp.col, 6.2, 20);
        drawLine3(ctx, CAM, lp.x0, yL, lp.z, lp.x1, yL, lp.z, '#ffffff', 2.2, 6);
      }

      // 2d. Ambient floating neon dust motes inside the volumetric lab light
      ctx.save();
      for (let i = 0; i < 26; i++) {
        const px = ((i * 113 + t * (9 + (i % 4) * 3)) % CW);
        const py = ((i * 67 + Math.sin(t * 0.9 + i) * 18) % (CH * 0.78));
        ctx.fillStyle = i % 3 === 0 ? 'rgba(56,189,248,0.28)' : (i % 3 === 1 ? 'rgba(250,204,21,0.24)' : 'rgba(232,121,249,0.24)');
        ctx.beginPath(); ctx.arc(px, py, 1.2 + (i % 3) * 0.65, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 2e. 4 Solid 3D Metallic Lab Table Legs (grounding the bench to the floor!)
      const lx = tx - 0.38, lz = tz - 0.32;
      const legCorners = [[-lx, -lz], [lx, -lz], [lx, lz], [-lx, lz]];
      for (const lc of legCorners) {
        // Dark floor contact shadow around each foot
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
      // Metallic cross-brace connecting legs under table
      drawLine3(ctx, CAM, -lx, -1.55, -lz, lx, -1.55, -lz, 'rgba(71,85,105,0.75)', 3.2, 0);
      drawLine3(ctx, CAM, -lx, -1.55, lz, lx, -1.55, lz, 'rgba(71,85,105,0.75)', 3.2, 0);
    }

    // 3. SOLID 3D LAB BENCH TABLETOP (y = 0 top, thick beveled apron y = -0.28, glowing neon rim!)
    const th = 0.28;
    const topPts = projQuad(CAM, [[-tx, 0, -tz], [tx, 0, -tz], [tx, 0, tz], [-tx, 0, tz]]);
    const botPts = projQuad(CAM, [[-tx, -th, -tz], [tx, -th, -tz], [tx, -th, tz], [-tx, -th, tz]]);

    if (topPts && botPts && STATE.mode === 'neon') {
      // Draw 3D side apron faces (depth-sorted back to front!)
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
      // Glowing under-rim neon LED strip!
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

      // Clip to tabletop for glossy mirror reflection + center spotlight pool + precision grid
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

        // Moving diagonal glass-bench reflection sheen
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

      // Precision laser-etched calibration grid on bench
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
      // Glowing center crosshair axis on tabletop
      if (STATE.mode === 'neon') {
        drawLine3(ctx, CAM, -tx, 0.004, 0, tx, 0.004, 0, 'rgba(250,204,21,0.32)', 1.6, 0);
        drawLine3(ctx, CAM, 0, 0.004, -tz, 0, 0.004, tz, 'rgba(56,189,248,0.34)', 1.6, 0);
      }
      ctx.restore();

      // Bright glowing Neon LED top border frame!
      ctx.save();
      if (STATE.mode === 'neon') {
        ctx.shadowColor = accent;
        ctx.shadowBlur = 16;
      }
      tracePoly(ctx, topPts);
      ctx.strokeStyle = STATE.mode === 'neon' ? '#5be0ff' : 'rgba(56,189,248,0.42)';
      ctx.lineWidth = STATE.mode === 'neon' ? 2.6 : 1.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  function enhanceUI() {
    if (STATE.uiEnhanced) return;
    STATE.uiEnhanced = true;

    // 1. Inject Gen-Z Liquid Glass + Cyber Neon polish CSS
    const st = document.createElement('style');
    st.id = 'arizaLabNeonCSS';
    st.textContent = `
      .stage-box, .stage-card {
        border: 2px solid rgba(91, 224, 255, 0.50) !important;
        box-shadow: 0 0 32px rgba(56, 189, 248, 0.22), 0 18px 46px rgba(0, 0, 0, 0.65), inset 0 0 24px rgba(139, 92, 246, 0.10) !important;
      }
      .cam-bar, .cam-group {
        flex-wrap: nowrap !important;
        white-space: nowrap !important;
      }
      .cam-btn {
        padding: 4px 7px !important;
        font-size: .72rem !important;
        white-space: nowrap !important;
      }
      .panel {
        background: linear-gradient(165deg, rgba(16, 28, 50, 0.90), rgba(10, 18, 34, 0.94)) !important;
        backdrop-filter: blur(12px);
        border: 1.5px solid rgba(91, 224, 255, 0.26) !important;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45) !important;
      }
      .tab, .pre-btn, .act-btn, .dir-btn {
        transition: transform .13s cubic-bezier(.22,1,.36,1), box-shadow .16s, border-color .16s !important;
      }
      .tab:active, .pre-btn:active, .act-btn:active, .dir-btn:active {
        transform: scale(0.96) !important;
      }
      .tab.on {
        box-shadow: 0 0 18px rgba(139, 92, 246, 0.48), inset 0 0 12px rgba(91, 224, 255, 0.22) !important;
      }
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

    // 2. Inject 1-click "💡 Neon" toggle into camera bar (only on pages using ArizaLab3D.drawRoom)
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
      };
      if (fsBtn && fsBtn.parentElement === camBar) camBar.insertBefore(btn, fsBtn);
      else camBar.appendChild(btn);
    }

    // 3. Inject sleek Z-Gen Viral Share & Channel Growth bar on EVERY Arıza Fizik simulation!
    const stageHost = document.querySelector('.stage-col')
      || (document.getElementById('stageCard') && document.getElementById('stageCard').parentElement)
      || document.querySelector('.wrap')
      || document.body;
    if (stageHost && !document.getElementById('azViralBar')) {
      const pageTitle = document.title.replace(/\s*\|.*$/, '').trim() || 'Arıza Fizik 3B Simülasyon';
      const liveUrl = location.protocol.startsWith('http')
        ? location.href.split('#')[0]
        : 'https://5nttrwjzdb-cpu.github.io/Simulasyon/';
      const waText = encodeURIComponent(`🔥 Şu 360° 3B fizik simülasyonunu dene (${pageTitle}) — telefonundan ücretsiz çalışıyor! 👉 ${liveUrl}`);
      const bar = document.createElement('div');
      bar.id = 'azViralBar';
      bar.className = 'az-viral-bar';
      if (stageHost === document.body || stageHost.classList.contains('wrap')) {
        bar.style.maxWidth = '1280px';
        bar.style.margin = '12px auto 16px';
      }
      bar.innerHTML = `
        <div class="az-vb-lbl">⚡ ARIZA FİZİK 3B LAB • Beğendiysen arkadaşına gönder!</div>
        <div class="az-vb-btns">
          <a class="az-vbtn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${waText}">💬 WhatsApp'ta Paylaş</a>
          <button class="az-vbtn cp" type="button" id="azCopyLink">🔗 Linki Kopyala</button>
          <a class="az-vbtn yt" target="_blank" rel="noopener" href="https://www.youtube.com/@arizafizik">▶ @arizafizik</a>
          <a class="az-vbtn ig" target="_blank" rel="noopener" href="https://www.instagram.com/gokhanokkaya">📷 @gokhanokkaya</a>
        </div>
      `;
      stageHost.appendChild(bar);
      const cpBtn = document.getElementById('azCopyLink');
      if (cpBtn) {
        cpBtn.onclick = () => {
          navigator.clipboard?.writeText(liveUrl).catch(() => {});
          const old = cpBtn.textContent;
          cpBtn.textContent = '✅ Kopyalandı!';
          setTimeout(() => { cpBtn.textContent = old; }, 1800);
        };
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceUI);
  } else {
    enhanceUI();
  }

  global.ArizaLab3D = {
    drawRoom,
    enhanceUI,
    setMode(m) { STATE.mode = m === 'focus' ? 'focus' : 'neon'; },
    getMode() { return STATE.mode; }
  };
})(window);
