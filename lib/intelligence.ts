import { displayDate, todayKey } from "@/lib/date";
import { floorPossibleScore, noSpiral, rollingWeek, scoreLog, streak, weightStats } from "@/lib/metrics";
import { getOperatingModePreset } from "@/lib/constants";
import { deriveMemory, dominantState } from "@/lib/memory";
import type { AppState, CommandInput, DailyLog, Trigger, UrgeType } from "@/lib/types";

type Insight = {
  title: string;
  detail: string;
  countermeasure: string;
  severity: "low" | "medium" | "high";
};

type Briefing = {
  label: string;
  threat: string;
  requiredFloor: string;
  countermeasure: string;
  warning: string;
  firstMove: string;
};

type CoachDirective = {
  title: string;
  message: string;
  action: string;
  warning: string;
};

export type StrengthMirror = {
  strength: string;
  proof: string;
};

type WeeklyReview = {
  title: string;
  read: string;
  keep: string;
  fix: string;
  order: string;
};

export type NextBestAction = {
  label: string;
  detail: string;
  target: "weight" | "protein" | "calories" | "walk" | "log" | "emergency";
  urgency: "normal" | "high" | "critical";
};

export type SupportSnapshot = {
  goal: string;
  strength: string;
  watch: string;
  protocol: string;
};

const triggerLabels: Record<Trigger, string> = {
  bored: "boredom",
  angry: "anger",
  hungry: "hunger",
  tired: "fatigue",
  anxious: "anxiety",
  ashamed: "shame",
  late_night: "late-night drift",
  injury: "injury frustration",
  stress: "stress",
  doubt: "doubt",
  none: "no clear trigger"
};

const urgeLabels: Record<UrgeType, string> = {
  junk: "junk urge",
  procrastinating: "procrastination",
  low_mood: "low mood",
  messed_up: "spiral risk",
  doubt: "doubt",
  angry_stressed: "anger/stress",
  skip_today: "skip impulse"
};

export function commandBriefing(state: AppState, today?: DailyLog): Briefing {
  const hour = new Date().getHours();
  const dailyScore = scoreLog(today, state.profile);
  const score = dailyScore.score;
  const week = rollingWeek(state.logs, state.profile);
  const memory = deriveMemory(state);
  const mode = getOperatingModePreset(state.profile.operatingMode);
  const insights = patternInsights(state);
  const topInsight = insights[0];
  const yesterday = getRelativeLog(state.logs, -1);
  const weakYesterday = yesterday ? scoreLog(yesterday, state.profile).score <= 1 : false;
  const missedWeight = state.profile.floorWeighEnabled && !today?.weight;
  const missedWalk = state.profile.floorStepsEnabled && !today?.hitSteps;

  if (weakYesterday) {
    return {
      label: "Re-Entry Brief",
      threat: `Yesterday created drift. The danger is making it a story. ${memory.failureWindow}`,
      requiredFloor: `${mode.label} mode: ${mode.protocol}`,
      countermeasure: `No speech. Get the first point before analysis. ${state.profile.preferredEmergencyAction}`,
      warning: "Do not turn yesterday into identity evidence.",
      firstMove: "Log weight or hit protein now."
    };
  }

  if (score <= 1 && hour >= 17) {
    return {
      label: "Salvage Brief",
      threat: "The day is close to becoming binary-coded as lost.",
      requiredFloor: `One honest log, one physical reset, then the next open floor point. ${mode.protocol}`,
      countermeasure: `Shrink the mission to damage control. ${mode.focus} ${memory.rescue}`,
      warning: "The spiral starts when you stop recording.",
      firstMove: "Start the 10-minute walk."
    };
  }

  if (topInsight) {
    return {
      label: "Pattern Brief",
      threat: `${topInsight.detail} ${memory.trigger}`,
      requiredFloor: `${mode.label} mode. Protect the floor items you chose. The scale can wait.`,
      countermeasure: `${topInsight.countermeasure} ${mode.protocol}`,
      warning: "Known patterns do not need fresh negotiations.",
      firstMove: missedWeight ? "Weigh in before the story starts." : "Get the next open point."
    };
  }

  if (week.points < Math.ceil(week.target * 0.64)) {
    return {
      label: "Reset Brief",
      threat: "The weekly floor is cracking.",
      requiredFloor: `Do not chase perfect. Build a ${state.profile.commandDayTarget}/${dailyScore.possibleScore} day. ${mode.protocol}`,
      countermeasure: `${mode.focus} Protein early. Walk before evening. No junk after dinner.`,
      warning: "A reset week is recovered through boring execution.",
      firstMove: "Log the first point."
    };
  }

  return {
    label: "Daily Brief",
    threat: missedWalk && hour >= 16 ? `The walk is the likely miss. ${memory.failureWindow}` : `Complacency after a clean start. ${memory.trigger}`,
    requiredFloor: `Execute the floor you configured. ${mode.label} mode: ${mode.protocol}`,
    countermeasure: `${state.profile.preferredEmergencyAction} ${mode.focus} Get one point early enough that the day cannot drift silently.`,
    warning: "No invisible days.",
    firstMove: missedWeight ? "Weigh in before the story starts." : "Get one point now."
  };
}

