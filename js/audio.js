// Generates original game audio with Web Audio and degrades safely when unavailable.

const AUDIO_DEFAULT_SETTINGS = Object.freeze({
  masterVolume: 0.75,
  musicVolume: 0.35,
  effectsVolume: 0.65,
  muted: false,
});

const AUDIO_MUSIC_CHORDS = [
  [110, 164.81, 220],
  [82.41, 123.47, 164.81],
  [98, 146.83, 196],
  [73.42, 110, 146.83],
];

class GameAudio {
  constructor({ onStatus = () => {} } = {}) {
    if (typeof onStatus !== "function") {
      throw new TypeError("Audio status callback must be a function.");
    }

    this.onStatus = onStatus;
    this.settings = { ...AUDIO_DEFAULT_SETTINGS };
    this.context = null;
    this.masterGain = null;
    this.musicGain = null;
    this.effectsGain = null;
    this.windGain = null;
    this.rotorGain = null;
    this.rotorOscillator = null;
    this.windFilter = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.elapsedSeconds = 0;
    this.nextFootstepAt = 0.18;
    this.lastLoopUpdateAt = 0;
    this.status = "";
    this.unlocked = false;
    this.supported = Boolean(window.AudioContext || window.webkitAudioContext);

    if (!this.supported) {
      this.status = "Web Audio is unavailable in this browser; the game remains playable.";
    }
  }

  async unlock() {
    if (!this.supported) {
      this.publishStatus(this.status);
      return false;
    }

    if (!this.context) {
      const AudioContextConstructor =
        window.AudioContext || window.webkitAudioContext;
      try {
        this.context = new AudioContextConstructor();
        this.createAudioGraph();
      } catch {
        this.supported = false;
        this.status = "Audio could not initialize; gameplay remains available.";
        this.publishStatus(this.status);
        return false;
      }
    }

    if (this.context.state !== "running") {
      try {
        await this.context.resume();
      } catch {
        this.status =
          "Audio is blocked by browser playback settings. Interact with the game to retry.";
        this.publishStatus(this.status);
        return false;
      }
    }

    if (this.context.state !== "running") {
      this.status =
        "Audio is waiting for browser permission. Interact with the game to retry.";
      this.publishStatus(this.status);
      return false;
    }

    this.unlocked = true;
    this.startMusic();
    this.applySettings();
    this.status = "";
    this.publishStatus(this.status);
    return true;
  }

  createAudioGraph() {
    const context = this.context;
    this.masterGain = context.createGain();
    this.musicGain = context.createGain();
    this.effectsGain = context.createGain();
    this.masterGain.connect(context.destination);
    this.musicGain.connect(this.masterGain);
    this.effectsGain.connect(this.masterGain);
    this.masterGain.gain.value = 0;
    this.musicGain.gain.value = 0;
    this.effectsGain.gain.value = 0;
    this.createWindLoop();
    this.createRotorLoop();
  }

  createWindLoop() {
    const context = this.context;
    const frameCount = Math.ceil(context.sampleRate * 2);
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < frameCount; index += 1) {
      channel[index] = Math.random() * 2 - 1;
    }

