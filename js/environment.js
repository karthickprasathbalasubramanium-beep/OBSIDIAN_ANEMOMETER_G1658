// Builds cached procedural volcanic scenery and renders its parallax layers.

const ENVIRONMENT_WIDTH = 1600;
const ENVIRONMENT_HEIGHT = 900;

function createRandom(seed) {
  let value = seed >>> 0;

  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function createCanvasLayer(
  draw,
  width = ENVIRONMENT_WIDTH,
  height = ENVIRONMENT_HEIGHT,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Unable to create a procedural environment layer.");
  }

  draw(context);
  return canvas;
}

class VolcanicEnvironment {
  constructor(options = {}) {
    const intensity = options.intensity === undefined ? 0.75 : options.intensity;
    this.setIntensity(intensity);
    this.sky = createCanvasLayer((context) => this.drawSky(context));
    this.horizonGlow = createCanvasLayer((context) =>
      this.drawHorizonGlow(context),
    );
    this.layers = [
      {
        canvas: createCanvasLayer((context) =>
          this.drawRidge(context, {
            baseY: 684,
            fill: "#211e29",
            highlight: "rgba(151, 116, 117, 0.18)",
            roughness: 6,
            seed: 104,
            peaks: [
              { center: 0.05, height: 128, width: 0.105 },
              { center: 0.2, height: 198, width: 0.14 },
              { center: 0.4, height: 132, width: 0.115 },
              { center: 0.58, height: 170, width: 0.12 },
              { center: 0.78, height: 208, width: 0.15 },
              { center: 0.96, height: 150, width: 0.12 },
            ],
          }),
        ),
        speed: 1.2,
      },
      {
        canvas: createCanvasLayer((context) =>
          this.drawRidge(context, {
            baseY: 768,
            fill: "#17161d",
            highlight: "rgba(163, 111, 91, 0.16)",
            roughness: 9,
            seed: 347,
            peaks: [
              { center: 0.02, height: 94, width: 0.08 },
              { center: 0.16, height: 128, width: 0.095 },
              { center: 0.35, height: 86, width: 0.075 },
              { center: 0.52, height: 142, width: 0.11 },
              { center: 0.73, height: 100, width: 0.09 },
              { center: 0.91, height: 132, width: 0.1 },
            ],
          }),
        ),
        speed: 3.1,
      },
      {
        canvas: createCanvasLayer((context) => this.drawForeground(context)),
        speed: 6.4,
      },
    ];

    this.lavaPaths = this.createLavaPaths();
    this.lavaGlow = createCanvasLayer(
      (context) => {
        context.scale(0.5, 0.5);
        this.drawLavaBase(context);
      },
      ENVIRONMENT_WIDTH / 2,
      ENVIRONMENT_HEIGHT / 2,
    );
    this.farFog = this.createFogLayer(263, 475, 625, 7);
    this.nearFog = this.createFogLayer(719, 620, 790, 9);
    this.smokeSprite = this.createSmokeSprite();
    this.emberSprite = this.createEmberSprite();
    this.vignette = createCanvasLayer(
      (context) => this.drawVignette(context),
      ENVIRONMENT_WIDTH / 2,
      ENVIRONMENT_HEIGHT / 2,
    );
    this.smokeVents = [
      { x: 690, y: 765, phase: 0.14 },
      { x: 850, y: 710, phase: 0.48 },
      { x: 1080, y: 790, phase: 0.79 },
    ];
  }

  setIntensity(intensity) {
    if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
      throw new RangeError(
        "Atmospheric effect intensity must be between zero and one.",
      );
    }

