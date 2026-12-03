// Provides reusable wind-driven puzzle state, mechanics, and Canvas rendering.

const PUZZLE_TAU = Math.PI * 2;
const PUZZLE_DEFAULT_CONFIGS = {
  pressureLock: {
    id: "obsidian-pressure-lock",
    title: "Obsidian Pressure Lock",
    objective:
      "Build pressure, align both gears with their orange markers, then close the intake.",
    timeLimit: 100,
    pressure: {
      initial: 0,
      minimum: 34,
      required: 48,
      maximum: 100,
      intakeRate: 16,
      leakRate: 0.28,
      ventRate: 9,
    },
    switches: [
      { id: "intake", label: "Wind intake", initial: false, x: 733, y: 746 },
      { id: "north-clutch", label: "North gear clutch", initial: false, x: 848, y: 746 },
      { id: "south-clutch", label: "South gear clutch", initial: false, x: 963, y: 746 },
      { id: "vent", label: "Pressure vent", initial: false, x: 1078, y: 746 },
    ],
    mechanisms: [
      {
        id: "north-gear",
        label: "NORTH GEAR",
        switchId: "north-clutch",
        x: 780,
        y: 575,
        initialAngle: 0.2,
        targetAngle: 1.35,
        windAxis: 0.15,
        torqueScale: 1.7,
        maxAngularSpeed: 1.1,
        angularAcceleration: 2.2,
        tolerance: 0.22,
        settleSpeed: 0.16,
      },
      {
        id: "south-gear",
        label: "SOUTH GEAR",
        switchId: "south-clutch",
        x: 1040,
        y: 575,
        initialAngle: 5.3,
        targetAngle: 4.55,
        windAxis: -0.75,
        torqueScale: 1.4,
        maxAngularSpeed: 0.9,
        angularAcceleration: 1.8,
        tolerance: 0.22,
        settleSpeed: 0.16,
      },
    ],
  },
  stormEngine: {
    id: "storm-engine-synchronizer",
    title: "Storm Engine Synchronizer",
    objective:
      "Raise the chamber pressure, align all three gears, then close the wind intake.",
    timeLimit: 135,
    pressure: {
      initial: 0,
      minimum: 42,
      required: 68,
      maximum: 100,
      intakeRate: 18,
      leakRate: 0.42,
      ventRate: 13,
    },
    switches: [
      { id: "intake", label: "Storm intake", initial: false, x: 733, y: 746 },
      { id: "north-clutch", label: "North clutch", initial: false, x: 848, y: 746 },
      { id: "south-clutch", label: "South clutch", initial: false, x: 963, y: 746 },
      { id: "turbine-clutch", label: "Turbine clutch", initial: false, x: 1078, y: 746 },
      { id: "vent", label: "Relief vent", initial: false, x: 1193, y: 746 },
    ],
    mechanisms: [
      {
        id: "north-gear",
        label: "NORTH GEAR",
        switchId: "north-clutch",
        x: 760,
        y: 565,
        initialAngle: 0.28,
        targetAngle: 1.9,
        windAxis: 0.12,
        torqueScale: 1.35,
        maxAngularSpeed: 0.92,
        angularAcceleration: 2.4,
        tolerance: 0.18,
        settleSpeed: 0.12,
      },
      {
        id: "south-gear",
        label: "SOUTH GEAR",
        switchId: "south-clutch",
        x: 910,
        y: 565,
        initialAngle: 5.38,
        targetAngle: 4.12,
        windAxis: -0.82,
        torqueScale: 1.2,
        maxAngularSpeed: 0.86,
        angularAcceleration: 2.2,
        tolerance: 0.18,
        settleSpeed: 0.12,
      },
      {
        id: "turbine-core",
        label: "TURBINE CORE",
        switchId: "turbine-clutch",
        x: 1060,
        y: 565,
        initialAngle: 0.92,
        targetAngle: 3.78,
        windAxis: 1.12,
        torqueScale: 1.1,
        maxAngularSpeed: 0.82,
        angularAcceleration: 2,
        tolerance: 0.16,
        settleSpeed: 0.11,
      },
    ],
  },
};

