import { DEFAULT_PROFILE, LEVELS, MILESTONES } from "@/lib/constants";
import { lastNDays, todayKey } from "@/lib/date";
import type { DailyLog, DailyScore, Profile } from "@/lib/types";

export function scoreLog(log?: DailyLog, profile: Profile = DEFAULT_PROFILE): DailyScore {
  const possibleScore = floorPossibleScore(profile);

  if (!log) {
    return {
      score: 0,
      possibleScore,
      weighedIn: false,
      commandDay: false,
      perfectDay: false,
      salvageDay: false
    };
  }

  const weighedIn = typeof log.weight === "number" && Number.isFinite(log.weight);
  const score =
    Number(profile.floorWeighEnabled && weighedIn) +
    Number(profile.floorProteinEnabled && log.hitProtein) +
    Number(profile.floorCaloriesEnabled && log.hitCalories) +
    Number(profile.floorStepsEnabled && log.hitSteps);
  const commandTarget = Math.min(profile.commandDayTarget, possibleScore);

  return {
    score,
    possibleScore,
    weighedIn,
    commandDay: score >= commandTarget,
    perfectDay: score === possibleScore,
    salvageDay: log.salvagedDay
  };
}

export function floorPossibleScore(profile: Profile = DEFAULT_PROFILE) {
  return Math.max(1, [
    profile.floorWeighEnabled,
    profile.floorProteinEnabled,
    profile.floorCaloriesEnabled,
    profile.floorStepsEnabled
  ].filter(Boolean).length);
}

export function getTodayLog(logs: DailyLog[]) {
  return logs.find((log) => log.logDate === todayKey());
}

export function upsertLog(logs: DailyLog[], nextLog: DailyLog) {
  const withoutCurrent = logs.filter((log) => log.logDate !== nextLog.logDate);
  return [...withoutCurrent, nextLog].sort((a, b) => a.logDate.localeCompare(b.logDate));
}

export function totalPoints(logs: DailyLog[], profile: Profile = DEFAULT_PROFILE) {
  return logs.reduce((sum, log) => sum + scoreLog(log, profile).score, 0);
}

export function currentLevel(points: number) {
  return LEVELS.find((level) => points >= level.min && points <= level.max) ?? LEVELS[0];
}

export function rollingWeek(logs: DailyLog[], profile: Profile = DEFAULT_PROFILE) {
  const days = lastNDays(7);
  const maxPoints = floorPossibleScore(profile) * 7;
  const target = Math.min(profile.weeklyPointTarget, maxPoints);
  const points = days.reduce((sum, day) => {
    const log = logs.find((entry) => entry.logDate === day);
    return sum + scoreLog(log, profile).score;
  }, 0);

  const grade =
    points >= Math.max(target, maxPoints - 2)
      ? "Dominant"
      : points >= target
        ? "Winning"
        : points >= Math.ceil(target * 0.82)
          ? "Stable"
          : points >= Math.ceil(target * 0.64)
            ? "Slipping"
            : "Reset Required";

  return { days, points, grade, maxPoints, target };
}

export function streak(logs: DailyLog[], predicate: (log: DailyLog) => boolean) {
  const byDate = new Map(logs.map((log) => [log.logDate, log]));
  let count = 0;

  for (const day of [...lastNDays(365)].reverse()) {
    const log = byDate.get(day);
    if (!log || !predicate(log)) {
      break;
    }
    count += 1;
  }

  return count;
}

export function longestStreak(logs: DailyLog[], predicate: (log: DailyLog) => boolean) {
  let best = 0;
  let current = 0;

  for (const log of [...logs].sort((a, b) => a.logDate.localeCompare(b.logDate))) {
    if (predicate(log)) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
  }

  return best;
}

export function noSpiral(log: DailyLog, profile: Profile = DEFAULT_PROFILE) {
  const score = scoreLog(log, profile).score;
  return score >= Math.max(1, profile.commandDayTarget - 1) || log.salvagedDay || log.loggedDespiteShame === true;
}

export function weightStats(logs: DailyLog[], profile: Profile) {
  const weightLogs = logs
    .filter((log) => typeof log.weight === "number")
    .sort((a, b) => a.logDate.localeCompare(b.logDate));
  const latest = weightLogs.at(-1)?.weight;
  const lastSeven = weightLogs.slice(-7);
  const sevenDayAverage =
    lastSeven.length > 0
      ? lastSeven.reduce((sum, log) => sum + Number(log.weight), 0) / lastSeven.length
      : undefined;
  const totalLost = typeof latest === "number" ? profile.startWeight - latest : 0;

  const nextMilestone = MILESTONES.find((milestone) => {
    if (profile.startWeight >= profile.goalWeight) {
      return typeof latest === "number" ? latest > milestone.weight : milestone.weight < profile.startWeight;
    }
    return typeof latest === "number" ? latest < milestone.weight : milestone.weight > profile.startWeight;
  });

  return { latest, sevenDayAverage, totalLost, nextMilestone, weightLogs };
}
