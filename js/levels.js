// Loads configurable level data and tracks checkpoints, hazards, and objectives.

class LevelManager {
  constructor(config) {
    if (
      !config ||
      typeof config.id !== "string" ||
      !config.id ||
      typeof config.name !== "string" ||
      !config.name ||
      typeof config.objective !== "string" ||
      !config.objective ||
      typeof config.puzzleId !== "string" ||
      !config.tower ||
      typeof config.tower !== "object" ||
      !config.anemometer ||
      typeof config.anemometer !== "object" ||
      !config.bounds ||
      !Array.isArray(config.checkpoints) ||
      config.checkpoints.length === 0 ||
      !config.goal
    ) {
      throw new TypeError("Level identity, layout, and objective data are required.");
    }

    const levelNumber = config.levelNumber === undefined ? 1 : config.levelNumber;
    if (!Number.isInteger(levelNumber) || levelNumber <= 0) {
      throw new RangeError("Level number must be a positive integer.");
    }
    if (
      config.wind !== undefined &&
      (!config.wind || typeof config.wind !== "object" || Array.isArray(config.wind))
    ) {
      throw new TypeError("Level wind settings must be an object.");
    }

    this.bounds = this.validateBounds(config.bounds);
    this.spawn = this.validatePosition(config.spawn, "level spawn");
    if (
      this.spawn.x < this.bounds.left ||
      this.spawn.x > this.bounds.right ||
      this.spawn.y < this.bounds.top ||
      this.spawn.y > this.bounds.bottom
    ) {
      throw new RangeError("Level spawn must be inside the level boundaries.");
    }

    if (typeof window.LevelObstacles !== "function") {
      throw new Error("The level obstacle module must load before the level manager.");
    }

    this.obstacles = new window.LevelObstacles(config);
    this.checkpoints = config.checkpoints.map((checkpoint) =>
      this.validateCheckpoint(checkpoint),
    );
    this.validateUniqueCheckpointIds();
    this.goal = this.validateGoal(config.goal);
    this.id = config.id;
    this.levelNumber = levelNumber;
    this.name = config.name;
    this.objective = config.objective;
    this.puzzleId = config.puzzleId;
    this.towerConfig = { ...config.tower };
    this.anemometerConfig = { ...config.anemometer };
    this.windConfig = { ...(config.wind || {}) };
    this.reset();
  }

  validateBounds(bounds) {
    for (const property of ["left", "right", "top", "bottom"]) {
      if (!Number.isFinite(bounds[property])) {
        throw new TypeError(`Level boundary "${property}" must be finite.`);
      }
    }
    if (
      bounds.left >= bounds.right ||
      bounds.top >= bounds.bottom
    ) {
      throw new RangeError("Level boundaries must have positive dimensions.");
    }
    return { ...bounds };
  }

  validatePosition(position, label) {
    if (
      !position ||
      !Number.isFinite(position.x) ||
      !Number.isFinite(position.y)
    ) {
      throw new TypeError(`${label} must have finite x and y coordinates.`);
    }
    return { x: position.x, y: position.y };
  }

  validateCheckpoint(checkpoint) {
    if (
      !checkpoint ||
      typeof checkpoint.id !== "string" ||
      !checkpoint.id ||
      typeof checkpoint.name !== "string" ||
      !checkpoint.name
    ) {
      throw new TypeError("Each checkpoint needs a unique id and name.");
    }

    for (const property of ["x", "y", "width", "height"]) {
      if (!Number.isFinite(checkpoint[property])) {
        throw new TypeError(
          `Checkpoint "${checkpoint.id}" needs a finite ${property}.`,
        );
      }
    }
    if (checkpoint.width <= 0 || checkpoint.height <= 0) {
      throw new RangeError(`Checkpoint "${checkpoint.id}" dimensions must be positive.`);
    }

    return {
      id: checkpoint.id,
      name: checkpoint.name,
      x: checkpoint.x,
      y: checkpoint.y,
      width: checkpoint.width,
      height: checkpoint.height,
      spawn: this.validatePosition(
        checkpoint.spawn,
        `checkpoint "${checkpoint.id}" spawn`,
      ),
    };
  }