class WindPuzzle {
  constructor(config) {
    if (!config || typeof config !== "object") {
      throw new TypeError("A puzzle configuration is required.");
    }

    if (
      typeof config.id !== "string" ||
      config.id.length === 0 ||
      typeof config.title !== "string" ||
      typeof config.objective !== "string" ||
      !Number.isFinite(config.timeLimit) ||
      config.timeLimit <= 0 ||
      !Array.isArray(config.switches) ||
      config.switches.length === 0 ||
      !Array.isArray(config.mechanisms) ||
      config.mechanisms.length === 0
    ) {
      throw new TypeError("Puzzle identity, objective, timer, switches, and mechanisms are required.");
    }

    this.pressureConfig = this.validatePressureConfig(config.pressure);
    this.switchConfigs = config.switches.map((item, index) =>
      this.validateSwitch(item, index),
    );
    this.mechanismConfigs = config.mechanisms.map((item) =>
      this.validateMechanism(item),
    );

    const switchIds = new Set(this.switchConfigs.map((item) => item.id));
    if (switchIds.size !== this.switchConfigs.length) {
      throw new RangeError("Puzzle switch identifiers must be unique.");
    }

    const mechanismIds = new Set(this.mechanismConfigs.map((item) => item.id));
    if (mechanismIds.size !== this.mechanismConfigs.length) {
      throw new RangeError("Puzzle mechanism identifiers must be unique.");
    }

    for (const mechanism of this.mechanismConfigs) {
      if (!switchIds.has(mechanism.switchId)) {
        throw new RangeError(
          `Puzzle mechanism "${mechanism.id}" refers to an unknown switch.`,
        );
      }
    }

    this.id = config.id;
    this.title = config.title;
    this.objective = config.objective;
    this.timeLimit = config.timeLimit;
    this.reset();
  }

  validatePressureConfig(pressure) {
    if (!pressure || typeof pressure !== "object") {
      throw new TypeError("Puzzle pressure settings are required.");
    }

    for (const property of [
      "initial",
      "minimum",
      "required",
      "maximum",
      "intakeRate",
      "leakRate",
      "ventRate",
    ]) {
      if (!Number.isFinite(pressure[property])) {
        throw new TypeError(`Puzzle pressure "${property}" must be finite.`);
      }
    }

    if (
      pressure.initial < 0 ||
      pressure.minimum < 0 ||
      pressure.required < pressure.minimum ||
      pressure.maximum <= pressure.required ||
      pressure.initial > pressure.maximum ||
      pressure.intakeRate <= 0 ||
      pressure.leakRate < 0 ||
      pressure.ventRate <= 0
    ) {
      throw new RangeError("Puzzle pressure thresholds and rates are invalid.");
    }

    return { ...pressure };
  }

  validateSwitch(item, index) {
    const x = item && item.x !== undefined ? item.x : 733 + index * 115;
    const y = item && item.y !== undefined ? item.y : 746;

    if (
      !item ||
      typeof item.id !== "string" ||
      item.id.length === 0 ||
      typeof item.label !== "string" ||
      item.label.length === 0 ||
      typeof item.initial !== "boolean" ||
      !Number.isFinite(x) ||
      !Number.isFinite(y)
    ) {
      throw new TypeError(
        "Each puzzle switch needs an id, label, initial state, and valid interaction position.",
      );
    }

    return { id: item.id, label: item.label, initial: item.initial, x, y };
  }

  validateMechanism(item) {
    if (
      !item ||
      typeof item.id !== "string" ||
      item.id.length === 0 ||
      typeof item.label !== "string" ||
      typeof item.switchId !== "string"
    ) {
      throw new TypeError("Each puzzle mechanism needs an id, label, and switch.");
    }

    for (const property of [
      "x",
      "y",
      "initialAngle",
      "targetAngle",
      "windAxis",
      "torqueScale",
      "maxAngularSpeed",
      "angularAcceleration",
      "tolerance",
      "settleSpeed",
    ]) {
      if (!Number.isFinite(item[property])) {
        throw new TypeError(
          `Puzzle mechanism "${item.id}" needs a finite ${property}.`,
        );
      }
    }

    if (
      item.torqueScale <= 0 ||
      item.maxAngularSpeed <= 0 ||
      item.angularAcceleration <= 0 ||
      item.tolerance <= 0 ||
      item.tolerance >= Math.PI ||
      item.settleSpeed < 0
    ) {
      throw new RangeError(`Puzzle mechanism "${item.id}" has invalid limits.`);
    }

    return {
      ...item,
      initialAngle: this.normalizeAngle(item.initialAngle),
      targetAngle: this.normalizeAngle(item.targetAngle),
    };
  }

