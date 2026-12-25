(() => {
  'use strict';

  const CONFIG = {
    senderName: 'Rosy Jane',
    formationDuration: 3400,
    wishQuotes: [
      '愿这一树的星光，都化作落在你肩上的好运。所求皆如愿，所行皆坦途。',
      '愿十二月的风只把温柔吹向你。平安喜乐，得偿所愿，日子常有小惊喜。',
      '冬夜有灯，平凡日子有光。愿你被爱包围，眼里长存笑意，心里总有一片春天。',
      '把初雪、玫瑰和树顶最亮的星都送给你。愿新的一岁温暖顺遂，闪闪发光。',
      '愿圣诞钟声替你收好这一年的疲惫，愿新来的日子把更多好消息轻轻放在你手心。',
      '星河长明，冬日向暖。愿你自由、明亮，有被爱的笃定，也有追光的勇气。'
    ]
  };

  const TAU = Math.PI * 2;
  const TREE_BOTTOM = -1.84;
  const TREE_HEIGHT = 3.72;
  const TREE_TOP_Y = TREE_BOTTOM + TREE_HEIGHT;
  const MAX_RADIUS = 1.84;
  const TARGET_Y = 0;
  const STAR_Y = TREE_TOP_Y + 0.145;
  const DEFAULT_RADIUS = 10.4;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const smoothstep = (value) => {
    const x = clamp(value, 0, 1);
    return x * x * (3 - 2 * x);
  };
  const easeOutCubic = (value) => 1 - Math.pow(1 - clamp(value, 0, 1), 3);
  const rgba = (rgb, alpha) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;

  function mulberry32(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6d2b79f5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const COLORS = {
    pine: [24, 172, 133],
    emerald: [45, 220, 166],
    mint: [135, 247, 211],
    gold: [255, 207, 124],
    champagne: [255, 226, 170],
    rose: [255, 125, 153],
    ruby: [240, 77, 116],
    pearl: [255, 244, 222],
    groundRose: [240, 142, 161],
    groundGold: [237, 183, 124],
    ice: [192, 232, 241],
    warmSnow: [255, 229, 197],
    roseSnow: [255, 180, 197],
    starWhite: [255, 247, 229]
  };

  function makeGlowSprite(rgb) {
    const canvas = document.createElement('canvas');
    canvas.width = 72;
    canvas.height = 72;
    const ctx = canvas.getContext('2d');
    const light = [
      Math.round(rgb[0] + (255 - rgb[0]) * 0.58),
      Math.round(rgb[1] + (255 - rgb[1]) * 0.58),
      Math.round(rgb[2] + (255 - rgb[2]) * 0.58)
    ];
    const gradient = ctx.createRadialGradient(36, 36, 0, 36, 36, 36);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.065, rgba(light, 1));
    gradient.addColorStop(0.2, rgba(rgb, 0.97));
    gradient.addColorStop(0.43, rgba(rgb, 0.5));
    gradient.addColorStop(0.72, rgba(rgb, 0.12));
    gradient.addColorStop(1, rgba(rgb, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 72, 72);
    return canvas;
  }

  function makeBaubleSprite(rgb) {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    const light = [
      Math.round(rgb[0] + (255 - rgb[0]) * 0.68),
      Math.round(rgb[1] + (255 - rgb[1]) * 0.68),
      Math.round(rgb[2] + (255 - rgb[2]) * 0.68)
    ];
    const shade = [Math.round(rgb[0] * 0.63), Math.round(rgb[1] * 0.6), Math.round(rgb[2] * 0.64)];
    const deep = [Math.round(rgb[0] * 0.27), Math.round(rgb[1] * 0.25), Math.round(rgb[2] * 0.31)];

    const body = ctx.createRadialGradient(38, 34, 1.5, 48, 48, 43);
    body.addColorStop(0, 'rgba(255,255,255,1)');
    body.addColorStop(0.11, rgba(light, 1));
    body.addColorStop(0.36, rgba(rgb, 1));
    body.addColorStop(0.7, rgba(shade, 1));
    body.addColorStop(0.93, rgba(deep, 1));
    body.addColorStop(1, rgba(deep, 0.88));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(48, 48, 35, 0, TAU);
    ctx.fill();

    const spec = ctx.createRadialGradient(38, 33, 0, 38, 33, 9);
    spec.addColorStop(0, 'rgba(255,255,255,0.84)');
    spec.addColorStop(0.38, 'rgba(255,250,243,0.48)');
    spec.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spec;
    ctx.beginPath();
    ctx.ellipse(38, 33, 8.5, 6.2, -0.55, 0, TAU);
    ctx.fill();

    const rim = ctx.createRadialGradient(62, 65, 1, 62, 65, 15);
    rim.addColorStop(0, 'rgba(255,238,226,0.3)');
    rim.addColorStop(1, 'rgba(255,238,226,0)');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(60, 61, 14, 0, TAU);
    ctx.fill();
    return canvas;
  }

  function makeRoseSprite(rgb) {
    const canvas = document.createElement('canvas');
    canvas.width = 132;
    canvas.height = 132;
    const ctx = canvas.getContext('2d');
    const mix = (amount) => rgb.map((channel) => Math.round(channel + (255 - channel) * amount));
    const scale = (factor) => rgb.map((channel) => Math.round(channel * factor));
    const light = mix(0.58);
    const pale = mix(0.76);
    const deep = scale(0.56);
    const darker = scale(0.34);
    const shadow = scale(0.22);

    ctx.translate(66, 66);

    const drawPetal = (angle, base, length, width, stops) => {
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(base, 0);
      ctx.bezierCurveTo(base + length * 0.14, -width * 0.86, base + length * 0.68, -width * 1.08, base + length * 0.94, -width * 0.52);
      ctx.bezierCurveTo(base + length * 1.06, -width * 0.24, base + length * 1.06, width * 0.24, base + length * 0.94, width * 0.52);
      ctx.bezierCurveTo(base + length * 0.68, width * 1.08, base + length * 0.14, width * 0.86, base, 0);
      ctx.closePath();

      const gradient = ctx.createLinearGradient(base, 0, base + length, 0);
      for (const [position, color, alpha] of stops) {
        gradient.addColorStop(position, rgba(color, alpha));
      }
      ctx.fillStyle = gradient;
      ctx.shadowColor = 'rgba(54, 7, 28, 0.38)';
      ctx.shadowBlur = 3.2;
      ctx.shadowOffsetY = 1.25;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = rgba(pale, 0.28);
      ctx.lineWidth = 1.05;
      ctx.stroke();
      ctx.restore();
    };

    const outerLengths = [40.5, 38.5, 41.0, 39.0, 41.5, 38.5, 40.5];
    const outerWidths = [21.5, 20.2, 21.0, 20.4, 21.3, 20.0, 21.0];
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * TAU - Math.PI / 2 + 0.12;
      drawPetal(angle, 5.8, outerLengths[i], outerWidths[i], [
        [0, deep, 1],
        [0.28, rgb, 1],
        [0.67, light, 1],
        [0.9, pale, 1],
        [1, light, 1]
      ]);
    }

    const middleLengths = [30.5, 32.0, 29.5, 31.5, 30.0, 32.0];
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * TAU - Math.PI / 2 + 0.48;
      drawPetal(angle, 3.8, middleLengths[i], 16.5, [
        [0, darker, 1],
        [0.3, deep, 1],
        [0.72, rgb, 1],
        [1, light, 1]
      ]);
    }

    const innerLengths = [21.0, 22.5, 20.0, 22.0, 21.0];
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * TAU - Math.PI / 2 + 0.86;
      drawPetal(angle, 1.8, innerLengths[i], 11.8, [
        [0, shadow, 1],
        [0.38, deep, 1],
        [0.82, rgb, 1],
        [1, light, 0.96]
      ]);
    }

    for (let i = 0; i < 4; i += 1) {
      const angle = (i / 4) * TAU + 0.26;
      drawPetal(angle, 0.8, 13.6 - i * 0.35, 7.6, [
        [0, shadow, 1],
        [0.46, deep, 1],
        [1, rgb, 0.95]
      ]);
    }

    const heart = ctx.createRadialGradient(-2, -2, 0.5, 0, 0, 10);
    heart.addColorStop(0, rgba(light, 0.96));
    heart.addColorStop(0.3, rgba(rgb, 1));
    heart.addColorStop(0.7, rgba(deep, 1));
    heart.addColorStop(1, rgba(darker, 0.9));
    ctx.fillStyle = heart;
    ctx.beginPath();
    ctx.arc(0, 0, 8.2, 0, TAU);
    ctx.fill();

    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(pale, 0.7);
    ctx.lineWidth = 2.05;
    ctx.beginPath();
    ctx.arc(-0.5, 0, 9.2, Math.PI * 0.18, Math.PI * 1.64);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1.15, -0.5, 5.0, Math.PI * 1.28, Math.PI * 2.96);
    ctx.stroke();
    ctx.strokeStyle = rgba(darker, 0.48);
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(-1.2, 0.8, 6.8, Math.PI * 1.72, Math.PI * 2.76);
    ctx.stroke();

    const dew = ctx.createRadialGradient(-12, -13, 0, -12, -13, 19);
    dew.addColorStop(0, 'rgba(255,247,238,0.2)');
    dew.addColorStop(1, 'rgba(255,247,238,0)');
    ctx.fillStyle = dew;
    ctx.beginPath();
    ctx.arc(-11, -12, 18, 0, TAU);
    ctx.fill();
    return canvas;
  }

  function buildSprites() {
    const sprites = {};
    Object.keys(COLORS).forEach((name) => {
      sprites[name] = makeGlowSprite(COLORS[name]);
    });
    const baubles = {};
    ['rose', 'ruby'].forEach((name) => {
      baubles[name] = makeRoseSprite(COLORS[name]);
    });
    ['gold', 'pearl', 'mint'].forEach((name) => {
      baubles[name] = makeBaubleSprite(COLORS[name]);
    });
    return { sprites, baubles };
  }

  class StarlightScene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const builtSprites = buildSprites();
      this.sprites = builtSprites.sprites;
      this.baubles = builtSprites.baubles;
      this.particles = [];
      this.ornaments = [];
      this.snow = [];
      this.pointers = new Map();
      this.isDragging = false;
      this.initialTheta = -0.34;
      this.theta = this.initialTheta;
      this.phi = 0.105;
      this.velTheta = 0;
      this.velPhi = 0;
      this.radius = DEFAULT_RADIUS;
      this.targetRadius = DEFAULT_RADIUS;
      this.minRadius = 7.9;
      this.maxRadius = 14.4;
      this.autoSpeed = 0.102;
      this.isLit = false;
      this.litAt = 0;
      this.progress = 0;
      this.safeBottomOffset = null;
      this.lastInteraction = 0;
      this.pinchDist = 0;
      this.pinchRadius = DEFAULT_RADIUS;
      this.lastFrame = performance.now();
      this.startedAt = this.lastFrame;
      this._resize(true);
      this._buildParticles();
      this._buildSnow();
      this._bindCamera();
      this._frame = this._frame.bind(this);
      requestAnimationFrame(this._frame);
    }

    _resize(initial) {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const aspect = width / height;
      const phonePortrait = aspect < 0.68;
      const shortLandscape = height < 620 && width > height;
      let scale;
      let verticalAnchor;
      if (shortLandscape) {
        scale = Math.min(height * 0.15, width * 0.275);
        verticalAnchor = 0.44;
      } else if (phonePortrait) {
        scale = Math.min(height * 0.173, width * 0.275);
        verticalAnchor = 0.37;
      } else {
        scale = Math.min(height * 0.163, width * 0.275);
        verticalAnchor = 0.435;
      }

      this.baseScale = Math.max(42, scale);
      this.cx = width * 0.5;
      this.cy = height * verticalAnchor;
      this.spread = Math.hypot(width, height) * 0.6;
      this.sizeScale = clamp(height / 860, 0.76, 1.18);
      this.isCompact = Math.min(width, height) < 600;
      this._applySafeArea();
      this.focal = this.baseScale * DEFAULT_RADIUS;

      if (initial) {
        this.radius = DEFAULT_RADIUS;
        this.targetRadius = DEFAULT_RADIUS;
      } else {
        this.radius = clamp(this.radius, this.minRadius, this.maxRadius);
        this.targetRadius = clamp(this.targetRadius, this.minRadius, this.maxRadius);
      }
    }

    _applySafeArea() {
      if (this.safeBottomOffset === null || this.width / this.height >= 0.68) return;
      const originalScale = this.baseScale;
      const boundary = this.height - this.safeBottomOffset;
      const topMargin = 96;
      const gap = 8;
      const allowedScale = (boundary - gap - topMargin) / (STAR_Y + 2.72);
      if (allowedScale <= 0 || allowedScale >= originalScale) return;
      this.baseScale = Math.max(56, allowedScale);
      this.cy = topMargin + STAR_Y * this.baseScale;
      this.sizeScale *= clamp(this.baseScale / originalScale, 0.72, 1);
    }

    setGreetingBoundary(top) {
      this.safeBottomOffset = this.height - top;
      const originalScale = this.baseScale;
      this._applySafeArea();
      if (this.baseScale !== originalScale) this.focal = this.baseScale * DEFAULT_RADIUS;
    }

    _particleDefaults(rng, heightNorm, delayBias) {
      return {
        phase: rng() * TAU,
        twSpeed: 0.8 + rng() * 2.1,
        scatterR: 0.22 + 0.79 * Math.sqrt(rng()),
        spin: 1.9 + rng() * 3.1,
        orbSpeed: 0.019 + rng() * 0.027,
        delay: clamp((delayBias ?? 0.018) + heightNorm * 0.148 + rng() * 0.034, 0, 0.225),
        twAmp: 0.3
      };
    }

    _buildParticles() {
      const rng = mulberry32(20261225);
      const density = this.isCompact ? 0.74 : 1;
      const compactOrLess = this.isCompact;

      // Nine drooping branch tiers give the tree a hand-shaped, scalloped silhouette.
      const TIERS = 9;
      for (let tier = 0; tier < TIERS; tier += 1) {
        const frac = tier / (TIERS - 1);
        const attach = 0.02 + frac * 0.89;
        const count = Math.round(318 * (1 - 0.57 * frac) * density);
        const branches = Math.round(28 + 18 * (1 - frac));
        const tierRadius = MAX_RADIUS * Math.pow(1 - attach, 0.975) * 0.995;
        for (let i = 0; i < count; i += 1) {
          const branch = Math.floor(rng() * branches);
          const angle = (branch / branches) * TAU + tier * 0.43 + (rng() - 0.5) * 0.18;
          const s = 0.075 + 0.925 * Math.pow(rng(), 0.58);
          const hNorm = clamp(attach + 0.088 * (1 - Math.pow(s, 1.28)) + (rng() - 0.5) * 0.027, 0, 1);
          const radius = tierRadius * s * (0.91 + rng() * 0.12);
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          const y = TREE_BOTTOM + hNorm * TREE_HEIGHT;

          let color;
          const pick = rng();
          if (s > 0.88 && rng() < 0.25) {
            color = rng() < 0.68 ? 'gold' : 'champagne';
          } else if (pick < 0.22) {
            color = 'pine';
          } else if (pick < 0.67) {
            color = 'emerald';
          } else if (pick < 0.91) {
            color = 'mint';
          } else {
            color = 'gold';
          }

          const defaults = this._particleDefaults(rng, hNorm);
          this.particles.push({
            ...defaults,
            kind: 'needle',
            x,
            y,
            z,
            color,
            size: 7.1 + rng() * 4.1 + (s > 0.9 ? 1.15 : 0),
            alpha: (0.34 + s * 0.4 + rng() * 0.17) * (color === 'pine' ? 0.8 : 1),
            twAmp: 0.3
          });
        }
      }

      // A soft inner nebula adds depth behind the branch lights.
      const hazeCount = Math.round(215 * density);
      for (let i = 0; i < hazeCount; i += 1) {
        const hNorm = 0.025 + rng() * 0.94;
        const radius = MAX_RADIUS * Math.pow(1 - hNorm, 0.975) * Math.sqrt(rng()) * 0.82;
        const angle = rng() * TAU;
        const colorRoll = rng();
        const color = colorRoll < 0.5 ? 'emerald' : colorRoll < 0.86 ? 'pine' : 'champagne';
        const defaults = this._particleDefaults(rng, hNorm);
        this.particles.push({
          ...defaults,
          kind: 'haze',
          x: Math.cos(angle) * radius,
          y: TREE_BOTTOM + hNorm * TREE_HEIGHT,
          z: Math.sin(angle) * radius,
          color,
          size: 4.8 + rng() * 3.3,
          alpha: 0.2 + rng() * 0.24,
          twAmp: 0.46
        });
      }

      // Two intertwining light ribbons: rose around gold, a signature for Rosy Jane.
      const addRibbon = ({ color, count, startAngle, endHeight, size, alpha }) => {
        for (let i = 0; i < count; i += 1) {
          const t = i / (count - 1);
          const hNorm = 0.038 + (endHeight - 0.038) * t;
          const angle = t * TAU * 4.28 + startAngle;
          const radius = MAX_RADIUS * Math.pow(1 - hNorm, 0.975) * 0.94;
          const defaults = this._particleDefaults(rng, hNorm, 0.012);
          this.particles.push({
            ...defaults,
            kind: 'ribbon',
            x: Math.cos(angle) * radius,
            y: TREE_BOTTOM + hNorm * TREE_HEIGHT,
            z: Math.sin(angle) * radius,
            color,
            size: size * (0.9 + rng() * 0.2),
            alpha: alpha * (0.86 + rng() * 0.16),
            twAmp: 0.78,
            twSpeed: 2.05 + rng() * 0.55,
            phase: -i * 0.118 + rng() * 0.16
          });
        }
      };

      addRibbon({
        color: 'rose',
        count: Math.round(545 * density),
        startAngle: 0.4,
        endHeight: 0.875,
        size: 9.4,
        alpha: 0.75
      });
      addRibbon({
        color: 'gold',
        count: Math.round(475 * density),
        startAngle: 0.4 + Math.PI,
        endHeight: 0.825,
        size: 9.0,
        alpha: 0.68
      });

      // Roses and glass ornaments are shaded sprites rather than simple dots.
      const ornamentCount = compactOrLess ? 94 : 116;
      for (let i = 0; i < ornamentCount; i += 1) {
        const hNorm = 0.07 + rng() * 0.78;
        const angle = rng() * TAU;
        const radius = MAX_RADIUS * Math.pow(1 - hNorm, 0.975) * (0.95 + rng() * 0.09);
        const colorRoll = rng();
        let color;
        if (colorRoll < 0.26) color = 'rose';
        else if (colorRoll < 0.43) color = 'ruby';
        else if (colorRoll < 0.72) color = 'gold';
        else if (colorRoll < 0.87) color = 'pearl';
        else color = 'mint';
        const isRose = color === 'rose' || color === 'ruby';
        const defaults = this._particleDefaults(rng, hNorm, 0.02);
        this.ornaments.push({
          ...defaults,
          color,
          x: Math.cos(angle) * radius,
          y: TREE_BOTTOM + hNorm * TREE_HEIGHT + (rng() - 0.5) * 0.025,
          z: Math.sin(angle) * radius,
          size: isRose ? 23.5 + rng() * 8.5 : 16 + rng() * 8,
          alpha: 0.92 + rng() * 0.08,
          twAmp: 0.24,
          twSpeed: 0.95 + rng() * 1.35
        });
      }

      // Broken rings of stardust form a luminous floor beneath the tree.
      const groundCount = compactOrLess ? 244 : 332;
      const ringRadii = [0.98, 1.43, 1.92, 2.38];
      for (let i = 0; i < groundCount; i += 1) {
        const baseRadius = ringRadii[i % ringRadii.length];
        const radius = baseRadius + (rng() - 0.5) * 0.19;
        const angle = rng() * TAU;
        const defaults = this._particleDefaults(rng, 0.02, 0.018);
        const warm = rng() < 0.54;
        this.particles.push({
          ...defaults,
          kind: 'ground',
          x: Math.cos(angle) * radius,
          y: TREE_BOTTOM - 0.035 + (rng() - 0.5) * 0.035,
          z: Math.sin(angle) * radius,
          color: warm ? 'groundRose' : rng() < 0.62 ? 'groundGold' : 'champagne',
          size: 6.6 + rng() * 3.8,
          alpha: 0.36 + rng() * 0.28,
          twAmp: 0.52,
          delay: 0.018 + rng() * 0.085
        });
      }
    }

    _buildSnow() {
      const rng = mulberry32(12252026);
      const count = this.isCompact ? 210 : 330;
      for (let i = 0; i < count; i += 1) {
        const depth = Math.pow(rng(), 0.82);
        const colorRoll = rng();
        const color = colorRoll < 0.13 ? 'warmSnow' : colorRoll < 0.23 ? 'roseSnow' : 'ice';
        this.snow.push({
          x: rng(),
          y: rng(),
          depth,
          color,
          speed: (0.016 + depth * 0.05) * (0.82 + rng() * 0.44),
          drift: 0.002 + rng() * 0.007,
          sway: 0.003 + rng() * 0.012,
          swaySpeed: 0.35 + rng() * 1.1,
          phase: rng() * TAU,
          twSpeed: 0.55 + rng() * 1.5,
          size: (4.8 + Math.pow(rng(), 1.7) * 10.5) * (0.7 + depth * 0.46),
          alpha: (0.24 + rng() * 0.47) * (0.54 + depth * 0.46),
          front: depth > 0.64
        });
      }
    }

    lightUp() {
      if (this.isLit) return;
      this.isLit = true;
      this.litAt = performance.now();
      this.progress = 0;
      this.lastInteraction = 0;
      this.canvas.classList.add('is-interactive');
    }

    reset() {
      this.isLit = false;
      this.progress = 0;
      this.theta = this.initialTheta;
      this.phi = 0.105;
      this.velTheta = 0;
      this.velPhi = 0;
      this.radius = DEFAULT_RADIUS;
      this.targetRadius = DEFAULT_RADIUS;
      this.lastInteraction = 0;
      this.safeBottomOffset = null;
      this.pointers.clear();
      this.isDragging = false;
      this.canvas.classList.remove('is-interactive', 'is-dragging');
      this._resize(false);
    }

    _bindCamera() {
      const canvas = this.canvas;

      canvas.addEventListener('pointerdown', (event) => {
        if (!this.isLit) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        try {
          canvas.setPointerCapture(event.pointerId);
        } catch (error) {
          // Pointer capture is optional on older browsers.
        }
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, t: event.timeStamp });
        this.lastInteraction = performance.now();
        if (this.pointers.size === 1) {
          this.isDragging = true;
          this.velTheta = 0;
          this.velPhi = 0;
          canvas.classList.add('is-dragging');
        } else if (this.pointers.size === 2) {
          this.isDragging = false;
          const points = Array.from(this.pointers.values());
          this.pinchDist = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
          this.pinchRadius = this.targetRadius;
          canvas.classList.remove('is-dragging');
        }
      });

      canvas.addEventListener('pointermove', (event) => {
        if (!this.isLit || !this.pointers.has(event.pointerId)) return;
        const previous = this.pointers.get(event.pointerId);
        const dx = event.clientX - previous.x;
        const dy = event.clientY - previous.y;
        const elapsed = clamp((event.timeStamp - previous.t) / 1000, 0.008, 0.08);
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, t: event.timeStamp });
        this.lastInteraction = performance.now();

        if (this.pointers.size === 1 && this.isDragging) {
          const deltaTheta = -dx * 0.0062;
          const deltaPhi = dy * 0.0043;
          this.theta += deltaTheta;
          this.phi = clamp(this.phi + deltaPhi, -0.07, 0.36);
          this.velTheta = clamp(deltaTheta / elapsed, -3.2, 3.2);
          this.velPhi = clamp(deltaPhi / elapsed, -1.8, 1.8);
        } else if (this.pointers.size >= 2) {
          const points = Array.from(this.pointers.values());
          const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
          if (this.pinchDist > 0) {
            this.targetRadius = clamp(this.pinchRadius * (this.pinchDist / Math.max(24, distance)), this.minRadius, this.maxRadius);
          }
        }
      });

      const endPointer = (event) => {
        if (!this.pointers.has(event.pointerId)) return;
        this.pointers.delete(event.pointerId);
        this.lastInteraction = performance.now();
        if (this.pointers.size === 1) {
          this.isDragging = true;
          this.pinchDist = 0;
          this.velTheta = 0;
          this.velPhi = 0;
          canvas.classList.add('is-dragging');
        } else if (this.pointers.size === 0) {
          this.isDragging = false;
          this.pinchDist = 0;
          canvas.classList.remove('is-dragging');
        }
      };

      canvas.addEventListener('pointerup', endPointer);
      canvas.addEventListener('pointercancel', endPointer);
      canvas.addEventListener('lostpointercapture', endPointer);

      canvas.addEventListener('wheel', (event) => {
        if (!this.isLit) return;
        event.preventDefault();
        const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
        this.targetRadius = clamp(this.targetRadius + delta * 0.0048, this.minRadius, this.maxRadius);
        this.lastInteraction = performance.now();
      }, { passive: false });

      window.addEventListener('resize', () => this._resize(false));
      window.addEventListener('orientationchange', () => {
        window.setTimeout(() => this._resize(false), 140);
      });
    }

    _getCamera() {
      return {
        ct: Math.cos(this.theta),
        st: Math.sin(this.theta),
        cp: Math.cos(this.phi),
        sp: Math.sin(this.phi),
        radius: this.radius,
        focal: this.focal,
        cx: this.cx,
        cy: this.cy
      };
    }

    _projectPoint(x, y, z, camera) {
      const x1 = x * camera.ct - z * camera.st;
      const z1 = x * camera.st + z * camera.ct;
      const centeredY = y - TARGET_Y;
      const yr = centeredY * camera.cp - z1 * camera.sp;
      const zr = centeredY * camera.sp + z1 * camera.cp;
      const denominator = camera.radius - zr;
      const perspective = camera.focal / Math.max(1, denominator);
      return {
        x: camera.cx + x1 * perspective,
        y: camera.cy - yr * perspective,
        zr,
        perspective,
        depthScale: camera.radius / Math.max(1, denominator)
      };
    }

    _updateSnow(dt, time) {
      const speedScale = this.reduceMotion ? 0.35 : 1;
      for (const flake of this.snow) {
        flake.y += flake.speed * dt * speedScale;
        flake.x += (flake.drift + Math.sin(time * flake.swaySpeed + flake.phase) * flake.sway) * dt * speedScale;
        if (flake.y > 1.09) flake.y -= 1.18;
        if (flake.x > 1.08) flake.x -= 1.16;
      }
    }

    _drawSnow(ctx, time, front) {
      for (const flake of this.snow) {
        if (flake.front !== front) continue;
        const diameter = flake.size * this.sizeScale;
        const x = flake.x * this.width;
        const y = flake.y * this.height;
        if (x < -diameter || x > this.width + diameter || y < -diameter || y > this.height + diameter) continue;
        const twinkle = 0.72 + 0.28 * Math.sin(time * flake.twSpeed + flake.phase);
        ctx.globalAlpha = clamp(flake.alpha * twinkle, 0, 1);
        ctx.drawImage(this.sprites[flake.color], x - diameter / 2, y - diameter / 2, diameter, diameter);
      }
    }

    _drawGroundGlow(ctx, progress) {
      const strength = smoothstep((progress - 0.07) / 0.5);
      if (strength <= 0.001) return;
      const camera = this._cam;
      const base = this._projectPoint(0, TREE_BOTTOM - 0.045, 0, camera);
      const radius = this.focal / camera.radius * 3.0;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(base.x, base.y);
      ctx.scale(1, 0.225);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      gradient.addColorStop(0, `rgba(255,215,188,${0.15 * strength})`);
      gradient.addColorStop(0.3, `rgba(244,148,165,${0.105 * strength})`);
      gradient.addColorStop(0.64, `rgba(72,211,167,${0.055 * strength})`);
      gradient.addColorStop(1, 'rgba(60,180,150,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    _drawParticles(ctx, time, progress) {
      const cam = this._cam;
      const { ct, st, cp, sp, radius, focal, cx, cy } = cam;
      const spread = this.spread;
      const scale = this.sizeScale;
      const width = this.width;
      const height = this.height;
      const lit = this.isLit;

      for (const q of this.particles) {
        const x1 = q.x * ct - q.z * st;
        const z1 = q.x * st + q.z * ct;
        const centeredY = q.y - TARGET_Y;
        const yr = centeredY * cp - z1 * sp;
        const zr = centeredY * sp + z1 * cp;
        const denominator = Math.max(1, radius - zr);
        const perspective = focal / denominator;
        const targetX = cx + x1 * perspective;
        const targetY = cy - yr * perspective;

        let formed = 0;
        if (lit) {
          const local = clamp((progress - q.delay) / (1 - q.delay), 0, 1);
          formed = local * local * (3 - 2 * local);
        }

        let x = targetX;
        let y = targetY;
        const floating = lit ? 1 - formed : 1;
        if (floating > 0.0001) {
          const dx = targetX - cx;
          const dy = targetY - cy;
          const targetRadius = Math.hypot(dx, dy);
          const targetAngle = Math.atan2(dy, dx);
          const scatterRadius = spread * q.scatterR;
          const orbit = time * q.orbSpeed * floating;
          const angle = targetAngle + q.spin * floating + orbit;
          const breath = 1 + 0.024 * Math.sin(time * 0.38 + q.phase) * floating;
          const radial = targetRadius + (scatterRadius - targetRadius) * floating;
          x = cx + Math.cos(angle) * radial * breath;
          y = cy + Math.sin(angle) * radial * 0.94 * breath;
        }

        const presence = lit ? 0.31 + 0.69 * formed : 0.34;
        const depthAlpha = clamp(0.62 + 0.38 * ((zr + 2) / 4), 0.58, 1.05);
        const shimmer = 1 - q.twAmp + q.twAmp * (0.5 + 0.5 * Math.sin(time * q.twSpeed + q.phase));
        const alpha = q.alpha * presence * depthAlpha * shimmer;
        if (alpha < 0.008) continue;

        const growth = lit ? 0.55 + 0.45 * formed : 0.67;
        const depthScale = radius / denominator;
        const diameter = q.size * scale * depthScale * growth;
        if (x < -diameter || x > width + diameter || y < -diameter || y > height + diameter) continue;

        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.drawImage(this.sprites[q.color], x - diameter / 2, y - diameter / 2, diameter, diameter);
      }
    }

    _ornamentScreenPosition(q, cam, time) {
      const { ct, st, cp, sp, radius, focal, cx, cy } = cam;
      const x1 = q.x * ct - q.z * st;
      const z1 = q.x * st + q.z * ct;
      const centeredY = q.y - TARGET_Y;
      const yr = centeredY * cp - z1 * sp;
      const zr = centeredY * sp + z1 * cp;
      const denominator = Math.max(1, radius - zr);
      const perspective = focal / denominator;
      const targetX = cx + x1 * perspective;
      const targetY = cy - yr * perspective;
      const local = clamp((this.progress - q.delay) / (1 - q.delay), 0, 1);
      const formed = local * local * (3 - 2 * local);
      const floating = 1 - formed;
      let x = targetX;
      let y = targetY;
      if (floating > 0.0001) {
        const dx = targetX - cx;
        const dy = targetY - cy;
        const targetRadius = Math.hypot(dx, dy);
        const targetAngle = Math.atan2(dy, dx);
        const scatterRadius = this.spread * q.scatterR;
        const angle = targetAngle + q.spin * floating + time * q.orbSpeed * floating;
        const radial = targetRadius + (scatterRadius - targetRadius) * floating;
        x = cx + Math.cos(angle) * radial;
        y = cy + Math.sin(angle) * radial * 0.94;
      }
      return {
        x,
        y,
        formed,
        zr,
        depthScale: radius / denominator,
        depthAlpha: clamp(0.62 + 0.38 * ((zr + 2) / 4), 0.58, 1.05)
      };
    }

    _drawOrnaments(ctx, time) {
      if (!this.isLit) return;
      const cam = this._cam;
      const scale = this.sizeScale;
      const projected = [];
      for (const ornament of this.ornaments) {
        const pos = this._ornamentScreenPosition(ornament, cam, time);
        if (pos.formed <= 0.015) continue;
        const shimmer = 0.76 + 0.24 * (0.5 + 0.5 * Math.sin(time * ornament.twSpeed + ornament.phase));
        const absAlpha = clamp(pos.formed * 1.25, 0, 1);
        const growth = 0.34 + 0.66 * pos.formed;
        const diameter = ornament.size * scale * pos.depthScale * growth;
        const alpha = absAlpha * pos.depthAlpha * shimmer;
        projected.push({ ornament, ...pos, diameter, alpha });
      }

      ctx.globalCompositeOperation = 'lighter';
      for (const item of projected) {
        const haloDiameter = item.diameter * 2.55;
        const isRose = item.ornament.color === 'rose' || item.ornament.color === 'ruby';
        ctx.globalAlpha = clamp(item.alpha * (isRose ? 0.215 : 0.29), 0, 1);
        ctx.drawImage(
          this.sprites[item.ornament.color],
          item.x - haloDiameter / 2,
          item.y - haloDiameter / 2,
          haloDiameter,
          haloDiameter
        );
      }

      ctx.globalCompositeOperation = 'source-over';
      for (const item of projected) {
        const sprite = this.baubles[item.ornament.color];
        const diameter = item.diameter;
        ctx.globalAlpha = clamp(item.alpha, 0, 1);
        ctx.drawImage(sprite, item.x - diameter / 2, item.y - diameter / 2, diameter, diameter);
      }
    }

    _drawRay(ctx, angle, halfLength, halfWidth, alpha) {
      ctx.save();
      ctx.rotate(angle);
      const gradient = ctx.createLinearGradient(-halfLength, 0, halfLength, 0);
      gradient.addColorStop(0, 'rgba(255,193,174,0)');
      gradient.addColorStop(0.28, `rgba(255,199,178,${0.14 * alpha})`);
      gradient.addColorStop(0.47, `rgba(255,235,211,${0.62 * alpha})`);
      gradient.addColorStop(0.5, `rgba(255,252,239,${0.96 * alpha})`);
      gradient.addColorStop(0.53, `rgba(255,235,211,${0.62 * alpha})`);
      gradient.addColorStop(0.72, `rgba(255,199,178,${0.14 * alpha})`);
      gradient.addColorStop(1, 'rgba(255,193,174,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(-halfLength, 0);
      ctx.quadraticCurveTo(0, -halfWidth, halfLength, 0);
      ctx.quadraticCurveTo(0, halfWidth, -halfLength, 0);
      ctx.fill();
      ctx.restore();
    }

    _drawStar(ctx, time) {
      if (!this.isLit) return;
      const reveal = smoothstep((this.progress - 0.56) / 0.29);
      if (reveal <= 0.001) return;

      const anchor = this._projectPoint(0, STAR_Y, 0, this._cam);
      const pulse = 0.93 + 0.07 * Math.sin(time * 2.15);
      const baseR = 0.25 * anchor.perspective;
      const visualR = baseR * (0.24 + 0.76 * easeOutCubic(reveal));
      const speed = this.reduceMotion ? 0.28 : 1;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(anchor.x, anchor.y);

      const haloRadius = visualR * 6.4 * pulse;
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloRadius);
      halo.addColorStop(0, `rgba(255,252,237,${0.74 * reveal})`);
      halo.addColorStop(0.11, `rgba(255,228,177,${0.44 * reveal})`);
      halo.addColorStop(0.28, `rgba(255,173,175,${0.19 * reveal})`);
      halo.addColorStop(0.56, `rgba(248,133,160,${0.06 * reveal})`);
      halo.addColorStop(1, 'rgba(248,133,160,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloRadius, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.rotate(Math.sin(time * 0.24 * speed) * 0.075);
      const rayAlpha = reveal * (0.83 + 0.12 * Math.sin(time * 1.72 * speed));
      this._drawRay(ctx, 0, baseR * 3.35 * pulse, baseR * 0.115, rayAlpha);
      this._drawRay(ctx, Math.PI / 2, baseR * 2.04 * pulse, baseR * 0.1, rayAlpha * 0.9);
      this._drawRay(ctx, Math.PI / 4, baseR * 0.96 * pulse, baseR * 0.052, rayAlpha * 0.54);
      this._drawRay(ctx, -Math.PI / 4, baseR * 0.96 * pulse, baseR * 0.052, rayAlpha * 0.54);
      ctx.restore();

      ctx.globalAlpha = reveal;
      ctx.rotate(Math.sin(time * 0.52 * speed) * 0.035);

      const traceStar = (outer, inner) => {
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
          const radius = i % 2 === 0 ? outer : inner;
          const angle = -Math.PI / 2 + i * Math.PI / 5;
          const px = Math.cos(angle) * radius;
          const py = Math.sin(angle) * radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };

      ctx.shadowColor = 'rgba(255,196,132,0.96)';
      ctx.shadowBlur = baseR * 1.05;
      ctx.fillStyle = `rgba(255,211,154,${0.45 * reveal})`;
      traceStar(visualR * 1.16, visualR * 0.53);
      ctx.fill();

      const fill = ctx.createLinearGradient(0, -visualR * 1.08, 0, visualR * 1.0);
      fill.addColorStop(0, '#fffef5');
      fill.addColorStop(0.3, '#fff0c5');
      fill.addColorStop(0.64, '#ffd28d');
      fill.addColorStop(1, '#f6a1aa');
      ctx.fillStyle = fill;
      ctx.shadowBlur = baseR * 0.48;
      traceStar(visualR * 1.08, visualR * 0.49);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,253,242,0.72)';
      ctx.lineWidth = Math.max(0.7, baseR * 0.022);
      ctx.stroke();

      const core = ctx.createRadialGradient(0, 0, 0, 0, 0, visualR * 0.62);
      core.addColorStop(0, 'rgba(255,255,250,1)');
      core.addColorStop(0.28, 'rgba(255,244,211,0.86)');
      core.addColorStop(1, 'rgba(255,214,159,0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, visualR * 0.62, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    _render(time) {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);
      this._cam = this._getCamera();

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      this._drawSnow(ctx, time, false);

      this._drawGroundGlow(ctx, this.progress);

      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1;
      this._drawParticles(ctx, time, this.progress);

      this._drawOrnaments(ctx, time);
      this._drawStar(ctx, time);

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      this._drawSnow(ctx, time, true);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    _frame(now) {
      requestAnimationFrame(this._frame);
      const dt = clamp((now - this.lastFrame) / 1000, 0.001, 0.05);
      this.lastFrame = now;
      const time = (now - this.startedAt) / 1000;

      if (this.isLit) {
        const duration = this.reduceMotion ? 950 : CONFIG.formationDuration;
        this.progress = clamp((now - this.litAt) / duration, 0, 1);
      } else {
        this.progress = 0;
      }

      this.radius += (this.targetRadius - this.radius) * Math.min(1, dt * 8.2);

      if (!this.isDragging && this.pointers.size < 2 && this.isLit) {
        this.theta += this.velTheta * dt;
        this.phi = clamp(this.phi + this.velPhi * dt, -0.07, 0.36);
        const decay = Math.pow(0.055, dt);
        this.velTheta *= decay;
        this.velPhi *= decay;
        const idleSeconds = (performance.now() - this.lastInteraction) / 1000;
        const autoFactor = this.lastInteraction === 0 ? 1 : clamp((idleSeconds - 1.1) / 1.35, 0, 1);
        this.theta += this.autoSpeed * dt * autoFactor * (this.reduceMotion ? 0.24 : 1);
        if (Math.abs(this.theta) > TAU * 2) this.theta %= TAU;
      }

      this._updateSnow(dt, time);
      this._render(time);
    }
  }

  // "Jingle Bells" in A major, arranged for glass music-box bells. The melody is traditional and public domain.
  const MELODY = [
    // Jingle bells, jingle bells
    [0, 73, 1, 0.3], [1, 73, 1, 0.25], [2, 73, 1.9, 0.275],
    [4, 73, 1, 0.29], [5, 73, 1, 0.245], [6, 73, 1.9, 0.275],
    // Jingle all the way
    [8, 73, 1, 0.285], [9, 76, 1, 0.255], [10, 81, 1.45, 0.285], [11.5, 83, 0.5, 0.235], [12, 85, 3.6, 0.28],
    // Oh what fun it is to ride
    [16, 74, 1, 0.27], [17, 74, 1, 0.225], [18, 74, 1, 0.245], [19, 74, 1, 0.225],
    [20, 74, 1, 0.26], [21, 73, 1, 0.23], [22, 73, 1, 0.24], [23, 73, 1, 0.225],
    [24, 73, 1, 0.255], [25, 71, 1, 0.235], [26, 71, 1, 0.23], [27, 73, 1, 0.25],
    [28, 71, 1.85, 0.265], [30, 76, 1.85, 0.255],
    // Second chorus
    [32, 73, 1, 0.3], [33, 73, 1, 0.25], [34, 73, 1.9, 0.275],
    [36, 73, 1, 0.29], [37, 73, 1, 0.245], [38, 73, 1.9, 0.275],
    [40, 73, 1, 0.285], [41, 76, 1, 0.255], [42, 81, 1.45, 0.285], [43.5, 83, 0.5, 0.235], [44, 85, 3.6, 0.28],
    // In a one-horse open sleigh
    [48, 74, 1, 0.27], [49, 74, 1, 0.225], [50, 74, 1, 0.245], [51, 74, 1, 0.225],
    [52, 74, 1, 0.265], [53, 73, 1, 0.23], [54, 73, 1, 0.24], [55, 73, 1, 0.225],
    [56, 76, 1, 0.285], [57, 76, 1, 0.25], [58, 74, 1, 0.255], [59, 71, 1, 0.235],
    [60, 69, 3.6, 0.275]
  ];

  const CHORDS = [
    { root: 45, tones: [57, 61, 64] },
    { root: 45, tones: [57, 61, 64] },
    { root: 45, tones: [57, 61, 64] },
    { root: 45, tones: [57, 61, 64] },
    { root: 50, tones: [57, 62, 66] },
    { root: 45, tones: [57, 61, 64] },
    { root: 40, tones: [56, 59, 62] },
    { root: 40, tones: [56, 59, 62] },
    { root: 45, tones: [57, 61, 64] },
    { root: 45, tones: [57, 61, 64] },
    { root: 45, tones: [57, 61, 64] },
    { root: 45, tones: [57, 61, 64] },
    { root: 50, tones: [57, 62, 66] },
    { root: 45, tones: [57, 61, 64] },
    { root: 40, tones: [56, 59, 62] },
    { root: 45, tones: [57, 61, 64] }
  ];

  const midiToFrequency = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  class StarlightMusic {
    constructor(onChange) {
      this.onChange = onChange || (() => {});
      this.ctx = null;
      this.master = null;
      this.bus = null;
      this.timer = null;
      this.nextLoopAt = 0;
      this.wanted = false;
      this.isPlaying = false;
      this.bpm = 120;
      this.beat = 60 / this.bpm;
      this.barBeats = 4;
      this.loopBeats = CHORDS.length * this.barBeats;
      this.loopLength = this.loopBeats * this.beat;
      this.volume = 0.7;
    }

    _createContext() {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      try {
        const ctx = new AudioCtor();
        const master = ctx.createGain();
        master.gain.value = 0.0001;
        master.connect(ctx.destination);

        const bus = ctx.createGain();
        bus.gain.value = 1;
        bus.connect(master);

        try {
          const length = Math.floor(ctx.sampleRate * 2.7);
          const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
          for (let channel = 0; channel < 2; channel += 1) {
            const data = impulse.getChannelData(channel);
            for (let i = 0; i < length; i += 1) {
              data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.75);
            }
          }
          const convolver = ctx.createConvolver();
          convolver.buffer = impulse;
          const wet = ctx.createGain();
          wet.gain.value = 0.27;
          bus.connect(convolver);
          convolver.connect(wet);
          wet.connect(master);
        } catch (error) {
          // Dry music-box sound still works when convolution is unavailable.
        }

        this.ctx = ctx;
        this.master = master;
        this.bus = bus;
        this.nextLoopAt = 0;
        return true;
      } catch (error) {
        return false;
      }
    }

    async start() {
      this.wanted = true;
      if (!this.ctx && !this._createContext()) {
        this.wanted = false;
        this.onChange(false);
        return false;
      }
      try {
        await this.ctx.resume();
      } catch (error) {
        this.wanted = false;
        this.isPlaying = false;
        this.onChange(false);
        return false;
      }
      if (!this.wanted) return false;
      if (!this.isPlaying) {
        const ctx = this.ctx;
        const now = ctx.currentTime;
        this.isPlaying = true;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
        this.master.gain.exponentialRampToValueAtTime(this.volume, now + 0.38);
        if (this.nextLoopAt < now + 0.08) this.nextLoopAt = now + 0.14;
        this._scheduleAhead();
        this.timer = window.setInterval(() => this._scheduleAhead(), 120);
        this.onChange(true);
      }
      return true;
    }

    toggle() {
      if (this.isPlaying) {
        this._mute();
      } else {
        this.start();
      }
    }

    _mute() {
      this.wanted = false;
      this.isPlaying = false;
      if (this.timer) {
        window.clearInterval(this.timer);
        this.timer = null;
      }
      this.onChange(false);
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
      this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      window.setTimeout(() => {
        if (!this.wanted && this.ctx) this.ctx.suspend().catch(() => {});
      }, 190);
    }

    stop() {
      this.wanted = false;
      this.isPlaying = false;
      if (this.timer) {
        window.clearInterval(this.timer);
        this.timer = null;
      }
      const ctx = this.ctx;
      this.ctx = null;
      this.master = null;
      this.bus = null;
      if (ctx) ctx.close().catch(() => {});
      this.onChange(false);
    }

    _scheduleAhead() {
      if (!this.isPlaying || !this.ctx) return;
      while (this.nextLoopAt < this.ctx.currentTime + 0.72) {
        this._scheduleLoop(this.nextLoopAt);
        this.nextLoopAt += this.loopLength;
      }
    }

    _scheduleLoop(start) {
      for (const [beat, midi, duration, velocity] of MELODY) {
        this._bell(midiToFrequency(midi), start + beat * this.beat, duration * this.beat, velocity, 'glass');
      }

      for (let bar = 0; bar < CHORDS.length; bar += 1) {
        const chord = CHORDS[bar];
        const barStart = start + bar * this.barBeats * this.beat;
        this._bell(midiToFrequency(chord.root), barStart, this.beat * 2.4, 0.21, 'low');
        this._bell(midiToFrequency(chord.root + 7), barStart + 2 * this.beat, this.beat * 1.8, 0.105, 'low');
        this._pad(chord.tones, barStart, this.beat * this.barBeats, 0.011);

        const pattern = [
          [0, chord.tones[0], 0.074],
          [0.5, chord.tones[1], 0.052],
          [1, chord.tones[2], 0.06],
          [1.5, chord.tones[1], 0.046],
          [2, chord.tones[0], 0.058],
          [2.5, chord.tones[1], 0.046],
          [3, chord.tones[2], 0.055],
          [3.5, chord.tones[1], 0.044]
        ];
        for (const [offset, midi, velocity] of pattern) {
          this._bell(midiToFrequency(midi), barStart + offset * this.beat, this.beat * 0.5, velocity, 'soft');
        }
      }
    }

    _bell(frequency, when, duration, velocity, voice) {
      if (!this.ctx || !this.bus) return;
      const ctx = this.ctx;
      const isLow = voice === 'low';
      const isGlass = voice === 'glass';
      const partials = isLow
        ? [
            { ratio: 1, level: 0.9, decay: 2.05, type: 'sine', detune: 0 },
            { ratio: 2.002, level: 0.16, decay: 0.82, type: 'sine', detune: 2 }
          ]
        : [
            { ratio: 1, level: 1, decay: isGlass ? 2.05 : 1.45, type: 'sine', detune: 0 },
            { ratio: 2.006, level: isGlass ? 0.26 : 0.19, decay: isGlass ? 0.92 : 0.63, type: 'sine', detune: 2.5 },
            { ratio: 3.012, level: isGlass ? 0.085 : 0.06, decay: 0.43, type: 'sine', detune: -2 }
          ];

      for (const partial of partials) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = partial.type;
        osc.frequency.setValueAtTime(frequency * partial.ratio, when);
        osc.detune.setValueAtTime(partial.detune, when);
        const peak = Math.max(0.0002, velocity * partial.level);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.linearRampToValueAtTime(peak, when + 0.007);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + partial.decay);
        osc.connect(gain);
        gain.connect(this.bus);
        osc.start(when);
        osc.stop(when + partial.decay + 0.04);
      }
    }

    _pad(midiNotes, when, duration, level) {
      if (!this.ctx || !this.bus) return;
      const ctx = this.ctx;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1050, when);
      filter.Q.setValueAtTime(0.45, when);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(level, when + 0.72);
      gain.gain.setValueAtTime(level, when + Math.max(0.8, duration - 0.3));
      gain.gain.linearRampToValueAtTime(0.0001, when + duration + 0.95);
      filter.connect(gain);
      gain.connect(this.bus);

      for (const midi of midiNotes) {
        const frequency = midiToFrequency(midi);
        for (const detune of [-5, 5]) {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(frequency, when);
          osc.detune.setValueAtTime(detune, when);
          osc.connect(filter);
          osc.start(when);
          osc.stop(when + duration + 1.02);
        }
      }
    }
  }

  function bootstrap() {
    const intro = document.getElementById('intro-overlay');
    const nameInput = document.getElementById('name-input');
    const inputHint = document.getElementById('input-hint');
    const lightButton = document.getElementById('light-btn');
    const musicButton = document.getElementById('music-btn');
    const replayButton = document.getElementById('replay-btn');
    const dragHint = document.getElementById('drag-hint');
    const greeting = document.getElementById('greeting-overlay');
    const greetTitle = document.getElementById('greet-title');
    const greetWish = document.getElementById('greet-wish');
    const greetSign = document.getElementById('greet-sign');
    const baseTitle = document.title;
    const timers = [];
    let transitioning = false;
    let lastWish = -1;

    inputHint.setAttribute('aria-hidden', 'true');

    const scene = new StarlightScene(document.getElementById('scene'));
    const music = new StarlightMusic((playing) => {
      musicButton.classList.toggle('is-muted', !playing);
      musicButton.setAttribute('aria-label', playing ? '暂停背景音乐' : '播放背景音乐');
      musicButton.title = playing ? '暂停音乐' : '播放音乐';
    });

    const later = (callback, delay) => {
      const id = window.setTimeout(callback, delay);
      timers.push(id);
      return id;
    };

    const clearTimers = () => {
      while (timers.length) window.clearTimeout(timers.pop());
    };

    const chooseWish = () => {
      let index = Math.floor(Math.random() * CONFIG.wishQuotes.length);
      if (index === lastWish) index = (index + 1) % CONFIG.wishQuotes.length;
      lastWish = index;
      return CONFIG.wishQuotes[index];
    };

    const showInputError = () => {
      nameInput.classList.remove('shake');
      void nameInput.offsetWidth;
      nameInput.classList.add('is-error', 'shake');
      inputHint.classList.add('is-visible');
      inputHint.setAttribute('aria-hidden', 'false');
      nameInput.focus({ preventScroll: true });
    };

    const clearInputError = () => {
      nameInput.classList.remove('is-error', 'shake');
      inputHint.classList.remove('is-visible');
      inputHint.setAttribute('aria-hidden', 'true');
    };

    const lightUp = () => {
      if (transitioning) return;
      const recipient = nameInput.value.trim().replace(/\s+/g, ' ');
      if (!recipient) {
        showInputError();
        return;
      }

      transitioning = true;
      music.start();
      lightButton.disabled = true;
      nameInput.blur();

      greetTitle.textContent = `${recipient}，圣诞快乐`;
      greetTitle.classList.toggle('is-long', recipient.length > 16);
      greetWish.textContent = chooseWish();
      greetSign.textContent = `来自 ${CONFIG.senderName} 的冬日来信`;
      document.title = `${recipient}，圣诞快乐 · ${CONFIG.senderName}`;

      // Greeting lines rest 17 px below their final position before revealing.
      const eyebrowTop = greeting.querySelector('.greeting__eyebrow').getBoundingClientRect().top - 17;
      scene.setGreetingBoundary(eyebrowTop);

      intro.classList.add('is-leaving');
      intro.setAttribute('aria-hidden', 'true');
      scene.lightUp();

      const reduce = scene.reduceMotion;
      later(() => {
        musicButton.classList.add('is-visible');
        replayButton.classList.add('is-visible');
      }, reduce ? 160 : 620);
      later(() => greeting.classList.add('is-visible'), reduce ? 420 : 2180);
      later(() => dragHint.classList.add('is-visible'), reduce ? 800 : 3450);
      later(() => dragHint.classList.remove('is-visible'), reduce ? 3000 : 7900);
    };

    const resetCard = () => {
      if (!transitioning) return;
      clearTimers();
      transitioning = false;
      music.stop();
      greeting.classList.remove('is-visible');
      musicButton.classList.remove('is-visible');
      replayButton.classList.remove('is-visible');
      dragHint.classList.remove('is-visible');
      scene.reset();
      lightButton.disabled = false;
      nameInput.value = '';
      clearInputError();
      document.title = baseTitle;
      intro.removeAttribute('aria-hidden');
      intro.classList.remove('is-leaving');
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        later(() => nameInput.focus({ preventScroll: true }), 960);
      }
    };

    nameInput.addEventListener('input', () => {
      if (nameInput.value.trim()) clearInputError();
      else {
        nameInput.classList.remove('is-error');
        inputHint.classList.remove('is-visible');
        inputHint.setAttribute('aria-hidden', 'true');
      }
    });

    nameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        lightUp();
      }
    });

    lightButton.addEventListener('click', lightUp);
    musicButton.addEventListener('click', () => music.toggle());
    replayButton.addEventListener('click', resetCard);

    const presetRecipient = new URLSearchParams(window.location.search).get('to');
    if (presetRecipient) nameInput.value = presetRecipient.trim().slice(0, 24);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
