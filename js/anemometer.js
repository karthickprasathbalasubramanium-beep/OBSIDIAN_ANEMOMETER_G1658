// Defines a configurable four-blade rotor and its Canvas rendering.

const ANEMOMETER_BLADE_COUNT = 4;
const ANEMOMETER_TAU = Math.PI * 2;

class Anemometer {
  constructor(options = {}) {
    const config = {
      x: 1330,
      y: 635,
      scale: 0.86,
      rotorRadius: 88,
      rotation: 0,
      rotationSpeed: 0.38,
      targetRotationSpeed: 0.38,
      acceleration: 1.2,
      deceleration: 2.4,
      maxRotationSpeed: 3.2,
      isSpinning: true,
      metalColor: "#252832",
      glowColor: "#f0783f",
      ...options,
    };

    const targetRotationSpeed =
      options.targetRotationSpeed ?? config.rotationSpeed;

    for (const property of [
      "x",
      "y",
      "scale",
      "rotorRadius",
      "rotation",
      "rotationSpeed",
      "acceleration",
      "deceleration",
      "maxRotationSpeed",
    ]) {
      if (!Number.isFinite(config[property])) {
        throw new TypeError(`Anemometer "${property}" must be a finite number.`);
      }
    }

    if (!Number.isFinite(targetRotationSpeed)) {
      throw new TypeError("Anemometer target rotation speed must be finite.");
    }

    if (
      config.scale <= 0 ||
      config.rotorRadius <= 0 ||
      config.maxRotationSpeed <= 0
    ) {
      throw new RangeError(
        "Anemometer scale, rotor radius, and maximum speed must be positive.",
      );
    }

    if (config.acceleration < 0 || config.deceleration < 0) {
      throw new RangeError("Anemometer acceleration and deceleration cannot be negative.");
    }

    if (typeof config.isSpinning !== "boolean") {
      throw new TypeError("Anemometer isSpinning must be a boolean.");
    }

    this.x = config.x;
    this.y = config.y;
    this.scale = config.scale;
    this.rotorRadius = config.rotorRadius;
    this.maxRotationSpeed = config.maxRotationSpeed;
    this.rotation =
      ((config.rotation % ANEMOMETER_TAU) + ANEMOMETER_TAU) % ANEMOMETER_TAU;
    this.rotationSpeed = this.limitSpeed(config.rotationSpeed);
    this.targetRotationSpeed = this.limitSpeed(targetRotationSpeed);
    this.acceleration = config.acceleration;
    this.deceleration = config.deceleration;
    this.isSpinning = config.isSpinning;
    this.inspectionMode = false;
    this.metalColor = config.metalColor;
    this.glowColor = config.glowColor;
    this.bladeShape = this.createBladeShape();
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Anemometer delta time must be a non-negative number.");
    }

    if (!this.isSpinning || deltaTime === 0) {
      return;
    }

