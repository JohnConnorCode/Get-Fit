import { scoreLog, rollingWeek, streak, noSpiral, weightStats } from "@/lib/metrics";
import { getOperatingModePreset } from "@/lib/constants";
import { commandBriefing, salvageRisk } from "@/lib/intelligence";
import { deriveMemory, dominantState } from "@/lib/memory";
import type { AppState, DailyLog, Tone } from "@/lib/types";

const TONE_PREFIX: Record<Tone, string> = {
  commander: "Hold command.",
  strategist: "The countermeasure is simple.",
  brother: "No shame ritual.",
  future_self: "I exist because you kept going.",
  father: "Your son does not need perfect."
};

export function contextualMessage(state: AppState, today?: DailyLog) {
  const now = new Date();
  const hour = now.getHours();
  const dailyScore = scoreLog(today, state.profile);
  const score = dailyScore.score;
  const week = rollingWeek(state.logs, state.profile);
  const commandStreak = streak(state.logs, (log) => scoreLog(log, state.profile).commandDay);
  const noSpiralStreak = streak(state.logs, (log) => noSpiral(log, state.profile));
  const weight = weightStats(state.logs, state.profile);
  const tone = state.profile.preferredTone;
  const mode = getOperatingModePreset(state.profile.operatingMode);
  const memory = deriveMemory(state);
  const stateRead = dominantState(state, today);
  const prefix = TONE_PREFIX[tone];
  const risk = salvageRisk(state, today);
  const brief = commandBriefing(state, today);
  const yesterday = state.logs.find((log) => {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    const key = `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}-${`${date.getDate()}`.padStart(2, "0")}`;
    return log.logDate === key;
  });

  if (yesterday && scoreLog(yesterday, state.profile).score <= 1) {
    return `RE-ENTRY DAY. ${mode.label} mode. ${memory.summary} No guilt ritual. No motivational speech. Today you return to the floor.`;
  }

  if (risk.active) {
    return `SALVAGE MODE. ${stateRead.next} ${risk.reason} ${risk.action}`;
  }

  if (brief.label === "Pattern Brief") {
    return `${mode.label} mode. ${stateRead.detail} ${brief.threat} ${brief.countermeasure}`;
  }

  if (state.profile.floorWeighEnabled && !today?.weight && hour < 12) {
    return `${mode.label} mode. Start clean. Weigh in before the story starts. ${memory.failureWindow}`;
  }

  if (score <= 1 && hour >= 12 && hour < 18) {
    return `${mode.label} mode. ${stateRead.detail} The day is still recoverable. Do not wait for a better mood. Get one point now.`;
  }

  if (state.profile.floorStepsEnabled && !today?.hitSteps && hour >= 19) {
    return `${mode.label} mode. This is the exact moment the app exists for. Shoes on. Ten minutes counts. ${memory.rescue}`;
  }

  if (commandStreak >= 7) {
    return `${mode.label} mode. Momentum is now an asset. Protect it.`;
  }

  if (week.grade === "Slipping") {
    return `${mode.label} mode. You are not in free fall, but the floor is cracking. Today needs to be simple: protein, walk, no junk.`;
  }

  if (weight.weightLogs.length >= 2) {
    const last = weight.weightLogs.at(-1);
    const previous = weight.weightLogs.at(-2);
    if (last?.weight && previous?.weight && last.weight > previous.weight) {
      return "Weight fluctuates. Behavior does not get to fluctuate with it. Hold the floor.";
    }
  }

  if (noSpiralStreak >= 3 && dailyScore.commandDay) {
    return `${prefix} ${mode.label} mode. Recovery is becoming a skill, not a speech. ${memory.voice}`;
  }

  if (score === dailyScore.possibleScore - 1) {
    return `${mode.label} mode. Do not leave the day unfinished. One more point closes the floor.`;
  }

  return `${mode.label} mode. Today is not about transformation. Today is about evidence. ${memory.voice}`;
}