export function coachDirective(state: AppState, today?: DailyLog): CoachDirective {
  const score = scoreLog(today, state.profile).score;
  const briefing = commandBriefing(state, today);
  const risk = salvageRisk(state, today);
  const insights = patternInsights(state);
  const weight = weightStats(state.logs, state.profile);
  const mode = getOperatingModePreset(state.profile.operatingMode);
  const fatherMode =
    state.profile.fatherModeEnabled &&
    state.profile.preferredTone === "father" &&
    (score <= 1 || insights.some((insight) => insight.severity === "high"));
  const mantra = pickMantra(state, score);
  const plan = pickIfThenPlan(state, today);

  if (risk.active) {
    return {
      title: "You Are Not Lost",
      message: `${risk.reason} This is exactly when the floor matters. ${mode.focus} ${mantra}`,
      action: `${risk.action} ${mode.protocol} ${plan}`,
      warning: "Do not disappear from the record. Invisible days become spirals."
    };
  }

  if (fatherMode) {
    return {
      title: "Father Mode",
      message: "Your son does not need a perfect father. He needs to see a man regain command.",
      action: briefing.firstMove,
      warning: "Use this as weight, not shame. Then move."
    };
  }

  if (insights[0]) {
    return {
      title: "Known Enemy Identified",
      message: `${insights[0].detail} ${mode.pressure} ${mantra}`,
      action: `${insights[0].countermeasure} ${mode.protocol} ${plan}`,
      warning: "Known enemies are beaten before they feel urgent."
    };
  }

  if (typeof weight.latest === "number" && weight.latest <= state.profile.startWeight - 5) {
    return {
      title: "Evidence Is Accumulating",
      message: `${weight.totalLost.toFixed(1)} pounds down. Do not romanticize the old pattern. It is losing ground.`,
      action: briefing.firstMove,
      warning: "Momentum is an asset. Protect it from casual drift."
    };
  }

  return {
    title: "Command Read",
    message: `${mode.label} mode. ${state.profile.mission} ${briefing.threat} ${mantra}`,
    action: `${briefing.firstMove} ${mode.protocol} ${plan}`,
    warning: briefing.warning
  };
}

