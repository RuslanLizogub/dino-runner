// Rich illustrated vector/cel-shaded artwork & parallax biomes for Dino Runner v2.0
window.DinoArt = (() => {
  // Helper: linear interpolation & hex color blending for smooth Day -> Sunset -> Night -> Dawn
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
      ambientTint: 'rgba(255, 255, 255, 0)',
    },
    {
      name: 'Закат',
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
      ambientTint: 'rgba(251, 146, 60, 0.08)',
    },
    {
      name: 'Ночь',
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
      ambientTint: 'rgba(30, 58, 138, 0.14)',
    },
  ];

  function getBlendedTheme(phaseFloat) {
    // phaseFloat cycles smoothly: 0=Day, 1=Sunset, 2=Night, 3->0=Day
    const n = BIOMES.length;
    const wrapped = ((phaseFloat % n) + n) % n;
    const idxA = Math.floor(wrapped);
    const idxB = (idxA + 1) % n;
    const rawT = wrapped - idxA;
    // Stay mostly steady in each biome, then smoothly transition in the last 28%
    const t = rawT < 0.72 ? 0 : (rawT - 0.72) / 0.28;
    const smoothT = t * t * (3 - 2 * t);

    const a = BIOMES[idxA];
    const b = BIOMES[idxB];

    return {
      name: smoothT < 0.5 ? a.name : b.name,
      icon: smoothT < 0.5 ? a.icon : b.icon,
      isNight: idxA === 2 && smoothT < 0.5 || idxB === 2 && smoothT >= 0.5,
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

  function drawSkyAndBackdrop(ctx, width, height, groundY, theme, scenery) {
    // Rich 3-stop sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(0.58, theme.skyMid);
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, groundY + 4);

    // Twinkling stars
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

    // Shooting star at night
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

    // Glowing Sun
    if (theme.sunAlpha > 0.02) {
      const sunX = width - 265;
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

    // Glowing Crescent Moon
    if (theme.moonAlpha > 0.02) {
      const moonX = width - 255;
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

    // Volumetric fluffy clouds
    for (const c of scenery.clouds) {
      drawCloud(ctx, c.x, c.y, c.scale, theme.cloudTop, theme.cloudShade);
    }

    // Layer 1: Far distant rounded mountain range (slow parallax)
    drawFarMountains(ctx, width, groundY, scenery.farOffset, theme.farHill);

    // Layer 2: Mid-distance desert mesas & buttes (medium parallax)
    drawMidMesas(ctx, width, groundY, scenery.midOffset, theme.midMesa, theme.midMesaShadow);

    // Layer 3: Near rolling dunes (faster parallax)
    drawNearDunes(ctx, width, groundY, scenery.nearOffset, theme.nearDune);

    // Foreground Ground
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, height);
    groundGrad.addColorStop(0, theme.groundFill);
    groundGrad.addColorStop(1, theme.groundDeep);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, width, height - groundY);

    // Crisp topsoil rim & sunlit highlight
    ctx.fillStyle = theme.groundTop;
    ctx.fillRect(0, groundY, width, 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(0, groundY + 6, width, 2);

    // Ground pebbles, sand streaks & desert tufts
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

    // Soft underside shadow
    ctx.fillStyle = shadeColor;
    ctx.beginPath();
    ctx.roundRect(-34, 4, 72, 16, 8);
    ctx.fill();

    // Main puffs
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

      // Main mesa silhouette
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

      // Right shaded slope for 3D depth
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

  // Soft contact shadow under any entity
  function drawGroundShadow(ctx, cx, groundY, radiusX, altitude = 0) {
    const factor = Math.max(0.28, 1 - altitude / 240);
    ctx.save();
    ctx.fillStyle = `rgba(35, 22, 12, ${(0.24 * factor).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 3, radiusX * factor, 5.5 * factor, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Volumetric, expressive emerald T-Rex
  function drawDino(ctx, dino, groundY, mode, time) {
    const isDucking = dino.ducking && dino.onGround && mode !== 'gameover';
    const altitude = Math.max(0, groundY - (dino.y + dino.standH));

    // Contact shadow
    const shadowX = isDucking ? dino.x + 42 : dino.x + 30;
    const shadowR = isDucking ? 36 : 24;
    drawGroundShadow(ctx, shadowX, groundY, shadowR, altitude);

    ctx.save();

    if (isDucking) {
      // Anchor at feet for squash/stretch
      const footX = dino.x + 38;
      const footY = groundY;
      ctx.translate(footX, footY);
      ctx.scale(dino.scaleX, dino.scaleY);
      drawDinoDuckPose(ctx, dino.runCycle, mode);
    } else {
      const footX = dino.x + 30;
      const footY = dino.y + dino.standH;
      ctx.translate(footX, footY);
      ctx.scale(dino.scaleX, dino.scaleY);
      drawDinoStandPose(ctx, dino, mode, time);
    }

    ctx.restore();
  }

  function drawDinoStandPose(ctx, dino, mode, time) {
    const running = mode === 'playing' && dino.onGround;
    const airborne = !dino.onGround;
    const phase = dino.runCycle;
    const bob = running ? Math.abs(Math.sin(phase)) * -3.5 : Math.sin(time * 3) * 1.2;
    const tailWag = Math.sin(running ? phase * 2 : time * 4) * 3;

    // Color palette (rich emerald + jade + warm cream belly + teal spikes)
    const bodyMain = '#10b981';
    const bodyDark = '#047857';
    const bodyLight = '#34d399';
    const belly = '#fef3c7';
    const spike = '#0f766e';

    // Back leg
    const backLegAngle = airborne ? -0.35 : running ? Math.sin(phase + Math.PI) * 0.52 : 0;
    drawDinoLeg(ctx, 4, -18 + bob * 0.4, backLegAngle, bodyDark, '#065f46');

    ctx.save();
    ctx.translate(0, bob);

    // Tail (volumetric tapered)
    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.quadraticCurveTo(-34, -26 + tailWag * 0.5, -44, -36 + tailWag);
    ctx.quadraticCurveTo(-30, -14 + tailWag * 0.4, -10, -13);
    ctx.closePath();
    ctx.fill();

    // Dorsal tail spikes
    ctx.fillStyle = spike;
    ctx.beginPath();
    ctx.moveTo(-31, -29 + tailWag * 0.6);
    ctx.lineTo(-27, -36 + tailWag * 0.6);
    ctx.lineTo(-23, -27 + tailWag * 0.4);
    ctx.moveTo(-21, -26 + tailWag * 0.3);
    ctx.lineTo(-17, -34 + tailWag * 0.3);
    ctx.lineTo(-13, -25);
    ctx.fill();

    // Torso (rounded shaded oval)
    const torsoGrad = ctx.createLinearGradient(-16, -44, 16, -12);
    torsoGrad.addColorStop(0, bodyLight);
    torsoGrad.addColorStop(0.55, bodyMain);
    torsoGrad.addColorStop(1, bodyDark);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.ellipse(-2, -26, 18, 15, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Cream belly patch
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(5, -22, 10, 11, -0.2, -0.9, Math.PI * 0.85);
    ctx.fill();

    // Neck + Head group
    ctx.save();
    const headTilt = airborne ? -0.1 : running ? Math.sin(phase * 2) * 0.04 : 0;
    ctx.translate(8, -42);
    ctx.rotate(headTilt);

    // Back neck spikes
    ctx.fillStyle = spike;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-12 - i * 2, -6 + i * 7);
      ctx.lineTo(-19 - i * 2, -9 + i * 7);
      ctx.lineTo(-11 - i * 2, -1 + i * 7);
      ctx.closePath();
      ctx.fill();
    }

    // Neck bridge
    ctx.fillStyle = bodyMain;
    ctx.beginPath();
    ctx.roundRect(-10, -8, 16, 16, 6);
    ctx.fill();

    // Head shape (cute chunky T-Rex snout with depth)
    const headGrad = ctx.createLinearGradient(-8, -24, 24, 2);
    headGrad.addColorStop(0, bodyLight);
    headGrad.addColorStop(0.5, bodyMain);
    headGrad.addColorStop(1, bodyDark);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.roundRect(-11, -24, 34, 21, [10, 11, 6, 8]);
    ctx.fill();

    // Specular brow highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(4, -19, 10, 3.2, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Lower jaw
    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.roundRect(-4, -5, 24, 7, [2, 4, 6, 4]);
    ctx.fill();

    // Cute smile / mouth line + tiny white tooth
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

    // Nostril
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.ellipse(17.5, -16, 1.8, 1.3, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheek
    ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
    ctx.beginPath();
    ctx.ellipse(9, -8.5, 4, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    if (mode === 'gameover') {
      // Surprised / X-eye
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

    ctx.restore(); // end head

    // Tiny adorable front arm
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

    ctx.restore(); // end bob

    // Front leg
    const frontLegAngle = airborne ? 0.35 : running ? Math.sin(phase) * 0.55 : 0;
    drawDinoLeg(ctx, -6, -18 + bob * 0.4, frontLegAngle, bodyMain, bodyDark);

    // Dizzy stars on Game Over
    if (mode === 'gameover') {
      for (let i = 0; i < 3; i++) {
        const a = time * 4 + (i * Math.PI * 2) / 3;
        const sx = 12 + Math.cos(a) * 18;
        const sy = -72 + Math.sin(a) * 5;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawDinoDuckPose(ctx, phase, mode) {
    const bob = Math.abs(Math.sin(phase)) * -2.5;
    const bodyMain = '#10b981';
    const bodyDark = '#047857';
    const bodyLight = '#34d399';
    const belly = '#fef3c7';
    const spike = '#0f766e';

    // Back leg
    drawDinoLeg(ctx, 4, -15, Math.sin(phase + Math.PI) * 0.55, bodyDark, '#065f46');

    ctx.save();
    ctx.translate(0, bob);

    // Stretched horizontal tail
    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.moveTo(-14, -25);
    ctx.quadraticCurveTo(-36, -26, -48, -22);
    ctx.quadraticCurveTo(-34, -14, -12, -14);
    ctx.closePath();
    ctx.fill();

    // Horizontal streamlined torso
    const torsoGrad = ctx.createLinearGradient(-18, -32, 22, -10);
    torsoGrad.addColorStop(0, bodyLight);
    torsoGrad.addColorStop(0.55, bodyMain);
    torsoGrad.addColorStop(1, bodyDark);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.ellipse(2, -22, 24, 12, 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal spikes along arched back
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

    // Belly strip
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(5, -14, 15, 5, 0, 0, Math.PI);
    ctx.fill();

    // Forward head (focused crouched expression!)
    const headGrad = ctx.createLinearGradient(16, -34, 48, -12);
    headGrad.addColorStop(0, bodyLight);
    headGrad.addColorStop(0.5, bodyMain);
    headGrad.addColorStop(1, bodyDark);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.roundRect(18, -34, 33, 20, [9, 11, 6, 7]);
    ctx.fill();

    // Highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(33, -29.5, 9, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mouth + tooth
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

    // Determined eye (slightly narrowed brow)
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

    // Determined brow line
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(27, -29);
    ctx.lineTo(36, -27);
    ctx.stroke();

    // Tucked tiny arm
    ctx.strokeStyle = bodyDark;
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, -15);
    ctx.lineTo(23, -12);
    ctx.stroke();

    ctx.restore();

    // Front leg
    drawDinoLeg(ctx, -8, -15, Math.sin(phase) * 0.55, bodyMain, bodyDark);
  }

  function drawDinoLeg(ctx, x, y, angle, mainColor, darkColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Thigh + shin
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 14, 4);
    ctx.fill();

    // Foot + toes
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.roundRect(-4, 12, 14, 6, [3, 5, 3, 2]);
    ctx.fill();

    ctx.restore();
  }

  // Lush volumetric desert cactus with flowers & spines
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
        part.rightArmY
      );
    }
  }

  function drawSingleCactus(ctx, x, groundY, w, h, flowerColor, leftArmY, rightArmY) {
    const cx = x + w * 0.5;
    const trunkW = Math.max(12, w * 0.4);
    const topY = groundY - h;

    // Trunk gradient (volumetric 3D cylinder)
    const grad = ctx.createLinearGradient(cx - trunkW * 0.5, topY, cx + trunkW * 0.5, topY);
    grad.addColorStop(0, '#4ade80');
    grad.addColorStop(0.45, '#16a34a');
    grad.addColorStop(1, '#14532d');

    ctx.save();

    // Left arm
    if (leftArmY > 0) {
      const armY = topY + h * leftArmY;
      const armW = trunkW * 0.65;
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = armW;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - trunkW * 0.3, armY + 10);
      ctx.lineTo(x + armW * 0.55, armY + 10);
      ctx.lineTo(x + armW * 0.55, armY - h * 0.2);
      ctx.stroke();

      // Arm highlight
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + armW * 0.38, armY + 6);
      ctx.lineTo(x + armW * 0.38, armY - h * 0.18);
      ctx.stroke();
    }

    // Right arm
    if (rightArmY > 0) {
      const armY = topY + h * rightArmY;
      const armW = trunkW * 0.62;
      ctx.strokeStyle = '#166534';
      ctx.lineWidth = armW;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + trunkW * 0.3, armY + 8);
      ctx.lineTo(x + w - armW * 0.55, armY + 8);
      ctx.lineTo(x + w - armW * 0.55, armY - h * 0.18);
      ctx.stroke();
    }

    // Main trunk
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(cx - trunkW * 0.5, topY, trunkW, h + 1, [trunkW * 0.5, trunkW * 0.5, 2, 2]);
    ctx.fill();

    // Vertical cactus ribs
    ctx.strokeStyle = 'rgba(20, 83, 45, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - trunkW * 0.16, topY + 6);
    ctx.lineTo(cx - trunkW * 0.16, groundY - 3);
    ctx.moveTo(cx + trunkW * 0.16, topY + 6);
    ctx.lineTo(cx + trunkW * 0.16, groundY - 3);
    ctx.stroke();

    // Tiny pale spines
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.75)';
    ctx.lineWidth = 1.2;
    for (let sy = topY + 12; sy < groundY - 10; sy += 12) {
      ctx.beginPath();
      ctx.moveTo(cx - trunkW * 0.5, sy);
      ctx.lineTo(cx - trunkW * 0.5 - 3, sy - 2);
      ctx.moveTo(cx + trunkW * 0.5, sy + 5);
      ctx.lineTo(cx + trunkW * 0.5 + 3, sy + 3);
      ctx.stroke();
    }

    // Cute blooming desert flower on top!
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

  // Vivid, smoothly animated crested Pterodactyl!
  function drawPterodactyl(ctx, obs, groundY) {
    const cx = obs.x + obs.width * 0.5;
    const cy = obs.y + obs.height * 0.5 + Math.sin(obs.wingPhase) * 3.5;
    const altitude = Math.max(0, groundY - (cy + 14));

    // Distant ground shadow for strong 3D spatial cue
    drawGroundShadow(ctx, cx, groundY, 22, altitude);

    const wingLift = Math.sin(obs.wingPhase); // -1 (down) to +1 (up)

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle wind motion streaks behind bird
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(28, -4);
    ctx.lineTo(44, -4);
    ctx.moveTo(24, 5);
    ctx.lineTo(36, 5);
    ctx.stroke();

    // Far wing (behind body, darker shade)
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.quadraticCurveTo(8, -24 * wingLift - 6, 18, -28 * wingLift - 4);
    ctx.quadraticCurveTo(16, -6 * wingLift, 10, 2);
    ctx.closePath();
    ctx.fill();

    // Streamlined body (rich coral-crimson to plum gradient)
    const bodyGrad = ctx.createLinearGradient(-16, -10, 22, 10);
    bodyGrad.addColorStop(0, '#fb7185');
    bodyGrad.addColorStop(0.55, '#e11d48');
    bodyGrad.addColorStop(1, '#881337');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(3, 1, 17, 8, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Tail feather tip
    ctx.fillStyle = '#9f1239';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(30, -3);
    ctx.lineTo(26, 4);
    ctx.closePath();
    ctx.fill();

    // Back-swept head crest
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(3, -15);
    ctx.lineTo(-3, -2);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.ellipse(-13, -3, 8, 6.5, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Sharp golden beak (pointing left toward Rex!)
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-19, -6);
    ctx.lineTo(-34, -1);
    ctx.lineTo(-18, 2);
    ctx.closePath();
    ctx.fill();

    // Lower beak edge
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(-18, 1);
    ctx.lineTo(-29, 2.5);
    ctx.lineTo(-16, 4);
    ctx.closePath();
    ctx.fill();

    // Fierce glowing yellow eye
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-14.5, -4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-15.5, -4, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Near wing (large, rich membrane with bone rib highlight!)
    const tipY = -30 * wingLift;
    const midY = -18 * wingLift;

    const wingGrad = ctx.createLinearGradient(-4, 0, 12, tipY);
    wingGrad.addColorStop(0, '#f43f5e');
    wingGrad.addColorStop(0.55, '#be123c');
    wingGrad.addColorStop(1, '#4c0519');
    ctx.fillStyle = wingGrad;

    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(2, midY - 4, 14, tipY);
    ctx.quadraticCurveTo(18, midY + 8, 13, 6);
    ctx.quadraticCurveTo(4, 3, -6, 3);
    ctx.closePath();
    ctx.fill();

    // Wing bone highlight along leading edge
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(3, midY - 3, 13, tipY);
    ctx.stroke();

    ctx.restore();
  }

  return {
    getBlendedTheme,
    drawSkyAndBackdrop,
    drawDino,
    drawCactusCluster,
    drawPterodactyl,
  };
})();
