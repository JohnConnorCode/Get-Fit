import type { HomeLayoutPreset, HomeModule, OperatingMode, Profile, Tone, UrgeType } from "@/lib/types";

export type OperatingModePreset = {
  value: OperatingMode;
  label: string;
  description: string;
  focus: string;
  pressure: string;
  protocol: string;
  profile: Partial<Profile>;
};

export const DEFAULT_PROFILE: Profile = {
  displayName: "Operator",
  mission: "Lose 50 pounds by keeping the daily floor.",
  identityStatement: "I am a man who keeps command when the mood changes.",
  whyNow: "Command returns through small daily evidence.",
  stakes: "My health, fatherhood, confidence, and future self are on the line.",
  currentConstraint: "Currently injured. Walks count. No heroics required.",
  goalStack: [
    "Lose 50 pounds",
    "Restore command",
    "Become a stronger father",
    "Build a record that ends the doubt"
  ],
  strengths: [
    "Strategic thinking",
    "Intensity",
    "Capacity to be honest",
    "Willingness to rebuild",
    "Protective father energy"
  ],
  weeklyFocus: "Protein early. Walk before deciding. No invisible days.",
  startWeight: 235,
  goalWeight: 185,
  proteinTarget: 150,
  calorieTarget: 2300,
  stepTarget: 7000,
  floorWeighEnabled: true,
  floorProteinEnabled: true,
  floorCaloriesEnabled: true,
  floorStepsEnabled: true,
  floorProteinLabel: "Protein",
  floorCaloriesLabel: "Bounds",
  floorStepsLabel: "Walk",
  commandDayTarget: 3,
  weeklyPointTarget: 22,
  operatingMode: "cut",
  preferredTone: "commander",
  fatherModeEnabled: true,
  personalRules: [
    "I walk before I decide.",
    "I do not turn one bad meal into a bad day.",
    "I do not require belief before action.",
    "I keep the floor."
  ],
  failureWindows: [],
  commonTriggers: [],
  bestRescues: [],
  voicePhrases: [],
  homeModules: ["daily_lens", "next_action", "floor", "check_in", "stats", "coach_tools"],
  homeLayoutPreset: "command",
  knownEnemies: [
    "Late-night cravings",
    "Shame spiral after one bad meal",
    "Procrastination dressed up as planning",
    "Doubt after the scale moves up",
    "Injury frustration"
  ],
  safeReplacements: [
    "Greek yogurt + berries",
    "Protein shake",
    "Eggs",
    "Chicken or turkey slices",
    "Protein + vegetables"
  ],
  personalMantras: [
    "You do not need to become a different person today. You need to keep the floor.",
    "Belief is not required. Evidence is required.",
    "A bad meal is not a failed day. Surrender is the failure."
  ],
  ifThenPlans: [
    "If I want junk, then I delay 10 minutes and walk before deciding.",
    "If I miss one point, then I immediately protect the next point.",
    "If the scale is up, then I hold behavior steady."
  ],
  preferredEmergencyAction: "Walk 10 minutes before deciding.",
  remindersEnabled: false,
  morningReminder: "07:00",
  middayReminder: "12:30",
  eveningReminder: "20:30",
  onboarded: false
};

export const LEVELS = [
  { level: 1, min: 0, max: 27, name: "Initiate" },
  { level: 2, min: 28, max: 55, name: "Floor Holder" },
  { level: 3, min: 56, max: 111, name: "Operator" },
  { level: 4, min: 112, max: 199, name: "Cut Mode" },
  { level: 5, min: 200, max: 299, name: "Commander" },
  { level: 6, min: 300, max: 499, name: "War Machine" },
  { level: 7, min: 500, max: Number.POSITIVE_INFINITY, name: "Unbroken" }
];

export const MILESTONES = [
  { weight: 235, label: "Starting line" },
  { weight: 230, label: "First breach" },
  { weight: 225, label: "Visible momentum" },
  { weight: 215, label: "Different body" },
  { weight: 205, label: "Serious transformation" },
  { weight: 199, label: "Under 200" },
  { weight: 190, label: "Command restored" },
  { weight: 185, label: "Optional target" }
];

export const TONES: Array<{ value: Tone; label: string; description: string }> = [
  {
    value: "commander",
    label: "Commander",
    description: "Direct, hard, no excuses."
  },
  {
    value: "strategist",
    label: "Strategist",
    description: "Calm, analytical, countermeasure-focused."
  },
  {
    value: "brother",
    label: "Brother",
    description: "Human, forgiving, firm."
  },
  {
    value: "future_self",
    label: "Future Self",
    description: "Identity pull from the version who held."
  },
  {
    value: "father",
    label: "Father Mode",
    description: "Sparse, family-grounded, heavier signal."
  }
];

export const URGE_LABELS: Record<UrgeType, string> = {
  junk: "About to eat junk",
  procrastinating: "Procrastinating",
  low_mood: "I feel like shit",
  messed_up: "I already messed up",
  doubt: "I don't believe this will work",
  angry_stressed: "I'm angry/stressed",
  skip_today: "I want to skip today"
};