  start() {
    if (this.state === "ready") {
      this.state = "active";
      this.setFeedback("Toggle the wind intake to pressurize the chamber.");
      return true;
    }

    return this.state === "active";
  }

  reset() {
    this.state = "ready";
    this.elapsedSeconds = 0;
    this.pressure = this.pressureConfig.initial;
    this.failureReason = "";
    this.windDirection = 0;
    this.feedbackMessage = "Ready to begin.";
    this.feedbackRemaining = 0;
    this.switches = Object.fromEntries(
      this.switchConfigs.map((item) => [item.id, item.initial]),
    );
    this.mechanisms = this.mechanismConfigs.map((item) => ({
      ...item,
      angle: item.initialAngle,
      angularVelocity: 0,
      aligned: false,
    }));
  }

  toggleSwitch(switchId) {
    const switchConfig = this.switchConfigs.find(
      (item) => item.id === switchId,
    );
    if (!switchConfig) {
      throw new RangeError(`Unknown puzzle switch "${switchId}".`);
    }

    if (this.state !== "active") {
      this.setFeedback("Start or reset the puzzle before operating switches.");
      return false;
    }

    const activating = !this.switches[switchId];
    if (activating) {
      const mechanism = this.mechanisms.find(
        (item) => item.switchId === switchId,
      );
      if (mechanism && this.pressure < this.pressureConfig.minimum) {
        this.setFeedback(
          `Build at least ${this.pressureConfig.minimum} pressure before engaging a gear.`,
        );
        return false;
      }
    }

    this.switches[switchId] = activating;
    this.setFeedback(
      `${switchConfig.label} ${activating ? "engaged" : "disengaged"}.`,
    );
    return true;
  }

  getNearestSwitch(x, y, maxDistance) {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(maxDistance) ||
      maxDistance < 0
    ) {
      throw new RangeError("Switch interaction coordinates and range must be valid.");
    }

    let nearest = null;
    for (const item of this.switchConfigs) {
      const distance = Math.hypot(item.x - x, item.y - y);
      if (distance <= maxDistance && (!nearest || distance < nearest.distance)) {
        nearest = { id: item.id, label: item.label, distance };
      }
    }

