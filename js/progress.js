// Persists completed level records and best results in browser storage.

const GAME_PROGRESS_STORAGE_KEY = "g1658-obsidian-anemometer-progress-v1";
const GAME_PROGRESS_VERSION = 1;
const STORAGE_ERROR_NAMES = new Set(["QuotaExceededError", "SecurityError"]);

class GameProgress {
  constructor() {
    this.storage = null;
    this.storageError = "";
    this.data = {
      version: GAME_PROGRESS_VERSION,
      completedLevels: [],
      bestStats: {},
    };

    try {
      this.storage = window.localStorage;
    } catch (error) {
      if (!this.handleStorageError(error)) {
        throw error;
      }
    }

    if (!this.storage) {
      this.storageError = "Local progress storage is not available in this browser.";
      return;
    }

    let serialized;
    try {
      serialized = this.storage.getItem(GAME_PROGRESS_STORAGE_KEY);
    } catch (error) {
      if (!this.handleStorageError(error)) {
        throw error;
      }
      return;
    }

    if (serialized === null) {
      return;
    }

    let savedData;
    try {
      savedData = JSON.parse(serialized);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error("Saved game progress is corrupted and cannot be loaded.");
      }
      throw error;
    }
    this.data = this.validateSavedData(savedData);
  }

  validateSavedData(data) {
    if (
      !data ||
      data.version !== GAME_PROGRESS_VERSION ||
      !Array.isArray(data.completedLevels) ||
      data.completedLevels.some((levelId) => typeof levelId !== "string") ||
      !data.bestStats ||
      typeof data.bestStats !== "object" ||
      Array.isArray(data.bestStats)
    ) {
      throw new TypeError("Saved game progress has an unsupported format.");
    }

    const bestStats = {};
    for (const [levelId, stats] of Object.entries(data.bestStats)) {
      if (
        !levelId ||
        !stats ||
        !Number.isFinite(stats.bestTimeSeconds) ||
        stats.bestTimeSeconds < 0 ||
        !Number.isInteger(stats.fewestDeaths) ||
        stats.fewestDeaths < 0
      ) {
        throw new TypeError(`Saved statistics for "${levelId}" are invalid.`);
      }

      bestStats[levelId] = {
        bestTimeSeconds: stats.bestTimeSeconds,
        fewestDeaths: stats.fewestDeaths,
      };
    }

    return {
      version: GAME_PROGRESS_VERSION,
      completedLevels: [...new Set(data.completedLevels)],
      bestStats,
    };
  }

  recordCompletion(levelId, stats) {
    if (typeof levelId !== "string" || levelId.length === 0) {
      throw new TypeError("A completed level needs a valid identifier.");
    }
    if (
      !stats ||
      !Number.isFinite(stats.elapsedSeconds) ||
      stats.elapsedSeconds < 0 ||
      !Number.isInteger(stats.deaths) ||
      stats.deaths < 0
    ) {
      throw new TypeError("Completion statistics are invalid.");
    }

    if (!this.data.completedLevels.includes(levelId)) {
      this.data.completedLevels.push(levelId);
    }

    const previousBest = this.data.bestStats[levelId];
    this.data.bestStats[levelId] = {
      bestTimeSeconds: previousBest
        ? Math.min(previousBest.bestTimeSeconds, stats.elapsedSeconds)
        : stats.elapsedSeconds,
      fewestDeaths: previousBest
        ? Math.min(previousBest.fewestDeaths, stats.deaths)
        : stats.deaths,
    };

    return this.save();
  }

  getSnapshot() {
    const unlockedLevels = ["broken-wind-tower"];
    if (this.isLevelUnlocked("storm-engine")) {
      unlockedLevels.push("storm-engine");
    }

    return {
      completedLevels: [...this.data.completedLevels],
      unlockedLevels,
      storageAvailable: this.storage !== null,
      storageMessage:
        this.storageError || "Local progress storage is available.",
    };
  }

  isLevelUnlocked(levelId) {
    if (levelId === "broken-wind-tower") {
      return true;
    }
    return (
      levelId === "storm-engine" &&
      this.data.completedLevels.includes("broken-wind-tower")
    );
  }

  save() {
    if (!this.storage) {
      return false;
    }

    try {
      this.storage.setItem(
        GAME_PROGRESS_STORAGE_KEY,
        JSON.stringify(this.data),
      );
      this.storageError = "";
      return true;
    } catch (error) {
      if (!this.handleStorageError(error)) {
        throw error;
      }
      return false;
    }
  }

  handleStorageError(error) {
    if (
      !(error instanceof window.DOMException) ||
      !STORAGE_ERROR_NAMES.has(error.name)
    ) {
      return false;
    }

    this.storage = null;
    this.storageError = "Progress could not be saved in this browser.";
    return true;
  }
}

window.GameProgress = GameProgress;
