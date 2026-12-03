// Owns menu screens, button routing, focus handling, and visual settings.

class GameUI {
  constructor({ onPlay, onReturnToMenu, onMotionChange }) {
    this.root = document.querySelector(".game-shell");

    if (!this.root) {
      throw new Error('The game UI container ".game-shell" was not found.');
    }

    this.views = Array.from(this.root.querySelectorAll("[data-screen]"));
    this.motionToggle = document.getElementById("ambient-motion");
    this.onPlay = onPlay;
    this.onReturnToMenu = onReturnToMenu;
    this.onMotionChange = onMotionChange;

    if (
      this.views.length === 0 ||
      !(this.motionToggle instanceof HTMLInputElement) ||
      typeof this.onPlay !== "function" ||
      typeof this.onReturnToMenu !== "function" ||
      typeof this.onMotionChange !== "function"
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
        this.showScreen("playing");
        this.onPlay();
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
      default:
        throw new Error(`Unknown menu action: ${button.dataset.action}`);
    }
  }

  handleMotionChange() {
    this.onMotionChange(this.motionToggle.checked);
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
