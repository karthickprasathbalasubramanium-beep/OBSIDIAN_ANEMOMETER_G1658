// Owns menu screens, button routing, focus handling, and visual settings.

class GameUI {
  constructor({
    onPlay,
    onReturnToMenu,
    onResume,
    onRestart,
    onContinue,
    onContinueLevel,
    onMotionChange,
    onAtmosphereIntensityChange,
    onPuzzleSwitch,
    onPuzzleReset,
  }) {
    this.root = document.querySelector(".game-shell");
    this.canvas = document.getElementById("game-canvas");

    if (!this.root) {
      throw new Error('The game UI container ".game-shell" was not found.');
    }

    this.views = Array.from(this.root.querySelectorAll("[data-screen]"));
    this.motionToggle = document.getElementById("ambient-motion");
    this.atmosphereIntensityInput = document.getElementById(
      "atmosphere-intensity",
    );
    this.atmosphereIntensityValue = document.getElementById(
      "atmosphere-intensity-value",
    );
    this.puzzleTitle = document.getElementById("playing-title");
    this.puzzleObjective = document.getElementById("puzzle-objective");
    this.puzzlePressure = document.getElementById("puzzle-pressure");
    this.puzzlePressureMeter = document.getElementById("puzzle-pressure-meter");
    this.puzzleTime = document.getElementById("puzzle-time");
    this.puzzleStatus = document.getElementById("puzzle-status");
    this.puzzleFeedback = document.getElementById("puzzle-feedback");
    this.puzzleSwitchesContainer = document.getElementById("puzzle-switches");
    this.controlInstructions = document.getElementById("control-instructions");
    this.controlFeedback = document.getElementById("control-feedback");
    this.levelName = document.getElementById("level-name");
    this.levelObjective = document.getElementById("level-objective");
    this.levelStatus = document.getElementById("level-status");
    this.levelCompleteTitle = document.getElementById("level-complete-title");
    this.levelCompleteMessage = document.getElementById("level-complete-message");
    this.menuProgress = document.getElementById("menu-progress");
    this.victoryTime = document.getElementById("victory-time");
    this.victoryDeaths = document.getElementById("victory-deaths");
    this.victoryRetries = document.getElementById("victory-retries");
    this.progressSaveStatus = document.getElementById("progress-save-status");
    this.continueLevelButton = document.getElementById("continue-level-button");
    this.victoryContinueButton = document.getElementById("victory-continue-button");
    this.gameOverMessage = document.getElementById("game-over-message");
    this.gameOverDeaths = document.getElementById("game-over-deaths");
    this.gameOverTime = document.getElementById("game-over-time");
    this.gameOverCheckpoint = document.getElementById("game-over-checkpoint");
    this.puzzleSwitches = [];
    this.onPlay = onPlay;
    this.onReturnToMenu = onReturnToMenu;
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onContinue = onContinue;
    this.onContinueLevel = onContinueLevel;
    this.onMotionChange = onMotionChange;
    this.onAtmosphereIntensityChange = onAtmosphereIntensityChange;
    this.onPuzzleSwitch = onPuzzleSwitch;
    this.onPuzzleReset = onPuzzleReset;

    if (
      this.views.length === 0 ||
      !(this.canvas instanceof HTMLCanvasElement) ||
      !(this.motionToggle instanceof HTMLInputElement) ||
      !(this.atmosphereIntensityInput instanceof HTMLInputElement) ||
      this.atmosphereIntensityInput.type !== "range" ||
      !(this.atmosphereIntensityValue instanceof HTMLOutputElement) ||
      !(this.puzzleTitle instanceof HTMLElement) ||
      !(this.puzzleObjective instanceof HTMLElement) ||
      !(this.puzzlePressure instanceof HTMLElement) ||
      !(this.puzzlePressureMeter instanceof HTMLProgressElement) ||
      !(this.puzzleTime instanceof HTMLElement) ||
      !(this.puzzleStatus instanceof HTMLElement) ||
      !(this.puzzleFeedback instanceof HTMLElement) ||
      !(this.puzzleSwitchesContainer instanceof HTMLElement) ||
      !(this.controlInstructions instanceof HTMLElement) ||
      !(this.controlFeedback instanceof HTMLElement) ||
      !(this.levelName instanceof HTMLElement) ||
      !(this.levelObjective instanceof HTMLElement) ||
      !(this.levelStatus instanceof HTMLElement) ||
      !(this.levelCompleteTitle instanceof HTMLElement) ||
      !(this.levelCompleteMessage instanceof HTMLElement) ||
      !(this.menuProgress instanceof HTMLElement) ||
      !(this.victoryTime instanceof HTMLElement) ||
      !(this.victoryDeaths instanceof HTMLElement) ||
      !(this.victoryRetries instanceof HTMLElement) ||
      !(this.progressSaveStatus instanceof HTMLElement) ||
      !(this.continueLevelButton instanceof HTMLButtonElement) ||
      !(this.victoryContinueButton instanceof HTMLButtonElement) ||
      !(this.gameOverMessage instanceof HTMLElement) ||
      !(this.gameOverDeaths instanceof HTMLElement) ||
      !(this.gameOverTime instanceof HTMLElement) ||
      !(this.gameOverCheckpoint instanceof HTMLElement) ||
      typeof this.onPlay !== "function" ||
      typeof this.onReturnToMenu !== "function" ||
      typeof this.onResume !== "function" ||
      typeof this.onRestart !== "function" ||
      typeof this.onContinue !== "function" ||
      typeof this.onContinueLevel !== "function" ||
      typeof this.onMotionChange !== "function" ||
      typeof this.onAtmosphereIntensityChange !== "function" ||
      typeof this.onPuzzleSwitch !== "function" ||
      typeof this.onPuzzleReset !== "function"
    ) {
      throw new Error("The game menu markup is incomplete.");
    }

    this.handleClick = this.handleClick.bind(this);
    this.handleMotionChange = this.handleMotionChange.bind(this);
    this.handleAtmosphereIntensityChange =
      this.handleAtmosphereIntensityChange.bind(this);
    this.root.addEventListener("click", this.handleClick);
    this.motionToggle.addEventListener("change", this.handleMotionChange);
    this.atmosphereIntensityInput.addEventListener(
      "input",
      this.handleAtmosphereIntensityChange,
    );
    this.showScreen("menu", false);
  }

