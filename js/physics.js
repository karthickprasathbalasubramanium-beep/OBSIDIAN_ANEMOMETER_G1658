// Simulates deterministic wind forces and their visual and rotor effects.

const WIND_TAU = Math.PI * 2;
const WIND_DIRECTION_STEP = 2.399963229728653;
const WIND_DIRECTION_LABELS = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];

class WindSystem {
  constructor(options = {}) {
    const config = {
      initialSpeed: 4.2,
      baseSpeed: 5.6,
      gustAmplitude: 1.1,
      gustFrequency: 0.18,
      initialDirection: 0.24,
      directionVariation: 1.65,
      directionChangeInterval: 7,
      directionTurnRate: 0.65,
      windAcceleration: 0.9,
      windResistance: 0.1,
      maxSpeed: 12,
      forceCoefficient: 0.035,
      rotorAxisAngle: 0,
      rotorSpeedPerForce: 1.1,
      rotorResistance: 0.18,
      particleCount: 48,
      particleSpeed: 84,
      ...options,
    };

    for (const property of [
      "initialSpeed",
      "baseSpeed",
      "gustAmplitude",
      "gustFrequency",
      "initialDirection",
      "directionVariation",
      "directionChangeInterval",
      "directionTurnRate",
      "windAcceleration",
      "windResistance",
      "maxSpeed",
      "forceCoefficient",
      "rotorAxisAngle",
      "rotorSpeedPerForce",
      "rotorResistance",
      "particleSpeed",
    ]) {
      if (!Number.isFinite(config[property])) {
        throw new TypeError(`Wind "${property}" must be a finite number.`);
      }
    }

    if (!Number.isInteger(config.particleCount) || config.particleCount < 0) {
      throw new RangeError("Wind particle count must be a non-negative integer.");
    }

    if (
      config.initialSpeed < 0 ||
      config.baseSpeed < 0 ||
      config.gustAmplitude < 0 ||
      config.maxSpeed <= 0 ||
      config.initialSpeed > config.maxSpeed ||
      config.baseSpeed - config.gustAmplitude < 0 ||
      config.baseSpeed + config.gustAmplitude > config.maxSpeed
    ) {
      throw new RangeError(
        "Wind speeds and gusts must remain between zero and the maximum speed.",
      );
    }

    if (
      config.directionChangeInterval <= 0 ||
      config.directionTurnRate < 0 ||
      config.gustFrequency < 0 ||
      config.windAcceleration < 0 ||
      config.windResistance < 0 ||
      config.forceCoefficient < 0 ||
      config.rotorSpeedPerForce < 0 ||
      config.rotorResistance < 0 ||
      config.particleSpeed < 0
    ) {
      throw new RangeError(
        "Wind rates, resistance, and force coefficients cannot be negative.",
      );
    }

    this.initialSpeed = config.initialSpeed;
    this.baseSpeed = config.baseSpeed;
    this.gustAmplitude = config.gustAmplitude;
    this.gustFrequency = config.gustFrequency;
    this.initialDirection = this.normalizeAngle(config.initialDirection);
    this.directionVariation = config.directionVariation;
    this.directionChangeInterval = config.directionChangeInterval;
    this.directionTurnRate = config.directionTurnRate;
    this.windAcceleration = config.windAcceleration;
    this.windResistance = config.windResistance;
    this.maxSpeed = config.maxSpeed;
    this.forceCoefficient = config.forceCoefficient;
    this.rotorAxisAngle = config.rotorAxisAngle;
    this.rotorSpeedPerForce = config.rotorSpeedPerForce;
    this.rotorResistance = config.rotorResistance;
    this.particleSpeed = config.particleSpeed;

    this.elapsedSeconds = 0;
    this.windSpeed = config.initialSpeed;
    this.targetWindSpeed = config.baseSpeed;
    this.direction = this.initialDirection;
    this.targetDirection = this.initialDirection;
    this.directionChangeTimer = 0;
    this.directionChangeCount = 0;
    this.windForce = { x: 0, y: 0, magnitude: 0 };
    this.particles = Array.from({ length: config.particleCount }, (_, index) => {
      const fraction = (value) => value - Math.floor(value);
      const phase = fraction((index + 1) * 0.5698402909980532);
      return {
        x: fraction((index + 1) * 0.6180339887498949),
        y: fraction((index + 1) * 0.7548776662466927),
        length: 10 + phase * 22,
        opacity: 0.12 + phase * 0.2,
      };
    });

    this.updateWindForce();
  }