    const source = context.createBufferSource();
    this.windFilter = context.createBiquadFilter();
    this.windGain = context.createGain();
    const modulation = context.createOscillator();
    const modulationDepth = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    this.windFilter.type = "lowpass";
    this.windFilter.frequency.value = 430;
    this.windFilter.Q.value = 0.65;
    this.windGain.gain.value = 0;
    modulation.frequency.value = 0.09;
    modulationDepth.gain.value = 150;
    source.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.effectsGain);
    modulation.connect(modulationDepth);
    modulationDepth.connect(this.windFilter.frequency);
    source.start();
    modulation.start();
  }

  createRotorLoop() {
    const context = this.context;
    this.rotorOscillator = context.createOscillator();
    this.rotorGain = context.createGain();
    this.rotorOscillator.type = "triangle";
    this.rotorOscillator.frequency.value = 42;
    this.rotorGain.gain.value = 0;
    this.rotorOscillator.connect(this.rotorGain);
    this.rotorGain.connect(this.effectsGain);
    this.rotorOscillator.start();
  }

  startMusic() {
    if (this.musicTimer !== null) {
      return;
    }

    this.playMusicChord();
    this.musicTimer = window.setInterval(() => {
      if (this.context && this.context.state === "running") {
        this.playMusicChord();
      }
    }, 2400);
  }

  playMusicChord() {
    const chord = AUDIO_MUSIC_CHORDS[this.musicStep];
    this.musicStep = (this.musicStep + 1) % AUDIO_MUSIC_CHORDS.length;
    const startAt = this.context.currentTime;
    for (let index = 0; index < chord.length; index += 1) {
      this.playTone(
        chord[index],
        "sine",
        2.15,
        this.musicGain,
        0.07 / (index + 1),
        startAt + index * 0.12,
      );
    }
  }

  setSettings(settings) {
    if (!settings || typeof settings !== "object") {
      throw new TypeError("Audio settings must be an object.");
    }

    const nextSettings = { ...this.settings, ...settings };
    for (const property of [
      "masterVolume",
      "musicVolume",
      "effectsVolume",
    ]) {
      if (
        !Number.isFinite(nextSettings[property]) ||
        nextSettings[property] < 0 ||
        nextSettings[property] > 1
      ) {
        throw new RangeError(`Audio ${property} must be between zero and one.`);
      }
    }
    if (typeof nextSettings.muted !== "boolean") {
      throw new TypeError("Audio muted setting must be a boolean.");
    }

    this.settings = nextSettings;
    this.applySettings();
  }

  getSettings() {
    return { ...this.settings };
  }

  applySettings() {
    if (!this.context || !this.masterGain) {
      return;
    }

    const now = this.context.currentTime;
    this.masterGain.gain.setTargetAtTime(
      this.settings.muted ? 0 : this.settings.masterVolume,
      now,
      0.035,
    );
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume, now, 0.035);
    this.effectsGain.gain.setTargetAtTime(
      this.settings.effectsVolume,
      now,
      0.035,
    );
  }

  play(name) {
    if (!this.unlocked || !this.context || this.settings.muted) {
      return false;
    }

    const now = this.context.currentTime;
    switch (name) {
      case "interaction":
        this.playSweep(740, 410, 0.085, "square", 0.045, this.effectsGain, now);
        break;
      case "jump":
        this.playSweep(190, 390, 0.2, "sine", 0.075, this.effectsGain, now);
        break;
      case "footstep":
        this.playTone(78, "triangle", 0.09, this.effectsGain, 0.055, now);
        break;
      case "puzzle-activation":
        this.playTone(392, "sine", 0.38, this.effectsGain, 0.055, now);
        this.playTone(587.33, "sine", 0.48, this.effectsGain, 0.045, now + 0.12);
        break;
      case "victory":
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          this.playTone(
            frequency,
            "sine",
            0.72,
            this.effectsGain,
            0.06,
            now + index * 0.16,
          );
        });
        break;
      case "game-over":
        [392, 311.13, 233.08].forEach((frequency, index) => {
          this.playTone(
            frequency,
            "triangle",
            0.8,
            this.effectsGain,
            0.07,
            now + index * 0.24,
          );
        });
        break;
      default:
        throw new RangeError(`Unknown game audio cue "${name}".`);
    }

    return true;
  }

  playSweep(startFrequency, endFrequency, duration, type, volume, bus, startAt) {
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, startAt);
    oscillator.frequency.exponentialRampToValueAtTime(
      endFrequency,
      startAt + duration,
    );
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(bus);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.015);
  }

  playTone(frequency, type, duration, bus, volume, startAt) {
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(bus);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
  }

  update(deltaTime, { state, movementAxis, onGround, windSpeed, rotorSpeed }) {
    if (
      !Number.isFinite(deltaTime) ||
      deltaTime < 0 ||
      !["menu", "playing", "paused", "completed", "game-over"].includes(state) ||
      !Number.isFinite(movementAxis) ||
      typeof onGround !== "boolean" ||
      !Number.isFinite(windSpeed) ||
      !Number.isFinite(rotorSpeed)
    ) {
      throw new TypeError("Audio update values are invalid.");
    }

    this.elapsedSeconds += deltaTime;
    if (!this.unlocked || !this.context || this.context.state !== "running") {
      return;
    }

    const activeWorld = state === "playing" || state === "paused";
    if (this.elapsedSeconds - this.lastLoopUpdateAt >= 0.12) {
      this.lastLoopUpdateAt = this.elapsedSeconds;
      const now = this.context.currentTime;
      const worldLevel = state === "playing" ? 1 : state === "paused" ? 0.28 : 0;
      const windLevel =
        worldLevel * (0.006 + Math.min(Math.max(windSpeed / 12, 0), 1) * 0.022);
      this.windGain.gain.setTargetAtTime(windLevel, now, 0.16);
      const rotorLevel =
        state === "playing"
          ? Math.min(Math.abs(rotorSpeed) / 3.2, 1) * 0.025
          : 0;
      this.rotorOscillator.frequency.setTargetAtTime(
        38 + Math.min(Math.abs(rotorSpeed), 3.2) * 42,
        now,
        0.09,
      );
      this.rotorGain.gain.setTargetAtTime(rotorLevel, now, 0.1);
    }

    if (
      activeWorld &&
      state === "playing" &&
      movementAxis !== 0 &&
      onGround &&
      this.elapsedSeconds >= this.nextFootstepAt
    ) {
      this.play("footstep");
      this.nextFootstepAt = this.elapsedSeconds + 0.38;
    }
    if (movementAxis === 0 || !onGround || state !== "playing") {
      this.nextFootstepAt = this.elapsedSeconds + 0.18;
    }
  }

  getStatus() {
    return this.status;
  }

  publishStatus(message) {
    this.onStatus(message);
  }
}

window.GameAudio = GameAudio;