  handleClick(event) {
    if (!(event.target instanceof Element)) {
      return;
    }

    const button = event.target.closest("button[data-action]");

    if (!button || !this.root.contains(button)) {
      return;
    }

    switch (button.dataset.action) {
      case "play":
        this.showScreen("playing", false);
        this.onPlay();
        this.canvas.focus();
        break;
      case "settings":
        this.showScreen("settings");
        break;
      case "credits":
        this.showScreen("credits");
        break;
      case "exit":
        this.showScreen("exit");
        break;
      case "menu":
        this.showScreen("menu");
        this.onReturnToMenu();
        break;
      case "resume":
        this.onResume();
        break;
      case "restart":
        this.onRestart();
        break;
      case "restart-level":
        this.onRestart();
        break;
      case "retry":
        this.onRestart();
        break;
      case "continue":
        this.onContinue();
        break;
      case "continue-level":
        this.onContinueLevel();
        break;
      case "puzzle-switch":
        if (!button.dataset.switch) {
          throw new Error("Puzzle switch is missing its identifier.");
        }
        this.onPuzzleSwitch(button.dataset.switch);
        break;
      case "puzzle-reset":
        this.onPuzzleReset();
        break;
      default:
        throw new Error(`Unknown menu action: ${button.dataset.action}`);
    }
  }

