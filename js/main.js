// Runs the responsive Canvas scene and coordinates the active game state.

const SCENE_WIDTH = 1600;
const SCENE_HEIGHT = 900;
const MAX_DELTA_SECONDS = 0.05;
const MAX_PIXEL_RATIO = 2;
const PARTICLE_COUNT = 54;
const MAX_DEATHS_PER_ATTEMPT = 3;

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
    this.state = "menu";
    this.motionEnabled = true;
    this.effectIntensity = 0.75;
    this.environment = null;
    this.windSystem = null;
    this.anemometer = null;
    this.tower = null;
    this.puzzle = null;
    this.player = null;
    this.levelManager = null;
    this.inputManager = null;
    this.progressManager = null;
    this.audio = null;
    this.runStats = null;
    this.deathsThisAttempt = 0;
    this.puzzleUiElapsed = 0;
    this.lastPuzzleUiState = null;
    this.particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      radius: 0.7 + Math.random() * 1.8,
      speed: 0.014 + Math.random() * 0.035,
      drift: 0.006 + Math.random() * 0.018,
      opacity: 0.16 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    }));
    this.previousTimestamp = null;
    this.animationFrameId = null;
    this.isRunning = false;
    this.ui = null;

    this.handleResize = this.handleResize.bind(this);
    this.frame = this.frame.bind(this);
  }

  initialize() {
    if (this.isRunning) {
      return;
    }

    if (typeof window.GameUI !== "function") {
      throw new Error("The game UI module must load before the game engine.");
    }

    if (
      typeof window.InputManager !== "function" ||
      typeof window.Player !== "function"
    ) {
      throw new Error("The input manager and player modules must load before the game engine.");
    }

    if (
      typeof window.LevelManager !== "function" ||
      typeof window.LEVEL_ONE_CONFIG !== "object" ||
      typeof window.LEVEL_TWO_CONFIG !== "object"
    ) {
      throw new Error("The level manager or a level configuration failed to load.");
    }

    if (typeof window.VolcanicEnvironment !== "function") {
      throw new Error("The volcanic environment module failed to load.");
    }

    if (typeof window.Anemometer !== "function") {
      throw new Error("The anemometer module failed to load.");
    }

    if (typeof window.WindSystem !== "function") {
      throw new Error("The wind physics module failed to load.");
    }

    if (typeof window.IndustrialTower !== "function") {
      throw new Error("The industrial tower module failed to load.");
    }

    if (typeof window.WindPuzzle !== "function" || !window.WIND_PUZZLE_CONFIGS) {
      throw new Error("The wind puzzle module or its configurations failed to load.");
    }

    if (typeof window.GameProgress !== "function") {
      throw new Error("The game progress module must load before the game engine.");
    }

    if (typeof window.GameAudio !== "function") {
      throw new Error("The game audio module must load before the game engine.");
    }

    this.levelConfigs = [
      window.LEVEL_ONE_CONFIG,
      window.LEVEL_TWO_CONFIG,
    ];
    this.activeLevelIndex = 0;
    this.loadLevel(this.levelConfigs[this.activeLevelIndex]);
    this.environment = new window.VolcanicEnvironment({
      intensity: this.effectIntensity,
    });
    this.progressManager = new window.GameProgress();
    this.resetRunStats();
    this.inputManager = new window.InputManager({
      bindings:
        window.GAME_INPUT_BINDINGS || window.DEFAULT_INPUT_BINDINGS,
      getGameState: () => this.state,
      onAction: (action) => this.handleInputAction(action),
    });
    this.audio = new window.GameAudio({
      onStatus: (message) => {
        if (this.ui) {
          this.ui.updateAudioStatus(message);
        }
      },
    });

    this.ui = new window.GameUI({
      onPlay: () => this.startLevel(0),
      onReturnToMenu: () => this.setState("menu"),
      onResume: () => this.resumeGame(),
      onRestart: () => this.restartGame(),
      onContinue: () => this.continueGame(),
      onContinueLevel: () => this.continueToNextLevel(),
      onMotionChange: (enabled) => {
        this.motionEnabled = enabled;
      },
      onAtmosphereIntensityChange: (intensity) => {
        this.effectIntensity = intensity;
        this.environment.setIntensity(intensity);
      },
      onAudioSettingsChange: (settings) => {
        this.audio.setSettings(settings);
        this.requestAudioUnlock();
      },
      onPuzzleSwitch: (switchId) => {
        if (this.puzzle.toggleSwitch(switchId)) {
          this.audio.play("interaction");
        }
        this.ui.updatePuzzle(this.puzzle.getSnapshot());
      },
      onPuzzleReset: () => {
        this.puzzle.reset();
        this.puzzle.start();
        this.audio.play("puzzle-activation");
        this.puzzleUiElapsed = 0;
        this.lastPuzzleUiState = this.puzzle.state;
        this.ui.updatePuzzle(this.puzzle.getSnapshot());
      },
    });
    this.ui.updateAudioSettings(this.audio.getSettings());
    this.ui.updateAudioStatus(this.audio.getStatus());
    this.ui.updateControlInstructions(this.inputManager.getInstructions());
    this.ui.updateLevelStatus(this.levelManager.getStatus());
    this.ui.updateProgress(this.progressManager.getSnapshot());
    this.setState("menu");
    window.addEventListener("resize", this.handleResize, { passive: true });
    this.handleResize();
    this.isRunning = true;
    this.animationFrameId = window.requestAnimationFrame(this.frame);
  }

  loadLevel(config) {
    this.levelManager = new window.LevelManager(config);
    const puzzleConfig = window.WIND_PUZZLE_CONFIGS[this.levelManager.puzzleId];
    if (!puzzleConfig) {
      throw new Error(`The level requires unknown puzzle "${this.levelManager.puzzleId}".`);
    }

    this.puzzle = new window.WindPuzzle(puzzleConfig);
    this.windSystem = new window.WindSystem(this.levelManager.windConfig);
    this.anemometer = new window.Anemometer({
      ...this.levelManager.anemometerConfig,
      rotationSpeed: 0,
      targetRotationSpeed: 0,
    });
    this.tower = new window.IndustrialTower({
      sceneWidth: SCENE_WIDTH,
      sceneHeight: SCENE_HEIGHT,
      ...this.levelManager.towerConfig,
    });
    this.player = new window.Player({
      x: this.levelManager.spawn.x,
      groundY: this.levelManager.spawn.y,
      minX: this.levelManager.bounds.left,
      maxX: this.levelManager.bounds.right,
    });
    this.levelManager.reset(this.player);
    this.puzzleUiElapsed = 0;
    this.lastPuzzleUiState = this.puzzle.state;
  }

  startLevel(levelIndex) {
    if (!Number.isInteger(levelIndex) || !this.levelConfigs[levelIndex]) {
      throw new RangeError(`Unknown level index "${levelIndex}".`);
    }

    const config = this.levelConfigs[levelIndex];
    if (!this.progressManager.isLevelUnlocked(config.id)) {
      this.ui.updateControlFeedback("Complete the previous level to unlock this expedition.");
      return;
    }

    this.activeLevelIndex = levelIndex;
    this.loadLevel(config);
    this.resetRunStats();
    this.puzzle.start();
    this.lastPuzzleUiState = this.puzzle.state;
    this.setState("playing");
    this.ui.showScreen("playing", false);
    this.ui.updatePuzzle(this.puzzle.getSnapshot());
    this.ui.updateLevelStatus(this.levelManager.getStatus());
    this.ui.updateControlFeedback("");
    this.canvas.focus();
    this.requestAudioUnlock(() => {
      if (this.state === "playing") {
        this.audio.play("puzzle-activation");
      }
    });
  }

  requestAudioUnlock(onReady = null) {
    this.audio
      .unlock()
      .then((available) => {
        if (available && typeof onReady === "function") {
          onReady();
        }
      })
      .catch((error) => {
        this.ui.updateAudioStatus(
          "Audio could not start; gameplay remains available.",
        );
        console.error("Audio initialization failed.", error);
      });
  }

  getNextUnlockedLevel() {
    const nextConfig = this.levelConfigs[this.activeLevelIndex + 1];
    return nextConfig && this.progressManager.isLevelUnlocked(nextConfig.id)
      ? nextConfig
      : null;
  }

  continueToNextLevel() {
    let nextIndex = this.activeLevelIndex + 1;
    if (this.state === "menu") {
      nextIndex = this.levelConfigs.findIndex(
        (config, index) =>
          index > 0 && this.progressManager.isLevelUnlocked(config.id),
      );
    } else if (this.state !== "completed") {
      return;
    }

    if (nextIndex < 0 || !this.levelConfigs[nextIndex]) {
      return;
    }
    this.startLevel(nextIndex);
  }

  setState(state) {
    if (
      state !== "menu" &&
      state !== "playing" &&
      state !== "paused" &&
      state !== "completed" &&
      state !== "game-over"
    ) {
      throw new Error(`Unknown game state: ${state}`);
    }

    this.state = state;
    if (this.inputManager) {
      this.inputManager.clear();
    }
    this.canvas.dataset.gameState = state;
  }

  handleInputAction(action) {
    if (action === "pause") {
      if (this.state === "playing") {
        this.setState("paused");
        this.ui.showScreen("paused");
      } else if (this.state === "paused") {
        if (this.ui.activeScreen === "settings") {
          this.ui.returnFromSettings();
        } else {
          this.resumeGame();
        }
      }
      return;
    }

    if (action === "restart") {
      this.restartGame();
      return;
    }

    if (this.state !== "playing") {
      return;
    }

    if (action === "interact") {
      const target = this.puzzle.getNearestSwitch(
        this.player.x,
        this.player.y - 24,
        130,
      );
      if (target) {
        if (this.puzzle.toggleSwitch(target.id)) {
          this.audio.play("interaction");
        }
      } else {
        this.puzzle.setFeedback("Move closer to a mechanical switch to interact.");
      }
      this.ui.updatePuzzle(this.puzzle.getSnapshot());
      return;
    }

    if (action === "anemometer") {
      this.anemometer.setInspectionMode(!this.anemometer.inspectionMode);
      const mode = this.anemometer.inspectionMode ? "enabled" : "disabled";
      this.ui.updateControlFeedback(
        `Anemometer inspection ${mode}. Wind ${this.windSystem.windSpeed.toFixed(1)} m/s.`,
      );
    }
  }

  resumeGame() {
    if (this.state !== "paused") {
      return;
    }

    this.setState("playing");
    this.ui.showScreen("playing", false);
    this.canvas.focus();
  }

  restartGame() {
    if (
      this.state !== "playing" &&
      this.state !== "paused" &&
      this.state !== "completed" &&
      this.state !== "game-over"
    ) {
      return;
    }

    const previousState = this.state;
    if (previousState === "completed") {
      this.resetRunStats();
      this.runStats.retries = 1;
    } else {
      this.runStats.retries += 1;
      this.deathsThisAttempt = 0;
    }

    this.puzzle.reset();
    this.puzzle.start();
    this.audio.play("puzzle-activation");
    this.levelManager.reset(this.player);
    this.puzzleUiElapsed = 0;
    this.lastPuzzleUiState = this.puzzle.state;

    if (previousState !== "playing") {
      this.setState("playing");
      this.ui.showScreen("playing", false);
      this.canvas.focus();
    }

    this.ui.updatePuzzle(this.puzzle.getSnapshot());
    this.ui.updateLevelStatus(this.levelManager.getStatus());
    this.ui.updateControlFeedback("Level restarted from the western lookout.");
  }

  continueGame() {
    if (this.state !== "game-over") {
      return;
    }

    this.deathsThisAttempt = 0;
    this.runStats.continues += 1;
    this.puzzle.reset();
    this.puzzle.start();
    this.audio.play("puzzle-activation");
    this.puzzleUiElapsed = 0;
    this.lastPuzzleUiState = this.puzzle.state;
    this.ui.updateLevelStatus(
      this.levelManager.continueAtCheckpoint(this.player),
    );
    this.setState("playing");
    this.ui.showScreen("playing", false);
    this.ui.updatePuzzle(this.puzzle.getSnapshot());
    this.ui.updateControlFeedback("Expedition continued from the active checkpoint.");
    this.canvas.focus();
  }

  resetRunStats() {
    this.runStats = {
      elapsedSeconds: 0,
      deaths: 0,
      retries: 0,
      continues: 0,
    };
    this.deathsThisAttempt = 0;
  }

  showGameOver(message) {
    this.audio.play("game-over");
    this.setState("game-over");
    this.ui.updateGameOver(
      message,
      { ...this.runStats, deaths: this.deathsThisAttempt },
      this.levelManager.getStatus().checkpoint,
      MAX_DEATHS_PER_ATTEMPT,
    );
    this.ui.showScreen("game-over");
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
    if (
      this.state !== "paused" &&
      this.state !== "completed" &&
      this.state !== "game-over"
    ) {
      this.windSystem.update(deltaTime, this.anemometer, this.motionEnabled);
      this.anemometer.update(deltaTime);
      this.tower.update(deltaTime, this.windSystem, this.anemometer);
    }

    if (this.state === "playing") {
      this.runStats.elapsedSeconds += deltaTime;
      this.levelManager.updateWorld(deltaTime, this.player);
      const movementAxis = this.inputManager.getMovementAxis();
      const jumpPressed = this.inputManager.consumePressed("jump");
      const canPlayJump = jumpPressed && this.player.onGround;
      this.player.update(
        deltaTime,
        movementAxis,
        jumpPressed,
        this.levelManager,
      );
      if (canPlayJump && this.player.verticalVelocity < 0) {
        this.audio.play("jump");
      }
      this.puzzle.update(deltaTime, this.windSystem);
      const levelEvent = this.levelManager.update(this.player, this.puzzle);
      if (levelEvent) {
        this.ui.updateLevelStatus(this.levelManager.getStatus());
        if (levelEvent.type === "respawn") {
          this.runStats.deaths += 1;
          this.deathsThisAttempt += 1;
          if (this.deathsThisAttempt >= MAX_DEATHS_PER_ATTEMPT) {
            this.showGameOver(
              levelEvent.cause === "lava"
                ? "The lava claimed the expedition after three deaths."
                : levelEvent.cause === "fall"
                  ? "The expedition crossed the level boundary too many times."
                  : `${levelEvent.hazardLabel} ended the expedition after three deaths.`,
            );
          }
        }
        if (levelEvent.type === "complete") {
          this.audio.play("victory");
          this.setState("completed");
          this.ui.showScreen("level-complete");
          this.progressManager.recordCompletion(
            this.levelManager.id,
            this.runStats,
          );
          this.ui.updateVictoryStats(
            this.runStats,
            this.progressManager.getSnapshot(),
            this.getNextUnlockedLevel(),
          );
        }
      }

      if (this.state === "playing" && this.puzzle.state === "failed") {
        this.showGameOver(this.puzzle.getSnapshot().feedback);
      }

      const puzzleStateChanged = this.puzzle.state !== this.lastPuzzleUiState;
      if (this.puzzle.state === "active") {
        this.puzzleUiElapsed += deltaTime;
      }

      if (
        puzzleStateChanged ||
        (this.puzzle.state === "active" && this.puzzleUiElapsed >= 0.1)
      ) {
        this.puzzleUiElapsed = 0;
        this.lastPuzzleUiState = this.puzzle.state;
        this.ui.updatePuzzle(this.puzzle.getSnapshot());
      }
    }

    this.audio.update(deltaTime, {
      state: this.state,
      movementAxis:
        this.state === "playing" ? this.inputManager.getMovementAxis() : 0,
      onGround: this.player.onGround,
      windSpeed: this.windSystem.windSpeed,
      rotorSpeed: this.anemometer.rotationSpeed,
    });

    if (!this.motionEnabled) {
      return;
    }

    this.elapsedSeconds += deltaTime;

    for (const particle of this.particles) {
      particle.y -= particle.speed * deltaTime;
      particle.x +=
        Math.sin(this.elapsedSeconds * 0.6 + particle.phase) *
        particle.drift *
        deltaTime;

      if (particle.y < -0.03) {
        particle.y = 1.03;
        particle.x = Math.random();
      }

      if (particle.x < -0.03) {
        particle.x = 1.03;
      } else if (particle.x > 1.03) {
        particle.x = -0.03;
      }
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
    const glowAlpha = (0.055 + pulse * 0.025) * this.effectIntensity;
    const glowRadius = Math.max(this.width, this.height) * 0.58;

    context.fillStyle = "#09090b";
    context.fillRect(0, 0, this.width, this.height);

    if (this.effectIntensity === 0) {
      return;
    }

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
    this.environment.render(this.context, this.elapsedSeconds);
    if (
      this.state === "playing" ||
      this.state === "paused" ||
      this.state === "completed" ||
      this.state === "game-over"
    ) {
      this.levelManager.render(this.context, this.elapsedSeconds);
    }
    this.renderParticles();
    this.windSystem.render(
      this.context,
      SCENE_WIDTH,
      SCENE_HEIGHT,
      this.motionEnabled,
    );
    this.tower.renderStructure(this.context);
    this.anemometer.render(this.context);
    this.tower.renderGauges(this.context);
    if (
      this.state === "playing" ||
      this.state === "paused" ||
      this.state === "completed" ||
      this.state === "game-over"
    ) {
      this.puzzle.render(this.context);
      this.player.render(this.context);
    }
    this.renderFrameDetails();
    this.environment.renderScreenEffects(this.context);
  }

  renderParticles() {
    this.environment.renderEmbers(
      this.context,
      this.particles,
      this.elapsedSeconds,
    );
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
    context.fillText(
      this.state === "playing"
        ? "ACTIVE SESSION"
        : this.state === "paused"
          ? "SESSION PAUSED"
          : this.state === "completed"
            ? "LEVEL COMPLETE"
            : this.state === "game-over"
              ? "EXPEDITION LOST"
              : "MAIN MENU",
      SCENE_WIDTH - 86,
      96,
    );
    context.restore();
  }
}

const canvas = document.getElementById("game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Required canvas element "#game-canvas" was not found.');
}

const game = new Game(canvas);
game.initialize();
