// Renders the industrial tower and animated gauges from live telemetry.

const TOWER_GAUGE_TAU = Math.PI * 2;
const TOWER_GAUGE_START = (Math.PI * 3) / 4;
const TOWER_GAUGE_SWEEP = (Math.PI * 3) / 2;
const TOWER_CARDINALS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

class IndustrialTower {
  constructor(options = {}) {
    const config = {
      sceneWidth: 1600,
      sceneHeight: 900,
      centerRatio: 0.83125,
      halfWidthRatio: 0.0675,
      topRatio: 0.49,
      baseRatio: 0.965,
      gaugeResponse: 7,
      airDensity: 1.225,
      maximumPressure: 100,
      ...options,
    };

    for (const property of [
      "sceneWidth",
      "sceneHeight",
      "centerRatio",
      "halfWidthRatio",
      "topRatio",
      "baseRatio",
      "gaugeResponse",
      "airDensity",
      "maximumPressure",
    ]) {
      if (!Number.isFinite(config[property])) {
        throw new TypeError(`Tower "${property}" must be a finite number.`);
      }
    }

    if (
      config.sceneWidth <= 0 ||
      config.sceneHeight <= 0 ||
      config.halfWidthRatio <= 0 ||
      config.gaugeResponse < 0 ||
      config.airDensity <= 0 ||
      config.maximumPressure <= 0 ||
      config.topRatio < 0 ||
      config.baseRatio > 1 ||
      config.topRatio >= config.baseRatio
    ) {
      throw new RangeError("Tower dimensions and gauge settings are invalid.");
    }

    this.sceneWidth = config.sceneWidth;
    this.sceneHeight = config.sceneHeight;
    this.centerX = this.sceneWidth * config.centerRatio;
    this.halfWidth = this.sceneWidth * config.halfWidthRatio;
    this.top = this.sceneHeight * config.topRatio;
    this.base = this.sceneHeight * config.baseRatio;
    this.gaugeResponse = config.gaugeResponse;
    this.airDensity = config.airDensity;
    this.maximumPressure = config.maximumPressure;
    this.needles = {
      windSpeed: TOWER_GAUGE_START,
      direction: 0,
      rotorSpeed: TOWER_GAUGE_START,
      pressure: TOWER_GAUGE_START,
    };
    this.readouts = {
      windSpeed: "0.0 m/s",
      direction: "E",
      rotorSpeed: "0 RPM",
      pressure: "0 Pa",
      ratios: {
        windSpeed: 0,
        rotorSpeed: 0,
        pressure: 0,
      },
    };
  }