    this.effectIntensity = intensity;
  }

  createFogLayer(seed, minimumY, maximumY, count) {
    return createCanvasLayer(
      (context) => {
        context.scale(0.5, 0.5);
        const random = createRandom(seed);

        for (let index = 0; index < count; index += 1) {
          const x = random() * ENVIRONMENT_WIDTH;
          const y = minimumY + random() * (maximumY - minimumY);
          const radius = 150 + random() * 210;

          context.save();
          context.translate(x, y);
          context.scale(1, 0.28 + random() * 0.2);
          const fog = context.createRadialGradient(0, 0, 0, 0, 0, radius);
          fog.addColorStop(0, "rgba(181, 184, 194, 0.14)");
          fog.addColorStop(0.42, "rgba(164, 169, 180, 0.08)");
          fog.addColorStop(1, "rgba(140, 148, 160, 0)");
          context.fillStyle = fog;
          context.beginPath();
          context.arc(0, 0, radius, 0, Math.PI * 2);
          context.fill();
          context.restore();
        }
      },
      ENVIRONMENT_WIDTH / 2,
      ENVIRONMENT_HEIGHT / 2,
    );
  }

  createSmokeSprite() {
    return createCanvasLayer(
      (context) => {
        const smoke = context.createRadialGradient(48, 48, 2, 48, 48, 46);
        smoke.addColorStop(0, "rgba(172, 172, 180, 0.19)");
        smoke.addColorStop(0.42, "rgba(144, 146, 156, 0.12)");
        smoke.addColorStop(1, "rgba(117, 121, 132, 0)");
        context.fillStyle = smoke;
        context.fillRect(0, 0, 96, 96);
      },
      96,
      96,
    );
  }

  createEmberSprite() {
    return createCanvasLayer(
      (context) => {
        const ember = context.createRadialGradient(16, 16, 0, 16, 16, 16);
        ember.addColorStop(0, "rgba(255, 242, 178, 0.95)");
        ember.addColorStop(0.18, "rgba(255, 165, 75, 0.86)");
        ember.addColorStop(0.5, "rgba(243, 76, 35, 0.38)");
        ember.addColorStop(1, "rgba(243, 76, 35, 0)");
        context.fillStyle = ember;
        context.fillRect(0, 0, 32, 32);
      },
      32,
      32,
    );
  }

  drawVignette(context) {
    context.scale(0.5, 0.5);
    const vignette = context.createRadialGradient(
      ENVIRONMENT_WIDTH / 2,
      ENVIRONMENT_HEIGHT / 2,
      260,
      ENVIRONMENT_WIDTH / 2,
      ENVIRONMENT_HEIGHT / 2,
      980,
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(0.65, "rgba(0, 0, 0, 0.08)");
    vignette.addColorStop(1, "rgba(0, 0, 0, 0.46)");
    context.fillStyle = vignette;
    context.fillRect(0, 0, ENVIRONMENT_WIDTH, ENVIRONMENT_HEIGHT);
  }

  drawSky(context) {
    const sky = context.createLinearGradient(0, 0, 0, ENVIRONMENT_HEIGHT);
    sky.addColorStop(0, "#090b14");
    sky.addColorStop(0.43, "#17151e");
    sky.addColorStop(0.72, "#302027");
    sky.addColorStop(1, "#171316");
    context.fillStyle = sky;
    context.fillRect(0, 0, ENVIRONMENT_WIDTH, ENVIRONMENT_HEIGHT);

    const random = createRandom(8841);
    for (let index = 0; index < 115; index += 1) {
      const x = random() * ENVIRONMENT_WIDTH;
      const y = random() * 450;
      const radius = 0.35 + random() * 1.1;

      context.globalAlpha = 0.12 + random() * 0.38;
      context.fillStyle = index % 8 === 0 ? "#ffc18e" : "#c3c0d0";
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;

    const haze = context.createLinearGradient(0, 470, 0, 740);
    haze.addColorStop(0, "rgba(236, 100, 54, 0)");
    haze.addColorStop(0.55, "rgba(207, 72, 43, 0.09)");
    haze.addColorStop(1, "rgba(101, 47, 42, 0)");
    context.fillStyle = haze;
    context.fillRect(0, 470, ENVIRONMENT_WIDTH, 270);
  }

  drawHorizonGlow(context) {
    const glow = context.createRadialGradient(
      ENVIRONMENT_WIDTH * 0.51,
      622,
      12,
      ENVIRONMENT_WIDTH * 0.51,
      622,
      570,
    );
    glow.addColorStop(0, "rgba(255, 104, 49, 0.34)");
    glow.addColorStop(0.35, "rgba(201, 66, 38, 0.18)");
    glow.addColorStop(1, "rgba(154, 49, 35, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, ENVIRONMENT_WIDTH, ENVIRONMENT_HEIGHT);
  }

  drawRidge(context, { baseY, fill, highlight, roughness, seed, peaks }) {
    const ridgeY = (x) => {
      const position = x / ENVIRONMENT_WIDTH;
      let peakHeight = 0;

      for (const peak of peaks) {
        const difference = Math.abs(position - peak.center);
        const distance = Math.min(difference, 1 - difference);
        const influence = distance / peak.width;
        peakHeight += peak.height * Math.exp(-influence * influence * 2.1);
      }

      const detail =
        Math.sin(position * Math.PI * 2 * 17 + seed) * roughness +
        Math.sin(position * Math.PI * 2 * 39 + seed * 0.7) * roughness * 0.32;
      return baseY - peakHeight + detail;
    };

    const ridge = new Path2D();
    ridge.moveTo(0, ENVIRONMENT_HEIGHT);
    ridge.lineTo(0, ridgeY(0));
    for (let x = 8; x < ENVIRONMENT_WIDTH; x += 8) {
      ridge.lineTo(x, ridgeY(x));
    }
    ridge.lineTo(ENVIRONMENT_WIDTH, ridgeY(ENVIRONMENT_WIDTH));
    ridge.lineTo(ENVIRONMENT_WIDTH, ENVIRONMENT_HEIGHT);
    ridge.closePath();

    context.fillStyle = fill;
    context.fill(ridge);

    context.beginPath();
    context.moveTo(0, ridgeY(0));
    for (let x = 8; x <= ENVIRONMENT_WIDTH; x += 8) {
      context.lineTo(x, ridgeY(x));
    }
    context.strokeStyle = highlight;
    context.lineWidth = 1.5;
    context.stroke();
  }

  drawForeground(context) {
    this.drawRidge(context, {
      baseY: 838,
      fill: "#0d0d11",
      highlight: "rgba(169, 99, 73, 0.22)",
      roughness: 15,
      seed: 798,
      peaks: [
        { center: 0.03, height: 97, width: 0.08 },
        { center: 0.19, height: 86, width: 0.08 },
        { center: 0.38, height: 106, width: 0.09 },
        { center: 0.61, height: 82, width: 0.075 },
        { center: 0.81, height: 118, width: 0.1 },
        { center: 0.98, height: 90, width: 0.08 },
      ],
    });

    const random = createRandom(5512);
    for (let index = 0; index < 95; index += 1) {
      const x = random() * ENVIRONMENT_WIDTH;
      const y = 770 + random() * 150;
      const width = 8 + random() * 36;
      const height = 4 + random() * 18;

      for (const tileOffset of [
        -ENVIRONMENT_WIDTH,
        0,
        ENVIRONMENT_WIDTH,
      ]) {
        const tileX = x + tileOffset;
        context.beginPath();
        context.moveTo(tileX - width, y);
        context.lineTo(tileX - width * 0.18, y - height);
        context.lineTo(tileX + width * 0.38, y - height * 0.4);
        context.lineTo(tileX + width, y + height * 0.25);
        context.closePath();
        context.fillStyle = index % 4 === 0 ? "#141317" : "#101014";
        context.fill();

        if (index % 3 === 0) {
          context.beginPath();
          context.moveTo(tileX - width * 0.18, y - height);
          context.lineTo(tileX + width * 0.15, y - height * 0.1);
          context.strokeStyle = "rgba(163, 110, 91, 0.15)";
          context.lineWidth = 1;
          context.stroke();
        }
      }
    }
  }

  createLavaPaths() {
    const mainRiver = new Path2D();
    mainRiver.moveTo(818, 596);
    mainRiver.bezierCurveTo(884, 644, 820, 687, 882, 728);
    mainRiver.bezierCurveTo(952, 777, 818, 813, 860, 866);
    mainRiver.bezierCurveTo(879, 887, 821, 900, 815, 925);

    const leftBranch = new Path2D();
    leftBranch.moveTo(873, 727);
    leftBranch.bezierCurveTo(808, 752, 783, 778, 715, 792);
    leftBranch.bezierCurveTo(676, 800, 680, 832, 635, 858);
    leftBranch.bezierCurveTo(612, 873, 604, 895, 570, 925);

    const rightBranch = new Path2D();
    rightBranch.moveTo(891, 754);
    rightBranch.bezierCurveTo(976, 765, 1001, 798, 1054, 810);
    rightBranch.bezierCurveTo(1110, 825, 1106, 867, 1174, 892);
    rightBranch.bezierCurveTo(1196, 901, 1207, 913, 1235, 930);

    return [mainRiver, leftBranch, rightBranch];
  }

  drawParallaxLayer(context, layer, elapsedSeconds) {
    const offset = (elapsedSeconds * layer.speed) % ENVIRONMENT_WIDTH;
    context.drawImage(layer.canvas, -offset, 0);
    context.drawImage(layer.canvas, ENVIRONMENT_WIDTH - offset, 0);
  }

  drawLavaBase(context) {
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.shadowColor = "#ff481c";
    context.shadowBlur = 35;
    context.strokeStyle = "#ee4c23";
    context.lineWidth = 34;
    for (const path of this.lavaPaths) {
      context.stroke(path);
    }
    context.shadowBlur = 0;
    context.strokeStyle = "#b83c24";
    context.lineWidth = 20;
    for (const path of this.lavaPaths) {
      context.stroke(path);
    }
    context.strokeStyle = "#f36a30";
    context.lineWidth = 11;
    for (const path of this.lavaPaths) {
      context.stroke(path);
    }
    context.restore();
  }

  drawLava(context, elapsedSeconds) {
    if (this.effectIntensity === 0) {
      return;
    }

    const pulse = 0.76 + Math.sin(elapsedSeconds * 1.35) * 0.12;
    context.save();
    context.globalCompositeOperation = "screen";
    context.globalAlpha = this.effectIntensity * pulse;
    context.drawImage(
      this.lavaGlow,
      0,
      0,
      ENVIRONMENT_WIDTH,
      ENVIRONMENT_HEIGHT,
    );
    context.globalCompositeOperation = "source-over";
    context.globalAlpha = this.effectIntensity * 0.78;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#ffc17a";
    context.lineWidth = 2;
    context.setLineDash([14, 30]);
    context.lineDashOffset = -(elapsedSeconds * 25);
    for (const path of this.lavaPaths) {
      context.stroke(path);
    }
    context.restore();
  }

  drawFog(context, layer, elapsedSeconds, speed, phase, opacity) {
    if (this.effectIntensity === 0) {
      return;
    }

    context.save();
    context.globalCompositeOperation = "screen";
    context.globalAlpha = this.effectIntensity * opacity;
    const drift = Math.sin(elapsedSeconds * speed + phase) * 24;
    context.drawImage(
      layer,
      drift,
      0,
      ENVIRONMENT_WIDTH,
      ENVIRONMENT_HEIGHT,
    );
    context.restore();
  }

  drawSmoke(context, elapsedSeconds) {
    if (this.effectIntensity === 0) {
      return;
    }

    context.save();
    context.globalCompositeOperation = "screen";
    for (const vent of this.smokeVents) {
      for (let puff = 0; puff < 4; puff += 1) {
        const cycle =
          (elapsedSeconds * 0.06 + vent.phase + puff * 0.24) % 1;
        const fade = Math.sin(cycle * Math.PI);
        const size = 38 + cycle * 66;
        const x =
          vent.x +
          Math.sin(elapsedSeconds * 0.18 + vent.phase + puff) * 24 -
          size / 2;
        const y = vent.y - cycle * 150 - size / 2;

        context.globalAlpha = this.effectIntensity * fade * 0.42;
        context.drawImage(this.smokeSprite, x, y, size, size);
      }
    }
    context.restore();
  }

  renderEmbers(context, particles, elapsedSeconds) {
    if (this.effectIntensity === 0) {
      return;
    }

    context.save();
    context.globalCompositeOperation = "screen";
    for (const particle of particles) {
      const flicker =
        0.65 + Math.sin(elapsedSeconds * 1.8 + particle.phase) * 0.35;
      const size = 7 + particle.radius * 5;

      context.globalAlpha =
        this.effectIntensity * particle.opacity * flicker;
      context.drawImage(
        this.emberSprite,
        particle.x * ENVIRONMENT_WIDTH - size / 2,
        particle.y * ENVIRONMENT_HEIGHT - size / 2,
        size,
        size,
      );
    }
    context.restore();
  }

  renderScreenEffects(context) {
    if (this.effectIntensity === 0) {
      return;
    }

    context.save();
    context.globalAlpha = this.effectIntensity * 0.38;
    context.drawImage(
      this.vignette,
      0,
      0,
      ENVIRONMENT_WIDTH,
      ENVIRONMENT_HEIGHT,
    );
    context.restore();
  }

  render(context, elapsedSeconds) {
    context.drawImage(this.sky, 0, 0);

    context.save();
    context.globalAlpha =
      this.effectIntensity * (0.65 + Math.sin(elapsedSeconds * 0.6) * 0.08);
    context.drawImage(this.horizonGlow, 0, 0);
    context.restore();

    this.drawFog(context, this.farFog, elapsedSeconds, 0.025, 0, 0.62);
    this.drawParallaxLayer(context, this.layers[0], elapsedSeconds);
    this.drawFog(context, this.nearFog, elapsedSeconds, 0.04, 1.3, 0.55);
    this.drawParallaxLayer(context, this.layers[1], elapsedSeconds);
    this.drawParallaxLayer(context, this.layers[2], elapsedSeconds);
    this.drawLava(context, elapsedSeconds);
    this.drawSmoke(context, elapsedSeconds);
  }
}

window.VolcanicEnvironment = VolcanicEnvironment;