  updatePuzzle(snapshot) {
    if (
      !snapshot ||
      !Array.isArray(snapshot.switches) ||
      !Number.isFinite(snapshot.pressure) ||
      !Number.isFinite(snapshot.pressureRatio) ||
      !Number.isFinite(snapshot.timeRemaining)
    ) {
      throw new TypeError("The puzzle status snapshot is invalid.");
    }

    this.puzzleTitle.textContent = snapshot.title;
    this.puzzleObjective.textContent = snapshot.objective;
    this.puzzlePressure.textContent =
      `${snapshot.pressure.toFixed(0)} / ${snapshot.requiredPressure}`;
    this.puzzlePressureMeter.value = snapshot.pressureRatio;
    this.puzzleTime.textContent = `${Math.ceil(snapshot.timeRemaining)}s`;
    this.puzzleStatus.textContent = snapshot.statusLabel;
    this.puzzleStatus.dataset.state = snapshot.state;
    this.puzzleFeedback.textContent = snapshot.feedback;

    const activeSwitches = new Map(
      snapshot.switches.map((item) => {
        if (
          !item ||
          typeof item.id !== "string" ||
          !item.id ||
          typeof item.label !== "string" ||
          typeof item.active !== "boolean"
        ) {
          throw new TypeError("Puzzle switch status is invalid.");
        }
        return [item.id, item];
      }),
    );
    for (const button of Array.from(
      this.puzzleSwitchesContainer.querySelectorAll("button[data-switch]"),
    )) {
      if (!activeSwitches.has(button.dataset.switch)) {
        button.remove();
      }
    }

    const existingButtons = new Map(
      Array.from(
        this.puzzleSwitchesContainer.querySelectorAll("button[data-switch]"),
      ).map((button) => [button.dataset.switch, button]),
    );
    this.puzzleSwitches = [];
    for (const state of activeSwitches.values()) {
      let button = existingButtons.get(state.id);
      if (!button) {
        button = this.createPuzzleSwitch(state);
        this.puzzleSwitchesContainer.append(button);
      }
      button.setAttribute("aria-pressed", String(state.active));
      button.classList.toggle("is-engaged", state.active);
      button.disabled = snapshot.state !== "active";
      const indicator = button.querySelector(".switch-indicator");
      if (!indicator) {
        throw new Error("Puzzle switch is missing its status indicator.");
      }
      indicator.textContent = state.active ? "ON" : "OFF";
      this.puzzleSwitches.push(button);
    }
  }

  createPuzzleSwitch(state) {
    const button = document.createElement("button");
    button.className = "puzzle-switch";
    button.type = "button";
    button.dataset.action = "puzzle-switch";
    button.dataset.switch = state.id;
    button.setAttribute("aria-pressed", String(state.active));

    const label = document.createElement("span");
    label.textContent = state.label;
    const indicator = document.createElement("span");
    indicator.className = "switch-indicator";
    indicator.textContent = state.active ? "ON" : "OFF";
    button.append(label, indicator);
    return button;
  }

  handleMotionChange() {
    this.onMotionChange(this.motionToggle.checked);
  }

  handleAtmosphereIntensityChange() {
    const intensity = this.atmosphereIntensityInput.valueAsNumber;
    if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
      throw new RangeError("Atmospheric effect intensity must be between zero and one.");
    }

