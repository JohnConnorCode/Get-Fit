import { supabase } from "@/lib/supabase";
import { DEFAULT_PROFILE } from "@/lib/constants";
import type { AppState, CommandInput, DailyLog, Mood, Tone, Trigger, UrgeLog, UrgeType } from "@/lib/types";

export type SyncResult = {
  ok: boolean;
  message: string;
  state?: AppState;
};

export async function syncToSupabase(state: AppState): Promise<SyncResult> {
  if (!supabase) {
    return { ok: false, message: "Supabase env vars are not configured. Local mode is active." };
  }

  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { ok: false, message: "Sign in with Supabase before syncing." };
  }

  const profile = state.profile;
  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    display_name: profile.displayName,
    mission: profile.mission,
    identity_statement: profile.identityStatement,
    why_now: profile.whyNow,
    stakes: profile.stakes,
    current_constraint: profile.currentConstraint,
    goal_stack: profile.goalStack,
    strengths: profile.strengths,
    weekly_focus: profile.weeklyFocus,
    start_weight: profile.startWeight,
    goal_weight: profile.goalWeight,
    protein_target: profile.proteinTarget,
    calorie_target: profile.calorieTarget,
    step_target: profile.stepTarget,
    floor_weigh_enabled: profile.floorWeighEnabled,
    floor_protein_enabled: profile.floorProteinEnabled,
    floor_calories_enabled: profile.floorCaloriesEnabled,
    floor_steps_enabled: profile.floorStepsEnabled,
    floor_protein_label: profile.floorProteinLabel,
    floor_calories_label: profile.floorCaloriesLabel,
    floor_steps_label: profile.floorStepsLabel,
    command_day_target: profile.commandDayTarget,
    weekly_point_target: profile.weeklyPointTarget,
    operating_mode: profile.operatingMode,
    preferred_tone: profile.preferredTone,
    father_mode_enabled: profile.fatherModeEnabled,
    personal_rules: profile.personalRules,
    known_enemies: profile.knownEnemies,
    safe_replacements: profile.safeReplacements,
    personal_mantras: profile.personalMantras,
    if_then_plans: profile.ifThenPlans,
    failure_windows: profile.failureWindows,
    common_triggers: profile.commonTriggers,
    best_rescues: profile.bestRescues,
    voice_phrases: profile.voicePhrases,
    home_modules: profile.homeModules,
    home_layout_preset: profile.homeLayoutPreset,
    preferred_emergency_action: profile.preferredEmergencyAction,
    reminders_enabled: profile.remindersEnabled,
    morning_reminder: profile.morningReminder,
    midday_reminder: profile.middayReminder,
    evening_reminder: profile.eveningReminder
  });

  if (profileError) {
    return { ok: false, message: profileError.message };
  }

  if (state.logs.length > 0) {
    const { error } = await supabase.from("daily_logs").upsert(state.logs.map((log) => mapDailyLog(user.id, log)), {
      onConflict: "user_id,log_date"
    });
    if (error) {
      return { ok: false, message: error.message };
    }
  }

  if (state.urges.length > 0) {
    const { error } = await supabase.from("urge_logs").upsert(state.urges.map((urge) => mapUrgeLog(user.id, urge)));
    if (error) {
      return { ok: false, message: error.message };
    }
  }

  if (state.commandInputs.length > 0) {
    const { error } = await supabase.from("command_inputs").upsert(
      state.commandInputs.map((input) => ({
        id: input.id,
        user_id: user.id,
        content: input.content,
        source: input.source,
        extracted_rule: input.extractedRule,
        extracted_enemy: input.extractedEnemy,
        extracted_safe_replacement: input.extractedSafeReplacement,
        extracted_mantra: input.extractedMantra,
        extracted_if_then: input.extractedIfThen,
        created_at: input.createdAt
      }))
    );
    if (error) {
      return { ok: false, message: error.message };
    }
  }

  return { ok: true, message: "Supabase sync complete." };
}

export async function loadFromSupabase(): Promise<SyncResult> {
  if (!supabase) {
    return { ok: false, message: "Supabase env vars are not configured. Local mode is active." };
  }

  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { ok: false, message: "Sign in with Supabase before pulling data." };
  }

  const [{ data: profile, error: profileError }, { data: logs, error: logsError }, { data: urges, error: urgesError }, { data: inputs, error: inputsError }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("daily_logs").select("*").eq("user_id", user.id).order("log_date", { ascending: true }),
      supabase.from("urge_logs").select("*").eq("user_id", user.id).order("created_at", { ascending: true }),
      supabase.from("command_inputs").select("*").eq("user_id", user.id).order("created_at", { ascending: true })
    ]);

  const error = profileError || logsError || urgesError || inputsError;
  if (error) {
    return { ok: false, message: error.message };
  }

  return {
    ok: true,
    message: "Supabase pull complete.",
    state: {
      profile: profile ? mapProfile(profile) : DEFAULT_PROFILE,
      logs: (logs ?? []).map(mapRemoteDailyLog),
      urges: (urges ?? []).map(mapRemoteUrgeLog),
      commandInputs: (inputs ?? []).map(mapRemoteCommandInput)
    }
  };
}

