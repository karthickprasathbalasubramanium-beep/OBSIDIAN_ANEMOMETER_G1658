// Validates, updates, and renders reusable level obstacles and hazards.

class LevelObstacles {
  constructor({
    platforms,
    movingPlatforms = [],
    hazards,
    fallingRocks = [],
    mechanicalBarriers = [],
    rotatingObstacles = [],
    pressureHazards = [],
  }) {
    if (
      !Array.isArray(platforms) ||
      platforms.length === 0 ||
      !Array.isArray(movingPlatforms) ||
      !Array.isArray(hazards) ||
      !Array.isArray(fallingRocks) ||
      !Array.isArray(mechanicalBarriers) ||
      !Array.isArray(rotatingObstacles) ||
      !Array.isArray(pressureHazards)
    ) {
      throw new TypeError("Level obstacles require platforms and hazard arrays.");
    }

    this.platforms = platforms.map((item) => this.validateShape(item, "platform"));
    this.movingPlatforms = movingPlatforms.map((item) =>
      this.validateMovingPlatform(item),
    );
    this.allPlatforms = this.platforms.concat(this.movingPlatforms);
    this.hazards = hazards.map((item) => ({
      ...this.validateShape(item, "hazard"),
      type: "lava",
    }));
    this.fallingRocks = fallingRocks.map((item) =>
      this.validateFallingRock(item),
    );
    this.mechanicalBarriers = mechanicalBarriers.map((item) =>
      this.validateTimedObstacle(item, "mechanical barrier"),
    );
    this.rotatingObstacles = rotatingObstacles.map((item) =>
      this.validateRotatingObstacle(item),
    );
    this.pressureHazards = pressureHazards.map((item) =>
      this.validateTimedObstacle(item, "wind pressure hazard"),
    );
    this.validateUniqueIds(this.allPlatforms, "platform");
    this.validateUniqueIds(
      this.hazards
        .concat(
          this.fallingRocks,
          this.mechanicalBarriers,
          this.rotatingObstacles,
          this.pressureHazards,
        ),
      "hazard",
    );
    this.resetMovingPlatforms();
  }

  validateShape(item, type) {
    if (
      !item ||
      typeof item.id !== "string" ||
      item.id.length === 0 ||
      typeof item.label !== "string" ||
      item.label.length === 0
    ) {
      throw new TypeError(`Each level ${type} needs an id and label.`);
    }

    for (const property of ["x", "y", "width", "height"]) {
      if (!Number.isFinite(item[property])) {
        throw new TypeError(`Level ${type} "${item.id}" needs a finite ${property}.`);
      }
    }

    if (item.width <= 0 || item.height <= 0) {
      throw new RangeError(`Level ${type} "${item.id}" dimensions must be positive.`);
    }

    return {
      id: item.id,
      label: item.label,
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
    };
  }

  validateUniqueIds(shapes, type) {
    const ids = new Set(shapes.map((item) => item.id));
    if (ids.size !== shapes.length) {
      throw new RangeError(`Level ${type} identifiers must be unique.`);
    }
  }

  validateMovingPlatform(item) {
    const platform = this.validateShape(item, "moving platform");
    const amplitudeX = item.amplitudeX === undefined ? 0 : item.amplitudeX;
    const amplitudeY = item.amplitudeY === undefined ? 0 : item.amplitudeY;
    const phase = item.phase === undefined ? 0 : item.phase;

    for (const [property, value] of Object.entries({
      amplitudeX,
      amplitudeY,
      speed: item.speed,
      phase,
    })) {
      if (!Number.isFinite(value)) {
        throw new TypeError(
          `Moving platform "${item.id}" needs a finite ${property}.`,
        );
      }
    }

    if (
      amplitudeX < 0 ||
      amplitudeY < 0 ||
      (amplitudeX === 0 && amplitudeY === 0) ||
      item.speed <= 0
    ) {
      throw new RangeError(`Moving platform "${item.id}" needs a valid path and speed.`);
    }

    return {
      ...platform,
      moving: true,
      originX: platform.x,
      originY: platform.y,
      amplitudeX,
      amplitudeY,
      speed: item.speed,
      phase,
      deltaX: 0,
      deltaY: 0,
    };
  }