    this.atmosphereIntensityValue.value = `${Math.round(intensity * 100)}%`;
    this.onAtmosphereIntensityChange(intensity);
  }

  updateControlInstructions(instructions) {
    if (typeof instructions !== "string" || instructions.length === 0) {
      throw new TypeError("Control instructions must be a non-empty string.");
    }

    this.controlInstructions.textContent = instructions;
  }

  updateControlFeedback(message) {
    if (typeof message !== "string") {
      throw new TypeError("Control feedback must be a string.");
    }

    this.controlFeedback.textContent = message;
  }

  updateLevelStatus(status) {
    if (
      !status ||
      !Number.isInteger(status.levelNumber) ||
      status.levelNumber <= 0 ||
      typeof status.name !== "string" ||
      typeof status.objective !== "string" ||
      typeof status.checkpoint !== "string" ||
      typeof status.message !== "string" ||
      typeof status.completed !== "boolean"
    ) {
      throw new TypeError("The level status snapshot is invalid.");
    }

    this.levelName.textContent =
      `LEVEL ${String(status.levelNumber).padStart(2, "0")} · ${status.name}`;
    this.levelObjective.textContent = status.objective;
    this.levelStatus.textContent = status.message;
    this.levelStatus.dataset.state = status.completed ? "complete" : "active";
    this.levelCompleteTitle.textContent = status.name;
    this.levelCompleteMessage.textContent = status.message;
  }

  updateProgress(snapshot) {
    if (
      !snapshot ||
      !Array.isArray(snapshot.completedLevels) ||
      !Array.isArray(snapshot.unlockedLevels) ||
      typeof snapshot.storageAvailable !== "boolean" ||
      typeof snapshot.storageMessage !== "string"
    ) {
      throw new TypeError("The saved progress snapshot is invalid.");
    }

    const completed = snapshot.completedLevels.includes("broken-wind-tower");
    const stormEngineCompleted =
      snapshot.completedLevels.includes("storm-engine");
    this.continueLevelButton.hidden =
      !snapshot.unlockedLevels.includes("storm-engine");
    this.continueLevelButton.textContent = stormEngineCompleted
      ? "Replay: The Storm Engine"
      : "Continue: The Storm Engine";
    this.menuProgress.textContent = !snapshot.storageAvailable
      ? snapshot.storageMessage
      : completed
        ? "Level 01 complete · Progress saved locally."
        : "Progress will be saved locally when you complete the level.";
  }

  updateVictoryStats(stats, progress, nextLevel = null) {
    if (
      !stats ||
      !Number.isFinite(stats.elapsedSeconds) ||
      !Number.isInteger(stats.deaths) ||
      !Number.isInteger(stats.retries) ||
      !progress ||
      !Array.isArray(progress.completedLevels) ||
      !Array.isArray(progress.unlockedLevels) ||
      typeof progress.storageAvailable !== "boolean" ||
      typeof progress.storageMessage !== "string" ||
      (nextLevel !== null &&
        (typeof nextLevel.id !== "string" || typeof nextLevel.name !== "string"))
    ) {
      throw new TypeError("Victory statistics or saved progress are invalid.");
    }

    this.victoryTime.textContent = this.formatDuration(stats.elapsedSeconds);
    this.victoryDeaths.textContent = String(stats.deaths);
    this.victoryRetries.textContent = String(stats.retries);
    this.progressSaveStatus.textContent = progress.storageAvailable
      ? `Local progress saved · ${progress.completedLevels.length} level${progress.completedLevels.length === 1 ? "" : "s"} complete.`
      : progress.storageMessage;
    this.victoryContinueButton.hidden = nextLevel === null;
    if (nextLevel) {
      this.victoryContinueButton.textContent = `Continue to ${nextLevel.name}`;
    }
    this.updateProgress(progress);
  }

  updateGameOver(message, stats, checkpointName, deathLimit) {
    if (
      typeof message !== "string" ||
      !stats ||
      !Number.isInteger(stats.deaths) ||
      !Number.isFinite(stats.elapsedSeconds) ||
      typeof checkpointName !== "string" ||
      !Number.isInteger(deathLimit) ||
      deathLimit <= 0
    ) {
      throw new TypeError("Game-over details are invalid.");
    }

    this.gameOverMessage.textContent = message;
    this.gameOverDeaths.textContent = `${stats.deaths} / ${deathLimit}`;
    this.gameOverTime.textContent = this.formatDuration(stats.elapsedSeconds);
    this.gameOverCheckpoint.textContent = checkpointName;
  }

  formatDuration(seconds) {
    const totalSeconds = Math.floor(seconds);
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${remainingSeconds}`;
  }

  showScreen(screen, focusFirst = true) {
    const activeView = this.views.find((view) => view.dataset.screen === screen);

    if (!activeView) {
      throw new Error(`Unknown menu screen: ${screen}`);
    }

    for (const view of this.views) {
      view.hidden = view !== activeView;
    }

    if (focusFirst) {
      const firstControl = activeView.querySelector("button, input");
      if (firstControl) {
        firstControl.focus();
      }
    }
  }
}

window.GameUI = GameUI;