  validateUniqueCheckpointIds() {
    const ids = new Set(this.checkpoints.map((checkpoint) => checkpoint.id));
    if (ids.size !== this.checkpoints.length) {
      throw new RangeError("Checkpoint identifiers must be unique.");
    }
  }

  validateGoal(goal) {
    if (!goal || typeof goal.label !== "string" || !goal.label) {
      throw new TypeError("A level goal needs a descriptive label.");
    }
    for (const property of ["x", "y", "width", "height"]) {
      if (!Number.isFinite(goal[property])) {
        throw new TypeError(`Level goal needs a finite ${property}.`);
      }
    }
    if (goal.width <= 0 || goal.height <= 0) {
      throw new RangeError("Level goal dimensions must be positive.");
    }
    if (typeof goal.requiresPuzzle !== "boolean") {
      throw new TypeError("Level goal puzzle requirement must be a boolean.");
    }
    return { ...goal };
  }

  reset(player = null) {
    this.activeCheckpointIndex = 0;
    this.completed = false;
    this.goalMessageShown = false;
    this.message = `Checkpoint: ${this.checkpoints[0].name}`;
    this.obstacles.reset();
    if (player) {
      player.reset(this.checkpoints[0].spawn);
    }
  }

  updateWorld(deltaTime, player) {
    if (
      !Number.isFinite(deltaTime) ||
      deltaTime < 0 ||
      !player ||
      !Number.isFinite(player.x) ||
      !Number.isFinite(player.y) ||
      !Number.isFinite(player.width)
    ) {
      throw new TypeError("World obstacle updates require a valid delta time and player.");
    }

    const supportingPlatform = this.obstacles.getSupportingPlatform(player);
    this.obstacles.update(deltaTime);
    if (supportingPlatform && supportingPlatform.moving) {
      player.x += supportingPlatform.deltaX;
      player.y += supportingPlatform.deltaY;
    }
  }

  continueAtCheckpoint(player) {
    if (!player || typeof player.reset !== "function") {
      throw new TypeError("Continuing requires a player that can be reset.");
    }

    const checkpoint = this.checkpoints[this.activeCheckpointIndex];
    player.reset(checkpoint.spawn);
    this.goalMessageShown = false;
    this.message = `Continued from ${checkpoint.name}.`;
    return this.getStatus();
  }

  hasPlatformSupport(player) {
    return this.obstacles.hasPlatformSupport(player);
  }

  findLandingSurface(player, previousY, nextY) {
    return this.obstacles.findLandingSurface(player, previousY, nextY);
  }

  update(player, puzzle) {
    if (
      !player ||
      !Number.isFinite(player.x) ||
      !Number.isFinite(player.y) ||
      !Number.isFinite(player.width) ||
      !Number.isFinite(player.height) ||
      !puzzle ||
      typeof puzzle.state !== "string"
    ) {
      throw new TypeError("Level update requires a valid player and puzzle state.");
    }

    if (this.completed) {
      return null;
    }

    const hazard = this.obstacles.getTouchedHazard(player);
    if (hazard || player.y > this.bounds.bottom) {
      const checkpoint = this.checkpoints[this.activeCheckpointIndex];
      player.reset(checkpoint.spawn);
      this.goalMessageShown = false;
      if (!hazard) {
        this.message = `Boundary reached. Returned to ${checkpoint.name}.`;
      } else if (hazard.type === "lava") {
        this.message = `${hazard.label} reached. Returned to ${checkpoint.name}.`;
      } else {
        this.message = `${hazard.label} struck. Returned to ${checkpoint.name}.`;
      }
      return {
        type: "respawn",
        message: this.message,
        cause: hazard ? hazard.type : "fall",
        hazardId: hazard ? hazard.id : null,
        hazardLabel: hazard ? hazard.label : null,
      };
    }

    if (player.onGround) {
      for (
        let index = this.activeCheckpointIndex + 1;
        index < this.checkpoints.length;
        index += 1
      ) {
        const checkpoint = this.checkpoints[index];
        if (this.overlapsZone(player, checkpoint)) {
          this.activeCheckpointIndex = index;
          this.message = `Checkpoint reached: ${checkpoint.name}.`;
          return { type: "checkpoint", message: this.message };
        }
      }
    }

    const atGoal = player.onGround && this.overlapsZone(player, this.goal);
    if (atGoal && (!this.goal.requiresPuzzle || puzzle.state === "success")) {
      this.completed = true;
      this.message = "Tower signal restored. Level complete.";
      return { type: "complete", message: this.message };
    }

    if (atGoal && !this.goalMessageShown) {
      this.goalMessageShown = true;
      this.message = "Restore the wind pressure lock before activating the beacon.";
      return { type: "objective", message: this.message };
    }

    if (!atGoal) {
      this.goalMessageShown = false;
    }

    return null;
  }