function mapDailyLog(userId: string, log: DailyLog) {
  return {
    user_id: userId,
    log_date: log.logDate,
    weight: log.weight,
    hit_protein: log.hitProtein,
    hit_calories: log.hitCalories,
    hit_steps: log.hitSteps,
    steps: log.steps,
    calories: log.calories,
    protein: log.protein,
    mood: log.mood,
    sleep_quality: log.sleepQuality,
    pain_level: log.painLevel,
    craving_intensity: log.cravingIntensity,
    primary_trigger: log.primaryTrigger,
    notes: log.notes,
    threat: log.threat,
    countermeasure: log.countermeasure,
    story: log.story,
    win: log.win,
    lesson: log.lesson,
    tomorrow_plan: log.tomorrowPlan,
    salvaged_day: log.salvagedDay
  };
}

function mapUrgeLog(userId: string, urge: UrgeLog) {
  return {
    id: urge.id,
    user_id: userId,
    urge_type: urge.urgeType,
    intensity: urge.intensity,
    trigger: urge.trigger,
    action_taken: urge.actionTaken,
    resolved: urge.resolved,
    created_at: urge.createdAt
  };
}

function mapProfile(row: Record<string, unknown>) {
  return {
    ...DEFAULT_PROFILE,
    displayName: stringValue(row.display_name, DEFAULT_PROFILE.displayName),
    mission: stringValue(row.mission, DEFAULT_PROFILE.mission),
    identityStatement: stringValue(row.identity_statement, DEFAULT_PROFILE.identityStatement),
    whyNow: stringValue(row.why_now, DEFAULT_PROFILE.whyNow),
    stakes: stringValue(row.stakes, DEFAULT_PROFILE.stakes),
    currentConstraint: stringValue(row.current_constraint, DEFAULT_PROFILE.currentConstraint),
    goalStack: stringArray(row.goal_stack, DEFAULT_PROFILE.goalStack),
    strengths: stringArray(row.strengths, DEFAULT_PROFILE.strengths),
    weeklyFocus: stringValue(row.weekly_focus, DEFAULT_PROFILE.weeklyFocus),
    startWeight: numberValue(row.start_weight, DEFAULT_PROFILE.startWeight),
    goalWeight: numberValue(row.goal_weight, DEFAULT_PROFILE.goalWeight),
    proteinTarget: numberValue(row.protein_target, DEFAULT_PROFILE.proteinTarget),
    calorieTarget: numberValue(row.calorie_target, DEFAULT_PROFILE.calorieTarget),
    stepTarget: numberValue(row.step_target, DEFAULT_PROFILE.stepTarget),
    floorWeighEnabled: booleanValue(row.floor_weigh_enabled, DEFAULT_PROFILE.floorWeighEnabled),
    floorProteinEnabled: booleanValue(row.floor_protein_enabled, DEFAULT_PROFILE.floorProteinEnabled),
    floorCaloriesEnabled: booleanValue(row.floor_calories_enabled, DEFAULT_PROFILE.floorCaloriesEnabled),
    floorStepsEnabled: booleanValue(row.floor_steps_enabled, DEFAULT_PROFILE.floorStepsEnabled),
    floorProteinLabel: stringValue(row.floor_protein_label, DEFAULT_PROFILE.floorProteinLabel),
    floorCaloriesLabel: stringValue(row.floor_calories_label, DEFAULT_PROFILE.floorCaloriesLabel),
    floorStepsLabel: stringValue(row.floor_steps_label, DEFAULT_PROFILE.floorStepsLabel),
    commandDayTarget: numberValue(row.command_day_target, DEFAULT_PROFILE.commandDayTarget),
    weeklyPointTarget: numberValue(row.weekly_point_target, DEFAULT_PROFILE.weeklyPointTarget),
    operatingMode: stringValue(row.operating_mode, DEFAULT_PROFILE.operatingMode) as AppState["profile"]["operatingMode"],
    preferredTone: stringValue(row.preferred_tone, DEFAULT_PROFILE.preferredTone) as Tone,
    fatherModeEnabled: booleanValue(row.father_mode_enabled, DEFAULT_PROFILE.fatherModeEnabled),
    personalRules: stringArray(row.personal_rules, DEFAULT_PROFILE.personalRules),
    knownEnemies: stringArray(row.known_enemies, DEFAULT_PROFILE.knownEnemies),
    safeReplacements: stringArray(row.safe_replacements, DEFAULT_PROFILE.safeReplacements),
    personalMantras: stringArray(row.personal_mantras, DEFAULT_PROFILE.personalMantras),
    ifThenPlans: stringArray(row.if_then_plans, DEFAULT_PROFILE.ifThenPlans),
    failureWindows: stringArray(row.failure_windows, DEFAULT_PROFILE.failureWindows),
    commonTriggers: stringArray(row.common_triggers, DEFAULT_PROFILE.commonTriggers),
    bestRescues: stringArray(row.best_rescues, DEFAULT_PROFILE.bestRescues),
    voicePhrases: stringArray(row.voice_phrases, DEFAULT_PROFILE.voicePhrases),
    homeModules: stringArray(row.home_modules, DEFAULT_PROFILE.homeModules) as AppState["profile"]["homeModules"],
    homeLayoutPreset: stringValue(row.home_layout_preset, DEFAULT_PROFILE.homeLayoutPreset) as AppState["profile"]["homeLayoutPreset"],
    preferredEmergencyAction: stringValue(row.preferred_emergency_action, DEFAULT_PROFILE.preferredEmergencyAction),
    remindersEnabled: booleanValue(row.reminders_enabled, DEFAULT_PROFILE.remindersEnabled),
    morningReminder: stringValue(row.morning_reminder, DEFAULT_PROFILE.morningReminder),
    middayReminder: stringValue(row.midday_reminder, DEFAULT_PROFILE.middayReminder),
    eveningReminder: stringValue(row.evening_reminder, DEFAULT_PROFILE.eveningReminder),
    onboarded: true
  };
}