export function nextBestAction(state: AppState, today?: DailyLog): NextBestAction {
  const hour = new Date().getHours();
  const currentScore = scoreLog(today, state.profile);
  const risk = salvageRisk(state, today);
  const mode = getOperatingModePreset(state.profile.operatingMode);

  if (risk.active) {
    return {
      label: "Enter Salvage Mode",
      detail: risk.action,
      target: "emergency",
      urgency: "critical"
    };
  }

  if (mode.value === "travel") {
    if (state.profile.floorWeighEnabled && !today?.weight) {
      return {
        label: "Log Weight",
        detail: "Travel mode: record first so the day stays visible.",
        target: "weight",
        urgency: "high"
      };
    }

    if (state.profile.floorProteinEnabled && !today?.hitProtein) {
      return {
        label: `Hit ${state.profile.floorProteinLabel}`,
        detail: "Travel mode: portable protein before convenience wins.",
        target: "protein",
        urgency: hour >= 17 ? "high" : "normal"
      };
    }

    if (state.profile.floorCaloriesEnabled && !today?.hitCalories) {
      return {
        label: state.profile.floorCaloriesLabel,
        detail: "Travel mode: keep the bounds tight and the log honest.",
        target: "calories",
        urgency: hour >= 18 ? "high" : "normal"
      };
    }

    if (state.profile.floorStepsEnabled && !today?.hitSteps) {
      return {
        label: state.profile.floorStepsLabel,
        detail: "Travel mode: move enough to keep the rhythm alive.",
        target: "walk",
        urgency: hour >= 18 ? "high" : "normal"
      };
    }
  }

  if (mode.value === "recovery" || mode.value === "injury") {
    if (state.profile.floorWeighEnabled && !today?.weight && hour < 15) {
      return {
        label: "Log Weight",
        detail: "Record the baseline. Do not let recovery become invisibility.",
        target: "weight",
        urgency: "high"
      };
    }

    if (state.profile.floorProteinEnabled && !today?.hitProtein) {
      return {
        label: `Hit ${state.profile.floorProteinLabel}`,
        detail: "Recovery mode: protein protects the body and keeps the floor stable.",
        target: "protein",
        urgency: hour >= 17 ? "high" : "normal"
      };
    }

    if (state.profile.floorCaloriesEnabled && !today?.hitCalories) {
      return {
        label: state.profile.floorCaloriesLabel,
        detail: "Recovery mode: keep the day boring and predictable.",
        target: "calories",
        urgency: hour >= 18 ? "high" : "normal"
      };
    }
  }

  if (state.profile.floorWeighEnabled && !today?.weight && hour < 13) {
    return {
      label: "Log Weight",
      detail: "Weigh in before the story starts.",
      target: "weight",
      urgency: "high"
    };
  }

  if (state.profile.floorProteinEnabled && !today?.hitProtein) {
    return {
      label: `Hit ${state.profile.floorProteinLabel}`,
      detail: `${mode.focus} Protein before choice. Make the day harder to break.`,
      target: "protein",
      urgency: hour >= 17 ? "high" : "normal"
    };
  }

  if (state.profile.floorStepsEnabled && !today?.hitSteps) {
    return {
      label: state.profile.floorStepsLabel,
      detail: state.profile.currentConstraint || mode.protocol || "Ten minutes counts. Shoes on.",
      target: "walk",
      urgency: hour >= 18 ? "high" : "normal"
    };
  }

  if (state.profile.floorCaloriesEnabled && !today?.hitCalories) {
    return {
      label: state.profile.floorCaloriesLabel,
      detail: `${mode.focus} No junk. Do not negotiate with drift.`,
      target: "calories",
      urgency: hour >= 19 ? "high" : "normal"
    };
  }

  if (currentScore.perfectDay) {
    return {
      label: "Debrief the Win",
      detail: "Capture what worked so it can be repeated.",
      target: "log",
      urgency: "normal"
    };
  }

  return {
    label: "Close the Record",
    detail: "Log honestly. Invisible days become spirals.",
    target: "log",
    urgency: "normal"
  };
}

export function strengthMirror(state: AppState): StrengthMirror[] {
  const recent = state.logs.slice(-14);
  const commandDays = recent.filter((log) => scoreLog(log, state.profile).commandDay).length;
  const salvaged = recent.filter((log) => log.salvagedDay).length;
  const honestLogs = recent.filter((log) => log.notes || log.threat || log.story || log.lesson).length;
  const walks = recent.filter((log) => log.hitSteps).length;
  const inputs = state.commandInputs.length;
  const strengths = state.profile.strengths.filter(Boolean);

  return [
    {
      strength: strengths[0] ?? "Strategic thinking",
      proof: `${state.profile.weeklyFocus} is a written countermeasure, not a vague hope.`
    },
    {
      strength: strengths[1] ?? "Intensity",
      proof: `${commandDays} command days in the recent record. Intensity is being converted into evidence.`
    },
    {
      strength: strengths[2] ?? "Honesty",
      proof: `${honestLogs} recent logs include notes, threats, stories, or lessons. That is anti-spiral behavior.`
    },
    {
      strength: strengths[3] ?? "Recovery",
      proof: `${salvaged} recent salvaged days. You are training recovery instead of perfectionism.`
    },
    {
      strength: strengths[4] ?? "Follow-through",
      proof: `${walks} recent walks and ${inputs} command inputs. The system is being fed.`
    }
  ];
}

export function supportSnapshot(state: AppState): SupportSnapshot {
  const insights = patternInsights(state);
  const strengths = strengthMirror(state);
  const week = rollingWeek(state.logs, state.profile);
  const memory = deriveMemory(state);
  const topGoal = state.profile.goalStack[0] ?? state.profile.mission;
  const topStrength = strengths[0]?.strength ?? state.profile.strengths[0] ?? "Honesty";
  const topWatch =
    insights[0]?.detail ??
    (week.points < Math.ceil(week.target * 0.64) ? "The weekly floor is cracking." : memory.summary);

  return {
    goal: topGoal,
    strength: `${topStrength}: ${strengths[0]?.proof ?? "You are still feeding the system."}`,
    watch: topWatch,
    protocol: state.profile.weeklyFocus || memory.rescue || state.profile.preferredEmergencyAction
  };
}

