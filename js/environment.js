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

function createCanvasLayer(draw) {
  const canvas = document.createElement("canvas");
  canvas.width = ENVIRONMENT_WIDTH;
  canvas.height = ENVIRONMENT_HEIGHT;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Unable to create a procedural environment layer.");
  }

  draw(context);
  return canvas;
}

class VolcanicEnvironment {
  constructor() {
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

  drawLava(context, elapsedSeconds) {
    const pulse = 0.8 + Math.sin(elapsedSeconds * 1.35) * 0.12;

    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";

    context.globalAlpha = 0.68 + pulse * 0.12;
    context.shadowColor = "#ff481c";
    context.shadowBlur = 35;
    context.strokeStyle = "#ee4c23";
    context.lineWidth = 34;
    for (const path of this.lavaPaths) {
      context.stroke(path);
    }

    context.shadowBlur = 0;
    context.globalAlpha = 0.9;
    context.strokeStyle = "#b83c24";
    context.lineWidth = 20;
    for (const path of this.lavaPaths) {
      context.stroke(path);
    }

    context.globalAlpha = 0.82;
    context.strokeStyle = "#f36a30";
    context.lineWidth = 11;
    for (const path of this.lavaPaths) {
      context.stroke(path);
    }

    context.globalAlpha = 0.85;
    context.strokeStyle = "#ffc17a";
    context.lineWidth = 2;
    context.setLineDash([14, 30]);
    context.lineDashOffset = -(elapsedSeconds * 25);
    for (const path of this.lavaPaths) {
      context.stroke(path);
    }

    context.restore();
  }

  render(context, elapsedSeconds) {
    context.drawImage(this.sky, 0, 0);

    context.save();
    context.globalAlpha = 0.65 + Math.sin(elapsedSeconds * 0.6) * 0.08;
    context.drawImage(this.horizonGlow, 0, 0);
    context.restore();

    for (const layer of this.layers) {
      this.drawParallaxLayer(context, layer, elapsedSeconds);
    }

    this.drawLava(context, elapsedSeconds);
  }
}

window.VolcanicEnvironment = VolcanicEnvironment;