export const SAFE_REPLACEMENTS = [
  "Greek yogurt + berries",
  "Protein shake",
  "Chicken or turkey slices",
  "Eggs",
  "Tuna packet",
  "Cottage cheese",
  "Protein + vegetables"
];

export const HOME_MODULES: Array<{ value: HomeModule; label: string; description: string }> = [
  { value: "daily_lens", label: "Daily Lens", description: "The current state and memory." },
  { value: "check_in", label: "Quick Check-In", description: "One-tap mood capture." },
  { value: "next_action", label: "What Matters Now", description: "The single next move." },
  { value: "floor", label: "The Floor", description: "The minimum behaviors." },
  { value: "stats", label: "Command Stats", description: "Streaks and weekly status." },
  { value: "coach_tools", label: "Coach Tools", description: "Briefing, AI coach, intake." }
];

export const HOME_LAYOUT_PRESETS: Array<{
  value: HomeLayoutPreset;
  label: string;
  description: string;
  modules: HomeModule[];
}> = [
  {
    value: "lean",
    label: "Lean",
    description: "Minimal daily command shell.",
    modules: ["daily_lens", "next_action", "floor"]
  },
  {
    value: "command",
    label: "Command",
    description: "Balanced default with quick check-in and stats.",
    modules: ["daily_lens", "check_in", "next_action", "floor", "stats", "coach_tools"]
  },
  {
    value: "salvage",
    label: "Salvage",
    description: "Front-load the rescue path and reduce clutter.",
    modules: ["daily_lens", "check_in", "next_action", "floor"]
  }
];

export function getHomeLayoutPreset(preset: HomeLayoutPreset) {
  return HOME_LAYOUT_PRESETS.find((entry) => entry.value === preset) ?? HOME_LAYOUT_PRESETS[1];
}