export function recentWinLessons(state: AppState) {
  return state.logs
    .filter((log) => log.win || log.lesson)
    .slice(-6)
    .reverse()
    .map((log) => ({
      date: displayDate(log.logDate),
      win: log.win,
      lesson: log.lesson
    }));
}

export function codifyCommandInput(content: string): Omit<CommandInput, "id" | "createdAt"> {
  const normalized = content.trim();
  const lower = normalized.toLowerCase();
  const source: CommandInput["source"] = "manual";
  const base = { content: normalized, source };

  if (lower.startsWith("rule:")) {
    return { ...base, extractedRule: stripPrefix(normalized) };
  }

  if (lower.startsWith("enemy:")) {
    return { ...base, extractedEnemy: stripPrefix(normalized) };
  }

  if (lower.startsWith("safe:") || lower.startsWith("replacement:")) {
    return { ...base, extractedSafeReplacement: stripPrefix(normalized) };
  }

  if (lower.startsWith("mantra:") || lower.startsWith("message:")) {
    return { ...base, extractedMantra: stripPrefix(normalized) };
  }

  if (lower.startsWith("if:") || lower.includes(" then ")) {
    return { ...base, extractedIfThen: normalized.replace(/^if:\s*/i, "If ") };
  }

  if (lower.includes("i always") || lower.includes("i tend to") || lower.includes("i usually")) {
    return { ...base, extractedEnemy: normalized };
  }

  if (lower.includes("i need to remember") || lower.includes("tell me")) {
    return { ...base, extractedMantra: normalized };
  }

  return base;
}

export function commandInputRead(input?: CommandInput) {
  if (!input) {
    return "No raw command input captured yet. Feed the system what you know about yourself.";
  }

  if (input.extractedRule) {
    return `Rule added from your words: ${input.extractedRule}`;
  }

  if (input.extractedEnemy) {
    return `Enemy logged from your words: ${input.extractedEnemy}`;
  }

  if (input.extractedSafeReplacement) {
    return `Safe replacement added: ${input.extractedSafeReplacement}`;
  }

  if (input.extractedMantra) {
    return `Message saved for future weak moments: ${input.extractedMantra}`;
  }

  if (input.extractedIfThen) {
    return `If-then plan added: ${input.extractedIfThen}`;
  }

  return "Input captured. It is in the record even if it was not codified.";
}

export function salvageRisk(state: AppState, today?: DailyLog) {
  const hour = new Date().getHours();
  const score = scoreLog(today, state.profile).score;
  const latestUrge = state.urges.at(-1);
  const highCraving = (today?.cravingIntensity ?? 0) >= 7;
  const shameMood = today?.mood === "ashamed" || latestUrge?.urgeType === "messed_up";
  const lateWeakDay = hour >= 17 && score <= 1;

  if (lateWeakDay || highCraving || shameMood) {
    return {
      active: true,
      reason: lateWeakDay
        ? "Low score late in the day."
        : highCraving
          ? "High craving intensity logged."
          : "Shame/spiral signal detected.",
      action: "Water. Walk 10. Protein next. No further junk."
    };
  }

  return { active: false, reason: "", action: "" };
}