    return nearest;
  }

  update(deltaTime, windSystem) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Puzzle delta time must be a non-negative number.");
    }

    if (
      !windSystem ||
      !Number.isFinite(windSystem.windSpeed) ||
      !Number.isFinite(windSystem.direction) ||
      !Number.isFinite(windSystem.maxSpeed) ||
      windSystem.maxSpeed <= 0 ||
      !windSystem.windForce ||
      !Number.isFinite(windSystem.windForce.x) ||
      !Number.isFinite(windSystem.windForce.y)
    ) {
      throw new TypeError("Puzzle requires valid wind telemetry.");
    }

    this.windDirection = windSystem.direction;

    if (this.state !== "active" || deltaTime === 0) {
      return;
    }

    this.elapsedSeconds += deltaTime;
    this.updatePressure(deltaTime, windSystem);
    this.updateMechanisms(deltaTime, windSystem);
    this.updateAlignment();

    if (this.pressure > this.pressureConfig.maximum) {
      this.pressure = this.pressureConfig.maximum;
      this.fail("overpressure", "Pressure exceeded the chamber safety limit.");
      return;
    }

    if (this.elapsedSeconds >= this.timeLimit) {
      this.fail("timeout", "Time expired before the gears were aligned.");
      return;
    }

    const intakeClosed = !this.switches.intake;
    const allAligned = this.mechanisms.every(
      (mechanism) =>
        mechanism.aligned &&
        Math.abs(mechanism.angularVelocity) <= mechanism.settleSpeed,
    );

    if (
      intakeClosed &&
      this.pressure >= this.pressureConfig.required &&
      allAligned
    ) {
      this.state = "success";
      this.setFeedback("Pressure lock secured. Puzzle complete.", Infinity);
      return;
    }

    if (this.feedbackRemaining > 0) {
      this.feedbackRemaining = Math.max(0, this.feedbackRemaining - deltaTime);
      if (this.feedbackRemaining === 0) {
        this.feedbackMessage = "Align the orange markers and close the intake.";
      }
    }
  }

  updatePressure(deltaTime, windSystem) {
    const intakeFlow = this.switches.intake
      ? (windSystem.windSpeed / windSystem.maxSpeed) *
        this.pressureConfig.intakeRate
      : -this.pressureConfig.leakRate;
    const ventFlow = this.switches.vent ? this.pressureConfig.ventRate : 0;
    this.pressure += (intakeFlow - ventFlow) * deltaTime;
    this.pressure = Math.max(0, this.pressure);
  }

  updateMechanisms(deltaTime, windSystem) {
    for (const mechanism of this.mechanisms) {
      const engaged =
        this.switches[mechanism.switchId] &&
        this.pressure >= this.pressureConfig.minimum;
      const projectedForce =
        windSystem.windForce.x * Math.cos(mechanism.windAxis) +
        windSystem.windForce.y * Math.sin(mechanism.windAxis);
      const targetSpeed = engaged
        ? this.clamp(
            projectedForce * mechanism.torqueScale,
            -mechanism.maxAngularSpeed,
            mechanism.maxAngularSpeed,
          )
        : 0;
      const speedChange = this.clamp(
        targetSpeed - mechanism.angularVelocity,
        -mechanism.angularAcceleration * deltaTime,
        mechanism.angularAcceleration * deltaTime,
      );

      mechanism.angularVelocity = this.clamp(
        mechanism.angularVelocity + speedChange,
        -mechanism.maxAngularSpeed,
        mechanism.maxAngularSpeed,
      );
      mechanism.angle = this.normalizeAngle(
        mechanism.angle + mechanism.angularVelocity * deltaTime,
      );
    }
  }

  updateAlignment() {
    for (const mechanism of this.mechanisms) {
      const positioned =
        this.angleDistance(mechanism.angle, mechanism.targetAngle) <=
        mechanism.tolerance;
      const stopped =
        Math.abs(mechanism.angularVelocity) <= mechanism.settleSpeed;
      mechanism.aligned = positioned && stopped;
    }
  }

  fail(reason, message) {
    this.state = "failed";
    this.failureReason = reason;
    this.setFeedback(message, Infinity);
  }

  setFeedback(message, duration = 3) {
    this.feedbackMessage = message;
    this.feedbackRemaining = duration;
  }

  getSnapshot() {
    return {
      id: this.id,
      title: this.title,
      objective: this.objective,
      state: this.state,
      statusLabel:
        this.state === "success"
          ? "SECURED"
          : this.state === "failed"
            ? "FAILED"
            : this.state === "active"
              ? "ACTIVE"
              : "READY",
      failureReason: this.failureReason,
      timeRemaining: Math.max(0, this.timeLimit - this.elapsedSeconds),
      pressure: this.pressure,
      pressureRatio: this.clamp(
        this.pressure / this.pressureConfig.maximum,
        0,
        1,
      ),
      requiredPressure: this.pressureConfig.required,
      feedback: this.feedbackMessage,
      switches: this.switchConfigs.map((item) => ({
        id: item.id,
        label: item.label,
        active: this.switches[item.id],
      })),
      mechanisms: this.mechanisms.map((item) => ({
        id: item.id,
        label: item.label,
        angle: item.angle,
        angularVelocity: item.angularVelocity,
        targetAngle: item.targetAngle,
        aligned: item.aligned,
      })),
    };
  }

  render(context) {
    this.renderConsole(context);
    this.renderPressureMeter(context);
    this.renderWindLines(context);

    for (const mechanism of this.mechanisms) {
      this.renderMechanism(context, mechanism);
    }

    this.renderSwitches(context);
    this.renderFeedback(context);
  }

  renderConsole(context) {
    context.save();
    const panel = context.createLinearGradient(650, 400, 1140, 770);
    panel.addColorStop(0, "rgba(12, 14, 19, 0.93)");
    panel.addColorStop(0.5, "rgba(18, 19, 24, 0.94)");
    panel.addColorStop(1, "rgba(7, 9, 13, 0.95)");
    context.fillStyle = panel;
    context.fillRect(650, 400, 490, 380);
    context.strokeStyle = "rgba(201, 188, 171, 0.38)";
    context.lineWidth = 2;
    context.strokeRect(651, 401, 488, 378);
    context.strokeStyle = "rgba(240, 120, 63, 0.62)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(668, 428);
    context.lineTo(1122, 428);
    context.stroke();

    context.fillStyle = "rgba(240, 120, 63, 0.9)";
    context.font = '600 11px "Segoe UI", Arial, sans-serif';
    context.textAlign = "left";
    context.letterSpacing = "2px";
    context.fillText("WIND-DRIVEN PRESSURE LOCK", 676, 420);
    context.restore();
  }

  renderPressureMeter(context) {
    const x = 895;
    const y = 455;
    const width = 185;
    const height = 13;
    const ratio = this.clamp(
      this.pressure / this.pressureConfig.maximum,
      0,
      1,
    );
    const targetX =
      x + (width * this.pressureConfig.required) / this.pressureConfig.maximum;

    context.save();
    context.fillStyle = "rgba(5, 6, 8, 0.88)";
    context.fillRect(x, y, width, height);
    context.fillStyle = "rgba(239, 103, 53, 0.88)";
    context.shadowColor = "#f0783f";
    context.shadowBlur = 12;
    context.fillRect(x, y, width * ratio, height);
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(220, 226, 234, 0.42)";
    context.lineWidth = 1;
    context.strokeRect(x, y, width, height);
    context.strokeStyle = "#ffd19b";
    context.beginPath();
    context.moveTo(targetX, y - 4);
    context.lineTo(targetX, y + height + 4);
    context.stroke();
    context.fillStyle = "rgba(234, 226, 215, 0.76)";
    context.font = '500 9px "Segoe UI", Arial, sans-serif';
    context.textAlign = "left";
    context.fillText(
      `CHAMBER PRESSURE  ${this.pressure.toFixed(0)} / ${this.pressureConfig.maximum}`,
      x,
      y - 9,
    );
    context.textAlign = "right";
    context.fillText(`TARGET ${this.pressureConfig.required}`, x + width, y + 30);
    context.restore();
  }

  renderWindLines(context) {
    const direction = this.mechanisms.length > 0 ? this.windDirection : 0;
    const startX = 695;
    const startY = 540;
    const directionX = Math.cos(direction);
    const directionY = Math.sin(direction);

    context.save();
    context.strokeStyle = "rgba(255, 164, 112, 0.22)";
    context.lineWidth = 2;
    context.setLineDash([12, 10]);
    context.beginPath();
    for (let index = 0; index < 3; index += 1) {
      const y = startY + index * 20;
      context.moveTo(startX, y);
      context.lineTo(
        startX + directionX * 55,
        y + directionY * 55,
      );
    }
    context.stroke();
    context.restore();
  }

  renderMechanism(context, mechanism) {
    const radius = 68;
    const teeth = 12;

    context.save();
    context.translate(mechanism.x, mechanism.y);

    context.fillStyle = "rgba(7, 8, 11, 0.88)";
    context.beginPath();
    context.arc(0, 0, radius + 13, 0, PUZZLE_TAU);
    context.fill();
    context.strokeStyle = mechanism.aligned
      ? "rgba(255, 170, 91, 0.86)"
      : "rgba(170, 179, 192, 0.4)";
    context.lineWidth = 2;
    context.stroke();

    context.save();
    context.rotate(mechanism.angle);
    const gear = context.createRadialGradient(-18, -22, 5, 0, 0, radius);
    gear.addColorStop(0, "#777d86");
    gear.addColorStop(0.34, "#30343c");
    gear.addColorStop(0.72, "#15171d");
    gear.addColorStop(1, "#555a64");
    context.fillStyle = gear;
    context.beginPath();
    for (let index = 0; index < teeth * 4; index += 1) {
      const angle = (PUZZLE_TAU * index) / (teeth * 4);
      const toothPhase = index % 4;
      const pointRadius = toothPhase === 1 || toothPhase === 2
        ? radius
        : radius - 9;
      const x = Math.cos(angle) * pointRadius;
      const y = Math.sin(angle) * pointRadius;
      if (index === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(204, 211, 221, 0.76)";
    context.lineWidth = 2;
    context.stroke();

    context.strokeStyle = "rgba(237, 133, 82, 0.68)";
    context.lineWidth = 5;
    for (let index = 0; index < 6; index += 1) {
      context.save();
      context.rotate((PUZZLE_TAU * index) / 6);
      context.beginPath();
      context.moveTo(19, 0);
      context.lineTo(radius - 15, 0);
      context.stroke();
      context.restore();
    }

    const hub = context.createRadialGradient(-5, -6, 1, 0, 0, 21);
    hub.addColorStop(0, "#c2a17e");
    hub.addColorStop(0.45, "#555963");
    hub.addColorStop(1, "#15171c");
    context.fillStyle = hub;
    context.beginPath();
    context.arc(0, 0, 21, 0, PUZZLE_TAU);
    context.fill();
    context.strokeStyle = "rgba(255, 188, 122, 0.68)";
    context.lineWidth = 1.5;
    context.stroke();
    context.restore();

    context.save();
    context.rotate(mechanism.targetAngle);
    context.fillStyle = mechanism.aligned ? "#ffc17a" : "#f0783f";
    context.shadowColor = "#ff7338";
    context.shadowBlur = 13;
    context.beginPath();
    context.moveTo(radius + 14, 0);
    context.lineTo(radius + 3, -7);
    context.lineTo(radius + 3, 7);
    context.closePath();
    context.fill();
    context.restore();

    context.fillStyle = "rgba(239, 230, 219, 0.78)";
    context.font = '600 9px "Segoe UI", Arial, sans-serif';
    context.textAlign = "center";
    context.letterSpacing = "1px";
    context.fillText(mechanism.label, 0, radius + 35);
    context.fillStyle = mechanism.aligned ? "#ffc17a" : "#a8a39c";
    context.font = '500 8px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "0.5px";
    context.fillText(
      mechanism.aligned ? "ALIGNMENT LOCKED" : "ALIGN MARK TO AMBER",
      0,
      radius + 49,
    );
    context.restore();
  }

  renderSwitches(context) {
    const startX = 680;
    const startY = 730;
    const switchWidth = 106;
    const gap = 9;

    this.switchConfigs.forEach((switchConfig, index) => {
      const active = this.switches[switchConfig.id];
      const x = startX + index * (switchWidth + gap);

      context.save();
      context.fillStyle = "rgba(7, 8, 11, 0.92)";
      context.fillRect(x, startY, switchWidth, 32);
      context.strokeStyle = active
        ? "rgba(240, 120, 63, 0.82)"
        : "rgba(192, 199, 209, 0.34)";
      context.lineWidth = 1.2;
      context.strokeRect(x + 0.5, startY + 0.5, switchWidth - 1, 31);

      context.fillStyle = active ? "#f0783f" : "#444851";
      context.shadowColor = active ? "#f0783f" : "transparent";
      context.shadowBlur = active ? 9 : 0;
      context.beginPath();
      context.arc(x + 14, startY + 16, 5, 0, PUZZLE_TAU);
      context.fill();

      context.shadowBlur = 0;
      context.fillStyle = "rgba(238, 230, 219, 0.84)";
      context.font = '500 7px "Segoe UI", Arial, sans-serif';
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.letterSpacing = "0.25px";
      context.fillText(
        switchConfig.label.toUpperCase(),
        x + 24,
        startY + 16,
        switchWidth - 28,
      );
      context.restore();
    });
  }

  renderFeedback(context) {
    context.save();
    context.fillStyle =
      this.state === "success"
        ? "#ffc17a"
        : this.state === "failed"
          ? "#fa8c73"
          : "rgba(232, 223, 212, 0.78)";
    context.font = '500 10px "Segoe UI", Arial, sans-serif';
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(this.feedbackMessage, 895, 775, 435);
    context.restore();
  }

  clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  normalizeAngle(angle) {
    return ((angle % PUZZLE_TAU) + PUZZLE_TAU) % PUZZLE_TAU;
  }

  angleDistance(first, second) {
    return Math.abs(
      Math.atan2(Math.sin(first - second), Math.cos(first - second)),
    );
  }
}

window.WIND_PUZZLE_CONFIGS = PUZZLE_DEFAULT_CONFIGS;
window.WindPuzzle = WindPuzzle;