  update(deltaTime, anemometer, particlesEnabled = true) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Wind delta time must be a non-negative number.");
    }

    if (
      !anemometer ||
      typeof anemometer.setRotationSpeed !== "function" ||
      !Number.isFinite(anemometer.rotationSpeed) ||
      !Number.isFinite(anemometer.maxRotationSpeed) ||
      anemometer.maxRotationSpeed <= 0
    ) {
      throw new TypeError("Wind requires a compatible anemometer instance.");
    }

    const previousElapsedSeconds = this.elapsedSeconds;
    this.elapsedSeconds += deltaTime;
    this.updateDirectionTarget(deltaTime);
    this.updateDirection(deltaTime);

    this.targetWindSpeed = this.clampSpeed(
      this.baseSpeed +
        this.gustAmplitude *
          Math.sin(this.elapsedSeconds * this.gustFrequency),
    );
    this.updateWindSpeed(
      deltaTime,
      this.averageTargetSpeed(previousElapsedSeconds, this.elapsedSeconds),
    );
    this.updateWindForce();

    const projectedForce =
      this.windForce.magnitude *
      Math.cos(this.direction - this.rotorAxisAngle);
    const rotorTarget =
      (projectedForce * this.rotorSpeedPerForce) /
      (1 + this.rotorResistance);
    anemometer.setRotationSpeed(
      Math.max(
        -anemometer.maxRotationSpeed,
        Math.min(anemometer.maxRotationSpeed, rotorTarget),
      ),
    );

    if (particlesEnabled && deltaTime > 0) {
      this.updateParticles(deltaTime);
    }
  }

  updateDirectionTarget(deltaTime) {
    this.directionChangeTimer += deltaTime;

    while (this.directionChangeTimer >= this.directionChangeInterval) {
      this.directionChangeTimer -= this.directionChangeInterval;
      this.directionChangeCount += 1;
      this.targetDirection = this.normalizeAngle(
        this.initialDirection +
          this.directionVariation *
            Math.sin(this.directionChangeCount * WIND_DIRECTION_STEP),
      );
    }
  }

  updateDirection(deltaTime) {
    if (this.directionTurnRate === 0 || deltaTime === 0) {
      return;
    }

    const difference = Math.atan2(
      Math.sin(this.targetDirection - this.direction),
      Math.cos(this.targetDirection - this.direction),
    );
    const blend = 1 - Math.exp(-this.directionTurnRate * deltaTime);
    this.direction = this.normalizeAngle(this.direction + difference * blend);
  }

  updateWindSpeed(deltaTime, targetSpeed) {
    if (deltaTime === 0) {
      return;
    }

    const totalResistance = this.windAcceleration + this.windResistance;
    if (totalResistance === 0) {
      return;
    }

    const equilibriumSpeed =
      (this.windAcceleration * targetSpeed) / totalResistance;
    const resistanceFactor = Math.exp(-totalResistance * deltaTime);
    this.windSpeed = this.clampSpeed(
      equilibriumSpeed +
        (this.windSpeed - equilibriumSpeed) * resistanceFactor,
    );
  }

  averageTargetSpeed(startTime, endTime) {
    const duration = endTime - startTime;
    if (duration === 0 || this.gustFrequency === 0) {
      return this.targetWindSpeed;
    }

    const averageGust =
      (Math.cos(startTime * this.gustFrequency) -
        Math.cos(endTime * this.gustFrequency)) /
      (this.gustFrequency * duration);
    return this.clampSpeed(this.baseSpeed + this.gustAmplitude * averageGust);
  }

  updateWindForce() {
    const magnitude = this.forceCoefficient * this.windSpeed * this.windSpeed;
    this.windForce.magnitude = magnitude;
    this.windForce.x = Math.cos(this.direction) * magnitude;
    this.windForce.y = Math.sin(this.direction) * magnitude;
  }

  updateParticles(deltaTime) {
    const speed =
      this.particleSpeed *
      (0.25 + 0.75 * (this.windSpeed / this.maxSpeed));
    const velocityX = (Math.cos(this.direction) * speed) / 1600;
    const velocityY = (Math.sin(this.direction) * speed) / 900;

    for (const particle of this.particles) {
      particle.x = this.wrapUnit(particle.x + velocityX * deltaTime);
      particle.y = this.wrapUnit(particle.y + velocityY * deltaTime);
    }
  }

  render(context, width, height, particlesEnabled = true) {
    if (particlesEnabled) {
      this.renderParticles(context, width, height);
    }

    this.renderDirectionIndicator(context, width, height);
  }

  renderParticles(context, width, height) {
    const directionX = Math.cos(this.direction);
    const directionY = Math.sin(this.direction);
    const speedAlpha = 0.35 + 0.65 * (this.windSpeed / this.maxSpeed);

    context.save();
    context.lineCap = "round";
    context.strokeStyle = "#ffd1b2";
    context.shadowColor = "rgba(255, 151, 103, 0.7)";
    context.shadowBlur = 4;

    for (const particle of this.particles) {
      context.globalAlpha = particle.opacity * speedAlpha;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(particle.x * width, particle.y * height);
      context.lineTo(
        particle.x * width - directionX * particle.length,
        particle.y * height - directionY * particle.length,
      );
      context.stroke();
    }

    context.restore();
  }

  renderDirectionIndicator(context, width) {
    const centerX = width - 88;
    const centerY = 171;
    const radius = 19;
    const directionIndex =
      Math.round(this.direction / (WIND_TAU / WIND_DIRECTION_LABELS.length)) %
      WIND_DIRECTION_LABELS.length;

    context.save();
    context.textAlign = "right";
    context.textBaseline = "middle";
    context.fillStyle = "rgba(231, 218, 204, 0.68)";
    context.font = '500 10px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "1.5px";
    context.fillText("WIND", width - 54, 117);
    context.letterSpacing = "0.5px";
    context.fillText(`${this.windSpeed.toFixed(1)} m/s`, width - 54, 137);

    context.strokeStyle = "rgba(231, 218, 204, 0.24)";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, WIND_TAU);
    context.stroke();

    context.translate(centerX, centerY);
    context.rotate(this.direction);
    context.strokeStyle = "#f0783f";
    context.shadowColor = "rgba(240, 120, 63, 0.75)";
    context.shadowBlur = 8;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-8, 0);
    context.lineTo(11, 0);
    context.moveTo(5, -6);
    context.lineTo(12, 0);
    context.lineTo(5, 6);
    context.stroke();

    context.restore();

    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "rgba(231, 218, 204, 0.72)";
    context.font = '500 9px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "1px";
    context.fillText(WIND_DIRECTION_LABELS[directionIndex], centerX, centerY + 31);
    context.restore();
  }

  clampSpeed(speed) {
    return Math.max(0, Math.min(this.maxSpeed, speed));
  }

  normalizeAngle(angle) {
    return ((angle % WIND_TAU) + WIND_TAU) % WIND_TAU;
  }

  wrapUnit(value) {
    return ((value % 1) + 1) % 1;
  }
}

window.WindSystem = WindSystem;