function mapRemoteDailyLog(row: Record<string, unknown>): DailyLog {
  return {
    logDate: stringValue(row.log_date, ""),
    weight: optionalNumber(row.weight),
    hitProtein: booleanValue(row.hit_protein, false),
    hitCalories: booleanValue(row.hit_calories, false),
    hitSteps: booleanValue(row.hit_steps, false),
    steps: optionalNumber(row.steps),
    calories: optionalNumber(row.calories),
    protein: optionalNumber(row.protein),
    mood: row.mood as Mood | undefined,
    sleepQuality: optionalNumber(row.sleep_quality),
    painLevel: optionalNumber(row.pain_level),
    cravingIntensity: optionalNumber(row.craving_intensity),
    primaryTrigger: row.primary_trigger as Trigger | undefined,
    notes: row.notes as string | undefined,
    threat: row.threat as string | undefined,
    countermeasure: row.countermeasure as string | undefined,
    story: row.story as string | undefined,
    win: row.win as string | undefined,
    lesson: row.lesson as string | undefined,
    tomorrowPlan: row.tomorrow_plan as string | undefined,
    salvagedDay: booleanValue(row.salvaged_day, false),
    updatedAt: new Date().toISOString()
  };
}

function mapRemoteUrgeLog(row: Record<string, unknown>): UrgeLog {
  return {
    id: stringValue(row.id, crypto.randomUUID()),
    urgeType: stringValue(row.urge_type, "junk") as UrgeType,
    intensity: optionalNumber(row.intensity),
    trigger: row.trigger as string | undefined,
    actionTaken: row.action_taken as string | undefined,
    resolved: booleanValue(row.resolved, false),
    createdAt: stringValue(row.created_at, new Date().toISOString())
  };
}

function mapRemoteCommandInput(row: Record<string, unknown>): CommandInput {
  return {
    id: stringValue(row.id, crypto.randomUUID()),
    content: stringValue(row.content, ""),
    source: stringValue(row.source, "manual") as CommandInput["source"],
    extractedRule: row.extracted_rule as string | undefined,
    extractedEnemy: row.extracted_enemy as string | undefined,
    extractedSafeReplacement: row.extracted_safe_replacement as string | undefined,
    extractedMantra: row.extracted_mantra as string | undefined,
    extractedIfThen: row.extracted_if_then as string | undefined,
    createdAt: stringValue(row.created_at, new Date().toISOString())
  };
}

function stringValue(value: unknown, fallback: string) {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function numberValue(value: unknown, fallback: number) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function optionalNumber(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function booleanValue(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function stringArray(value: unknown, fallback: string[]) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : fallback;
}
