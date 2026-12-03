// Validates and renders level platforms and lava hazards, with collision queries.

class LevelObstacles {
  constructor({ platforms, movingPlatforms = [], hazards }) {
    if (
      !Array.isArray(platforms) ||
      platforms.length === 0 ||
      !Array.isArray(movingPlatforms) ||
      !Array.isArray(hazards)
    ) {
      throw new TypeError("Level obstacles require platforms and hazard arrays.");
    }

    this.platforms = platforms.map((item) => this.validateShape(item, "platform"));
    this.movingPlatforms = movingPlatforms.map((item) =>
      this.validateMovingPlatform(item),
    );
    this.allPlatforms = this.platforms.concat(this.movingPlatforms);
    this.hazards = hazards.map((item) => this.validateShape(item, "hazard"));
    this.validateUniqueIds(this.allPlatforms, "platform");
    this.validateUniqueIds(this.hazards, "hazard");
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

  resetMovingPlatforms() {
    for (const platform of this.movingPlatforms) {
      platform.x =
        platform.originX + platform.amplitudeX * Math.sin(platform.phase);
      platform.y =
        platform.originY + platform.amplitudeY * Math.sin(platform.phase);
      platform.deltaX = 0;
      platform.deltaY = 0;
    }
    this.elapsedSeconds = 0;
  }

  updateMovingPlatforms(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Moving platform delta time must be non-negative.");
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
    return this.hazards.find(
      (hazard) =>
        player.x >= hazard.x &&
        player.x < hazard.x + hazard.width &&
        player.y > hazard.y &&
        player.y < hazard.y + hazard.height,
    ) || null;
  }

  render(context, elapsedSeconds) {
    for (const hazard of this.hazards) {
      this.renderHazard(context, hazard, elapsedSeconds);
    }

    for (const platform of this.platforms) {
      this.renderPlatform(context, platform);
    }
    for (const platform of this.movingPlatforms) {
      this.renderPlatform(context, platform, true);
    }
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
