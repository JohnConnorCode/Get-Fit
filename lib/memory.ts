import { getOperatingModePreset } from "@/lib/constants";
import { scoreLog, rollingWeek, streak } from "@/lib/metrics";
import type { AppState, CommandInput, DailyLog, Profile, UrgeLog } from "@/lib/types";

export type MemorySnapshot = {
  failureWindow: string;
  trigger: string;
  rescue: string;
  voice: string;
  summary: string;
};

export type DominantState = {
  label: string;
  detail: string;
  next: string;
};

export function deriveMemory(state: Pick<AppState, "profile" | "logs" | "urges" | "commandInputs">): MemorySnapshot {
  const mode = getOperatingModePreset(state.profile.operatingMode);
  const preset = mode.profile;
  const failureWindow = topWindow(state.logs, state.urges) ?? state.profile.failureWindows[0] ?? preset.failureWindows?.[0] ?? "Late night";
  const trigger = topTrigger(state.logs, state.urges) ?? state.profile.commonTriggers[0] ?? preset.commonTriggers?.[0] ?? "Stress";
  const rescue = topRescue(state.logs, state.urges) ?? state.profile.bestRescues[0] ?? preset.bestRescues?.[0] ?? state.profile.preferredEmergencyAction;
  const voice =
    topVoice(state.commandInputs) ??
    state.profile.voicePhrases[0] ??
    preset.voicePhrases?.[0] ??
    state.profile.identityStatement;

  return {
    failureWindow,
    trigger,
    rescue,
    voice,
    summary: `${failureWindow} is the danger zone. ${trigger} is the recurring trigger. ${rescue} is the move.`
  };
}

export function enrichProfileMemory(
  profile: Profile,
  logs: DailyLog[],
  urges: UrgeLog[],
  commandInputs: CommandInput[] = []
): Profile {
  const mode = getOperatingModePreset(profile.operatingMode);
  const preset = mode.profile;
  const memory = deriveMemory({ profile, logs, urges, commandInputs });

  return {
    ...profile,
    failureWindows: mergeMemory(profile.failureWindows, [memory.failureWindow, ...(preset.failureWindows ?? [])]),
    commonTriggers: mergeMemory(profile.commonTriggers, [memory.trigger, ...(preset.commonTriggers ?? [])]),
    bestRescues: mergeMemory(profile.bestRescues, [memory.rescue, ...(preset.bestRescues ?? [])]),
    voicePhrases: mergeMemory(profile.voicePhrases, [memory.voice, ...(preset.voicePhrases ?? [])])
  };
}

export function dominantState(state: Pick<AppState, "profile" | "logs" | "urges">, today?: DailyLog): DominantState {
  const mode = getOperatingModePreset(state.profile.operatingMode);
  const score = scoreLog(today, state.profile);
  const week = rollingWeek(state.logs, state.profile);
  const commandStreak = streak(state.logs, (log) => scoreLog(log, state.profile).commandDay);
  const weakYesterday = state.logs
    .slice()
    .sort((a, b) => a.logDate.localeCompare(b.logDate))
    .at(-2);
  const weakPriorDay = weakYesterday ? scoreLog(weakYesterday, state.profile).score <= 1 : false;
  const salvage = score.score <= 1 || state.urges.at(-1)?.urgeType === "messed_up" || today?.salvagedDay;

  if (salvage || week.grade === "Reset Required") {
    return {
      label: "Salvage",
      detail: "The day needs friction, not judgment.",
      next: "Use the emergency path and protect the next point."
    };
  }

  if (weakPriorDay) {
    return {
      label: "Re-Entry",
      detail: "Yesterday was weak. Today should be simple and visible.",
      next: "Get the first point before you do anything else."
    };
  }

  if (mode.value === "recovery" || mode.value === "injury") {
    return {
      label: mode.label,
      detail: mode.protocol,
      next: mode.focus
    };
  }

  if (mode.value === "travel") {
    return {
      label: mode.label,
      detail: mode.protocol,
      next: "Keep the record alive and choose the simplest good option."
    };
  }

  if (commandStreak >= 3 || score.commandDay) {
    return {
      label: "Command",
      detail: "The floor is holding.",
      next: "Protect momentum and avoid casual drift."
    };
  }

  if (week.points < Math.ceil(week.target * 0.64)) {
    return {
      label: "Reset",
      detail: "The week is behind target.",
      next: "Shrink the mission to the next honest point."
    };
  }

  return {
    label: mode.label,
    detail: mode.focus,
    next: mode.protocol
  };
}

function topWindow(logs: DailyLog[], urges: UrgeLog[]) {
  const recentLogs = logs.slice(-21);
  const recentUrges = urges.slice(-20);
  const windowCounts = new Map<string, number>();

  for (const urge of recentUrges) {
    const hour = new Date(urge.createdAt).getHours();
    const bucket = hour >= 21 ? "Late night" : hour >= 17 ? "Evening" : hour >= 12 ? "Afternoon" : "Morning";
    windowCounts.set(bucket, (windowCounts.get(bucket) ?? 0) + 1);
  }

  for (const log of recentLogs) {
    if (scoreLog(log).score <= 1) {
      windowCounts.set("Weak day", (windowCounts.get("Weak day") ?? 0) + 1);
    }
  }

  return topEntry(windowCounts);
}

function topTrigger(logs: DailyLog[], urges: UrgeLog[]) {
  const counts = new Map<string, number>();

  for (const log of logs.slice(-21)) {
    if (log.primaryTrigger && log.primaryTrigger !== "none") {
      counts.set(log.primaryTrigger, (counts.get(log.primaryTrigger) ?? 0) + 1);
    }
  }

  for (const urge of urges.slice(-20)) {
    if (urge.trigger) {
      counts.set(urge.trigger, (counts.get(urge.trigger) ?? 0) + 1);
    }
  }

  return topEntry(counts);
}

function topRescue(logs: DailyLog[], urges: UrgeLog[]) {
  const counts = new Map<string, number>();

  for (const log of logs.slice(-21)) {
    if (log.salvagedDay) {
      counts.set(log.countermeasure ?? "Salvage the day", (counts.get(log.countermeasure ?? "Salvage the day") ?? 0) + 1);
    }
  }

  for (const urge of urges.slice(-20)) {
    if (urge.actionTaken) {
      counts.set(urge.actionTaken, (counts.get(urge.actionTaken) ?? 0) + 1);
    }
  }

  return topEntry(counts);
}

function topVoice(commandInputs: CommandInput[]) {
  const picked = commandInputs
    .slice(-12)
    .map((input) => input.extractedMantra ?? input.extractedRule ?? input.content)
    .find(Boolean);

  return picked?.trim();
}

function topEntry(counts: Map<string, number>) {
  let winner = "";
  let score = 0;
  for (const [value, count] of counts.entries()) {
    if (count > score) {
      winner = value;
      score = count;
    }
  }

  return winner;
}

function mergeMemory(existing: string[], next: string[]) {
  return Array.from(
    new Set(
      [...existing, ...next]
        .map((item) => item.trim())
        .filter(Boolean)
    )
  ).slice(0, 8);
}