export function patternInsights(state: AppState): Insight[] {
  const recentLogs = state.logs.slice(-21);
  const insights: Insight[] = [];
  const weakLogs = recentLogs.filter((log) => scoreLog(log, state.profile).score <= 1);
  const missedProteinWeak = weakLogs.filter((log) => !log.hitProtein).length;
  const missedWalkWeak = weakLogs.filter((log) => !log.hitSteps).length;
  const triggerCounts = countBy(
    recentLogs
      .map((log) => log.primaryTrigger)
      .filter((trigger): trigger is Trigger => Boolean(trigger) && trigger !== "none")
  );
  const urgeCounts = countBy(state.urges.slice(-20).map((urge) => urge.urgeType));
  const lateUrges = state.urges.slice(-20).filter((urge) => new Date(urge.createdAt).getHours() >= 20).length;
  const declaredEnemies = state.profile.knownEnemies.filter(Boolean);

  if (state.profile.floorProteinEnabled && weakLogs.length >= 2 && missedProteinWeak >= 2) {
    insights.push({
      title: "Protein Gap",
      detail: "Weak days are clustering around missed protein.",
      countermeasure: "Put protein before choice: shake, eggs, yogurt, or meat before evening.",
      severity: "high"
    });
  }

  if (state.profile.floorStepsEnabled && weakLogs.length >= 2 && missedWalkWeak >= 2) {
    insights.push({
      title: "Walk Drift",
      detail: "When the walk disappears, the day tends to lose structure.",
      countermeasure: "Walk before dinner. Ten minutes counts. Do not save it for motivation.",
      severity: "high"
    });
  }

  const topTrigger = Object.entries(triggerCounts).sort((a, b) => b[1] - a[1])[0];
  if (topTrigger && topTrigger[1] >= 2) {
    insights.push({
      title: "Known Trigger",
      detail: `${triggerLabels[topTrigger[0] as Trigger]} is showing up repeatedly.`,
      countermeasure: "Name it early, then choose the smallest physical action before food or avoidance.",
      severity: topTrigger[1] >= 3 ? "high" : "medium"
    });
  }

  const topUrge = Object.entries(urgeCounts).sort((a, b) => b[1] - a[1])[0];
  if (topUrge && topUrge[1] >= 2) {
    insights.push({
      title: "Emergency Pattern",
      detail: `${urgeLabels[topUrge[0] as UrgeType]} is the recurring emergency state.`,
      countermeasure: "Use the emergency button earlier. Intervention works best before the vote is cast.",
      severity: topUrge[1] >= 4 ? "high" : "medium"
    });
  }

  if (lateUrges >= 2) {
    insights.push({
      title: "Night Drift",
      detail: "Urges are appearing late enough that willpower is a bad plan.",
      countermeasure: "Close the kitchen after dinner. Protein before 8 PM. Walk before deciding.",
      severity: "high"
    });
  }

  const matchingEnemy = declaredEnemies.find((enemy) => {
    const normalized = enemy.toLowerCase();
    return recentLogs.some((log) => {
      const text = `${log.notes ?? ""} ${log.threat ?? ""} ${log.story ?? ""}`.toLowerCase();
      return normalized.length > 3 && text.includes(normalized.split(" ")[0]);
    });
  });

  if (matchingEnemy) {
    insights.push({
      title: "Declared Enemy Surfaced",
      detail: `${matchingEnemy} is not theoretical. It is showing up in the record.`,
      countermeasure: state.profile.preferredEmergencyAction,
      severity: "high"
    });
  }

  return insights.sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
}

export function weeklyReview(state: AppState): WeeklyReview {
  const week = rollingWeek(state.logs, state.profile);
  const insights = patternInsights(state);
  const commandDays = state.logs.slice(-7).filter((log) => scoreLog(log, state.profile).commandDay).length;
  const salvaged = state.logs.slice(-7).filter((log) => log.salvagedDay).length;
  const topInsight = insights[0];

  if (week.points >= week.target) {
    return {
      title: `Week Status: ${week.grade}`,
      read: `${week.points}/${week.maxPoints}. The floor held. ${commandDays} command days and ${salvaged} salvaged days.`,
      keep: "Keep the boring system. Do not upgrade the mission mid-fight.",
      fix: topInsight ? topInsight.countermeasure : "Protect the walk and protein before evening.",
      order: "Repeat the floor. Momentum is now the asset."
    };
  }

  if (week.points >= Math.ceil(week.target * 0.64)) {
    return {
      title: `Week Status: ${week.grade}`,
      read: `${week.points}/${week.maxPoints}. You are not in free fall, but the floor is cracking.`,
      keep: salvaged > 0 ? "Salvage is working. Keep logging even when the day is ugly." : "The record still exists. That matters.",
      fix: topInsight ? topInsight.countermeasure : "Choose one weak point: protein or walk. Fix that first.",
      order: `Build one ${state.profile.commandDayTarget}/${Math.max(1, floorPossibleScore(state.profile))} day before asking for confidence.`
    };
  }

  return {
    title: `Week Status: ${week.grade}`,
    read: `${week.points}/${week.maxPoints}. This is reset territory, not identity evidence.`,
    keep: "Keep the app open. Disappearing is the real failure mode.",
    fix: topInsight ? topInsight.countermeasure : "Cut the mission down: weigh in, protein, walk.",
    order: "No speech. Re-enter command today."
  };
}

