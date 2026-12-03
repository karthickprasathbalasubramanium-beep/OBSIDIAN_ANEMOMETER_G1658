// Provides a small procedural character driven by the centralized input system.

class Player {
  constructor(options = {}) {
    const config = {
      x: 650,
      groundY: 790,
      minX: 440,
      maxX: 1220,
      moveSpeed: 250,
      jumpSpeed: 510,
      gravity: 1450,
      width: 34,
      height: 80,
      ...options,
    };

    for (const property of [
      "x",
      "groundY",
      "minX",
      "maxX",
      "moveSpeed",
      "jumpSpeed",
      "gravity",
      "width",
      "height",
    ]) {
      if (!Number.isFinite(config[property])) {
        throw new TypeError(`Player "${property}" must be a finite number.`);
      }
    }

    if (
      config.minX >= config.maxX ||
      config.x < config.minX ||
      config.x > config.maxX ||
      config.moveSpeed < 0 ||
      config.jumpSpeed <= 0 ||
      config.gravity <= 0 ||
      config.width <= 0 ||
      config.height <= 0
    ) {
      throw new RangeError("Player movement and world bounds are invalid.");
    }

    this.spawnX = config.x;
    this.groundY = config.groundY;
    this.minX = config.minX;
    this.maxX = config.maxX;
    this.moveSpeed = config.moveSpeed;
    this.jumpSpeed = config.jumpSpeed;
    this.gravity = config.gravity;
    this.width = config.width;
    this.height = config.height;
    this.reset();
  }

  reset(position = { x: this.spawnX, y: this.groundY }) {
    if (
      !position ||
      !Number.isFinite(position.x) ||
      !Number.isFinite(position.y)
    ) {
      throw new TypeError("Player reset position must contain finite coordinates.");
    }

    this.x = position.x;
    this.y = position.y;
    this.verticalVelocity = 0;
    this.onGround = true;
    this.facing = 1;
    this.animationTime = 0;
    this.isMoving = false;
  }

  update(deltaTime, movementAxis, jumpPressed, level = null) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Player delta time must be a non-negative number.");
    }
    if (!Number.isFinite(movementAxis) || movementAxis < -1 || movementAxis > 1) {
      throw new RangeError("Player movement axis must be between -1 and 1.");
    }
    if (typeof jumpPressed !== "boolean") {
      throw new TypeError("Player jump input must be a boolean.");
    }
    if (
      level &&
      (!level.bounds ||
        typeof level.hasPlatformSupport !== "function" ||
        typeof level.findLandingSurface !== "function")
    ) {
      throw new TypeError("Player requires a compatible level collision system.");
    }

    this.isMoving = movementAxis !== 0;
    if (this.isMoving) {
      this.facing = Math.sign(movementAxis);
      this.animationTime += deltaTime;
    }

    const previousY = this.y;
    const leftBound = level ? level.bounds.left + this.width / 2 : this.minX;
    const rightBound = level ? level.bounds.right - this.width / 2 : this.maxX;
    this.x = Math.max(
      leftBound,
      Math.min(rightBound, this.x + movementAxis * this.moveSpeed * deltaTime),
    );

    if (level && this.onGround && !level.hasPlatformSupport(this)) {
      this.onGround = false;
    }

    if (jumpPressed && this.onGround) {
      this.verticalVelocity = -this.jumpSpeed;
      this.onGround = false;
    }

    if (!this.onGround) {
      const nextY = this.y + this.verticalVelocity * deltaTime;
      const nextVelocity = this.verticalVelocity + this.gravity * deltaTime;
      if (level) {
        const landingY = level.findLandingSurface(this, previousY, nextY);
        if (landingY !== null) {
          this.y = landingY;
          this.verticalVelocity = 0;
          this.onGround = true;
        } else {
          this.y = nextY;
          this.verticalVelocity = nextVelocity;
        }
      } else {
        this.y = nextY;
        this.verticalVelocity = nextVelocity;
        if (this.y >= this.groundY) {
          this.y = this.groundY;
          this.verticalVelocity = 0;
          this.onGround = true;
        }
      }
    }
  }

  render(context) {
    const walking = this.onGround && this.isMoving;
    const stride = walking ? Math.sin(this.animationTime * 13) * 3 : 0;
    const bob = walking ? Math.abs(Math.sin(this.animationTime * 13)) * 1.5 : 0;

    context.save();
    context.translate(this.x, this.y - bob);
    context.scale(1.4, 1.4);

    context.fillStyle = "rgba(0, 0, 0, 0.42)";
    context.beginPath();
    context.ellipse(0, 1, 21, 5, 0, 0, Math.PI * 2);
    context.fill();

    context.scale(this.facing, 1);
    context.fillStyle = "#101217";
    context.beginPath();
    context.moveTo(-8, -16);
    context.lineTo(-7 - stride, -4);
    context.lineTo(-12 - stride, 0);
    context.lineTo(-2 - stride, 0);
    context.lineTo(1, -14);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(2, -15);
    context.lineTo(5 + stride, -4);
    context.lineTo(1 + stride, 0);
    context.lineTo(11 + stride, 0);
    context.lineTo(12, -14);
    context.closePath();
    context.fill();

    context.fillStyle = "#353a45";
    context.strokeStyle = "rgba(255, 151, 94, 0.9)";
    context.shadowColor = "#f0783f";
    context.shadowBlur = 9;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(-12, -38);
    context.lineTo(10, -38);
    context.lineTo(12, -17);
    context.lineTo(7, -13);
    context.lineTo(-10, -14);
    context.closePath();
    context.fill();
    context.stroke();
    context.shadowBlur = 0;

    context.fillStyle = "#090a0d";
    context.fillRect(-10, -34, 4, 17);
    context.fillStyle = "#f0783f";
    context.shadowColor = "#f0783f";
    context.shadowBlur = 7;
    context.fillRect(3, -33, 6, 14);
    context.shadowBlur = 0;

    context.fillStyle = "#505762";
    context.beginPath();
    context.arc(0, -46, 8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#111318";
    context.fillRect(1, -49, 8, 5);
    context.shadowColor = "#ffad70";
    context.shadowBlur = 8;
    context.fillStyle = "#ffad70";
    context.fillRect(3, -48, 8, 4);
    context.restore();
  }
}

window.Player = Player;
