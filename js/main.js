// Initializes the responsive canvas, loading screen, and animation lifecycle.

const SCENE_WIDTH = 1600;
const SCENE_HEIGHT = 900;
const STARTUP_DURATION = 1.4;
const MAX_DELTA_SECONDS = 0.05;
const MAX_PIXEL_RATIO = 2;

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d", { alpha: false });

    if (!this.context) {
      throw new Error("Unable to initialize the game canvas 2D context.");
    }

    this.width = 0;
    this.height = 0;
    this.pixelRatio = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.elapsedSeconds = 0;
    this.startupElapsed = 0;
    this.isReady = false;
    this.previousTimestamp = null;
    this.animationFrameId = null;
    this.isRunning = false;

    this.handleResize = this.handleResize.bind(this);
    this.frame = this.frame.bind(this);
  }

  initialize() {
    if (this.isRunning) {
      return;
    }

    window.addEventListener("resize", this.handleResize, { passive: true });
    this.handleResize();
    this.isRunning = true;
    this.animationFrameId = window.requestAnimationFrame(this.frame);
  }

  handleResize() {
    const viewportWidth = Math.max(1, window.innerWidth);
    const viewportHeight = Math.max(1, window.innerHeight);

    this.pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    this.width = viewportWidth;
    this.height = viewportHeight;

    const backingWidth = Math.round(viewportWidth * this.pixelRatio);
    const backingHeight = Math.round(viewportHeight * this.pixelRatio);

    if (this.canvas.width !== backingWidth || this.canvas.height !== backingHeight) {
      this.canvas.width = backingWidth;
      this.canvas.height = backingHeight;
    }

    this.scale = Math.min(
      viewportWidth / SCENE_WIDTH,
      viewportHeight / SCENE_HEIGHT,
    );
    this.offsetX = (viewportWidth - SCENE_WIDTH * this.scale) / 2;
    this.offsetY = (viewportHeight - SCENE_HEIGHT * this.scale) / 2;
  }

  frame(timestamp) {
    if (!this.isRunning) {
      return;
    }

    const deltaTime =
      this.previousTimestamp === null
        ? 0
        : Math.min((timestamp - this.previousTimestamp) / 1000, MAX_DELTA_SECONDS);

    this.previousTimestamp = timestamp;
    this.update(deltaTime);
    this.render();
    this.animationFrameId = window.requestAnimationFrame(this.frame);
  }

  update(deltaTime) {
    this.elapsedSeconds += deltaTime;

    if (!this.isReady) {
      this.startupElapsed = Math.min(
        this.startupElapsed + deltaTime,
        STARTUP_DURATION,
      );
      this.isReady = this.startupElapsed >= STARTUP_DURATION;
    }
  }

  render() {
    const context = this.context;

    context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    context.clearRect(0, 0, this.width, this.height);
    this.renderAmbientBackground();

    context.save();
    context.translate(this.offsetX, this.offsetY);
    context.scale(this.scale, this.scale);
    this.renderScene();
    context.restore();
  }

  renderAmbientBackground() {
    const context = this.context;
    const pulse = 0.5 + Math.sin(this.elapsedSeconds * 0.7) * 0.5;
    const glowAlpha = 0.055 + pulse * 0.025;
    const glowRadius = Math.max(this.width, this.height) * 0.58;

    context.fillStyle = "#09090b";
    context.fillRect(0, 0, this.width, this.height);

    const leftGlow = context.createRadialGradient(
      this.width * 0.08,
      this.height * 0.94,
      0,
      this.width * 0.08,
      this.height * 0.94,
      glowRadius,
    );
    leftGlow.addColorStop(0, `rgba(211, 70, 22, ${glowAlpha})`);
    leftGlow.addColorStop(1, "rgba(211, 70, 22, 0)");
    context.fillStyle = leftGlow;
    context.fillRect(0, 0, this.width, this.height);

    const rightGlow = context.createRadialGradient(
      this.width * 0.92,
      this.height * 0.92,
      0,
      this.width * 0.92,
      this.height * 0.92,
      glowRadius,
    );
    rightGlow.addColorStop(0, `rgba(255, 112, 42, ${glowAlpha * 0.7})`);
    rightGlow.addColorStop(1, "rgba(255, 112, 42, 0)");
    context.fillStyle = rightGlow;
    context.fillRect(0, 0, this.width, this.height);
  }

  renderScene() {
    const context = this.context;
    const sceneGradient = context.createLinearGradient(0, 0, 0, SCENE_HEIGHT);
    sceneGradient.addColorStop(0, "#111114");
    sceneGradient.addColorStop(0.55, "#0b0b0e");
    sceneGradient.addColorStop(1, "#100c0b");
    context.fillStyle = sceneGradient;
    context.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);

    this.renderFrameDetails();
    this.renderTitle();
    this.renderLoadingStatus();
  }

  renderFrameDetails() {
    const context = this.context;

    context.save();
    context.strokeStyle = "rgba(196, 177, 161, 0.13)";
    context.lineWidth = 1;
    context.strokeRect(54.5, 54.5, SCENE_WIDTH - 109, SCENE_HEIGHT - 109);

    context.strokeStyle = "rgba(242, 105, 48, 0.35)";
    context.beginPath();
    context.moveTo(54, 174);
    context.lineTo(54, 222);
    context.moveTo(SCENE_WIDTH - 54, SCENE_HEIGHT - 222);
    context.lineTo(SCENE_WIDTH - 54, SCENE_HEIGHT - 174);
    context.stroke();

    context.fillStyle = "rgba(231, 218, 204, 0.46)";
    context.font = '500 12px "Segoe UI", Arial, sans-serif';
    context.textAlign = "left";
    context.letterSpacing = "2px";
    context.fillText("G1658  /  FIELD SYSTEM", 86, 96);
    context.textAlign = "right";
    context.fillText("CANVAS FOUNDATION  ·  02", SCENE_WIDTH - 86, 96);
    context.restore();
  }

  renderTitle() {
    const context = this.context;
    const glow = 0.62 + Math.sin(this.elapsedSeconds * 1.1) * 0.08;

    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";

    context.fillStyle = "rgba(234, 117, 67, 0.8)";
    context.font = '500 13px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "4px";
    context.fillText("ATMOSPHERIC RESEARCH DIVISION", SCENE_WIDTH / 2, 330);

    context.shadowColor = `rgba(231, 92, 40, ${glow * 0.35})`;
    context.shadowBlur = 34;
    context.fillStyle = "#f0eee9";
    context.font = '600 52px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "2px";
    context.fillText(
      "G1658 - OBSIDIAN ANEMOMETER",
      SCENE_WIDTH / 2,
      414,
      SCENE_WIDTH - 160,
    );
    context.shadowBlur = 0;

    context.fillStyle = "rgba(205, 195, 183, 0.68)";
    context.font = '400 14px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "3px";
    context.fillText("A CANVAS EXPERIENCE IN PREPARATION", SCENE_WIDTH / 2, 466);

    context.strokeStyle = "rgba(226, 105, 56, 0.52)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(SCENE_WIDTH / 2 - 85, 510);
    context.lineTo(SCENE_WIDTH / 2 + 85, 510);
    context.stroke();
    context.restore();
  }

  renderLoadingStatus() {
    const context = this.context;
    const progress = this.startupElapsed / STARTUP_DURATION;
    const barWidth = 360;
    const barX = (SCENE_WIDTH - barWidth) / 2;
    const barY = 572;

    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "rgba(226, 218, 209, 0.78)";
    context.font = '500 12px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "2px";
    context.fillText(
      this.isReady ? "FOUNDATION READY" : "INITIALIZING CANVAS SYSTEM",
      SCENE_WIDTH / 2,
      548,
    );

    context.fillStyle = "rgba(255, 255, 255, 0.12)";
    context.fillRect(barX, barY, barWidth, 2);

    context.fillStyle = "#e86f3e";
    context.shadowColor = "rgba(232, 111, 62, 0.7)";
    context.shadowBlur = 12;
    context.fillRect(barX, barY, barWidth * progress, 2);
    context.shadowBlur = 0;

    context.fillStyle = "rgba(169, 160, 151, 0.55)";
    context.font = '400 11px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "1px";
    context.fillText(
      this.isReady ? "AWAITING NEXT PHASE" : "PREPARING RENDER PIPELINE",
      SCENE_WIDTH / 2,
      590,
    );

    context.fillStyle = "rgba(169, 160, 151, 0.42)";
    context.font = '400 10px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "2px";
    context.fillText("NO GAMEPLAY SYSTEMS ACTIVE", SCENE_WIDTH / 2, 822);
    context.restore();
  }
}

const canvas = document.getElementById("game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Required canvas element "#game-canvas" was not found.');
}

const game = new Game(canvas);
game.initialize();
