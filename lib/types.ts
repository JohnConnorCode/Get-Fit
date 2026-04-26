export type Tone = "commander" | "strategist" | "brother" | "future_self" | "father";

export type OperatingMode = "cut" | "maintenance" | "recovery" | "travel" | "injury";

export type HomeModule =
  | "daily_lens"
  | "check_in"
  | "next_action"
  | "floor"
  | "stats"
  | "coach_tools";

export type HomeLayoutPreset = "lean" | "command" | "salvage" | "custom";

export type Mood =
  | "steady"
  | "tired"
  | "angry"
  | "stressed"
  | "ashamed"
  | "doubtful"
  | "hungry";

export type Trigger =
  | "bored"
  | "angry"
  | "hungry"
  | "tired"
  | "anxious"
  | "ashamed"
  | "late_night"
  | "injury"
  | "stress"
  | "doubt"
  | "none";

export type Profile = {
  displayName: string;
  mission: string;
  identityStatement: string;
  whyNow: string;
  stakes: string;
  currentConstraint: string;
  goalStack: string[];
  strengths: string[];
  weeklyFocus: string;
  startWeight: number;
  goalWeight: number;
  proteinTarget: number;
  calorieTarget: number;
  stepTarget: number;
  floorWeighEnabled: boolean;
  floorProteinEnabled: boolean;
  floorCaloriesEnabled: boolean;
  floorStepsEnabled: boolean;
  floorProteinLabel: string;
  floorCaloriesLabel: string;
  floorStepsLabel: string;
  commandDayTarget: number;
  weeklyPointTarget: number;
  operatingMode: OperatingMode;
  preferredTone: Tone;
  fatherModeEnabled: boolean;
  personalRules: string[];
  knownEnemies: string[];
  safeReplacements: string[];
  personalMantras: string[];
  ifThenPlans: string[];
  failureWindows: string[];
  commonTriggers: string[];
  bestRescues: string[];
  voicePhrases: string[];
  homeModules: HomeModule[];
  homeLayoutPreset: HomeLayoutPreset;
  preferredEmergencyAction: string;
  remindersEnabled: boolean;
  morningReminder: string;
  middayReminder: string;
  eveningReminder: string;
  onboarded: boolean;
};

export type CommandInput = {
  id: string;
  content: string;
  source: "manual" | "coach" | "review";
  extractedRule?: string;
  extractedEnemy?: string;
  extractedSafeReplacement?: string;
  extractedMantra?: string;
  extractedIfThen?: string;
  createdAt: string;
};

export type DailyLog = {
  logDate: string;
  weight?: number;
  hitProtein: boolean;
  hitCalories: boolean;
  hitSteps: boolean;
  steps?: number;
  calories?: number;
  protein?: number;
  mood?: Mood;
  sleepQuality?: number;
  painLevel?: number;
  cravingIntensity?: number;
  primaryTrigger?: Trigger;
  notes?: string;
  threat?: string;
  countermeasure?: string;
  story?: string;
  win?: string;
  lesson?: string;
  tomorrowPlan?: string;
  salvagedDay: boolean;
  resistedJunk?: boolean;
  loggedDespiteShame?: boolean;
  updatedAt: string;
};

export type UrgeType =
  | "junk"
  | "procrastinating"
  | "low_mood"
  | "messed_up"
  | "doubt"
  | "angry_stressed"
  | "skip_today";

export type UrgeLog = {
  id: string;
  urgeType: UrgeType;
  intensity?: number;
  trigger?: string;
  actionTaken?: string;
  resolved: boolean;
  createdAt: string;
};

export type Screen =
  | "home"
  | "log"
  | "emergency"
  | "progress"
  | "evidence"
  | "rules"
  | "settings";

export type AppState = {
  profile: Profile;
  logs: DailyLog[];
  urges: UrgeLog[];
  commandInputs: CommandInput[];
};

export type DailyScore = {
  score: number;
  possibleScore: number;
  weighedIn: boolean;
  commandDay: boolean;
  perfectDay: boolean;
  salvageDay: boolean;
};