  update(deltaTime, windSystem, anemometer) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Tower delta time must be a non-negative number.");
    }

    if (
      !windSystem ||
      !Number.isFinite(windSystem.windSpeed) ||
      !Number.isFinite(windSystem.direction) ||
      !Number.isFinite(windSystem.maxSpeed) ||
      windSystem.maxSpeed <= 0 ||
      !anemometer ||
      !Number.isFinite(anemometer.rotationSpeed) ||
      !Number.isFinite(anemometer.maxRotationSpeed) ||
      anemometer.maxRotationSpeed <= 0
    ) {
      throw new TypeError("Tower gauges require valid wind and rotor telemetry.");
    }

    const windRatio = this.clampRatio(windSystem.windSpeed / windSystem.maxSpeed);
    const rotorRatio = this.clampRatio(
      Math.abs(anemometer.rotationSpeed) / anemometer.maxRotationSpeed,
    );
    const pressure =
      0.5 * this.airDensity * windSystem.windSpeed * windSystem.windSpeed;
    const pressureRatio = this.clampRatio(pressure / this.maximumPressure);
    const blend = 1 - Math.exp(-this.gaugeResponse * deltaTime);
    const targets = {
      windSpeed: TOWER_GAUGE_START + TOWER_GAUGE_SWEEP * windRatio,
      rotorSpeed: TOWER_GAUGE_START + TOWER_GAUGE_SWEEP * rotorRatio,
      pressure: TOWER_GAUGE_START + TOWER_GAUGE_SWEEP * pressureRatio,
    };

    this.needles.windSpeed +=
      (targets.windSpeed - this.needles.windSpeed) * blend;
    this.needles.rotorSpeed +=
      (targets.rotorSpeed - this.needles.rotorSpeed) * blend;
    this.needles.pressure +=
      (targets.pressure - this.needles.pressure) * blend;

    const directionDifference = Math.atan2(
      Math.sin(windSystem.direction - this.needles.direction),
      Math.cos(windSystem.direction - this.needles.direction),
    );
    this.needles.direction += directionDifference * blend;

    const rpm =
      (Math.abs(anemometer.rotationSpeed) * 60) / TOWER_GAUGE_TAU;
    const rotorDirection = rpm < 1
      ? ""
      : anemometer.rotationSpeed < 0
        ? "CCW"
        : "CW";
    const directionIndex =
      Math.round(
        ((windSystem.direction + Math.PI / 2 + TOWER_GAUGE_TAU) %
          TOWER_GAUGE_TAU) /
          (TOWER_GAUGE_TAU / TOWER_CARDINALS.length),
      ) % TOWER_CARDINALS.length;

    this.readouts.windSpeed = `${windSystem.windSpeed.toFixed(1)} m/s`;
    this.readouts.direction = TOWER_CARDINALS[directionIndex];
    this.readouts.rotorSpeed = `${rpm.toFixed(0)} RPM ${rotorDirection}`.trim();
    this.readouts.pressure = `${pressure.toFixed(0)} Pa`;
    this.readouts.ratios.windSpeed = windRatio;
    this.readouts.ratios.rotorSpeed = rotorRatio;
    this.readouts.ratios.pressure = pressureRatio;
  }

  renderStructure(context) {
    const left = this.centerX - this.halfWidth;
    const right = this.centerX + this.halfWidth;
    const towerHeight = this.base - this.top;
    const beamWidth = Math.max(12, this.sceneWidth * 0.009);
    const platformLevels = [
      this.top + towerHeight * 0.2,
      this.top + towerHeight * 0.61,
      this.base - towerHeight * 0.09,
    ];

    context.save();
    context.lineCap = "square";
    context.lineJoin = "bevel";

    const support = context.createLinearGradient(left - beamWidth, 0, left + beamWidth, 0);
    support.addColorStop(0, "#090a0d");
    support.addColorStop(0.35, "#4a4e57");
    support.addColorStop(0.52, "#23262e");
    support.addColorStop(1, "#08090b");

    for (const x of [left, right]) {
      context.fillStyle = support;
      context.fillRect(x - beamWidth / 2, this.top, beamWidth, towerHeight);
      context.strokeStyle = "rgba(201, 207, 216, 0.4)";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(x - beamWidth * 0.18, this.top + 6);
      context.lineTo(x - beamWidth * 0.18, this.base - 5);
      context.stroke();
    }

    context.strokeStyle = "rgba(21, 23, 28, 0.96)";
    context.lineWidth = beamWidth * 0.46;
    for (let index = 0; index < platformLevels.length - 1; index += 1) {
      const upperY = platformLevels[index];
      const lowerY = platformLevels[index + 1];
      context.beginPath();
      context.moveTo(left, upperY);
      context.lineTo(right, lowerY);
      context.moveTo(right, upperY);
      context.lineTo(left, lowerY);
      context.stroke();

      context.strokeStyle = "rgba(185, 192, 202, 0.34)";
      context.lineWidth = 1.25;
      context.beginPath();
      context.moveTo(left, upperY);
      context.lineTo(right, lowerY);
      context.stroke();
      context.strokeStyle = "rgba(21, 23, 28, 0.96)";
      context.lineWidth = beamWidth * 0.46;
    }

    for (const y of platformLevels) {
      this.renderPlatform(context, left, right, y, beamWidth);
    }

    const footGradient = context.createLinearGradient(
      this.centerX - this.halfWidth - 24,
      0,
      this.centerX + this.halfWidth + 24,
      0,
    );
    footGradient.addColorStop(0, "#090a0d");
    footGradient.addColorStop(0.5, "#4b4f58");
    footGradient.addColorStop(1, "#090a0d");
    context.fillStyle = footGradient;
    context.fillRect(left - 20, this.base, right - left + 40, 13);
    context.strokeStyle = "rgba(240, 120, 63, 0.55)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(left - 16, this.base + 2);
    context.lineTo(right + 16, this.base + 2);
    context.stroke();

    this.renderGaugeHousing(context);
    context.restore();
  }

  renderPlatform(context, left, right, y, beamWidth) {
    const depth = 11;
    const surface = context.createLinearGradient(0, y - 5, 0, y + depth);
    surface.addColorStop(0, "#59606b");
    surface.addColorStop(0.24, "#292d35");
    surface.addColorStop(1, "#0b0c10");

    context.fillStyle = surface;
    context.beginPath();
    context.moveTo(left - 12, y - 4);
    context.lineTo(right + 12, y - 4);
    context.lineTo(right + 23, y + depth);
    context.lineTo(left - 23, y + depth);
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(220, 226, 234, 0.55)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(left - 12, y - 4);
    context.lineTo(right + 12, y - 4);
    context.stroke();

    for (const x of [left - 7, right + 7]) {
      context.fillStyle = "#a9afb9";
      context.beginPath();
      context.arc(x, y + 3, 2.2, 0, TOWER_GAUGE_TAU);
      context.fill();
    }

    context.fillStyle = "rgba(8, 9, 12, 0.8)";
    context.fillRect(left + 8, y + depth, right - left - 16, beamWidth * 0.38);
  }

  renderGaugeHousing(context) {
    const panelX = this.sceneWidth * 0.8925;
    const panelY = this.sceneHeight * 0.475;
    const panelWidth = this.sceneWidth * 0.096;
    const panelHeight = this.sceneHeight * 0.245;

    context.save();
    context.shadowColor = "rgba(0, 0, 0, 0.85)";
    context.shadowBlur = 18;
    context.fillStyle = "rgba(8, 10, 14, 0.94)";
    context.fillRect(panelX, panelY, panelWidth, panelHeight);
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(192, 199, 209, 0.62)";
    context.lineWidth = 2;
    context.strokeRect(panelX + 1, panelY + 1, panelWidth - 2, panelHeight - 2);
    context.strokeStyle = "rgba(240, 120, 63, 0.7)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(panelX + 7, panelY + 8);
    context.lineTo(panelX + panelWidth - 7, panelY + 8);
    context.stroke();

    context.fillStyle = "#f0783f";
    context.shadowColor = "rgba(240, 120, 63, 0.85)";
    context.shadowBlur = 8;
    for (const x of [panelX + 7, panelX + panelWidth - 7]) {
      for (const y of [panelY + 7, panelY + panelHeight - 7]) {
        context.beginPath();
        context.arc(x, y, 2, 0, TOWER_GAUGE_TAU);
        context.fill();
      }
    }
    context.restore();
  }

  renderGauges(context) {
    const panelX = this.sceneWidth * 0.8925;
    const panelY = this.sceneHeight * 0.475;
    const firstColumnX = panelX + this.sceneWidth * 0.028;
    const secondColumnX = panelX + this.sceneWidth * 0.07;
    const firstRowY = panelY + this.sceneHeight * 0.067;
    const secondRowY = panelY + this.sceneHeight * 0.178;
    const radius = this.sceneWidth * 0.016875;

    this.renderScaleGauge(context, {
      x: firstColumnX,
      y: firstRowY,
      radius,
      label: "WIND SPEED",
      value: this.readouts.windSpeed,
      angle: this.needles.windSpeed,
    });
    this.renderDirectionGauge(context, secondColumnX, firstRowY, radius);
    this.renderScaleGauge(context, {
      x: firstColumnX,
      y: secondRowY,
      radius,
      label: "ROTOR RPM",
      value: this.readouts.rotorSpeed,
      angle: this.needles.rotorSpeed,
    });
    this.renderScaleGauge(context, {
      x: secondColumnX,
      y: secondRowY,
      radius,
      label: "PRESSURE",
      value: this.readouts.pressure,
      angle: this.needles.pressure,
    });
  }

  renderScaleGauge(context, gauge) {
    this.renderGaugeFace(context, gauge.x, gauge.y, gauge.radius, gauge.label);

    const majorTicks = 4;
    for (let index = 0; index <= majorTicks; index += 1) {
      const angle =
        TOWER_GAUGE_START + (TOWER_GAUGE_SWEEP * index) / majorTicks;
      this.renderGaugeTick(
        context,
        gauge.x,
        gauge.y,
        gauge.radius,
        angle,
        true,
      );
    }

    this.renderNeedle(
      context,
      gauge.x,
      gauge.y,
      gauge.radius,
      gauge.angle,
    );
    this.renderGaugeValue(context, gauge.x, gauge.y, gauge.radius, gauge.value);
  }

  renderDirectionGauge(context, x, y, radius) {
    this.renderGaugeFace(context, x, y, radius, "DIRECTION");

    for (let index = 0; index < TOWER_CARDINALS.length; index += 1) {
      const angle = -Math.PI / 2 + (TOWER_GAUGE_TAU * index) / TOWER_CARDINALS.length;
      this.renderGaugeTick(context, x, y, radius, angle, index % 2 === 0);
      if (index % 2 === 0) {
        context.save();
        context.fillStyle = "rgba(221, 225, 232, 0.8)";
        context.font = '600 7px "Segoe UI", Arial, sans-serif';
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(
          TOWER_CARDINALS[index],
          x + Math.cos(angle) * radius * 0.7,
          y + Math.sin(angle) * radius * 0.7,
        );
        context.restore();
      }
    }

    this.renderNeedle(context, x, y, radius, this.needles.direction);
    this.renderGaugeValue(context, x, y, radius, this.readouts.direction);
  }

  renderGaugeFace(context, x, y, radius, label) {
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "rgba(244, 236, 224, 0.9)";
    context.font = '600 8.5px "Segoe UI", Arial, sans-serif';
    context.letterSpacing = "0.45px";
    context.fillText(label, x, y - radius - 10);

    context.shadowColor = "rgba(0, 0, 0, 0.8)";
    context.shadowBlur = 8;
    context.fillStyle = "#080a0e";
    context.beginPath();
    context.arc(x, y, radius + 3, 0, TOWER_GAUGE_TAU);
    context.fill();
    context.shadowBlur = 0;

    const face = context.createRadialGradient(
      x - radius * 0.35,
      y - radius * 0.4,
      1,
      x,
      y,
      radius,
    );
    face.addColorStop(0, "#373c46");
    face.addColorStop(0.72, "#1a1d24");
    face.addColorStop(1, "#090a0e");
    context.fillStyle = face;
    context.beginPath();
    context.arc(x, y, radius, 0, TOWER_GAUGE_TAU);
    context.fill();

    context.strokeStyle = "rgba(205, 213, 224, 0.78)";
    context.lineWidth = 1.2;
    context.stroke();
    context.restore();
  }

  renderGaugeTick(context, x, y, radius, angle, major) {
    const innerRadius = radius * (major ? 0.76 : 0.84);
    context.save();
    context.strokeStyle = major
      ? "rgba(242, 174, 132, 0.92)"
      : "rgba(191, 199, 211, 0.65)";
    context.lineWidth = major ? 1.1 : 0.7;
    context.beginPath();
    context.moveTo(
      x + Math.cos(angle) * innerRadius,
      y + Math.sin(angle) * innerRadius,
    );
    context.lineTo(
      x + Math.cos(angle) * radius * 0.91,
      y + Math.sin(angle) * radius * 0.91,
    );
    context.stroke();
    context.restore();
  }

  renderNeedle(context, x, y, radius, angle) {
    const length = radius * 0.65;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.shadowColor = "#ff7338";
    context.shadowBlur = 7;
    context.strokeStyle = "#ff8a4c";
    context.lineWidth = 1.7;
    context.beginPath();
    context.moveTo(-radius * 0.23, 0);
    context.lineTo(length, 0);
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = "#ffc17a";
    context.beginPath();
    context.arc(0, 0, 2.4, 0, TOWER_GAUGE_TAU);
    context.fill();
    context.restore();
  }

  renderGaugeValue(context, x, y, radius, value) {
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#ffd1b2";
    context.font = '600 8px "Segoe UI", Arial, sans-serif';
    context.shadowColor = "rgba(240, 120, 63, 0.55)";
    context.shadowBlur = 4;
    context.fillText(value, x, y + radius + 10);
    context.restore();
  }

  clampRatio(value) {
    return Math.max(0, Math.min(1, value));
  }
}

window.IndustrialTower = IndustrialTower;
