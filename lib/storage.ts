import { DEFAULT_PROFILE } from "@/lib/constants";
import { enrichProfileMemory } from "@/lib/memory";
import type { AppState, HomeLayoutPreset, HomeModule } from "@/lib/types";

const STORAGE_KEY = "the-floor-state-v1";
const BACKUP_KEY = "the-floor-state-backup-v1";

export const DEFAULT_STATE: AppState = {
  profile: DEFAULT_PROFILE,
  logs: [],
  urges: [],
  commandInputs: []
};

export function loadState(): AppState {
  if (typeof window === "undefined") {
    return DEFAULT_STATE;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return DEFAULT_STATE;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return normalizeState(parsed);
  } catch {
    const backup = window.localStorage.getItem(BACKUP_KEY);
    if (backup) {
      try {
        return normalizeState(JSON.parse(backup) as Partial<AppState>);
      } catch {
        return DEFAULT_STATE;
      }
    }
    return DEFAULT_STATE;
  }
}

export function saveState(state: AppState) {
  if (typeof window === "undefined") {
    return;
  }

  const normalized = normalizeState(state);
  window.localStorage.setItem(BACKUP_KEY, window.localStorage.getItem(STORAGE_KEY) ?? JSON.stringify(DEFAULT_STATE));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
}

export function normalizeState(state: Partial<AppState>): AppState {
  const logs = Array.isArray(state.logs) ? state.logs.filter((log) => typeof log.logDate === "string") : [];
  const urges = Array.isArray(state.urges) ? state.urges.filter((urge) => typeof urge.id === "string") : [];
  const commandInputs = Array.isArray(state.commandInputs)
    ? state.commandInputs.filter((input) => typeof input.id === "string" && typeof input.content === "string")
    : [];

  return {
    profile: enrichProfileMemory(normalizeProfile(state.profile), logs, urges, commandInputs),
    logs,
    urges,
    commandInputs
  };
}

function normalizeProfile(profile: Partial<AppState["profile"]> | undefined) {
  const merged = { ...DEFAULT_PROFILE, ...profile };
  return {
    ...merged,
    goalStack: arrayOrDefault(merged.goalStack, DEFAULT_PROFILE.goalStack),
    strengths: arrayOrDefault(merged.strengths, DEFAULT_PROFILE.strengths),
    personalRules: arrayOrDefault(merged.personalRules, DEFAULT_PROFILE.personalRules),
    knownEnemies: arrayOrDefault(merged.knownEnemies, DEFAULT_PROFILE.knownEnemies),
    safeReplacements: arrayOrDefault(merged.safeReplacements, DEFAULT_PROFILE.safeReplacements),
    personalMantras: arrayOrDefault(merged.personalMantras, DEFAULT_PROFILE.personalMantras),
    ifThenPlans: arrayOrDefault(merged.ifThenPlans, DEFAULT_PROFILE.ifThenPlans),
    failureWindows: arrayOrDefault(merged.failureWindows, DEFAULT_PROFILE.failureWindows),
    commonTriggers: arrayOrDefault(merged.commonTriggers, DEFAULT_PROFILE.commonTriggers),
    bestRescues: arrayOrDefault(merged.bestRescues, DEFAULT_PROFILE.bestRescues),
    voicePhrases: arrayOrDefault(merged.voicePhrases, DEFAULT_PROFILE.voicePhrases),
    homeModules: arrayOrDefault(merged.homeModules, DEFAULT_PROFILE.homeModules) as HomeModule[],
    homeLayoutPreset: homeLayoutPreset(merged.homeLayoutPreset)
  };
}

function arrayOrDefault(value: unknown, fallback: string[]) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : fallback;
}

function homeLayoutPreset(value: unknown): HomeLayoutPreset {
  return value === "lean" || value === "command" || value === "salvage" || value === "custom"
    ? value
    : DEFAULT_PROFILE.homeLayoutPreset;
}