export const OPERATING_MODES: OperatingModePreset[] = [
  {
    value: "cut",
    label: "Cut",
    description: "Aggressive fat-loss mode.",
    focus: "Keep the cut clean. No junk, no drift, no heroics.",
    pressure: "Late-night calories and emotional negotiation.",
    protocol: "Protein early. Walk before deciding. Close the kitchen on time.",
    profile: {
      operatingMode: "cut",
      proteinTarget: 170,
      calorieTarget: 2200,
      stepTarget: 8000,
      commandDayTarget: 3,
      weeklyPointTarget: 22,
      floorWeighEnabled: true,
      floorProteinEnabled: true,
      floorCaloriesEnabled: true,
      floorStepsEnabled: true,
      floorProteinLabel: "Protein",
      floorCaloriesLabel: "Bounds",
      floorStepsLabel: "Walk",
      preferredTone: "commander",
      currentConstraint: "Cut mode. Keep the floor tight and the choices boring.",
      weeklyFocus: "Protein first. Walk before dinner. No junk after dark.",
      failureWindows: ["Late night", "After dinner"],
      commonTriggers: ["Boredom", "Stress", "Shame"],
      bestRescues: ["10 minute walk", "Protein first", "No further junk"],
      voicePhrases: ["No speech. Execute.", "Evidence required.", "Keep the floor."],
      homeModules: ["daily_lens", "next_action", "floor", "check_in", "stats", "coach_tools"],
      homeLayoutPreset: "command",
      preferredEmergencyAction: "Delay 10 minutes, then walk before you decide."
    }
  },
  {
    value: "maintenance",
    label: "Maintenance",
    description: "Hold the line and stabilize.",
    focus: "Hold weight steady and keep behavior predictable.",
    pressure: "Complacency, loose tracking, and casual drift.",
    protocol: "Keep protein high, watch the bounds, and avoid untracked days.",
    profile: {
      operatingMode: "maintenance",
      proteinTarget: 150,
      calorieTarget: 2500,
      stepTarget: 6000,
      commandDayTarget: 3,
      weeklyPointTarget: 20,
      floorWeighEnabled: true,
      floorProteinEnabled: true,
      floorCaloriesEnabled: true,
      floorStepsEnabled: true,
      floorProteinLabel: "Protein",
      floorCaloriesLabel: "Bounds",
      floorStepsLabel: "Walk",
      preferredTone: "strategist",
      currentConstraint: "Maintenance mode. Stability is the mission.",
      weeklyFocus: "Stay honest. Keep the weight trend flat and the record clean.",
      failureWindows: ["Evening drift", "Weekend looseness"],
      commonTriggers: ["Convenience", "Complacency", "Stress"],
      bestRescues: ["Log now", "Protein early", "Stay visible"],
      voicePhrases: ["Hold the line.", "Keep it boring.", "Stay honest."],
      homeModules: ["daily_lens", "next_action", "floor", "check_in", "stats", "coach_tools"],
      homeLayoutPreset: "command",
      preferredEmergencyAction: "Log the day now and keep behavior steady."
    }
  },
  {
    value: "recovery",
    label: "Recovery",
    description: "Lower friction, keep momentum.",
    focus: "Protect recovery without disappearing from the record.",
    pressure: "All-or-nothing thinking and guilt after a weaker day.",
    protocol: "Make the next point small. Keep logging. Recover on purpose.",
    profile: {
      operatingMode: "recovery",
      proteinTarget: 130,
      calorieTarget: 2600,
      stepTarget: 4000,
      commandDayTarget: 2,
      weeklyPointTarget: 14,
      floorWeighEnabled: true,
      floorProteinEnabled: true,
      floorCaloriesEnabled: true,
      floorStepsEnabled: false,
      floorProteinLabel: "Protein",
      floorCaloriesLabel: "Bounds",
      floorStepsLabel: "Walk",
      preferredTone: "brother",
      currentConstraint: "Recovery mode. Keep the floor easy enough to hold.",
      weeklyFocus: "Do the minimum cleanly. No spiral, no punishment.",
      failureWindows: ["After a weak day", "When shame shows up"],
      commonTriggers: ["Shame", "Doubt", "Fatigue"],
      bestRescues: ["Water", "Small walk", "Protein next meal"],
      voicePhrases: ["No punishment.", "Small clean win.", "Recover on purpose."],
      homeModules: ["daily_lens", "next_action", "floor", "check_in", "stats", "coach_tools"],
      homeLayoutPreset: "salvage",
      preferredEmergencyAction: "Drink water, take the smallest walk, and log the next point."
    }
  },
  {
    value: "travel",
    label: "Travel",
    description: "Portable floor for disruption.",
    focus: "Keep the system portable when routine gets broken.",
    pressure: "Convenience food, bad sleep, and invisible days.",
    protocol: "Log fast, choose protein, and use movement as friction control.",
    profile: {
      operatingMode: "travel",
      proteinTarget: 140,
      calorieTarget: 2400,
      stepTarget: 5000,
      commandDayTarget: 2,
      weeklyPointTarget: 16,
      floorWeighEnabled: true,
      floorProteinEnabled: true,
      floorCaloriesEnabled: true,
      floorStepsEnabled: true,
      floorProteinLabel: "Protein",
      floorCaloriesLabel: "Bounds",
      floorStepsLabel: "Walk",
      preferredTone: "strategist",
      currentConstraint: "Travel mode. Reduce friction and keep the record alive.",
      weeklyFocus: "Portable protein. Honest logs. One walk per day.",
      failureWindows: ["Airport hours", "Late hotel nights"],
      commonTriggers: ["Convenience food", "Bad sleep", "Schedule disruption"],
      bestRescues: ["Log first", "Choose protein", "Walk the hallway"],
      voicePhrases: ["Portable floor.", "Keep the record alive.", "Do the simple thing."],
      homeModules: ["daily_lens", "next_action", "floor", "check_in", "stats", "coach_tools"],
      homeLayoutPreset: "lean",
      preferredEmergencyAction: "Log the day first, then choose the simplest protein."
    }
  },
  {
    value: "injury",
    label: "Injury",
    description: "Protect the body, keep the record.",
    focus: "Protect healing and keep command without heroics.",
    pressure: "Using the injury as a reason to disappear.",
    protocol: "No heroics. Keep the log, protect protein, and move only as allowed.",
    profile: {
      operatingMode: "injury",
      proteinTarget: 150,
      calorieTarget: 2400,
      stepTarget: 3000,
      commandDayTarget: 2,
      weeklyPointTarget: 14,
      floorWeighEnabled: true,
      floorProteinEnabled: true,
      floorCaloriesEnabled: true,
      floorStepsEnabled: false,
      floorProteinLabel: "Protein",
      floorCaloriesLabel: "Bounds",
      floorStepsLabel: "Walk",
      preferredTone: "brother",
      currentConstraint: "Injury mode. Recovery is part of command.",
      weeklyFocus: "Protect the body. Keep the record. No compensating.",
      failureWindows: ["When pain spikes", "When boredom shows up"],
      commonTriggers: ["Pain", "Frustration", "Inactivity"],
      bestRescues: ["Protect the body", "Protein first", "Move within limits"],
      voicePhrases: ["No heroics.", "Protect the body.", "Keep the record."],
      homeModules: ["daily_lens", "next_action", "floor", "check_in", "stats", "coach_tools"],
      homeLayoutPreset: "salvage",
      preferredEmergencyAction: "Log honestly, protect protein, and move only within the constraint."
    }
  }
];

export function getOperatingModePreset(mode: OperatingMode) {
  return OPERATING_MODES.find((entry) => entry.value === mode) ?? OPERATING_MODES[0];
}

export const RULES = [
  "I do not negotiate with late-night cravings.",
  "I walk before I decide.",
  "I do not turn one bad meal into a bad day.",
  "I do not require belief before action.",
  "I keep the floor."
];
