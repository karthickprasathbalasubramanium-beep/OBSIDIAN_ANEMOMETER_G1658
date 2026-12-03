// Owns menu screens, button routing, focus handling, and visual settings.

class GameUI {
  constructor({
    onPlay,
    onReturnToMenu,
    onResume,
    onRestart,
    onMotionChange,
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
    this.puzzleTitle = document.getElementById("playing-title");
    this.puzzleObjective = document.getElementById("puzzle-objective");
    this.puzzlePressure = document.getElementById("puzzle-pressure");
    this.puzzlePressureMeter = document.getElementById("puzzle-pressure-meter");
    this.puzzleTime = document.getElementById("puzzle-time");
    this.puzzleStatus = document.getElementById("puzzle-status");
    this.puzzleFeedback = document.getElementById("puzzle-feedback");
    this.controlInstructions = document.getElementById("control-instructions");
    this.controlFeedback = document.getElementById("control-feedback");
    this.levelName = document.getElementById("level-name");
    this.levelObjective = document.getElementById("level-objective");
    this.levelStatus = document.getElementById("level-status");
    this.levelCompleteTitle = document.getElementById("level-complete-title");
    this.levelCompleteMessage = document.getElementById("level-complete-message");
    this.puzzleSwitches = Array.from(
      this.root.querySelectorAll("button[data-switch]"),
    );
    this.onPlay = onPlay;
    this.onReturnToMenu = onReturnToMenu;
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onMotionChange = onMotionChange;
    this.onPuzzleSwitch = onPuzzleSwitch;
    this.onPuzzleReset = onPuzzleReset;

    if (
      this.views.length === 0 ||
      !(this.canvas instanceof HTMLCanvasElement) ||
      !(this.motionToggle instanceof HTMLInputElement) ||
      !(this.puzzleTitle instanceof HTMLElement) ||
      !(this.puzzleObjective instanceof HTMLElement) ||
      !(this.puzzlePressure instanceof HTMLElement) ||
      !(this.puzzlePressureMeter instanceof HTMLProgressElement) ||
      !(this.puzzleTime instanceof HTMLElement) ||
      !(this.puzzleStatus instanceof HTMLElement) ||
      !(this.puzzleFeedback instanceof HTMLElement) ||
      !(this.controlInstructions instanceof HTMLElement) ||
      !(this.controlFeedback instanceof HTMLElement) ||
      !(this.levelName instanceof HTMLElement) ||
      !(this.levelObjective instanceof HTMLElement) ||
      !(this.levelStatus instanceof HTMLElement) ||
      !(this.levelCompleteTitle instanceof HTMLElement) ||
      !(this.levelCompleteMessage instanceof HTMLElement) ||
      this.puzzleSwitches.length === 0 ||
      typeof this.onPlay !== "function" ||
      typeof this.onReturnToMenu !== "function" ||
      typeof this.onResume !== "function" ||
      typeof this.onRestart !== "function" ||
      typeof this.onMotionChange !== "function" ||
      typeof this.onPuzzleSwitch !== "function" ||
      typeof this.onPuzzleReset !== "function"
    ) {
      throw new Error("The game menu markup is incomplete.");
    }

    this.handleClick = this.handleClick.bind(this);
    this.handleMotionChange = this.handleMotionChange.bind(this);
    this.root.addEventListener("click", this.handleClick);
    this.motionToggle.addEventListener("change", this.handleMotionChange);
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

    for (const button of this.puzzleSwitches) {
      const state = snapshot.switches.find(
        (item) => item.id === button.dataset.switch,
      );
      if (!state) {
        throw new Error(
          `Puzzle status is missing switch "${button.dataset.switch}".`,
        );
      }

      button.setAttribute("aria-pressed", String(state.active));
      button.classList.toggle("is-engaged", state.active);
      button.disabled = snapshot.state !== "active";
      const indicator = button.querySelector(".switch-indicator");
      if (!indicator) {
        throw new Error("Puzzle switch is missing its status indicator.");
      }
      indicator.textContent = state.active ? "ON" : "OFF";
    }
  }

  handleMotionChange() {
    this.onMotionChange(this.motionToggle.checked);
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
      typeof status.name !== "string" ||
      typeof status.objective !== "string" ||
      typeof status.checkpoint !== "string" ||
      typeof status.message !== "string" ||
      typeof status.completed !== "boolean"
    ) {
      throw new TypeError("The level status snapshot is invalid.");
    }

    this.levelName.textContent = `LEVEL 01 · ${status.name}`;
    this.levelObjective.textContent = status.objective;
    this.levelStatus.textContent = status.message;
    this.levelStatus.dataset.state = status.completed ? "complete" : "active";
    this.levelCompleteTitle.textContent = status.name;
    this.levelCompleteMessage.textContent = status.message;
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
