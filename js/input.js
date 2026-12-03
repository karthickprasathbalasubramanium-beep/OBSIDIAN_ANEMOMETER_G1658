// Centralizes configurable keyboard bindings and game-state-aware actions.

const DEFAULT_INPUT_BINDINGS = {
  moveLeft: ["ArrowLeft", "KeyA"],
  moveRight: ["ArrowRight", "KeyD"],
  jump: ["Space", "ArrowUp", "KeyW"],
  interact: ["KeyE"],
  anemometer: ["KeyF"],
  pause: ["Escape", "KeyP"],
  restart: ["KeyR"],
};

const INPUT_ACTION_ORDER = [
  "moveLeft",
  "moveRight",
  "jump",
  "interact",
  "anemometer",
  "pause",
  "restart",
];
const INPUT_EDGE_ACTIONS = new Set([
  "interact",
  "anemometer",
  "pause",
  "restart",
]);
const INPUT_KEY_LABELS = {
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  Escape: "ESC",
  Space: "SPACE",
};

class InputManager {
  constructor({ bindings = DEFAULT_INPUT_BINDINGS, getGameState, onAction }) {
    if (typeof getGameState !== "function" || typeof onAction !== "function") {
      throw new TypeError("Input manager requires game-state and action callbacks.");
    }

    this.getGameState = getGameState;
    this.onAction = onAction;
    this.pressedCodes = new Set();
    this.justPressedActions = new Set();
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.clear = this.clear.bind(this);
    this.configure(bindings);

    window.addEventListener("keydown", this.handleKeyDown, true);
    window.addEventListener("keyup", this.handleKeyUp, true);
    window.addEventListener("blur", this.clear);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.clear();
      }
    });
  }

  configure(bindings) {
    if (!bindings || typeof bindings !== "object") {
      throw new TypeError("Input bindings must be an object.");
    }

    const mergedBindings = { ...DEFAULT_INPUT_BINDINGS, ...bindings };
    const nextBindings = {};
    const actionByCode = new Map();

    for (const action of INPUT_ACTION_ORDER) {
      const codes = mergedBindings[action];
      if (
        !Array.isArray(codes) ||
        codes.some((code) => typeof code !== "string" || code.length === 0)
      ) {
        throw new TypeError(`Input binding "${action}" must be an array of key codes.`);
      }

      nextBindings[action] = [...new Set(codes)];
      for (const code of nextBindings[action]) {
        const existingAction = actionByCode.get(code);
        if (existingAction) {
          throw new RangeError(
            `Input key "${code}" is assigned to both "${existingAction}" and "${action}".`,
          );
        }
        actionByCode.set(code, action);
      }
    }

    this.bindings = nextBindings;
    this.actionByCode = actionByCode;
    this.clear();
  }

  handleKeyDown(event) {
    const action = this.actionByCode.get(event.code);
    const state = this.getGameState();
    const editablePauseShortcut =
      state === "paused" && action === "pause";
    if (
      !action ||
      (this.isEditableTarget(event.target) && !editablePauseShortcut)
    ) {
      return;
    }

    if (
      event.target instanceof Element &&
      event.target.closest("button, a, [role='button']") &&
      (event.code === "Space" || event.code === "Enter")
    ) {
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    const playing = state === "playing";
    const pausedAction = state === "paused" &&
      (action === "pause" || action === "restart");
    if (!playing && !pausedAction) {
      return;
    }

    event.preventDefault();
    if (event.repeat || this.pressedCodes.has(event.code)) {
      return;
    }

    this.pressedCodes.add(event.code);
    this.justPressedActions.add(action);

    if (INPUT_EDGE_ACTIONS.has(action)) {
      this.onAction(action);
    }
  }

  handleKeyUp(event) {
    const action = this.actionByCode.get(event.code);
    this.pressedCodes.delete(event.code);

    if (
      action &&
      !this.isEditableTarget(event.target) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      this.getGameState() === "playing" &&
      !(event.target instanceof Element &&
        event.target.closest("button, a, [role='button']") &&
        (event.code === "Space" || event.code === "Enter"))
    ) {
      event.preventDefault();
    }
  }

  isActionDown(action) {
    this.assertAction(action);
    return this.bindings[action].some((code) => this.pressedCodes.has(code));
  }

  getMovementAxis() {
    return Number(this.isActionDown("moveRight")) -
      Number(this.isActionDown("moveLeft"));
  }

  consumePressed(action) {
    this.assertAction(action);
    if (!this.justPressedActions.has(action)) {
      return false;
    }

    this.justPressedActions.delete(action);
    return true;
  }

  getInstructions() {
    const format = (action) =>
      this.bindings[action]
        .map((code) => INPUT_KEY_LABELS[code] || code.replace(/^(Key|Digit)/, ""))
        .join("/");

    return `MOVE ${format("moveLeft")} / ${format("moveRight")} · JUMP ${format("jump")} · INTERACT ${format("interact")} · ANEMOMETER ${format("anemometer")} · PAUSE ${format("pause")} · RESTART ${format("restart")}`;
  }

  clear() {
    this.pressedCodes.clear();
    this.justPressedActions.clear();
  }

  isEditableTarget(target) {
    return (
      target instanceof Element &&
      Boolean(
        target.closest(
          "input, textarea, select, [contenteditable='true'], [role='textbox']",
        ),
      )
    );
  }

  assertAction(action) {
    if (!INPUT_ACTION_ORDER.includes(action)) {
      throw new RangeError(`Unknown input action "${action}".`);
    }
  }
}

window.DEFAULT_INPUT_BINDINGS = DEFAULT_INPUT_BINDINGS;
window.InputManager = InputManager;
