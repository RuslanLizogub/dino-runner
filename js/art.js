// Rich illustrated vector/cel-shaded artwork, 3 playable heroes & parallax biomes for Dino Runner v3.0
window.DinoArt = (() => {
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  function lerpColor(c1, c2, t) {
    const a = hexToRgb(c1);
    const b = hexToRgb(c2);
    const r = Math.round(lerp(a[0], b[0], t));
    const g = Math.round(lerp(a[1], b[1], t));
    const bl = Math.round(lerp(a[2], b[2], t));
    return `rgb(${r}, ${g}, ${bl})`;
  }

  const BIOMES = [
    {
      name: 'День',
      icon: '☀️',
      skyTop: '#38bdf8',
      skyMid: '#93c5fd',
      skyBottom: '#fef3c7',
      sunColor: '#fde047',
      sunGlow: '#fef08a',
      farHill: '#c4b5fd',
      midMesa: '#d98a6c',
      midMesaShadow: '#b86b52',
      nearDune: '#eab366',
      groundTop: '#d97736',
      groundFill: '#e8b36a',
      groundDeep: '#cf9149',
      pebble: '#b57332',
      cloudTop: '#ffffff',
      cloudShade: '#dbeafe',
      starAlpha: 0,
      moonAlpha: 0,
      sunAlpha: 1,
      sunY: 78,
    },
    {
      name: 'Захід',
      icon: '🌅',
      skyTop: '#3b1d5e',
      skyMid: '#db5461',
      skyBottom: '#fbbf24',
      sunColor: '#fb923c',
      sunGlow: '#fde68a',
      farHill: '#6b3569',
      midMesa: '#9d4352',
      midMesaShadow: '#742d40',
      nearDune: '#c76d44',
      groundTop: '#9c452d',
      groundFill: '#c77a48',
      groundDeep: '#a65c34',
      pebble: '#7d3f23',
      cloudTop: '#fed7aa',
      cloudShade: '#f472b6',
      starAlpha: 0.35,
      moonAlpha: 0.15,
      sunAlpha: 0.95,
      sunY: 185,
    },
    {
      name: 'Ніч',
      icon: '🌙',
      skyTop: '#090d24',
      skyMid: '#172554',
      skyBottom: '#312e81',
      sunColor: '#fde047',
      sunGlow: '#fef08a',
      farHill: '#1e2952',
      midMesa: '#27305e',
      midMesaShadow: '#1a2145',
      nearDune: '#343b69',
      groundTop: '#4c5285',
      groundFill: '#2c3157',
      groundDeep: '#1f2342',
      pebble: '#4a5080',
      cloudTop: '#475580',
      cloudShade: '#2c3659',
      starAlpha: 1,
      moonAlpha: 1,
      sunAlpha: 0,
      sunY: 260,
    },
  ];

  function getBlendedTheme(phaseFloat) {
    const n = BIOMES.length;
    const wrapped = ((phaseFloat % n) + n) % n;
    const idxA = Math.floor(wrapped);
    const idxB = (idxA + 1) % n;
    const rawT = wrapped - idxA;
    const t = rawT < 0.72 ? 0 : (rawT - 0.72) / 0.28;
    const smoothT = t * t * (3 - 2 * t);

    const a = BIOMES[idxA];
    const b = BIOMES[idxB];

    return {
      name: smoothT < 0.5 ? a.name : b.name,
      icon: smoothT < 0.5 ? a.icon : b.icon,
      isNight: (idxA === 2 && smoothT < 0.5) || (idxB === 2 && smoothT >= 0.5),
      skyTop: lerpColor(a.skyTop, b.skyTop, smoothT),
      skyMid: lerpColor(a.skyMid, b.skyMid, smoothT),
      skyBottom: lerpColor(a.skyBottom, b.skyBottom, smoothT),
      sunColor: lerpColor(a.sunColor, b.sunColor, smoothT),
      sunGlow: lerpColor(a.sunGlow, b.sunGlow, smoothT),
      farHill: lerpColor(a.farHill, b.farHill, smoothT),
      midMesa: lerpColor(a.midMesa, b.midMesa, smoothT),
      midMesaShadow: lerpColor(a.midMesaShadow, b.midMesaShadow, smoothT),
      nearDune: lerpColor(a.nearDune, b.nearDune, smoothT),
      groundTop: lerpColor(a.groundTop, b.groundTop, smoothT),
      groundFill: lerpColor(a.groundFill, b.groundFill, smoothT),
      groundDeep: lerpColor(a.groundDeep, b.groundDeep, smoothT),
      pebble: lerpColor(a.pebble, b.pebble, smoothT),
      cloudTop: lerpColor(a.cloudTop, b.cloudTop, smoothT),
      cloudShade: lerpColor(a.cloudShade, b.cloudShade, smoothT),
      starAlpha: lerp(a.starAlpha, b.starAlpha, smoothT),
      moonAlpha: lerp(a.moonAlpha, b.moonAlpha, smoothT),
      sunAlpha: lerp(a.sunAlpha, b.sunAlpha, smoothT),
      sunY: lerp(a.sunY, b.sunY, smoothT),
    };
  }

  function drawSkyAndBackdrop(ctx, width, height, groundY, theme, scenery, windIntensity = 0) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(0.58, theme.skyMid);
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, groundY + 4);

    if (theme.starAlpha > 0.02) {
      for (const s of scenery.stars) {
        const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.fillStyle = `rgba(255, 255, 240, ${(theme.starAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.7 && twinkle > 0.8) {
          ctx.fillRect(s.x - 4, s.y - 0.5, 8, 1);
          ctx.fillRect(s.x - 0.5, s.y - 4, 1, 8);
        }
      }
    }

    if (theme.starAlpha > 0.5 && scenery.shootingStar) {
      const st = scenery.shootingStar;
      const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.len, st.y - st.len * 0.35);
      grad.addColorStop(0, `rgba(255, 255, 255, ${st.alpha})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.len, st.y - st.len * 0.35);
      ctx.stroke();
    }

    if (theme.sunAlpha > 0.02) {
      const sunX = width - 355;
      const sunY = theme.sunY;
      ctx.save();
      ctx.globalAlpha = theme.sunAlpha;

      const halo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 95);
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
      halo.addColorStop(0.5, 'rgba(253, 224, 71, 0.18)');
      halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 95, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.sunColor;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(sunX - 8, sunY - 8, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (theme.moonAlpha > 0.02) {
      const moonX = width - 345;
      const moonY = 74;
      ctx.save();
      ctx.globalAlpha = theme.moonAlpha;

      const glow = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 74);
      glow.addColorStop(0, 'rgba(224, 231, 255, 0.38)');
      glow.addColorStop(1, 'rgba(224, 231, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 74, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.skyTop;
      ctx.beginPath();
      ctx.arc(moonX + 10, moonY - 5, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const c of scenery.clouds) {
      drawCloud(ctx, c.x, c.y, c.scale, theme.cloudTop, theme.cloudShade);
    }

    drawFarMountains(ctx, width, groundY, scenery.farOffset, theme.farHill);
    drawMidMesas(ctx, width, groundY, scenery.midOffset, theme.midMesa, theme.midMesaShadow);
    drawNearDunes(ctx, width, groundY, scenery.nearOffset, theme.nearDune);

    // Subtle golden atmospheric sand haze on high difficulty tiers (Level 3+)
    if (windIntensity > 0.2) {
      const hazeAlpha = Math.min(0.18, (windIntensity - 0.15) * 0.2);
      const haze = ctx.createLinearGradient(0, groundY - 120, 0, groundY);
      haze.addColorStop(0, 'rgba(251, 191, 36, 0)');
      haze.addColorStop(1, `rgba(251, 191, 36, ${hazeAlpha.toFixed(3)})`);
      ctx.fillStyle = haze;
      ctx.fillRect(0, groundY - 120, width, 120);
    }

    const groundGrad = ctx.createLinearGradient(0, groundY, 0, height);
    groundGrad.addColorStop(0, theme.groundFill);
    groundGrad.addColorStop(1, theme.groundDeep);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, width, height - groundY);

    ctx.fillStyle = theme.groundTop;
    ctx.fillRect(0, groundY, width, 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(0, groundY + 6, width, 2);

    for (const p of scenery.pebbles) {
      if (p.kind === 'tuft') {
        ctx.strokeStyle = theme.isNight ? '#3f7d58' : '#65a30d';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, groundY + 1);
        ctx.lineTo(p.x - 4, groundY - 6);
        ctx.moveTo(p.x, groundY + 1);
        ctx.lineTo(p.x + 1, groundY - 8);
        ctx.moveTo(p.x, groundY + 1);
        ctx.lineTo(p.x + 5, groundY - 5);
        ctx.stroke();
      } else {
        ctx.fillStyle = theme.pebble;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 2);
        ctx.fill();
      }
    }
  }

  function drawCloud(ctx, x, y, scale, topColor, shadeColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = shadeColor;
    ctx.beginPath();
    ctx.roundRect(-34, 4, 72, 16, 8);
    ctx.fill();

    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.arc(-18, 6, 13, 0, Math.PI * 2);
    ctx.arc(-2, -2, 18, 0, Math.PI * 2);
    ctx.arc(17, 4, 14, 0, Math.PI * 2);
    ctx.roundRect(-32, 3, 66, 14, 7);
    ctx.fill();

    ctx.restore();
  }

  function drawFarMountains(ctx, width, groundY, offset, color) {
    const segW = 260;
    const startIdx = Math.floor(offset / segW);
    const shift = -(offset % segW);

    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(0, groundY);

    for (let i = -1; i <= Math.ceil(width / segW) + 2; i++) {
      const idx = startIdx + i;
      const x = shift + i * segW;
      const peakH = 72 + ((Math.abs(idx * 53) % 5) * 14);
      const peakX = x + segW * 0.5;
      ctx.quadraticCurveTo(x + segW * 0.2, groundY - peakH * 0.35, peakX, groundY - peakH);
      ctx.quadraticCurveTo(x + segW * 0.8, groundY - peakH * 0.35, x + segW, groundY - 18);
    }

    ctx.lineTo(width + segW, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMidMesas(ctx, width, groundY, offset, color, shadowColor) {
    const segW = 340;
    const startIdx = Math.floor(offset / segW);
    const shift = -(offset % segW);

    for (let i = -1; i <= Math.ceil(width / segW) + 2; i++) {
      const idx = startIdx + i;
      const x = shift + i * segW;
      const mesaW = 120 + (Math.abs(idx * 37) % 70);
      const mesaH = 48 + (Math.abs(idx * 29) % 42);
      const topW = mesaW * 0.58;
      const topX = x + (mesaW - topW) * 0.5;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.lineTo(topX - 10, groundY - mesaH + 8);
      ctx.quadraticCurveTo(topX - 6, groundY - mesaH, topX + 4, groundY - mesaH);
      ctx.lineTo(topX + topW - 4, groundY - mesaH);
      ctx.quadraticCurveTo(topX + topW + 6, groundY - mesaH, topX + topW + 10, groundY - mesaH + 8);
      ctx.lineTo(x + mesaW, groundY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = shadowColor;
      ctx.beginPath();
      ctx.moveTo(topX + topW * 0.65, groundY - mesaH);
      ctx.lineTo(topX + topW - 4, groundY - mesaH);
      ctx.quadraticCurveTo(topX + topW + 6, groundY - mesaH, topX + topW + 10, groundY - mesaH + 8);
      ctx.lineTo(x + mesaW, groundY);
      ctx.lineTo(topX + topW * 0.72, groundY);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawNearDunes(ctx, width, groundY, offset, color) {
    const segW = 240;
    const shift = -(offset % segW);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let i = -1; i <= Math.ceil(width / segW) + 2; i++) {
      const x = shift + i * segW;
      ctx.quadraticCurveTo(x + segW * 0.5, groundY - 34, x + segW, groundY);
    }
    ctx.lineTo(width + segW, groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawGroundShadow(ctx, cx, groundY, radiusX, altitude = 0) {
    const factor = Math.max(0.28, 1 - altitude / 240);
    ctx.save();
    ctx.fillStyle = `rgba(35, 22, 12, ${(0.24 * factor).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 3, radiusX * factor, 5.5 * factor, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDizzyStars(ctx, cx, cy, time) {
    for (let i = 0; i < 3; i++) {
      const a = time * 4.2 + (i * Math.PI * 2) / 3;
      const sx = cx + Math.cos(a) * 18;
      const sy = cy + Math.sin(a) * 5;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Unified character dispatcher (keeps exact same hitbox & ground alignment for all 3 heroes)
  function drawCharacter(ctx, dino, groundY, mode, time, characterId = 'dino') {
    const isDucking = dino.ducking && dino.onGround && mode !== 'gameover';
    const altitude = Math.max(0, groundY - (dino.y + dino.standH));

    const shadowX = isDucking ? dino.x + 42 : dino.x + 31;
    const shadowR = isDucking ? 36 : 24;
    drawGroundShadow(ctx, shadowX, groundY, shadowR, altitude);

    ctx.save();
    if (isDucking) {
      ctx.translate(dino.x + 38, groundY);
      ctx.scale(dino.scaleX, dino.scaleY);
      if (characterId === 'lara') {
        drawLaraDuckPose(ctx, dino.runCycle, time);
      } else if (characterId === 'geralt') {
        drawGeraltDuckPose(ctx, dino.runCycle, time);
      } else {
        drawDinoDuckPose(ctx, dino.runCycle);
      }
    } else {
      ctx.translate(dino.x + 30, dino.y + dino.standH);
      ctx.scale(dino.scaleX, dino.scaleY);
      if (characterId === 'lara') {
        drawLaraStandPose(ctx, dino, mode, time);
      } else if (characterId === 'geralt') {
        drawGeraltStandPose(ctx, dino, mode, time);
      } else {
        drawDinoStandPose(ctx, dino, mode, time);
      }
    }
    ctx.restore();
  }

  // ==================== HERO 1: REX (DINO) ====================

  function drawDinoStandPose(ctx, dino, mode, time) {
    const running = mode === 'playing' && dino.onGround;
    const airborne = !dino.onGround;
    const phase = dino.runCycle;
    const bob = running ? Math.abs(Math.sin(phase)) * -3.5 : Math.sin(time * 3) * 1.2;
    const tailWag = Math.sin(running ? phase * 2 : time * 4) * 3;

    const bodyMain = '#10b981';
    const bodyDark = '#047857';
    const bodyLight = '#34d399';
    const belly = '#fef3c7';
    const spike = '#0f766e';

    const backLegAngle = airborne ? -0.35 : running ? Math.sin(phase + Math.PI) * 0.52 : 0;
    drawDinoLeg(ctx, 4, -18 + bob * 0.4, backLegAngle, bodyDark, '#065f46');

    ctx.save();
    ctx.translate(0, bob);

    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.quadraticCurveTo(-34, -26 + tailWag * 0.5, -44, -36 + tailWag);
    ctx.quadraticCurveTo(-30, -14 + tailWag * 0.4, -10, -13);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = spike;
    ctx.beginPath();
    ctx.moveTo(-31, -29 + tailWag * 0.6);
    ctx.lineTo(-27, -36 + tailWag * 0.6);
    ctx.lineTo(-23, -27 + tailWag * 0.4);
    ctx.moveTo(-21, -26 + tailWag * 0.3);
    ctx.lineTo(-17, -34 + tailWag * 0.3);
    ctx.lineTo(-13, -25);
    ctx.fill();

    const torsoGrad = ctx.createLinearGradient(-16, -44, 16, -12);
    torsoGrad.addColorStop(0, bodyLight);
    torsoGrad.addColorStop(0.55, bodyMain);
    torsoGrad.addColorStop(1, bodyDark);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.ellipse(-2, -26, 18, 15, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(5, -22, 10, 11, -0.2, -0.9, Math.PI * 0.85);
    ctx.fill();

    ctx.save();
    const headTilt = airborne ? -0.1 : running ? Math.sin(phase * 2) * 0.04 : 0;
    ctx.translate(8, -42);
    ctx.rotate(headTilt);

    ctx.fillStyle = spike;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-12 - i * 2, -6 + i * 7);
      ctx.lineTo(-19 - i * 2, -9 + i * 7);
      ctx.lineTo(-11 - i * 2, -1 + i * 7);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = bodyMain;
    ctx.beginPath();
    ctx.roundRect(-10, -8, 16, 16, 6);
    ctx.fill();

    const headGrad = ctx.createLinearGradient(-8, -24, 24, 2);
    headGrad.addColorStop(0, bodyLight);
    headGrad.addColorStop(0.5, bodyMain);
    headGrad.addColorStop(1, bodyDark);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.roundRect(-11, -24, 34, 21, [10, 11, 6, 8]);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(4, -19, 10, 3.2, -0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.roundRect(-4, -5, 24, 7, [2, 4, 6, 4]);
    ctx.fill();

    if (dino.attackAnimTimer > 0) {
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.roundRect(6, -8, 17, 10, 4);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(21, -3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(22, -3, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(4, -5);
      ctx.lineTo(22, -5);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(14, -5);
      ctx.lineTo(16.5, -1.5);
      ctx.lineTo(19, -5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.ellipse(17.5, -16, 1.8, 1.3, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
    ctx.beginPath();
    ctx.ellipse(9, -8.5, 4, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (mode === 'gameover') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4, -14.5, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1.5, -17);
      ctx.lineTo(6.5, -12);
      ctx.moveTo(6.5, -17);
      ctx.lineTo(1.5, -12);
      ctx.stroke();
    } else if (dino.isBlinking && mode === 'idle') {
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -14.5);
      ctx.lineTo(8, -14.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4.5, -14.5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(6, -14.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6.8, -15.8, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    ctx.strokeStyle = bodyDark;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const armBounce = running ? Math.sin(phase) * 2 : 0;
    ctx.beginPath();
    ctx.moveTo(10, -29);
    ctx.lineTo(19, -26 + armBounce);
    ctx.lineTo(20, -22 + armBounce);
    ctx.stroke();

    ctx.restore();

    const frontLegAngle = airborne ? 0.35 : running ? Math.sin(phase) * 0.55 : 0;
    drawDinoLeg(ctx, -6, -18 + bob * 0.4, frontLegAngle, bodyMain, bodyDark);

    if (mode === 'gameover') {
      drawDizzyStars(ctx, 12, -72, time);
    }
  }

  function drawDinoDuckPose(ctx, phase) {
    const bob = Math.abs(Math.sin(phase)) * -2.5;
    const bodyMain = '#10b981';
    const bodyDark = '#047857';
    const bodyLight = '#34d399';
    const belly = '#fef3c7';
    const spike = '#0f766e';

    drawDinoLeg(ctx, 4, -15, Math.sin(phase + Math.PI) * 0.55, bodyDark, '#065f46');

    ctx.save();
    ctx.translate(0, bob);

    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.moveTo(-14, -25);
    ctx.quadraticCurveTo(-36, -26, -48, -22);
    ctx.quadraticCurveTo(-34, -14, -12, -14);
    ctx.closePath();
    ctx.fill();

    const torsoGrad = ctx.createLinearGradient(-18, -32, 22, -10);
    torsoGrad.addColorStop(0, bodyLight);
    torsoGrad.addColorStop(0.55, bodyMain);
    torsoGrad.addColorStop(1, bodyDark);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.ellipse(2, -22, 24, 12, 0.04, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = spike;
    for (let i = 0; i < 4; i++) {
      const sx = -20 + i * 11;
      ctx.beginPath();
      ctx.moveTo(sx, -31);
      ctx.lineTo(sx + 4, -37);
      ctx.lineTo(sx + 8, -31);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(5, -14, 15, 5, 0, 0, Math.PI);
    ctx.fill();

    const headGrad = ctx.createLinearGradient(16, -34, 48, -12);
    headGrad.addColorStop(0, bodyLight);
    headGrad.addColorStop(0.5, bodyMain);
    headGrad.addColorStop(1, bodyDark);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.roundRect(18, -34, 33, 20, [9, 11, 6, 7]);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(33, -29.5, 9, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(32, -18);
    ctx.lineTo(50, -18);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(41, -18);
    ctx.lineTo(43.5, -14.5);
    ctx.lineTo(46, -18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(32, -24.5, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(33.6, -24.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(34.3, -25.6, 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(27, -29);
    ctx.lineTo(36, -27);
    ctx.stroke();

    ctx.strokeStyle = bodyDark;
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, -15);
    ctx.lineTo(23, -12);
    ctx.stroke();

    ctx.restore();

    drawDinoLeg(ctx, -8, -15, Math.sin(phase) * 0.55, bodyMain, bodyDark);
  }

  function drawDinoLeg(ctx, x, y, angle, mainColor, darkColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 14, 4);
    ctx.fill();
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.roundRect(-4, 12, 14, 6, [3, 5, 3, 2]);
    ctx.fill();
    ctx.restore();
  }

  // ==================== HERO 2: LARA (ADVENTURER HEROINE) ====================

  function drawHumanLeg(ctx, x, y, angle, skinOrPants, bootColor, bootTrim, isShorts = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Thigh / upper leg
    ctx.fillStyle = skinOrPants;
    ctx.beginPath();
    ctx.roundRect(-4.5, 0, 9, 14, 4);
    ctx.fill();

    // Boot shaft
    ctx.fillStyle = bootColor;
    ctx.beginPath();
    ctx.roundRect(-4.5, 11, 9.5, 11, 3);
    ctx.fill();

    // Boot top cuff
    ctx.fillStyle = bootTrim;
    ctx.fillRect(-4.5, 11, 9.5, 2.5);

    // Boot foot
    ctx.fillStyle = bootColor;
    ctx.beginPath();
    ctx.roundRect(-4, 19, 14, 5.5, [2, 4, 3, 2]);
    ctx.fill();

    if (isShorts) {
      // Holster strap on thigh
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-4.6, 4.5, 9.2, 2.4);
    }

    ctx.restore();
  }

  function drawHumanArm(ctx, x, y, angle, sleeveColor, skinColor, gloveColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = sleeveColor;
    ctx.beginPath();
    ctx.roundRect(-3.5, 0, 7, 10, 3);
    ctx.fill();

    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.roundRect(-3, 8, 6, 10, 3);
    ctx.fill();

    ctx.fillStyle = gloveColor;
    ctx.beginPath();
    ctx.arc(0, 18.5, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawLaraStandPose(ctx, dino, mode, time) {
    const running = mode === 'playing' && dino.onGround;
    const airborne = !dino.onGround;
    const phase = dino.runCycle;
    const bob = running ? Math.abs(Math.sin(phase)) * -3.5 : Math.sin(time * 3) * 1.1;
    const hairFlow = Math.sin(running ? phase * 2 : time * 3.5) * 4;

    const skin = '#f8cfa9';
    const skinShade = '#e3b085';
    const hairDark = '#4a2511';
    const hairMid = '#7c3f1d';
    const hairLight = '#a85d32';
    const topMain = '#06b6d4';
    const topDark = '#0e7490';
    const shorts = '#785a3a';
    const boot = '#451a03';

    const backLeg = airborne ? -0.42 : running ? Math.sin(phase + Math.PI) * 0.65 : -0.06;
    const frontLeg = airborne ? 0.52 : running ? Math.sin(phase) * 0.65 : 0.08;
    const backArm = airborne ? -0.85 : running ? Math.sin(phase) * 0.65 : 0.1;
    const frontArm = airborne ? 0.65 : running ? Math.sin(phase + Math.PI) * 0.65 : -0.15;

    // Back arm & back leg
    drawHumanArm(ctx, 2, -42 + bob, backArm, topDark, skinShade, '#3f2e21');
    drawHumanLeg(ctx, 3, -24 + bob * 0.4, backLeg, skinShade, '#2e1102', '#78350f', false);

    ctx.save();
    ctx.translate(0, bob);

    // Compact expedition quiver/backpack on back
    ctx.fillStyle = '#5c3a21';
    ctx.beginPath();
    ctx.roundRect(-14, -44, 10, 16, 4);
    ctx.fill();
    // Fletched arrow tips peeking from quiver
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-12, -44);
    ctx.lineTo(-17, -53);
    ctx.moveTo(-9, -44);
    ctx.lineTo(-13, -54);
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(-17, -53, 2, 0, Math.PI * 2);
    ctx.arc(-13, -54, 2, 0, Math.PI * 2);
    ctx.fill();

    // Flowing chestnut braided ponytail streaming behind!
    ctx.save();
    ctx.translate(-7, -54);
    ctx.fillStyle = hairDark;
    for (let i = 0; i < 4; i++) {
      const px = -5 - i * 6.5;
      const py = 2 + i * 2.4 + Math.sin((running ? phase : time * 2) - i * 0.7) * (2 + i * 0.8);
      ctx.beginPath();
      ctx.ellipse(px, py, 5.2 - i * 0.6, 3.6 - i * 0.4, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Ponytail hair tie (gold)
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(-3, 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Torso (fitted teal tank top)
    const torsoGrad = ctx.createLinearGradient(-8, -46, 10, -25);
    torsoGrad.addColorStop(0, '#22d3ee');
    torsoGrad.addColorStop(0.55, topMain);
    torsoGrad.addColorStop(1, topDark);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.roundRect(-8, -45, 17, 19, [6, 6, 4, 4]);
    ctx.fill();

    // Explorer shorts + leather belt with gold buckle
    ctx.fillStyle = shorts;
    ctx.beginPath();
    ctx.roundRect(-9, -28, 19, 9, [2, 2, 4, 4]);
    ctx.fill();
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-9, -29, 19, 3.5);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(3, -29.5, 4.5, 4.5);

    // Neck
    ctx.fillStyle = skinShade;
    ctx.fillRect(-2, -49, 6, 6);

    // Head
    ctx.save();
    ctx.translate(2, -56);
    ctx.rotate(running ? 0.08 : 0);

    // Face oval
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(1, 0, 10.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheek & subtle confident smile
    ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
    ctx.beginPath();
    ctx.ellipse(6.5, 3, 3, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9f4f4f';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(6.5, 4.5, 2.8, 0.15, Math.PI * 0.72);
    ctx.stroke();

    // Expressive eye
    if (mode === 'gameover') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(3, -3.5);
      ctx.lineTo(8, 1);
      ctx.moveTo(8, -3.5);
      ctx.lineTo(3, 1);
      ctx.stroke();
    } else if (dino.isBlinking && mode === 'idle') {
      ctx.strokeStyle = hairDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2.5, -1);
      ctx.lineTo(8.5, -1);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(5.5, -1, 3.4, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(6.3, -1, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(6.6, -1, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(7.1, -1.9, 0.7, 0, Math.PI * 2);
      ctx.fill();
      // Eyelash & brow
      ctx.strokeStyle = hairDark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2.5, -4.8);
      ctx.lineTo(8.5, -5.2);
      ctx.stroke();
    }

    // Styled chestnut hair cap + swept bangs
    const hairGrad = ctx.createLinearGradient(-10, -12, 10, 4);
    hairGrad.addColorStop(0, hairLight);
    hairGrad.addColorStop(0.6, hairMid);
    hairGrad.addColorStop(1, hairDark);
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.arc(0, -2, 11.2, Math.PI * 0.85, Math.PI * 2.02);
    ctx.quadraticCurveTo(6, -10, -3, -3);
    ctx.quadraticCurveTo(-8, 2, -10, 4);
    ctx.closePath();
    ctx.fill();

    // Swept side bangs framing face
    ctx.fillStyle = hairMid;
    ctx.beginPath();
    ctx.moveTo(2, -11);
    ctx.quadraticCurveTo(11, -9, 10, -3 + hairFlow * 0.12);
    ctx.quadraticCurveTo(6, -6, 1, -7);
    ctx.closePath();
    ctx.fill();

    ctx.restore(); // end head
    ctx.restore(); // end bob

    // Front leg & front arm (aims compact crossbow when firing!)
    drawHumanLeg(ctx, -4, -24 + bob * 0.4, frontLeg, skin, boot, '#92400e', true);
    if (dino.attackAnimTimer > 0) {
      drawHumanArm(ctx, 2, -41 + bob, -1.45, topMain, skin, '#5c3a21');
      ctx.save();
      ctx.translate(22, -41 + bob);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-3, -2, 14, 4);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(7, 0, 7, -Math.PI * 0.48, Math.PI * 0.48);
      ctx.stroke();
      ctx.restore();
    } else {
      drawHumanArm(ctx, -3, -41 + bob, frontArm, topMain, skin, '#5c3a21');
    }

    if (mode === 'gameover') {
      drawDizzyStars(ctx, 4, -74, time);
    }
  }

  function drawLaraDuckPose(ctx, phase, time) {
    // Sleek athletic desert slide!
    const skin = '#f8cfa9';
    const hairDark = '#4a2511';
    const hairMid = '#7c3f1d';
    const topMain = '#06b6d4';
    const topDark = '#0e7490';
    const boot = '#451a03';

    ctx.save();
    ctx.translate(0, Math.sin(phase) * 1.2);

    // Extended forward sliding leg + boot
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(10, -11, 24, 8, 4);
    ctx.fill();
    ctx.fillStyle = boot;
    ctx.beginPath();
    ctx.roundRect(28, -13, 18, 10, [3, 5, 4, 2]);
    ctx.fill();

    // Tucked back knee
    ctx.fillStyle = '#785a3a';
    ctx.beginPath();
    ctx.roundRect(-10, -14, 22, 11, 5);
    ctx.fill();
    ctx.fillStyle = boot;
    ctx.beginPath();
    ctx.roundRect(-24, -10, 15, 8, 3);
    ctx.fill();

    // Leaning torso
    ctx.fillStyle = topMain;
    ctx.save();
    ctx.translate(-8, -19);
    ctx.rotate(-0.45);
    ctx.beginPath();
    ctx.roundRect(-8, -10, 18, 16, 6);
    ctx.fill();
    ctx.restore();

    // Flowing ponytail streaming straight back
    ctx.fillStyle = hairDark;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(-26 - i * 6, -24 + Math.sin(time * 12 + i) * 2, 5 - i * 0.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head low and focused
    ctx.save();
    ctx.translate(-14, -27);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hairMid;
    ctx.beginPath();
    ctx.arc(-1, -1.5, 10, Math.PI * 0.85, Math.PI * 2.02);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(4.5, -1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(4.9, -1, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Stabilizing hand near ground
    ctx.fillStyle = topDark;
    ctx.beginPath();
    ctx.roundRect(-2, -20, 16, 6, 3);
    ctx.fill();

    ctx.restore();
  }

  // ==================== HERO 3: GERALT OF RIVIA (THE WITCHER 3) ====================

  function drawWitcherSwords(ctx, x, y, tilt = 0, silverThrown = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);

    // Steel sword (always on back)
    ctx.save();
    ctx.rotate(-0.56);
    ctx.translate(-3, -1);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3, -6, 5.5, 34);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-6, -9, 11.5, 3);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-1.5, -20, 3, 11);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -21, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Silver sword (disappears from back while spinning in flight!)
    if (!silverThrown) {
      ctx.save();
      ctx.rotate(-0.22);
      ctx.translate(4, -3);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-2.5, -5, 5, 34);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-6, -11);
      ctx.lineTo(0, -7);
      ctx.lineTo(6, -11);
      ctx.stroke();
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-1.5, -20, 3, 11);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, -21.5, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawGeraltStandPose(ctx, dino, mode, time) {
    const running = mode === 'playing' && dino.onGround;
    const airborne = !dino.onGround;
    const phase = dino.runCycle;
    const bob = running ? Math.abs(Math.sin(phase)) * -3.2 : Math.sin(time * 2.8) * 1.1;

    const skin = '#e7d5c3';
    const hairWhite = '#f1f5f9';
    const hairSilver = '#cbd5e1';
    const armorDark = '#1e293b';
    const armorMid = '#334155';
    const armorSteel = '#64748b';
    const crimson = '#991b1b';

    const backLeg = airborne ? -0.38 : running ? Math.sin(phase + Math.PI) * 0.62 : -0.05;
    const frontLeg = airborne ? 0.48 : running ? Math.sin(phase) * 0.62 : 0.08;
    const backArm = airborne ? -0.75 : running ? Math.sin(phase) * 0.6 : 0.08;
    const frontArm = airborne ? 0.6 : running ? Math.sin(phase + Math.PI) * 0.6 : -0.14;

    // Back arm & back leg
    drawHumanArm(ctx, 4, -43 + bob, backArm, armorDark, '#334155', '#0f172a');
    drawHumanLeg(ctx, 4, -24 + bob * 0.4, backLeg, '#1e293b', '#0f172a', '#475569', false);

    ctx.save();
    ctx.translate(0, bob);

    // TWO WITCHER SWORDS on back (silver disappears while in flight!)
    drawWitcherSwords(ctx, -11, -43, running ? -0.06 : 0, Boolean(dino.swordInFlight));

    // Flowing crimson/dark wolf-school half-cloak tail behind!
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-8, -42);
    ctx.quadraticCurveTo(-22, -32 + Math.sin(running ? phase : time * 3) * 3, -28, -20);
    ctx.quadraticCurveTo(-16, -18, -6, -24);
    ctx.closePath();
    ctx.fill();

    // Armored Torso (Wolf School Kaer Morhen armor!)
    const armorGrad = ctx.createLinearGradient(-10, -47, 12, -22);
    armorGrad.addColorStop(0, armorSteel);
    armorGrad.addColorStop(0.45, armorMid);
    armorGrad.addColorStop(1, armorDark);
    ctx.fillStyle = armorGrad;
    ctx.beginPath();
    ctx.roundRect(-10, -46, 21, 22, [6, 6, 4, 4]);
    ctx.fill();

    // Diagonal sword baldric leather strap across chest
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.lineTo(10, -26);
    ctx.stroke();

    // Silver armor rivets & Wolf School medallion on chest!
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(5, -40, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24'; // glinting medallion eyes
    ctx.fillRect(4, -40.5, 2, 1);

    // Belt + crimson sash + silver buckle
    ctx.fillStyle = crimson;
    ctx.fillRect(-10, -27, 21, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -26, 21, 3);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(3, -26.5, 4.5, 4);

    // Silver shoulder pauldron
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(-4, -43, 6.5, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.save();
    ctx.translate(2, -57);
    ctx.rotate(running ? 0.06 : 0);

    // Flowing long white/silver hair streaming behind neck!
    ctx.fillStyle = hairSilver;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.quadraticCurveTo(-22, -4 + Math.sin(running ? phase * 2 : time * 3) * 3, -27, 6);
    ctx.quadraticCurveTo(-15, 8, -4, 4);
    ctx.closePath();
    ctx.fill();

    // Face
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(-9, -10, 20, 21, [9, 9, 7, 7]);
    ctx.fill();

    // Classic rugged silver-grey beard/stubble along jaw
    ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.beginPath();
    ctx.roundRect(-4, 3, 15, 8, [2, 2, 6, 5]);
    ctx.fill();

    // Stern expression line
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.lineTo(9.5, 5.5);
    ctx.stroke();

    // Iconic vertical scar across left eye!
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(5.5, -6.5);
    ctx.lineTo(7, 3.5);
    ctx.stroke();

    // Glowing golden Witcher cat-eye!
    if (mode === 'gameover') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(3, -3.5);
      ctx.lineTo(8.5, 1);
      ctx.moveTo(8.5, -3.5);
      ctx.lineTo(3, 1);
      ctx.stroke();
    } else if (dino.isBlinking && mode === 'idle') {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2.5, -1);
      ctx.lineTo(9, -1);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.ellipse(6, -1.2, 3.3, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Vertical cat slit pupil
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(5.6, -3.4, 1.3, 4.4);
      // Focused white brow
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(2, -4.5);
      ctx.lineTo(9.5, -3.5);
      ctx.stroke();
    }

    // White Witcher hair swept back with dark headband/tie
    ctx.fillStyle = hairWhite;
    ctx.beginPath();
    ctx.arc(0, -3, 11.5, Math.PI * 0.85, Math.PI * 2.02);
    ctx.quadraticCurveTo(5, -11, -3, -5);
    ctx.quadraticCurveTo(-9, -1, -11, 4);
    ctx.closePath();
    ctx.fill();

    // Hair tie knot at back
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-11.5, -3, 3, 5);

    ctx.restore(); // end head
    ctx.restore(); // end bob

    // Front leg & gauntleted front arm (throwing sweep when launching sword!)
    drawHumanLeg(ctx, -4, -24 + bob * 0.4, frontLeg, '#334155', '#0f172a', '#94a3b8', false);
    const throwArmAngle = dino.attackAnimTimer > 0 ? -1.45 : frontArm;
    drawHumanArm(ctx, -4, -42 + bob, throwArmAngle, armorSteel, '#334155', '#0f172a');

    if (mode === 'gameover') {
      drawDizzyStars(ctx, 4, -75, time);
    }
  }

  function drawGeraltDuckPose(ctx, phase, time) {
    // Low Witcher combat dash / duck with faint Quen amber shield shimmer!
    const skin = '#e7d5c3';
    const armorDark = '#1e293b';
    const armorMid = '#334155';

    ctx.save();
    ctx.translate(0, Math.sin(phase) * 1.4);

    // Golden Quen sign aura arc in front while dodging!
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(16, -18, 23, -0.95, 0.78);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(16, -18, 23, -0.95, 0.78);
    ctx.stroke();
    ctx.restore();

    // Legs in low combat lunge
    drawHumanLeg(ctx, -10, -18, 0.75 + Math.sin(phase) * 0.35, '#1e293b', '#0f172a', '#64748b', false);
    drawHumanLeg(ctx, 8, -17, -0.55 + Math.sin(phase + Math.PI) * 0.35, '#334155', '#0f172a', '#94a3b8', false);

    // Horizontal crouched armored torso
    ctx.fillStyle = armorMid;
    ctx.beginPath();
    ctx.roundRect(-16, -28, 34, 15, 7);
    ctx.fill();

    // Swords tucked flat along back!
    drawWitcherSwords(ctx, -14, -26, -1.18);

    // Flowing white hair streaming back
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(8, -28);
    ctx.quadraticCurveTo(-12, -34 + Math.sin(time * 12) * 2, -26, -24);
    ctx.quadraticCurveTo(-8, -22, 8, -22);
    ctx.closePath();
    ctx.fill();

    // Head forward & focused
    ctx.save();
    ctx.translate(22, -24);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.arc(-1, -1.5, 10, Math.PI * 0.85, Math.PI * 2.02);
    ctx.closePath();
    ctx.fill();

    // Scar & glowing golden eye
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(5, 3);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(4.5, -1, 2.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4.2, -2.8, 1.1, 3.6);
    ctx.restore();

    // Armored gauntlet forward
    ctx.fillStyle = armorDark;
    ctx.beginPath();
    ctx.roundRect(14, -15, 16, 6.5, 3);
    ctx.fill();

    ctx.restore();
  }

  // ==================== OBSTACLES ====================

  function drawCactusCluster(ctx, obs, groundY) {
    drawGroundShadow(ctx, obs.x + obs.width * 0.5, groundY, obs.width * 0.48, 0);

    for (const part of obs.parts) {
      drawSingleCactus(
        ctx,
        obs.x + part.offsetX,
        groundY,
        part.width,
        part.height,
        part.flowerColor,
        part.leftArmY,
        part.rightArmY,
        obs.armored
      );
    }
  }

  function drawSingleCactus(ctx, x, groundY, w, h, flowerColor, leftArmY, rightArmY, armored = false) {
    const cx = x + w * 0.5;
    const trunkW = Math.max(12, w * 0.4);
    const topY = groundY - h;

    const grad = ctx.createLinearGradient(cx - trunkW * 0.5, topY, cx + trunkW * 0.5, topY);
    if (armored) {
      grad.addColorStop(0, '#34d399');
      grad.addColorStop(0.45, '#0f766e');
      grad.addColorStop(1, '#134e4a');
    } else {
      grad.addColorStop(0, '#4ade80');
      grad.addColorStop(0.45, '#16a34a');
      grad.addColorStop(1, '#14532d');
    }

    ctx.save();

    if (leftArmY > 0) {
      const armY = topY + h * leftArmY;
      const armW = trunkW * 0.65;
      ctx.strokeStyle = armored ? '#0f766e' : '#15803d';
      ctx.lineWidth = armW;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - trunkW * 0.3, armY + 10);
      ctx.lineTo(x + armW * 0.55, armY + 10);
      ctx.lineTo(x + armW * 0.55, armY - h * 0.2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(134, 239, 172, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + armW * 0.38, armY + 6);
      ctx.lineTo(x + armW * 0.38, armY - h * 0.18);
      ctx.stroke();
    }

    if (rightArmY > 0) {
      const armY = topY + h * rightArmY;
      const armW = trunkW * 0.62;
      ctx.strokeStyle = armored ? '#115e59' : '#166534';
      ctx.lineWidth = armW;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + trunkW * 0.3, armY + 8);
      ctx.lineTo(x + w - armW * 0.55, armY + 8);
      ctx.lineTo(x + w - armW * 0.55, armY - h * 0.18);
      ctx.stroke();
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(cx - trunkW * 0.5, topY, trunkW, h + 1, [trunkW * 0.5, trunkW * 0.5, 2, 2]);
    ctx.fill();

    ctx.strokeStyle = 'rgba(20, 83, 45, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - trunkW * 0.16, topY + 6);
    ctx.lineTo(cx - trunkW * 0.16, groundY - 3);
    ctx.moveTo(cx + trunkW * 0.16, topY + 6);
    ctx.lineTo(cx + trunkW * 0.16, groundY - 3);
    ctx.stroke();

    ctx.strokeStyle = armored ? 'rgba(251, 191, 36, 0.9)' : 'rgba(254, 249, 195, 0.75)';
    ctx.lineWidth = armored ? 1.5 : 1.2;
    for (let sy = topY + 12; sy < groundY - 10; sy += 12) {
      ctx.beginPath();
      ctx.moveTo(cx - trunkW * 0.5, sy);
      ctx.lineTo(cx - trunkW * 0.5 - 3.5, sy - 2);
      ctx.moveTo(cx + trunkW * 0.5, sy + 5);
      ctx.lineTo(cx + trunkW * 0.5 + 3.5, sy + 3);
      ctx.stroke();
    }

    if (flowerColor) {
      ctx.fillStyle = flowerColor;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(cx + i * 4, topY - 1, 3.8, 5, i * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, topY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Rolling/bouncing desert tumbleweed (unlocks at Level 2+ / 1000+!)
  function drawTumbleweed(ctx, obs, groundY) {
    const r = obs.width * 0.5;
    const bounce = Math.abs(Math.sin(obs.bouncePhase || 0)) * 10;
    const cx = obs.x + r;
    const cy = groundY - r - bounce;

    drawGroundShadow(ctx, cx, groundY, r * 0.85, bounce * 1.5);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(obs.rotation || 0);

    // Warm thorny dry-bush core gradient
    const coreGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 3, 0, 0, r);
    coreGrad.addColorStop(0, '#f59e0b');
    coreGrad.addColorStop(0.6, '#b45309');
    coreGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
    ctx.fill();

    // Tangled dry twigs & thorns
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 4, Math.sin(a) * 4, r * 0.65, a, a + 1.9);
      ctx.stroke();
    }

    // Outer thorny bristles
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r * 0.72), Math.sin(a) * (r * 0.72));
      ctx.lineTo(Math.cos(a) * (r * 1.06), Math.sin(a) * (r * 1.06));
      ctx.stroke();
    }

    ctx.restore();
  }

  // Pterodactyl: standard coral-red OR Level 2-3+ swooping royal-violet storm pterosaur!
  function drawPterodactyl(ctx, obs, groundY) {
    const cx = obs.x + obs.width * 0.5;
    const cy = obs.y + obs.height * 0.5 + Math.sin(obs.wingPhase) * 3.5;
    const altitude = Math.max(0, groundY - (cy + 14));

    drawGroundShadow(ctx, cx, groundY, 22, altitude);

    const wingLift = Math.sin(obs.wingPhase);
    const isSwoop = Boolean(obs.swooping);

    ctx.save();
    ctx.translate(cx, cy);

    // Wind streaks (golden-amber for swooping storm birds!)
    ctx.strokeStyle = isSwoop ? 'rgba(251, 191, 36, 0.55)' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = isSwoop ? 2 : 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(28, -4);
    ctx.lineTo(48, -4);
    ctx.moveTo(24, 5);
    ctx.lineTo(40, 5);
    ctx.stroke();

    // Far wing
    ctx.fillStyle = isSwoop ? '#3b0764' : '#7c2d12';
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.quadraticCurveTo(8, -24 * wingLift - 6, 18, -28 * wingLift - 4);
    ctx.quadraticCurveTo(16, -6 * wingLift, 10, 2);
    ctx.closePath();
    ctx.fill();

    // Body gradient
    const bodyGrad = ctx.createLinearGradient(-16, -10, 22, 10);
    if (isSwoop) {
      bodyGrad.addColorStop(0, '#c084fc');
      bodyGrad.addColorStop(0.55, '#9333ea');
      bodyGrad.addColorStop(1, '#581c87');
    } else {
      bodyGrad.addColorStop(0, '#fb7185');
      bodyGrad.addColorStop(0.55, '#e11d48');
      bodyGrad.addColorStop(1, '#881337');
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(3, 1, 17, 8, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Tail feather
    ctx.fillStyle = isSwoop ? '#6b21a8' : '#9f1239';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(30, -3);
    ctx.lineTo(26, 4);
    ctx.closePath();
    ctx.fill();

    // Crest
    ctx.fillStyle = isSwoop ? '#7e22ce' : '#be123c';
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(4, -16);
    ctx.lineTo(-3, -2);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = isSwoop ? '#a855f7' : '#f43f5e';
    ctx.beginPath();
    ctx.ellipse(-13, -3, 8, 6.5, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Golden beak
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-19, -6);
    ctx.lineTo(-34, -1);
    ctx.lineTo(-18, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(-18, 1);
    ctx.lineTo(-29, 2.5);
    ctx.lineTo(-16, 4);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = isSwoop ? '#38bdf8' : '#fef08a';
    ctx.beginPath();
    ctx.arc(-14.5, -4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-15.5, -4, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Near wing
    const tipY = -30 * wingLift;
    const midY = -18 * wingLift;
    const wingGrad = ctx.createLinearGradient(-4, 0, 12, tipY);
    if (isSwoop) {
      wingGrad.addColorStop(0, '#a855f7');
      wingGrad.addColorStop(0.55, '#7e22ce');
      wingGrad.addColorStop(1, '#3b0764');
    } else {
      wingGrad.addColorStop(0, '#f43f5e');
      wingGrad.addColorStop(0.55, '#be123c');
      wingGrad.addColorStop(1, '#4c0519');
    }
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(2, midY - 4, 14, tipY);
    ctx.quadraticCurveTo(18, midY + 8, 13, 6);
    ctx.quadraticCurveTo(4, 3, -6, 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isSwoop ? '#e9d5ff' : '#fda4af';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(3, midY - 3, 13, tipY);
    ctx.stroke();

    ctx.restore();
  }

  // Destructible desert bullseye target totem (shootable on all levels!)
  function drawTargetTotem(ctx, obs, groundY, time) {
    const cx = obs.x + obs.width * 0.5;
    const topY = groundY - obs.height;
    const bullY = topY + 22;

    drawGroundShadow(ctx, cx, groundY, obs.width * 0.48, 0);

    ctx.save();

    const woodGrad = ctx.createLinearGradient(cx - 7, topY, cx + 7, topY);
    woodGrad.addColorStop(0, '#d97706');
    woodGrad.addColorStop(0.55, '#92400e');
    woodGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = woodGrad;
    ctx.beginPath();
    ctx.roundRect(cx - 6, topY + 18, 12, obs.height - 17, 3);
    ctx.fill();

    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(cx - 18, bullY - 3, 36, 7, 3);
    ctx.fill();

    const pulse = 0.25 + 0.15 * Math.sin(time * 7);
    ctx.fillStyle = `rgba(251, 113, 133, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, bullY, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx, bullY, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef2f2';
    ctx.beginPath();
    ctx.arc(cx, bullY, 13.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, bullY, 8.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, bullY, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, bullY, 19, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  // Hero weapon projectiles: Rex Fireball, Lara Crossbow Bolt, Geralt Spinning Silver Sword!
  function drawProjectile(ctx, proj, time) {
    ctx.save();
    ctx.translate(proj.x, proj.y);

    if (proj.kind === 'fireball') {
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, proj.radius * 2.1);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      glow.addColorStop(0.45, 'rgba(249, 115, 22, 0.5)');
      glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      const flicker = Math.sin(time * 36) * 4;
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(4, -proj.radius * 0.85);
      ctx.quadraticCurveTo(-proj.radius * 1.9, -4 + flicker, -proj.radius * 2.3, 0);
      ctx.quadraticCurveTo(-proj.radius * 1.7, 5 - flicker, 4, proj.radius * 0.85);
      ctx.closePath();
      ctx.fill();

      const coreGrad = ctx.createRadialGradient(3, -2, 2, 0, 0, proj.radius);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.35, '#fde047');
      coreGrad.addColorStop(0.75, '#f97316');
      coreGrad.addColorStop(1, '#dc2626');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (proj.kind === 'crossbow') {
      const trail = ctx.createLinearGradient(-56, 0, 14, 0);
      trail.addColorStop(0, 'rgba(56, 189, 248, 0)');
      trail.addColorStop(1, 'rgba(56, 189, 248, 0.85)');
      ctx.strokeStyle = trail;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-56, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-16, -1.8, 28, 3.6);

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(-16, -1.5);
      ctx.lineTo(-22, -6);
      ctx.lineTo(-10, -1.5);
      ctx.moveTo(-16, 1.5);
      ctx.lineTo(-22, 6);
      ctx.lineTo(-10, 1.5);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(9, -5.5);
      ctx.lineTo(12, 0);
      ctx.lineTo(9, 5.5);
      ctx.closePath();
      ctx.fill();
    } else if (proj.kind === 'sword') {
      ctx.save();
      ctx.rotate(proj.rotation || 0);

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 1.45);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 18, Math.PI * 0.8, Math.PI * 2.1);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-2, -24);
      ctx.lineTo(2, -24);
      ctx.lineTo(3, 6);
      ctx.lineTo(-3, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, -23, 2, 28);

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-7, 4);
      ctx.lineTo(0, 8);
      ctx.lineTo(7, 4);
      ctx.stroke();

      ctx.fillStyle = '#991b1b';
      ctx.fillRect(-2, 7, 4, 10);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, 18, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }

  function drawImpactEffect(ctx, fx) {
    const progress = 1 - fx.life / fx.maxLife;
    const alpha = Math.max(0, 1 - progress);
    const r = fx.startR + (fx.endR - fx.startR) * progress;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (fx.kind === 'explosion') {
      const grad = ctx.createRadialGradient(fx.x, fx.y, r * 0.15, fx.x, fx.y, r);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.7)');
      grad.addColorStop(0.6, 'rgba(249, 115, 22, 0.45)');
      grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3 * alpha;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.kind === 'ricochet') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r * 0.75, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + progress * 0.6;
        ctx.beginPath();
        ctx.moveTo(fx.x + Math.cos(a) * (r * 0.3), fx.y + Math.sin(a) * (r * 0.3));
        ctx.lineTo(fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * r);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = fx.color || '#fde047';
      ctx.lineWidth = 2.8 * alpha;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    getBlendedTheme,
    drawSkyAndBackdrop,
    drawCharacter,
    drawDino: (ctx, dino, groundY, mode, time) => drawCharacter(ctx, dino, groundY, mode, time, 'dino'),
    drawCactusCluster,
    drawTumbleweed,
    drawTargetTotem,
    drawPterodactyl,
    drawProjectile,
    drawImpactEffect,
  };
})();