  overlapsZone(player, zone) {
    const playerLeft = player.x - player.width / 2;
    const playerRight = player.x + player.width / 2;
    const playerTop = player.y - player.height;
    return (
      playerLeft < zone.x + zone.width &&
      playerRight > zone.x &&
      player.y > zone.y &&
      playerTop < zone.y + zone.height
    );
  }

  getStatus() {
    return {
      levelNumber: this.levelNumber,
      name: this.name,
      objective: this.objective,
      checkpoint: this.checkpoints[this.activeCheckpointIndex].name,
      message: this.message,
      completed: this.completed,
    };
  }

  render(context, elapsedSeconds) {
    this.obstacles.render(context, elapsedSeconds);
    this.renderBoundaries(context);
    this.renderCheckpoints(context, elapsedSeconds);
    this.renderGoal(context, elapsedSeconds);
  }

  renderBoundaries(context) {
    context.save();
    for (const x of [this.bounds.left, this.bounds.right]) {
      context.fillStyle = "rgba(14, 16, 20, 0.8)";
      context.fillRect(x - 5, this.bounds.top, 10, this.bounds.bottom - this.bounds.top);
      context.strokeStyle = "rgba(240, 120, 63, 0.48)";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, this.bounds.top);
      context.lineTo(x, this.bounds.bottom);
      context.stroke();
      context.fillStyle = "#f0783f";
      context.fillRect(x - 7, this.bounds.top + 24, 14, 5);
    }
    context.restore();
  }

  renderCheckpoints(context, elapsedSeconds) {
    this.checkpoints.forEach((checkpoint, index) => {
      const active = index <= this.activeCheckpointIndex;
      const x = checkpoint.x + checkpoint.width / 2;
      const baseY = checkpoint.y + checkpoint.height;
      const glow = active ? 0.65 + Math.sin(elapsedSeconds * 3) * 0.2 : 0.24;

      context.save();
      context.shadowColor = "#ff8b4e";
      context.shadowBlur = active ? 16 : 5;
      context.strokeStyle = `rgba(255, 152, 94, ${glow})`;
      context.lineWidth = active ? 3 : 1.5;
      context.beginPath();
      context.moveTo(x, baseY);
      context.lineTo(x, checkpoint.y + 10);
      context.stroke();
      context.fillStyle = active ? "#ff9b67" : "#7c5544";
      context.beginPath();
      context.arc(x, checkpoint.y + 8, 5, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
      context.fillStyle = "rgba(232, 223, 212, 0.72)";
      context.font = '500 8px "Segoe UI", Arial, sans-serif';
      context.textAlign = "center";
      context.fillText(checkpoint.name.toUpperCase(), x, checkpoint.y - 5);
      context.restore();
    });
  }

  renderGoal(context, elapsedSeconds) {
    const x = this.goal.x + this.goal.width / 2;
    const baseY = this.goal.y + this.goal.height;
    const pulse = 0.6 + Math.sin(elapsedSeconds * 3.2) * 0.25;

    context.save();
    context.shadowColor = "#ff9b67";
    context.shadowBlur = 17;
    context.strokeStyle = `rgba(255, 169, 104, ${pulse})`;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x - 14, baseY);
    context.lineTo(x - 14, this.goal.y + 18);
    context.quadraticCurveTo(x, this.goal.y - 5, x + 14, this.goal.y + 18);
    context.lineTo(x + 14, baseY);
    context.stroke();
    context.fillStyle = "#ffad70";
    context.beginPath();
    context.arc(x, this.goal.y + 18, 4, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = "rgba(255, 218, 183, 0.8)";
    context.font = '600 8px "Segoe UI", Arial, sans-serif';
    context.textAlign = "center";
    context.fillText("TOWER BEACON", x, this.goal.y - 8);
    context.restore();
  }
}

window.LevelManager = LevelManager;