  validateFallingRock(item) {
    const rock = this.validateShape(item, "falling rock");
    const targetY = item.targetY;
    const fallSpeed = item.fallSpeed;
    const warningDuration =
      item.warningDuration === undefined ? 1.25 : item.warningDuration;
    const impactDuration =
      item.impactDuration === undefined ? 0.45 : item.impactDuration;
    const restDuration =
      item.restDuration === undefined ? 2 : item.restDuration;
    const phase = item.phase === undefined ? 0 : item.phase;

    for (const [property, value] of Object.entries({
      targetY,
      fallSpeed,
      warningDuration,
      impactDuration,
      restDuration,
      phase,
    })) {
      if (!Number.isFinite(value)) {
        throw new TypeError(`Falling rock "${item.id}" needs a finite ${property}.`);
      }
    }

    if (
      targetY <= rock.y ||
      fallSpeed <= 0 ||
      warningDuration <= 0 ||
      impactDuration < 0 ||
      restDuration < 0 ||
      phase < 0
    ) {
      throw new RangeError(`Falling rock "${item.id}" has an invalid fall cycle.`);
    }

    return {
      ...rock,
      type: "falling-rock",
      startY: rock.y,
      targetY,
      fallSpeed,
      warningDuration,
      impactDuration,
      restDuration,
      phase,
      fallDuration: (targetY - rock.y) / fallSpeed,
      state: "warning",
    };
  }

  validateTimedObstacle(item, type) {
    const obstacle = this.validateShape(item, type);
    const period = item.period;
    const activeDuration = item.activeDuration;
    const warningDuration =
      item.warningDuration === undefined ? 0.9 : item.warningDuration;
    const phase = item.phase === undefined ? 0 : item.phase;
    const direction = item.direction === undefined ? 0 : item.direction;

    for (const [property, value] of Object.entries({
      period,
      activeDuration,
      warningDuration,
      phase,
      direction,
    })) {
      if (!Number.isFinite(value)) {
        throw new TypeError(`${type} "${item.id}" needs a finite ${property}.`);
      }
    }

    if (
      period <= 0 ||
      activeDuration <= 0 ||
      warningDuration < 0 ||
      activeDuration + warningDuration > period ||
      phase < 0
    ) {
      throw new RangeError(`${type} "${item.id}" has an invalid activation cycle.`);
    }

    return {
      ...obstacle,
      type: type === "wind pressure hazard" ? "wind-pressure" : "mechanical-barrier",
      period,
      activeDuration,
      warningDuration,
      phase,
      state: "warning",
      direction,
    };
  }

  validateRotatingObstacle(item) {
    const obstacle = this.validateShape(item, "rotating obstacle");
    const radius = item.radius;
    const bladeWidth = item.bladeWidth === undefined ? 8 : item.bladeWidth;
    const bladeCount = item.bladeCount === undefined ? 3 : item.bladeCount;
    const rotationSpeed = item.rotationSpeed;
    const initialAngle = item.initialAngle === undefined ? 0 : item.initialAngle;

    for (const [property, value] of Object.entries({
      radius,
      bladeWidth,
      rotationSpeed,
      initialAngle,
    })) {
      if (!Number.isFinite(value)) {
        throw new TypeError(
          `Rotating obstacle "${item.id}" needs a finite ${property}.`,
        );
      }
    }

    if (
      radius <= 0 ||
      bladeWidth <= 0 ||
      !Number.isInteger(bladeCount) ||
      bladeCount < 2 ||
      bladeCount > 8 ||
      rotationSpeed === 0
    ) {
      throw new RangeError(`Rotating obstacle "${item.id}" has invalid rotor settings.`);
    }

    return {
      ...obstacle,
      type: "rotating-obstacle",
      radius,
      bladeWidth,
      bladeCount,
      rotationSpeed,
      initialAngle,
    };
  }

  reset() {
    for (const platform of this.movingPlatforms) {
      platform.x =
        platform.originX + platform.amplitudeX * Math.sin(platform.phase);
      platform.y =
        platform.originY + platform.amplitudeY * Math.sin(platform.phase);
      platform.deltaX = 0;
      platform.deltaY = 0;
    }
    this.elapsedSeconds = 0;
    this.updateAnimatedHazards();
    this.updateFallingRocks();
  }