    const rotationDelta = this.advanceRotationSpeed(deltaTime);
    this.rotation =
      ((this.rotation + rotationDelta) % ANEMOMETER_TAU +
        ANEMOMETER_TAU) %
      ANEMOMETER_TAU;
  }

  setRotationSpeed(speed) {
    if (!Number.isFinite(speed)) {
      throw new TypeError("Anemometer target speed must be a finite number.");
    }

    this.targetRotationSpeed = this.limitSpeed(speed);
  }

  setRotationDirection(direction) {
    if (direction !== -1 && direction !== 0 && direction !== 1) {
      throw new RangeError("Anemometer direction must be -1, 0, or 1.");
    }

    this.setRotationSpeed(direction * this.maxRotationSpeed);
  }

  setInspectionMode(enabled) {
    if (typeof enabled !== "boolean") {
      throw new TypeError("Anemometer inspection mode must be a boolean.");
    }

    this.inspectionMode = enabled;
  }

  limitSpeed(speed) {
    return Math.max(
      -this.maxRotationSpeed,
      Math.min(this.maxRotationSpeed, speed),
    );
  }

  advanceRotationSpeed(deltaTime) {
    const currentSpeed = this.rotationSpeed;
    const targetSpeed = this.targetRotationSpeed;
    const reversing =
      currentSpeed !== 0 &&
      targetSpeed !== 0 &&
      Math.sign(currentSpeed) !== Math.sign(targetSpeed);

    if (reversing) {
      if (this.deceleration === 0) {
        return currentSpeed * deltaTime;
      }

      const brakingTime = Math.abs(currentSpeed) / this.deceleration;
      const brakingDuration = Math.min(deltaTime, brakingTime);
      const brakingAcceleration =
        -Math.sign(currentSpeed) * this.deceleration;
      const brakingDistance =
        currentSpeed * brakingDuration +
        0.5 * brakingAcceleration * brakingDuration * brakingDuration;

      if (deltaTime <= brakingTime) {
        const remainingSpeed = Math.max(
          0,
          Math.abs(currentSpeed) - this.deceleration * brakingDuration,
        );
        this.rotationSpeed = Math.sign(currentSpeed) * remainingSpeed;
        return brakingDistance;
      }

      const accelerationTime = deltaTime - brakingTime;
      const accelerationDuration =
        this.acceleration === 0
          ? 0
          : Math.min(
              accelerationTime,
              Math.abs(targetSpeed) / this.acceleration,
            );
      const accelerationDistance =
        Math.sign(targetSpeed) *
        0.5 *
        this.acceleration *
        accelerationDuration *
        accelerationDuration;
      const cruisingDuration =
        this.acceleration === 0
          ? 0
          : accelerationTime - accelerationDuration;
      const cruisingDistance = targetSpeed * cruisingDuration;
      this.rotationSpeed =
        this.acceleration === 0
          ? 0
          : Math.sign(targetSpeed) *
            Math.min(
              Math.abs(targetSpeed),
              this.acceleration * accelerationTime,
            );
      return brakingDistance + accelerationDistance + cruisingDistance;
    }

    const difference = targetSpeed - currentSpeed;
    if (difference === 0) {
      return currentSpeed * deltaTime;
    }

    const increasingSpeed = Math.abs(targetSpeed) > Math.abs(currentSpeed);
    const rate = increasingSpeed ? this.acceleration : this.deceleration;
    if (rate === 0) {
      return currentSpeed * deltaTime;
    }

    const changingDuration = Math.min(deltaTime, Math.abs(difference) / rate);
    const signedAcceleration = Math.sign(difference) * rate;
    const changingDistance =
      currentSpeed * changingDuration +
      0.5 * signedAcceleration * changingDuration * changingDuration;
    const cruisingDistance =
      targetSpeed * (deltaTime - changingDuration);

    this.rotationSpeed =
      currentSpeed + signedAcceleration * changingDuration;
    return changingDistance + cruisingDistance;
  }

  render(context) {
    context.save();
    context.translate(this.x, this.y);
    context.scale(this.scale, this.scale);
    this.renderMast(context);
    this.renderBearing(context);

    context.save();
    context.rotate(this.rotation);
    this.renderRotor(context);
    context.restore();
    if (this.inspectionMode) {
      this.renderInspection(context);
    }

    context.restore();
  }

  renderInspection(context) {
    context.save();
    context.setLineDash([4, 7]);
    context.strokeStyle = "rgba(255, 158, 95, 0.8)";
    context.shadowColor = this.glowColor;
    context.shadowBlur = 12;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(0, 0, this.rotorRadius + 49, 0, ANEMOMETER_TAU);
    context.stroke();
    context.setLineDash([]);
    context.restore();
  }

  renderMast(context) {
    const mast = context.createLinearGradient(-18, 0, 18, 0);
    mast.addColorStop(0, "#090a0d");
    mast.addColorStop(0.3, "#454954");
    mast.addColorStop(0.52, "#1c2028");
    mast.addColorStop(0.78, "#333843");
    mast.addColorStop(1, "#090a0d");

    context.save();
    context.fillStyle = mast;
    context.beginPath();
    context.moveTo(-13, 14);
    context.lineTo(13, 14);
    context.lineTo(10, 204);
    context.lineTo(20, 214);
    context.lineTo(-20, 214);
    context.lineTo(-10, 204);
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(193, 202, 216, 0.38)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(-6, 34);
    context.lineTo(-5, 194);
    context.stroke();

    context.shadowColor = this.glowColor;
    context.shadowBlur = 9;
    context.strokeStyle = "rgba(240, 120, 63, 0.75)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(3, 42);
    context.lineTo(3, 180);
    context.stroke();
    context.shadowBlur = 0;

    const foot = context.createLinearGradient(-30, 0, 30, 0);
    foot.addColorStop(0, "#08090b");
    foot.addColorStop(0.5, "#555965");
    foot.addColorStop(1, "#090a0d");
    context.fillStyle = foot;
    context.beginPath();
    context.moveTo(-29, 216);
    context.lineTo(29, 216);
    context.lineTo(36, 228);
    context.lineTo(-36, 228);
    context.closePath();
    context.fill();
    context.restore();
  }

  renderBearing(context) {
    context.save();

    context.shadowColor = this.glowColor;
    context.shadowBlur = 16;
    context.strokeStyle = "rgba(240, 120, 63, 0.55)";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 0, 25, 0, ANEMOMETER_TAU);
    context.stroke();
    context.shadowBlur = 0;

    const bearing = context.createRadialGradient(-7, -8, 2, 0, 0, 25);
    bearing.addColorStop(0, "#59606b");
    bearing.addColorStop(0.48, "#242832");
    bearing.addColorStop(1, "#090a0e");
    context.fillStyle = bearing;
    context.beginPath();
    context.arc(0, 0, 22, 0, ANEMOMETER_TAU);
    context.fill();
    context.strokeStyle = "rgba(188, 198, 211, 0.52)";
    context.lineWidth = 1;
    context.stroke();
    context.restore();
  }

  renderRotor(context) {
    const pivotRadius = this.rotorRadius;

    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";

    for (let index = 0; index < ANEMOMETER_BLADE_COUNT; index += 1) {
      context.save();
      context.rotate((ANEMOMETER_TAU * index) / ANEMOMETER_BLADE_COUNT);
      this.renderArm(context, pivotRadius);
      this.renderBlade(context, pivotRadius);
      context.restore();
    }

    const hub = context.createRadialGradient(-5, -6, 1, 0, 0, 19);
    hub.addColorStop(0, "#676d78");
    hub.addColorStop(0.38, this.metalColor);
    hub.addColorStop(1, "#090a0e");
    context.fillStyle = hub;
    context.beginPath();
    context.arc(0, 0, 18, 0, ANEMOMETER_TAU);
    context.fill();
    context.strokeStyle = "rgba(218, 222, 230, 0.65)";
    context.lineWidth = 1.5;
    context.stroke();

    context.shadowColor = this.glowColor;
    context.shadowBlur = 11;
    context.fillStyle = this.glowColor;
    context.beginPath();
    context.arc(0, 0, 4.5, 0, ANEMOMETER_TAU);
    context.fill();
    context.restore();
  }

  renderArm(context, pivotRadius) {
    const arm = context.createLinearGradient(0, -6, 0, 6);
    arm.addColorStop(0, "#727782");
    arm.addColorStop(0.28, this.metalColor);
    arm.addColorStop(0.72, "#111319");
    arm.addColorStop(1, "#606671");

    context.strokeStyle = arm;
    context.lineWidth = 12;
    context.beginPath();
    context.moveTo(13, 0);
    context.lineTo(pivotRadius - 16, 0);
    context.stroke();

    context.strokeStyle = "rgba(232, 126, 78, 0.74)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(27, -1.5);
    context.lineTo(pivotRadius - 17, -1.5);
    context.stroke();
  }

  renderBlade(context, pivotRadius) {
    const blade = this.bladeShape;

    const metal = context.createLinearGradient(
      pivotRadius - 32,
      0,
      pivotRadius + 42,
      0,
    );
    metal.addColorStop(0, "#101218");
    metal.addColorStop(0.24, "#373c47");
    metal.addColorStop(0.48, "#737985");
    metal.addColorStop(0.72, this.metalColor);
    metal.addColorStop(1, "#090a0e");

    context.fillStyle = metal;
    context.shadowColor = "rgba(0, 0, 0, 0.75)";
    context.shadowBlur = 12;
    context.fill(blade);
    context.shadowBlur = 0;

    context.strokeStyle = "rgba(203, 210, 221, 0.68)";
    context.lineWidth = 1.5;
    context.stroke(blade);

    context.save();
    context.shadowColor = this.glowColor;
    context.shadowBlur = 10;
    context.strokeStyle = this.glowColor;
    context.globalAlpha = 0.84;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(pivotRadius + 13, -24);
    context.quadraticCurveTo(pivotRadius + 45, 0, pivotRadius + 13, 24);
    context.stroke();
    context.restore();

    context.fillStyle = "#b7bec9";
    context.beginPath();
    context.arc(pivotRadius - 7, 0, 4.2, 0, ANEMOMETER_TAU);
    context.fill();
    context.fillStyle = this.glowColor;
    context.beginPath();
    context.arc(pivotRadius - 7, 0, 1.8, 0, ANEMOMETER_TAU);
    context.fill();
  }

  createBladeShape() {
    const pivotRadius = this.rotorRadius;
    const blade = new Path2D();
    blade.moveTo(pivotRadius - 20, -23);
    blade.quadraticCurveTo(pivotRadius + 2, -37, pivotRadius + 27, -19);
    blade.quadraticCurveTo(pivotRadius + 43, 0, pivotRadius + 27, 19);
    blade.quadraticCurveTo(pivotRadius + 2, 37, pivotRadius - 20, 23);
    blade.quadraticCurveTo(pivotRadius - 34, 0, pivotRadius - 20, -23);
    blade.closePath();
    return blade;
  }
}

window.Anemometer = Anemometer;