export function evidenceAgainstLies(state: AppState) {
  const weight = weightStats(state.logs, state.profile);
  const commandDays = state.logs.filter((log) => scoreLog(log, state.profile).commandDay).length;
  const salvaged = state.logs.filter((log) => log.salvagedDay).length;
  const noSpiralStreak = streak(state.logs, (log) => noSpiral(log, state.profile));
  const loggedWeak = state.logs.filter((log) => scoreLog(log, state.profile).score <= 1).length;
  const memory = deriveMemory(state);

  return [
    {
      lie: "This is just another app.",
      evidence: `${state.profile.whyNow} Mission: ${state.profile.mission}`
    },
    {
      lie: "It does not understand me.",
      evidence: `${state.commandInputs.length} command inputs captured, ${memory.failureWindow} is the usual danger window, ${memory.trigger} is the recurring trigger.`
    },
    {
      lie: "I never follow through.",
      evidence: `${state.logs.length} days tracked, ${commandDays} command days, ${state.logs.filter((log) => log.hitSteps).length} walks.`
    },
    {
      lie: "One mistake ruins the day.",
      evidence: `${salvaged} salvaged days. Recovery is already in the record.`
    },
    {
      lie: "The scale decides if this is working.",
      evidence: `${weight.totalLost.toFixed(1)} lb down from the start. Behavior remains the lever.`
    },
    {
      lie: "When I feel shame, I disappear.",
      evidence: `${loggedWeak} weak days still logged. Visibility breaks the spiral.`
    },
    {
      lie: "I cannot build consistency.",
      evidence: `${noSpiralStreak} day current no-spiral streak. Not perfect. Not gone. ${memory.voice}`
    }
  ];
}

function pickMantra(state: AppState, score: number) {
  const mantras = state.profile.personalMantras.filter(Boolean);
  if (mantras.length === 0) {
    return state.profile.identityStatement;
  }

  const index = Math.min(mantras.length - 1, score);
  return mantras[index] ?? mantras[0];
}

function pickIfThenPlan(state: AppState, today?: DailyLog) {
  const plans = state.profile.ifThenPlans.filter(Boolean);
  if (plans.length === 0) {
    return state.profile.preferredEmergencyAction;
  }

  if (!today?.hitSteps) {
    return plans.find((plan) => plan.toLowerCase().includes("walk")) ?? plans[0];
  }

  if (!today?.hitProtein) {
    return plans.find((plan) => plan.toLowerCase().includes("protein")) ?? plans[0];
  }

  if (!today?.hitCalories) {
    return plans.find((plan) => plan.toLowerCase().includes("junk") || plan.toLowerCase().includes("scale")) ?? plans[0];
  }

  return plans[0];
}

function stripPrefix(value: string) {
  return value.replace(/^[^:]+:\s*/, "").trim();
}

export function debriefSummary(log?: DailyLog, profile?: AppState["profile"]) {
  if (!log) {
    return "No debrief yet. The day stays vague until it is recorded.";
  }

  const mode = profile ? getOperatingModePreset(profile.operatingMode) : undefined;
  const score = scoreLog(log, profile).score;
  if (score >= Math.max(1, (profile?.commandDayTarget ?? 3))) {
    return `Command day on ${displayDate(log.logDate)}. ${mode?.label ?? "Current"} mode held. Countermeasure for tomorrow: ${log.countermeasure || "repeat the floor early"}.`;
  }

  if (log.salvagedDay) {
    return `Salvaged day on ${displayDate(log.logDate)}. ${mode?.protocol ?? "Not clean. Not lost."}`;
  }

  return `Weak day on ${displayDate(log.logDate)}. ${mode?.pressure ?? "The useful question is not guilt. It is the countermeasure."}`;
}

export function currentDominantState(state: AppState, today?: DailyLog) {
  return dominantState(state, today);
}

function getRelativeLog(logs: DailyLog[], offset: number) {
  return logs.find((log) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return log.logDate === todayKey(date);
  });
}

function countBy<T extends string>(items: T[]) {
  return items.reduce<Record<T, number>>(
    (acc, item) => {
      acc[item] = (acc[item] ?? 0) + 1;
      return acc;
    },
    {} as Record<T, number>
  );
}

function severityRank(severity: Insight["severity"]) {
  return severity === "high" ? 3 : severity === "medium" ? 2 : 1;
}