  resetMovingPlatforms() {
    this.reset();
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Obstacle delta time must be non-negative.");
    }

    this.elapsedSeconds += deltaTime;
    for (const platform of this.movingPlatforms) {
      const previousX = platform.x;
      const previousY = platform.y;
      const phase = this.elapsedSeconds * platform.speed + platform.phase;
      platform.x = platform.originX + platform.amplitudeX * Math.sin(phase);
      platform.y = platform.originY + platform.amplitudeY * Math.sin(phase);
      platform.deltaX = platform.x - previousX;
      platform.deltaY = platform.y - previousY;
    }
    this.updateAnimatedHazards();
    this.updateFallingRocks();
  }

  updateMovingPlatforms(deltaTime) {
    this.update(deltaTime);
  }

  updateAnimatedHazards() {
    for (const obstacle of this.mechanicalBarriers.concat(this.pressureHazards)) {
      const phase =
        (this.elapsedSeconds + obstacle.phase) % obstacle.period;
      obstacle.state =
        phase < obstacle.warningDuration
          ? "warning"
          : phase < obstacle.warningDuration + obstacle.activeDuration
            ? "active"
            : "idle";
    }
  }

  updateFallingRocks() {
    for (const rock of this.fallingRocks) {
      const cycleDuration =
        rock.warningDuration +
        rock.fallDuration +
        rock.impactDuration +
        rock.restDuration;
      const cycle = (this.elapsedSeconds + rock.phase) % cycleDuration;
      const fallingStart = rock.warningDuration;
      const impactStart = fallingStart + rock.fallDuration;
      const restStart = impactStart + rock.impactDuration;

      if (cycle < fallingStart) {
        rock.state = "warning";
        rock.y = rock.startY;
      } else if (cycle < impactStart) {
        rock.state = "falling";
        rock.y =
          rock.startY + (cycle - fallingStart) * rock.fallSpeed;
      } else if (cycle < restStart) {
        rock.state = "impact";
        rock.y = rock.targetY;
      } else {
        rock.state = "rest";
        rock.y = rock.startY;
      }
    }
  }

  getSupportingPlatform(player) {
    const halfWidth = player.width / 2;
    return this.allPlatforms.find(
      (platform) =>
        Math.abs(player.y - platform.y) <= 1 &&
        player.x + halfWidth > platform.x &&
        player.x - halfWidth < platform.x + platform.width,
    ) || null;
  }

  hasPlatformSupport(player) {
    return this.getSupportingPlatform(player) !== null;
  }

  findLandingSurface(player, previousY, nextY) {
    if (nextY < previousY) {
      return null;
    }

    const halfWidth = player.width / 2;
    let landingY = null;
    for (const platform of this.allPlatforms) {
      const crossesTop = previousY <= platform.y && nextY >= platform.y;
      const overlapsPlatform =
        player.x + halfWidth > platform.x &&
        player.x - halfWidth < platform.x + platform.width;

      if (
        crossesTop &&
        overlapsPlatform &&
        (landingY === null || platform.y < landingY)
      ) {
        landingY = platform.y;
      }
    }

    return landingY;
  }

  getTouchedHazard(player) {
    const lava = this.hazards.find(
      (hazard) =>
        player.x >= hazard.x &&
        player.x < hazard.x + hazard.width &&
        player.y > hazard.y &&
        player.y < hazard.y + hazard.height,
    );
    if (lava) {
      return lava;
    }

    const bounds = {
      left: player.x - player.width / 2,
      right: player.x + player.width / 2,
      top: player.y - player.height,
      bottom: player.y,
    };
    const rock = this.fallingRocks.find(
      (item) =>
        (item.state === "falling" || item.state === "impact") &&
        this.rectanglesOverlap(bounds, item),
    );
    if (rock) {
      return rock;
    }

    const barrier = this.mechanicalBarriers.find(
      (item) =>
        item.state === "active" && this.rectanglesOverlap(bounds, item),
    );
    if (barrier) {
      return barrier;
    }

    const rotating = this.rotatingObstacles.find((item) =>
      this.rotatingBladeTouchesPlayer(item, bounds),
    );
    if (rotating) {
      return rotating;
    }

    return this.pressureHazards.find(
      (item) =>
        item.state === "active" && this.rectanglesOverlap(bounds, item),
    ) || null;
  }

  rectanglesOverlap(first, second) {
    return (
      first.left < second.x + second.width &&
      first.right > second.x &&
      first.top < second.y + second.height &&
      first.bottom > second.y
    );
  }

  rotatingBladeTouchesPlayer(obstacle, bounds) {
    const centerX = obstacle.x + obstacle.width / 2;
    const centerY = obstacle.y + obstacle.height / 2;
    const angle =
      obstacle.initialAngle + this.elapsedSeconds * obstacle.rotationSpeed;
    const halfBlade = obstacle.bladeWidth / 2;
    const expandedBounds = {
      left: bounds.left - halfBlade,
      right: bounds.right + halfBlade,
      top: bounds.top - halfBlade,
      bottom: bounds.bottom + halfBlade,
    };

    for (let index = 0; index < obstacle.bladeCount; index += 1) {
      const bladeAngle =
        angle + (index * Math.PI * 2) / obstacle.bladeCount;
      if (
        this.segmentIntersectsRectangle(
          centerX,
          centerY,
          centerX + Math.cos(bladeAngle) * obstacle.radius,
          centerY + Math.sin(bladeAngle) * obstacle.radius,
          expandedBounds,
        )
      ) {
        return true;
      }
    }

    return false;
  }

  segmentIntersectsRectangle(x1, y1, x2, y2, rectangle) {
    // Clip the blade segment against the player's expanded bounds.
    const deltaX = x2 - x1;
    const deltaY = y2 - y1;
    const pValues = [-deltaX, deltaX, -deltaY, deltaY];
    const qValues = [
      x1 - rectangle.left,
      rectangle.right - x1,
      y1 - rectangle.top,
      rectangle.bottom - y1,
    ];
    let minimum = 0;
    let maximum = 1;

    for (let index = 0; index < pValues.length; index += 1) {
      if (pValues[index] === 0) {
        if (qValues[index] < 0) {
          return false;
        }
        continue;
      }

      const ratio = qValues[index] / pValues[index];
      if (pValues[index] < 0) {
        if (ratio > maximum) {
          return false;
        }
        minimum = Math.max(minimum, ratio);
      } else {
        if (ratio < minimum) {
          return false;
        }
        maximum = Math.min(maximum, ratio);
      }
    }

    return minimum <= maximum;
  }

  render(context, elapsedSeconds) {
    for (const hazard of this.hazards) {
      this.renderHazard(context, hazard, elapsedSeconds);
    }

    for (const rock of this.fallingRocks) {
      this.renderFallingRock(context, rock, elapsedSeconds);
    }
    for (const barrier of this.mechanicalBarriers) {
      this.renderMechanicalBarrier(context, barrier, elapsedSeconds);
    }
    for (const obstacle of this.rotatingObstacles) {
      this.renderRotatingObstacle(context, obstacle);
    }
    for (const hazard of this.pressureHazards) {
      this.renderPressureHazard(context, hazard, elapsedSeconds);
    }

    for (const platform of this.platforms) {
      this.renderPlatform(context, platform);
    }
    for (const platform of this.movingPlatforms) {
      this.renderPlatform(context, platform, true);
    }
  }

  renderFallingRock(context, rock, elapsedSeconds) {
    const centerX = rock.x + rock.width / 2;
    const impactY = rock.targetY + rock.height;

    context.save();
    if (rock.state === "warning") {
      const pulse = 0.55 + Math.sin(elapsedSeconds * 5 + rock.phase) * 0.25;
      context.globalAlpha = pulse;
      context.strokeStyle = "#ffb05f";
      context.lineWidth = 2;
      context.setLineDash([6, 6]);
      context.beginPath();
      context.ellipse(
        centerX,
        impactY + 4,
        rock.width * 0.8,
        7,
        0,
        0,
        Math.PI * 2,
      );
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = "#ff9b52";
      context.beginPath();
      context.moveTo(centerX - 5, impactY - 18);
      context.lineTo(centerX + 5, impactY - 18);
      context.lineTo(centerX, impactY - 9);
      context.closePath();
      context.fill();
    }

    if (rock.state === "falling" || rock.state === "impact") {
      const stone = context.createLinearGradient(
        rock.x,
        rock.y,
        rock.x + rock.width,
        rock.y + rock.height,
      );
      stone.addColorStop(0, "#77747a");
      stone.addColorStop(0.52, "#39383f");
      stone.addColorStop(1, "#17181d");
      context.fillStyle = stone;
      context.strokeStyle = "rgba(255, 171, 105, 0.72)";
      context.lineWidth = rock.state === "impact" ? 2 : 1;
      context.beginPath();
      context.moveTo(rock.x + rock.width * 0.48, rock.y);
      context.lineTo(rock.x + rock.width, rock.y + rock.height * 0.3);
      context.lineTo(rock.x + rock.width * 0.82, rock.y + rock.height);
      context.lineTo(rock.x + rock.width * 0.12, rock.y + rock.height * 0.82);
      context.lineTo(rock.x, rock.y + rock.height * 0.28);
      context.closePath();
      context.fill();
      context.stroke();
      context.strokeStyle = "rgba(16, 16, 20, 0.8)";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(centerX, rock.y + 8);
      context.lineTo(centerX - 5, rock.y + rock.height * 0.58);
      context.lineTo(rock.x + rock.width * 0.35, rock.y + rock.height * 0.78);
      context.stroke();
    }
    context.restore();
  }

  renderMechanicalBarrier(context, barrier, elapsedSeconds) {
    const active = barrier.state === "active";
    const warning = barrier.state === "warning";
    const pulse = 0.55 + Math.sin(elapsedSeconds * 6 + barrier.phase) * 0.2;

    context.save();
    context.strokeStyle = active
      ? "rgba(255, 105, 51, 0.95)"
      : warning
        ? `rgba(255, 184, 93, ${pulse})`
        : "rgba(145, 128, 117, 0.55)";
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(barrier.x + barrier.width / 2, barrier.y);
    context.lineTo(barrier.x + barrier.width / 2, barrier.y + barrier.height);
    context.stroke();

    context.fillStyle = active ? "#ff8b4e" : "#6e625d";
    for (const y of [barrier.y + 5, barrier.y + barrier.height - 10]) {
      context.fillRect(barrier.x - 4, y, barrier.width + 8, 6);
    }
    if (active) {
      context.shadowColor = "#ff4f22";
      context.shadowBlur = 14;
      context.fillStyle = "rgba(255, 102, 48, 0.52)";
      context.fillRect(
        barrier.x - 2,
        barrier.y + 8,
        barrier.width + 4,
        barrier.height - 16,
      );
    }
    context.restore();
  }

  renderRotatingObstacle(context, obstacle) {
    const centerX = obstacle.x + obstacle.width / 2;
    const centerY = obstacle.y + obstacle.height / 2;
    const angle =
      obstacle.initialAngle + this.elapsedSeconds * obstacle.rotationSpeed;

    context.save();
    context.translate(centerX, centerY);
    context.rotate(angle);
    context.lineCap = "round";
    context.strokeStyle = "#69656b";
    context.lineWidth = obstacle.bladeWidth;
    for (let index = 0; index < obstacle.bladeCount; index += 1) {
      context.save();
      context.rotate((index * Math.PI * 2) / obstacle.bladeCount);
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(obstacle.radius, 0);
      context.stroke();
      context.fillStyle = "#f08a50";
      context.beginPath();
      context.arc(obstacle.radius, 0, obstacle.bladeWidth * 0.85, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }

    context.fillStyle = "#1b1c21";
    context.strokeStyle = "#e38751";
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, obstacle.bladeWidth * 1.4, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.restore();
  }

  renderPressureHazard(context, hazard, elapsedSeconds) {
    const active = hazard.state === "active";
    const warning = hazard.state === "warning";
    const pulse = 0.55 + Math.sin(elapsedSeconds * 5 + hazard.phase) * 0.2;
    const directionX = Math.cos(hazard.direction);
    const directionY = Math.sin(hazard.direction);
    const centerY = hazard.y + hazard.height / 2;

    context.save();
    context.fillStyle = active
      ? "rgba(160, 219, 225, 0.18)"
      : warning
        ? `rgba(232, 179, 105, ${pulse * 0.12})`
        : "rgba(125, 165, 174, 0.06)";
    context.fillRect(hazard.x, hazard.y, hazard.width, hazard.height);
    context.strokeStyle = active
      ? "rgba(191, 241, 238, 0.85)"
      : warning
        ? `rgba(255, 189, 105, ${pulse})`
        : "rgba(138, 178, 181, 0.32)";
    context.lineWidth = active ? 2 : 1;

    for (const fraction of [0.28, 0.5, 0.72]) {
      const originX = hazard.x + hazard.width * fraction;
      const originY = centerY;
      const length = Math.min(hazard.width * 0.3, 34);
      const endX = originX + directionX * length;
      const endY = originY + directionY * length;
      const headLength = 6;

      context.beginPath();
      context.moveTo(originX - directionX * length, originY - directionY * length);
      context.lineTo(endX, endY);
      context.moveTo(
        endX - directionX * headLength - directionY * headLength * 0.55,
        endY - directionY * headLength + directionX * headLength * 0.55,
      );
      context.lineTo(endX, endY);
      context.lineTo(
        endX - directionX * headLength + directionY * headLength * 0.55,
        endY - directionY * headLength - directionX * headLength * 0.55,
      );
      context.stroke();
    }
    context.restore();
  }

  renderHazard(context, hazard, elapsedSeconds) {
    const pulse = 0.72 + Math.sin(elapsedSeconds * 1.8 + hazard.x) * 0.1;
    const lava = context.createLinearGradient(0, hazard.y, 0, hazard.y + hazard.height);
    lava.addColorStop(0, `rgba(255, 104, 43, ${pulse})`);
    lava.addColorStop(0.16, "rgba(181, 47, 23, 0.92)");
    lava.addColorStop(1, "rgba(52, 18, 19, 0.76)");

    context.save();
    context.shadowColor = "#ff4f22";
    context.shadowBlur = 18;
    context.fillStyle = lava;
    context.fillRect(hazard.x, hazard.y, hazard.width, hazard.height);
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(255, 166, 102, 0.8)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(hazard.x, hazard.y + 1);
    context.lineTo(hazard.x + hazard.width, hazard.y + 1);
    context.stroke();

    context.fillStyle = "rgba(255, 199, 122, 0.72)";
    for (let x = hazard.x + 14; x < hazard.x + hazard.width - 6; x += 32) {
      const y =
        hazard.y +
        8 +
        Math.sin(elapsedSeconds * 2.4 + x * 0.035) * 3;
      context.beginPath();
      context.ellipse(x, y, 2.2, 1.2, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  renderPlatform(context, platform, moving = false) {
    const { x, y, width, height } = platform;
    const material = context.createLinearGradient(0, y, 0, y + height);
    material.addColorStop(0, "#55505a");
    material.addColorStop(0.16, "#292a31");
    material.addColorStop(1, "#101116");

    context.save();
    context.shadowColor = "rgba(0, 0, 0, 0.65)";
    context.shadowBlur = 10;
    context.fillStyle = material;
    context.beginPath();
    context.moveTo(x, y + 5);
    context.lineTo(x + 12, y);
    context.lineTo(x + width - 10, y);
    context.lineTo(x + width, y + 6);
    context.lineTo(x + width - 5, y + height);
    context.lineTo(x + 5, y + height);
    context.closePath();
    context.fill();

    context.shadowBlur = 0;
    context.strokeStyle = "rgba(193, 184, 176, 0.55)";
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(x + 12, y + 1);
    context.lineTo(x + width - 10, y + 1);
    context.stroke();
    context.strokeStyle = "rgba(240, 120, 63, 0.48)";
    context.beginPath();
    context.moveTo(x + 18, y + height - 2);
    context.lineTo(x + width - 18, y + height - 2);
    context.stroke();

    context.fillStyle = "#d88152";
    for (const boltX of [x + 14, x + width - 14]) {
      context.beginPath();
      context.arc(boltX, y + height / 2, 2.3, 0, Math.PI * 2);
      context.fill();
    }
    if (moving) {
      context.strokeStyle = "rgba(255, 171, 105, 0.9)";
      context.lineWidth = 2;
      for (const markerX of [x + 8, x + width - 8]) {
        context.beginPath();
        context.moveTo(markerX - 3, y - 5);
        context.lineTo(markerX, y - 9);
        context.lineTo(markerX + 3, y - 5);
        context.stroke();
      }
    }
    context.restore();
  }
}

window.LevelObstacles = LevelObstacles;
