"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Home,
  ListChecks,
  MoreHorizontal,
  Settings,
  Shield,
  Trophy
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, Kicker } from "@/components/ui/card";
import {
  HOME_LAYOUT_PRESETS,
  HOME_MODULES,
  MILESTONES,
  OPERATING_MODES,
  RULES,
  TONES,
  URGE_LABELS,
  getHomeLayoutPreset,
  getOperatingModePreset
} from "@/lib/constants";
import { addDays, displayDate, lastNDays, todayKey } from "@/lib/date";
import {
  coachDirective,
  codifyCommandInput,
  commandInputRead,
  commandBriefing,
  currentDominantState,
  debriefSummary,
  evidenceAgainstLies,
  patternInsights,
  salvageRisk,
  nextBestAction,
  recentWinLessons,
  strengthMirror,
  supportSnapshot,
  weeklyReview
} from "@/lib/intelligence";
import { deriveMemory } from "@/lib/memory";
import {
  currentLevel,
  getTodayLog,
  longestStreak,
  noSpiral,
  rollingWeek,
  scoreLog,
  streak,
  totalPoints,
  upsertLog,
  weightStats
} from "@/lib/metrics";
import { contextualMessage } from "@/lib/messages";
import { DEFAULT_STATE, loadState, normalizeState, saveState } from "@/lib/storage";
import { loadFromSupabase, syncToSupabase } from "@/lib/sync";
import { cn } from "@/lib/utils";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";
import type {
  AppState,
  CommandInput,
  DailyLog,
  HomeModule,
  Mood,
  OperatingMode,
  Profile,
  Screen,
  Tone,
  Trigger,
  UrgeType
} from "@/lib/types";

const moods: Mood[] = ["steady", "tired", "angry", "stressed", "ashamed", "doubtful", "hungry"];
const triggers: Trigger[] = [
  "none",
  "bored",
  "angry",
  "hungry",
  "tired",
  "anxious",
  "ashamed",
  "late_night",
  "injury",
  "stress",
  "doubt"
];

type InterventionAction = {
  label: string;
  variant?: "primary" | "secondary" | "danger" | "ghost" | "success";
  run: (start: (action: string) => void, salvage: () => void) => void;
};

function blankLog(logDate = todayKey()): DailyLog {
  return {
    logDate,
    hitProtein: false,
    hitCalories: false,
    hitSteps: false,
    salvagedDay: false,
    updatedAt: new Date().toISOString()
  };
}

function inputClass(className?: string) {
  return cn(
    "min-h-12 w-full rounded-xl border border-floor-border bg-black/30 px-3 font-body text-base text-floor-text outline-none transition placeholder:text-floor-muted focus:border-floor-gold",
    className
  );
}

function fieldId(label: string) {
  return `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

function fieldLabel(label: string, htmlFor?: string) {
  return (
    <label htmlFor={htmlFor} className="font-command text-xs font-bold uppercase tracking-[0.2em] text-floor-muted">
      {label}
    </label>
  );
}

function applyCommandInputToProfile(profile: Profile, input: CommandInput): Profile {
  return {
    ...profile,
    personalRules: appendUnique(profile.personalRules, input.extractedRule),
    knownEnemies: appendUnique(profile.knownEnemies, input.extractedEnemy),
    safeReplacements: appendUnique(profile.safeReplacements, input.extractedSafeReplacement),
    personalMantras: appendUnique(profile.personalMantras, input.extractedMantra),
    ifThenPlans: appendUnique(profile.ifThenPlans, input.extractedIfThen)
  };
}

function appendUnique(values: string[], next?: string) {
  if (!next || values.includes(next)) {
    return values;
  }

  return [...values, next];
}

function applyModePreset(profile: Profile, mode: OperatingMode) {
  const preset = getOperatingModePreset(mode);
  if (!preset) {
    return { ...profile, operatingMode: mode };
  }

  return {
    ...profile,
    ...preset.profile,
    operatingMode: mode
  };
}

function applyHomeLayoutPreset(profile: Profile, presetValue: Profile["homeLayoutPreset"]) {
  const preset = getHomeLayoutPreset(presetValue);
  return {
    ...profile,
    homeLayoutPreset: presetValue,
    homeModules: preset.modules
  };
}

function inferHomeLayoutPreset(modules: HomeModule[]) {
  const ordered = modules.join(",");
  for (const preset of HOME_LAYOUT_PRESETS) {
    if (preset.modules.join(",") === ordered) {
      return preset.value;
    }
  }

  return "custom" as const;
}

export function CommandApp() {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<Screen>("home");
  const [activeUrge, setActiveUrge] = useState<UrgeType | null>(null);
  const [selectedDate, setSelectedDate] = useState(todayKey());

  useEffect(() => {
    setState(loadState());
    const params = new URLSearchParams(window.location.search);
    const targetScreen = params.get("screen") as Screen | null;
    if (targetScreen && ["home", "log", "emergency", "progress", "evidence", "rules", "settings"].includes(targetScreen)) {
      setScreen(targetScreen);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveState(state);
    }
  }, [hydrated, state]);

  useEffect(() => {
    if (hydrated) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [hydrated, screen]);

  useEffect(() => {
    if (!hydrated || !state.profile.remindersEnabled || typeof window === "undefined") {
      return;
    }

    const checkReminders = () => {
      if (!("Notification" in window) || Notification.permission !== "granted") {
        return;
      }

      const now = new Date();
      const current = `${`${now.getHours()}`.padStart(2, "0")}:${`${now.getMinutes()}`.padStart(2, "0")}`;
      const todayId = todayKey(now);
      const reminders = [
        {
          key: "morning",
          time: state.profile.morningReminder,
          title: "Weigh in before the story starts.",
          body: "Start clean. Log the first point."
        },
        {
          key: "midday",
          time: state.profile.middayReminder,
          title: "Get one point now.",
          body: "Do not wait for a better mood."
        },
        {
          key: "evening",
          time: state.profile.eveningReminder,
          title: "The floor closes soon.",
          body: "Walk if you have not. Ten minutes counts."
        }
      ];

      for (const reminder of reminders) {
        const storageKey = `the-floor-reminder-${todayId}-${reminder.key}`;
        if (current === reminder.time && window.localStorage.getItem(storageKey) !== "sent") {
          new Notification(reminder.title, {
            body: reminder.body,
            icon: "/icon.svg",
            badge: "/icon.svg"
          });
          window.localStorage.setItem(storageKey, "sent");
        }
      }
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 30_000);
    return () => window.clearInterval(id);
  }, [hydrated, state.profile]);

  const today = getTodayLog(state.logs);
  const selectedLog = state.logs.find((log) => log.logDate === selectedDate);
  const score = scoreLog(today, state.profile);
  const points = totalPoints(state.logs, state.profile);
  const level = currentLevel(points);
  const week = rollingWeek(state.logs, state.profile);
  const message = contextualMessage(state, today);

  function updateLog(logDate: string, partial: Partial<DailyLog>) {
    setState((current) => {
      const existing = current.logs.find((log) => log.logDate === logDate) ?? blankLog(logDate);
      const next = {
        ...existing,
        ...partial,
        updatedAt: new Date().toISOString()
      };

      return {
        ...current,
        logs: upsertLog(current.logs, next)
      };
    });
  }

  function updateToday(partial: Partial<DailyLog>) {
    updateLog(todayKey(), partial);
  }

  function saveProfile(profile: Profile) {
    setState((current) => ({
      ...current,
      profile: {
        ...profile,
        onboarded: true
      }
    }));
  }

  function replaceState(nextState: AppState) {
    const normalized = normalizeState(nextState);
    setState({
      ...normalized,
      profile: {
        ...normalized.profile,
        onboarded: true
      }
    });
  }

  function logUrge(urgeType: UrgeType, actionTaken?: string) {
    setState((current) => ({
      ...current,
      urges: [
        ...current.urges,
        {
          id: crypto.randomUUID(),
          urgeType,
          actionTaken,
          resolved: Boolean(actionTaken),
          createdAt: new Date().toISOString()
        }
      ]
    }));
  }

  function addCommandInput(content: string) {
    const codified = codifyCommandInput(content);
    const input: CommandInput = {
      ...codified,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    };

    setState((current) => ({
      ...current,
      profile: applyCommandInputToProfile(current.profile, input),
      commandInputs: [...current.commandInputs, input]
    }));
  }

  if (!hydrated) {
    return <ShellLoading />;
  }

  if (!state.profile.onboarded) {
    return <Onboarding profile={state.profile} onSave={saveProfile} />;
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-3 pb-32 pt-[max(env(safe-area-inset-top),0.75rem)]">
      <div className="sticky top-0 z-40 -mx-3 mb-3 border-b border-floor-border/70 bg-floor-black/92 px-3 py-2.5 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-command text-[10px] uppercase tracking-[0.28em] text-floor-muted">The Floor</p>
            <h1 className="font-command text-xl font-black uppercase tracking-[0.12em] text-floor-text">
              Command
            </h1>
            <p className="mt-1 font-command text-[10px] uppercase tracking-[0.18em] text-floor-gold">
              Mode {getOperatingModePreset(state.profile.operatingMode).label}
            </p>
          </div>
          <div className="rounded-full border border-floor-border bg-floor-panel px-3 py-1.5 text-right">
            <p className="font-command text-[9px] uppercase tracking-[0.18em] text-floor-muted">Level {level.level}</p>
            <p className="font-command text-xs font-bold uppercase tracking-[0.12em] text-floor-gold">{level.name}</p>
          </div>
        </div>
      </div>

      {screen === "home" && (
        <HomeScreen
          state={state}
          score={score.score}
          weekGrade={week.grade}
          message={message}
          onToggle={updateToday}
          onCommandInput={addCommandInput}
          onCheckIn={(mood) => updateToday({ mood })}
          onGo={setScreen}
          onEmergency={() => {
            setActiveUrge(null);
            setScreen("emergency");
          }}
        />
      )}
      {screen === "log" && (
        <DailyLogScreen
          log={selectedLog ?? blankLog(selectedDate)}
          profile={state.profile}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          onSave={(logDate, partial) => updateLog(logDate, partial)}
          onGo={setScreen}
        />
      )}
      {screen === "emergency" && (
        <EmergencyScreen
          state={state}
          activeUrge={activeUrge}
          setActiveUrge={setActiveUrge}
          onLogUrge={logUrge}
          onSalvage={() => {
            updateToday({ salvagedDay: true, loggedDespiteShame: true });
            logUrge("messed_up", "salvaged_day");
          }}
        />
      )}
      {screen === "progress" && <ProgressScreen state={state} />}
      {screen === "evidence" && <EvidenceScreen state={state} />}
      {screen === "rules" && <RulesScreen profile={state.profile} />}
      {screen === "settings" && <SettingsScreen state={state} profile={state.profile} onSave={saveProfile} onReplaceState={replaceState} />}

      <BottomNav current={screen} setScreen={setScreen} />
    </main>
  );
}

function ShellLoading() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <Card className="w-full max-w-sm text-center">
        <Kicker>Booting</Kicker>
        <h1 className="mt-2 font-command text-3xl font-black uppercase tracking-[0.15em]">The Floor</h1>
        <p className="mt-3 text-sm text-floor-muted">Loading command state.</p>
      </Card>
    </main>
  );
}

function Onboarding({ profile, onSave }: { profile: Profile; onSave: (profile: Profile) => void }) {
  const [draft, setDraft] = useState(profile);
  const [email, setEmail] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  async function sendMagicLink() {
    if (!supabase) {
      setAuthMessage("Supabase env vars are not set. Local command mode is active.");
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin
      }
    });
    setAuthMessage(error ? error.message : "Magic link sent. Check email.");
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8">
      <Card className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 bg-floor-gold" />
        <Kicker>Personal Discipline OS</Kicker>
        <h1 className="mt-3 font-command text-5xl font-black uppercase leading-none tracking-[0.08em] text-floor-text">
          The Floor
        </h1>
        <p className="mt-4 text-base leading-7 text-floor-muted">
          Not perfection. Daily command. Set the baseline, then keep it.
        </p>

        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            {fieldLabel("Callsign")}
            <input
              aria-label="Callsign"
              className={inputClass()}
              value={draft.displayName}
              onChange={(event) => setDraft({ ...draft, displayName: event.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              {fieldLabel("Start")}
              <input
                className={inputClass()}
                type="number"
                value={draft.startWeight}
                onChange={(event) => setDraft({ ...draft, startWeight: Number(event.target.value) })}
              />
            </div>
            <div className="space-y-2">
              {fieldLabel("Goal")}
              <input
                className={inputClass()}
                type="number"
                value={draft.goalWeight}
                onChange={(event) => setDraft({ ...draft, goalWeight: Number(event.target.value) })}
              />
            </div>
          </div>
          <Button className="w-full" size="lg" onClick={() => onSave(draft)}>
            Enter Command
          </Button>
        </div>
      </Card>

      <Card className="mt-4">
        <Kicker>Optional Cloud Login</Kicker>
        <p className="mt-2 text-sm text-floor-muted">
          {hasSupabaseConfig
            ? "Use Supabase magic link auth when your project is connected."
            : "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable magic-link login."}
        </p>
        <div className="mt-4 flex gap-2">
          <input
            aria-label="Email"
            className={inputClass("min-w-0 flex-1")}
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <Button variant="secondary" onClick={sendMagicLink}>
            Send
          </Button>
        </div>
        {authMessage && <p className="mt-3 text-sm text-floor-muted">{authMessage}</p>}
      </Card>
    </main>
  );
}

function HomeScreen({
  state,
  score,
  weekGrade,
  message,
  onToggle,
  onCommandInput,
  onCheckIn,
  onGo,
  onEmergency
}: {
  state: AppState;
  score: number;
  weekGrade: string;
  message: string;
  onToggle: (partial: Partial<DailyLog>) => void;
  onCommandInput: (content: string) => void;
  onCheckIn: (mood: Mood) => void;
  onGo: (screen: Screen) => void;
  onEmergency: () => void;
}) {
  const [rawInput, setRawInput] = useState("");
  const [toolsOpen, setToolsOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [aiCoach, setAiCoach] = useState<null | {
    message: string;
    immediate_action: string;
    warning: string;
    pattern: string;
  }>(null);
  const [aiStatus, setAiStatus] = useState("");
  const today = getTodayLog(state.logs);
  const memory = deriveMemory(state);
  const dominant = currentDominantState(state, today);
  const commandStreak = streak(state.logs, (log) => scoreLog(log, state.profile).commandDay);
  const noSpiralStreak = streak(state.logs, (log) => noSpiral(log, state.profile));
  const completion = (score / Math.max(1, scoreLog(today, state.profile).possibleScore)) * 100;
  const possibleScore = scoreLog(today, state.profile).possibleScore;
  const dayNumber = today ? state.logs.length : state.logs.length + 1;
  const briefing = commandBriefing(state, today);
  const risk = salvageRisk(state, today);
  const coach = coachDirective(state, today);
  const nextAction = nextBestAction(state, today);
  const support = supportSnapshot(state);
  const insights = patternInsights(state).slice(0, 2);
  const lastInput = state.commandInputs.at(-1);
  const moduleOrder = (module: HomeModule) => {
    const index = state.profile.homeModules.indexOf(module);
    return index === -1 ? 999 : index;
  };

  async function askAiCoach() {
    setAiStatus("Calling constrained coach...");
    setAiCoach(null);
    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(state)
      });
      const data = await response.json();
      if (!response.ok) {
        setAiStatus(data.error ?? "AI coach unavailable.");
        return;
      }
      setAiCoach(data);
      setAiStatus("AI coach response received.");
    } catch {
      setAiStatus("AI coach failed. Local coach remains active.");
    }
  }

  function saveRawInput() {
    if (!rawInput.trim()) {
      return;
    }
    onCommandInput(rawInput);
    setRawInput("");
  }

  function runNextAction() {
    if (nextAction.target === "emergency") {
      onEmergency();
      return;
    }

    if (nextAction.target === "weight" || nextAction.target === "log") {
      onGo("log");
      return;
    }

    if (nextAction.target === "protein") {
      onToggle({ hitProtein: true });
      return;
    }

    if (nextAction.target === "calories") {
      onToggle({ hitCalories: true });
      return;
    }

    if (nextAction.target === "walk") {
      onToggle({ hitSteps: true });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {state.profile.homeModules.includes("daily_lens") && (
        <Card
          style={{ order: moduleOrder("daily_lens") }}
          className={cn(
            "overflow-hidden border-floor-gold/50 bg-gradient-to-br from-floor-panel via-[#17140d] to-floor-panel2 p-3",
            risk.active && "border-floor-danger/70 bg-floor-danger/10"
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Kicker>{dominant.label}</Kicker>
              <h2 className="mt-1 font-command text-5xl font-black uppercase leading-none tracking-[0.06em]">
                {score}/{possibleScore}
              </h2>
              <p className="mt-1 font-command text-sm font-bold uppercase tracking-[0.16em] text-floor-gold">
                Day {Math.max(dayNumber, 1)} · Hold the Floor
              </p>
            </div>
            <div className="grid size-16 shrink-0 place-items-center rounded-full border border-floor-border bg-black/30">
              <div
                className="grid size-[3.25rem] place-items-center rounded-full"
                style={{
                  background: `conic-gradient(#D4B44A ${completion}%, #2A2A2A 0)`
                }}
              >
                <div className="grid size-10 place-items-center rounded-full bg-floor-panel">
                  <span className="font-command text-xs font-black">{Math.round(completion)}%</span>
                </div>
              </div>
            </div>
          </div>
          <p className="mt-4 text-lg leading-7 text-floor-text">{message}</p>
          <div className="mt-3 rounded-2xl border border-floor-border bg-black/20 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Kicker>Daily Lens</Kicker>
                <p className="mt-1 font-command text-xl font-black uppercase tracking-[0.1em] text-floor-gold">{dominant.label}</p>
                <p className="mt-2 text-sm leading-6 text-floor-muted">{dominant.detail}</p>
              </div>
              <span className="max-w-[10rem] text-right text-xs uppercase tracking-[0.16em] text-floor-muted">
                One thing matters now.
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-floor-text">{dominant.next}</p>
            <p className="mt-3 border-t border-floor-border pt-3 text-sm leading-6 text-floor-muted">{memory.summary}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <MiniStat label="Window" value={memory.failureWindow} />
              <MiniStat label="Trigger" value={memory.trigger} />
              <MiniStat label="Rescue" value={memory.rescue} />
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-floor-border pt-3">
            <MiniStat label="Command" value={`${commandStreak}d`} />
            <MiniStat label="No Spiral" value={`${noSpiralStreak}d`} />
            <MiniStat label="Week" value={weekGrade} />
          </div>
        </Card>
      )}

      {state.profile.homeModules.includes("check_in") && (
        <Card style={{ order: moduleOrder("check_in") }} className="rounded-2xl border border-floor-border bg-black/20 p-3">
          <button className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setCheckInOpen((open) => !open)}>
            <div>
              <Kicker>Quick Check-In</Kicker>
              <p className="mt-1 text-sm leading-6 text-floor-muted">
                {today?.mood ? `Mood: ${today.mood}` : "Set the tone in one tap."}
              </p>
            </div>
            <span className="font-command text-xs uppercase tracking-[0.18em] text-floor-muted">
              {checkInOpen ? "Hide" : "Open"}
            </span>
          </button>
          {checkInOpen && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(["steady", "tired", "stressed", "ashamed", "hungry", "doubtful"] as Mood[]).map((mood) => (
                <button
                  key={mood}
                  className={cn(
                    "min-h-11 rounded-xl border px-3 font-command text-xs font-bold uppercase tracking-[0.14em]",
                    today?.mood === mood ? "border-floor-gold bg-floor-gold text-black" : "border-floor-border bg-black/20 text-floor-muted"
                  )}
                  onClick={() => onCheckIn(mood)}
                >
                  {mood.replace(/^\w/, (char) => char.toUpperCase())}
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {state.profile.homeModules.includes("next_action") && (
        <Card
          style={{ order: moduleOrder("next_action") }}
          className={cn(
            "border-floor-gold/70 p-3",
            nextAction.urgency === "critical" && "border-floor-danger/70 bg-floor-danger/10"
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Kicker>What Matters Now</Kicker>
              <h3 className="mt-1 font-command text-2xl font-black uppercase tracking-[0.09em]">{nextAction.label}</h3>
              <p className="mt-2 text-sm leading-6 text-floor-muted">{nextAction.detail}</p>
            </div>
            <Button
              className="shrink-0 px-4"
              variant={nextAction.urgency === "critical" ? "danger" : "primary"}
              onClick={runNextAction}
            >
              Execute
            </Button>
          </div>
        </Card>
      )}

      {state.profile.homeModules.includes("floor") && (
        <div style={{ order: moduleOrder("floor") }} className="space-y-3">
          <Card className="p-3">
            <div className="flex items-center justify-between">
              <Kicker>The Floor</Kicker>
              <span className="font-command text-[10px] font-bold uppercase tracking-[0.18em] text-floor-muted">
                Minimum Behaviors
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {state.profile.floorWeighEnabled && (
                <FloorChip
                  label="Weigh"
                  done={typeof today?.weight === "number"}
                  detail={typeof today?.weight === "number" ? `${today.weight} lb` : "open"}
                  onClick={() => onGo("log")}
                />
              )}
              {state.profile.floorProteinEnabled && (
                <FloorChip
                  label={state.profile.floorProteinLabel}
                  done={today?.hitProtein ?? false}
                  detail={state.profile.proteinTarget ? `${state.profile.proteinTarget}g` : "target"}
                  onClick={() => onToggle({ hitProtein: !today?.hitProtein })}
                />
              )}
              {state.profile.floorCaloriesEnabled && (
                <FloorChip
                  label={state.profile.floorCaloriesLabel}
                  done={today?.hitCalories ?? false}
                  detail="no junk"
                  onClick={() => onToggle({ hitCalories: !today?.hitCalories })}
                />
              )}
              {state.profile.floorStepsEnabled && (
                <FloorChip
                  label={state.profile.floorStepsLabel}
                  done={today?.hitSteps ?? false}
                  detail={`${Math.round(state.profile.stepTarget / 1000)}k steps`}
                  onClick={() => onToggle({ hitSteps: !today?.hitSteps })}
                />
              )}
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-2">
            <Button size="lg" onClick={() => onGo("log")}>
              Log Today
            </Button>
            <Button size="lg" variant="danger" onClick={onEmergency}>
              I&apos;m About to Break
            </Button>
          </div>
        </div>
      )}

      {state.profile.homeModules.includes("stats") && (
        <Card style={{ order: moduleOrder("stats") }} className="p-3">
          <div className="flex items-center justify-between">
            <Kicker>Command Stats</Kicker>
            <span className="font-command text-[10px] font-bold uppercase tracking-[0.18em] text-floor-muted">
              Streaks
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-floor-border pt-3">
            <MiniStat label="Command" value={`${commandStreak}d`} />
            <MiniStat label="No Spiral" value={`${noSpiralStreak}d`} />
            <MiniStat label="Week" value={weekGrade} />
          </div>
        </Card>
      )}

      {state.profile.homeModules.includes("coach_tools") && (
        <Card style={{ order: moduleOrder("coach_tools") }} className="p-3">
          <button
            className="flex min-h-12 w-full items-center justify-between rounded-xl px-2 text-left"
            onClick={() => setToolsOpen((open) => !open)}
          >
            <span>
              <span className="block font-command text-xs font-bold uppercase tracking-[0.22em] text-floor-gold">
                Coach Tools
              </span>
              <span className="mt-1 block text-sm text-floor-muted">
                Briefing, AI coach, intake, patterns
              </span>
            </span>
            <span className="font-command text-xs uppercase tracking-[0.18em] text-floor-muted">
              {toolsOpen ? "Hide" : "Open"}
            </span>
          </button>

          {toolsOpen && (
            <div className="mt-3 space-y-3 border-t border-floor-border pt-3">
              <div className="rounded-xl border border-floor-border bg-black/20 p-3">
                <BriefLine label={risk.active ? "Salvage" : briefing.label} value={risk.active ? risk.action : briefing.countermeasure} />
                <div className="mt-3">
                  <BriefLine label="Support" value={`${support.goal} · ${support.protocol}`} />
                </div>
                <div className="mt-3">
                  <BriefLine label="Strength" value={support.strength} />
                </div>
              </div>

              <div className="rounded-xl border border-floor-border bg-black/20 p-3">
                <BriefLine label={coach.title} value={coach.message} />
                <Button className="mt-3 w-full" variant="secondary" onClick={askAiCoach}>
                  Ask AI Coach
                </Button>
                {aiStatus && <p className="mt-3 text-xs text-floor-muted">{aiStatus}</p>}
                {aiCoach && (
                  <div className="mt-3 rounded-xl border border-floor-border bg-black/20 p-3">
                    <BriefLine label="AI Message" value={aiCoach.message} />
                    <div className="mt-3">
                      <BriefLine label="Action" value={aiCoach.immediate_action} />
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-floor-border bg-black/20 p-3">
                <Kicker>Command Intake</Kicker>
                <textarea
                  aria-label="Command Intake"
                  className={inputClass("mt-3 min-h-24 py-3")}
                  placeholder="enemy: I negotiate with cravings after 9 PM"
                  value={rawInput}
                  onChange={(event) => setRawInput(event.target.value)}
                />
                <Button className="mt-3 w-full" variant="secondary" onClick={saveRawInput}>
                  Codify Input
                </Button>
                <p className="mt-3 text-sm leading-6 text-floor-muted">{commandInputRead(lastInput)}</p>
              </div>

              {insights.length > 0 && (
                <div className="rounded-xl border border-floor-border bg-black/20 p-3">
                  <Kicker>Known Enemies</Kicker>
                  <div className="mt-3 space-y-2">
                    {insights.map((insight) => (
                      <p key={insight.title} className="text-sm leading-6 text-floor-muted">
                        {insight.title}: {insight.countermeasure}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function BriefLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-command text-[10px] font-bold uppercase tracking-[0.2em] text-floor-gold">{label}</p>
      <p className="mt-1 text-floor-muted">{value}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-floor-border bg-black/20 px-2 py-2 text-center">
      <p className="font-command text-[9px] uppercase tracking-[0.16em] text-floor-muted">{label}</p>
      <p className="mt-1 font-command text-sm font-black uppercase tracking-[0.08em] text-floor-gold">{value}</p>
    </div>
  );
}

function FloorChip({
  label,
  done,
  detail,
  onClick
}: {
  label: string;
  done: boolean;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        "min-h-20 rounded-2xl border p-3 text-left transition active:scale-[0.99]",
        done ? "border-floor-success/70 bg-floor-success/15" : "border-floor-border bg-black/20"
      )}
      onClick={onClick}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-command text-sm font-black uppercase tracking-[0.16em]">{label}</span>
        <span
          className={cn(
            "grid size-6 place-items-center rounded-full border",
            done ? "border-floor-success bg-floor-success text-black" : "border-floor-border text-floor-muted"
          )}
        >
          {done ? <Check size={14} /> : null}
        </span>
      </span>
      <span className={cn("mt-2 block text-sm", done ? "text-floor-success" : "text-floor-muted")}>
        {done ? "done" : detail}
      </span>
    </button>
  );
}

function DailyLogScreen({
  log,
  profile,
  selectedDate,
  setSelectedDate,
  onSave,
  onGo
}: {
  log: DailyLog;
  profile: Profile;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  onSave: (logDate: string, partial: Partial<DailyLog>) => void;
  onGo: (screen: Screen) => void;
}) {
  const [draft, setDraft] = useState<DailyLog>(log);
  const dailyScore = scoreLog(draft, profile);
  const currentScore = dailyScore.score;

  useEffect(() => {
    setDraft(log);
  }, [log]);

  function save() {
    onSave(draft.logDate, draft);
    onGo("home");
  }

  function patchDraft(partial: Partial<DailyLog>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  function shiftDate(days: number) {
    const [year, month, day] = selectedDate.split("-").map(Number);
    setSelectedDate(todayKey(addDays(new Date(year, month - 1, day), days)));
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center justify-between gap-3">
          <button className="grid size-10 place-items-center rounded-xl border border-floor-border text-floor-muted" onClick={() => shiftDate(-1)}>
            <ChevronLeft size={18} />
          </button>
          <div className="text-center">
            <Kicker>Daily Log</Kicker>
            <h2 className="mt-2 font-command text-3xl font-black uppercase tracking-[0.1em]">
              {currentScore}/{dailyScore.possibleScore} Complete
            </h2>
            <p className="mt-1 text-sm text-floor-muted">{displayDate(draft.logDate)}</p>
          </div>
          <button
            className="grid size-10 place-items-center rounded-xl border border-floor-border text-floor-muted disabled:opacity-30"
            disabled={selectedDate >= todayKey()}
            onClick={() => shiftDate(1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <p className="mt-3 text-floor-muted">Log honestly. The record matters more than the mood.</p>
      </Card>

      <Card className="space-y-4">
        <div className="space-y-2">
          {fieldLabel("Morning Weight")}
          <input
            aria-label="Morning Weight"
            className={inputClass()}
            type="number"
            inputMode="decimal"
            placeholder="235"
            value={draft.weight ?? ""}
            onChange={(event) =>
              patchDraft({
                weight: event.target.value ? Number(event.target.value) : undefined
              })
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-3">
          {profile.floorProteinEnabled && <CheckRow label={`Hit ${profile.floorProteinLabel}`} checked={draft.hitProtein} onChange={() => patchDraft({ hitProtein: !draft.hitProtein })} />}
          {profile.floorCaloriesEnabled && (
            <CheckRow
              label={profile.floorCaloriesLabel}
              checked={draft.hitCalories}
              onChange={() => patchDraft({ hitCalories: !draft.hitCalories })}
            />
          )}
          {profile.floorStepsEnabled && <CheckRow label={profile.floorStepsLabel} checked={draft.hitSteps} onChange={() => patchDraft({ hitSteps: !draft.hitSteps })} />}
          <CheckRow
            label="Salvaged the day"
            checked={draft.salvagedDay}
            onChange={() => patchDraft({ salvagedDay: !draft.salvagedDay })}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-2">
            {fieldLabel("Protein")}
            <input
              className={inputClass()}
              type="number"
              value={draft.protein ?? ""}
              onChange={(event) => patchDraft({ protein: event.target.value ? Number(event.target.value) : undefined })}
            />
          </div>
          <div className="space-y-2">
            {fieldLabel("Calories")}
            <input
              className={inputClass()}
              type="number"
              value={draft.calories ?? ""}
              onChange={(event) => patchDraft({ calories: event.target.value ? Number(event.target.value) : undefined })}
            />
          </div>
          <div className="space-y-2">
            {fieldLabel("Steps")}
            <input
              className={inputClass()}
              type="number"
              value={draft.steps ?? ""}
              onChange={(event) => patchDraft({ steps: event.target.value ? Number(event.target.value) : undefined })}
            />
          </div>
        </div>

        <div className="space-y-2">
          {fieldLabel("Mood")}
          <div className="grid grid-cols-2 gap-2">
            {moods.map((mood) => (
              <button
                key={mood}
                className={cn(
                  "rounded-xl border px-3 py-2 text-left font-command text-xs font-bold uppercase tracking-[0.14em]",
                  draft.mood === mood
                    ? "border-floor-gold bg-floor-gold text-black"
                    : "border-floor-border bg-black/20 text-floor-muted"
                )}
                onClick={() => patchDraft({ mood })}
              >
                {mood}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {fieldLabel("Primary Trigger")}
          <div className="grid grid-cols-2 gap-2">
            {triggers.map((trigger) => (
              <button
                key={trigger}
                className={cn(
                  "rounded-xl border px-3 py-2 text-left font-command text-xs font-bold uppercase tracking-[0.14em]",
                  draft.primaryTrigger === trigger
                    ? "border-floor-gold bg-floor-gold text-black"
                    : "border-floor-border bg-black/20 text-floor-muted"
                )}
                onClick={() => patchDraft({ primaryTrigger: trigger })}
              >
                {trigger.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <RangeField
            label="Sleep"
            value={draft.sleepQuality}
            onChange={(sleepQuality) => patchDraft({ sleepQuality })}
          />
          <RangeField
            label="Pain"
            value={draft.painLevel}
            onChange={(painLevel) => patchDraft({ painLevel })}
          />
          <RangeField
            label="Craving"
            value={draft.cravingIntensity}
            onChange={(cravingIntensity) => patchDraft({ cravingIntensity })}
          />
        </div>

        <div className="space-y-2">
          {fieldLabel("Notes")}
          <textarea
            className={inputClass("min-h-28 py-3")}
            placeholder="What tried to pull you off the floor?"
            value={draft.notes ?? ""}
            onChange={(event) => patchDraft({ notes: event.target.value })}
          />
        </div>

        <div className="space-y-3 rounded-2xl border border-floor-border bg-black/20 p-3">
          <Kicker>Evening Debrief</Kicker>
          <div className="space-y-2">
            {fieldLabel("What tried to pull you off?")}
            <input
              className={inputClass()}
              placeholder="Late-night drift, stress, pain, boredom..."
              value={draft.threat ?? ""}
              onChange={(event) => patchDraft({ threat: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            {fieldLabel("What story were you telling?")}
            <input
              className={inputClass()}
              placeholder="I already messed up, this won't work..."
              value={draft.story ?? ""}
              onChange={(event) => patchDraft({ story: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            {fieldLabel("Win / strength shown")}
            <input
              className={inputClass()}
              placeholder="I logged honestly. I walked anyway. I stopped the spiral."
              value={draft.win ?? ""}
              onChange={(event) => patchDraft({ win: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            {fieldLabel("Lesson")}
            <input
              className={inputClass()}
              placeholder="Low protein makes night harder. Stress needs movement."
              value={draft.lesson ?? ""}
              onChange={(event) => patchDraft({ lesson: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            {fieldLabel("Tomorrow's countermeasure")}
            <input
              className={inputClass()}
              placeholder="Protein before 8 PM. Walk before deciding."
              value={draft.countermeasure ?? ""}
              onChange={(event) => patchDraft({ countermeasure: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            {fieldLabel("First move tomorrow")}
            <input
              className={inputClass()}
              placeholder="Weigh in immediately."
              value={draft.tomorrowPlan ?? ""}
              onChange={(event) => patchDraft({ tomorrowPlan: event.target.value })}
            />
          </div>
        </div>

        {currentScore <= 1 && (
          <div className="rounded-xl border border-floor-danger/50 bg-floor-danger/10 p-3">
            <p className="font-command text-sm font-bold uppercase tracking-[0.16em] text-floor-gold">Can this day be salvaged?</p>
            <p className="mt-2 text-sm text-floor-muted">
              Walk 10 minutes. Hit protein at the next meal. No further junk. Not perfect. Not lost.
            </p>
          </div>
        )}

        <Button size="lg" className="w-full" onClick={save}>
          Save Log
        </Button>
      </Card>
    </div>
  );
}

function CheckRow({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      className="flex items-center justify-between rounded-xl border border-floor-border bg-black/20 p-3 text-left"
      onClick={onChange}
    >
      <span className="font-command text-sm font-bold uppercase tracking-[0.16em]">{label}</span>
      <span
        className={cn(
          "grid size-8 place-items-center rounded-full border",
          checked ? "border-floor-success bg-floor-success text-black" : "border-floor-border text-floor-muted"
        )}
      >
        {checked ? <Check size={16} /> : null}
      </span>
    </button>
  );
}

function RangeField({
  label,
  value,
  onChange
}: {
  label: string;
  value?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-2">
      {fieldLabel(label)}
      <div className="rounded-xl border border-floor-border bg-black/20 p-3">
        <input
          className="w-full accent-floor-gold"
          type="range"
          min={0}
          max={10}
          value={value ?? 0}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <p className="mt-1 text-center font-command text-xl font-black text-floor-gold">{value ?? 0}</p>
      </div>
    </div>
  );
}

function EmergencyScreen({
  state,
  activeUrge,
  setActiveUrge,
  onLogUrge,
  onSalvage
}: {
  state: AppState;
  activeUrge: UrgeType | null;
  setActiveUrge: (urge: UrgeType | null) => void;
  onLogUrge: (urgeType: UrgeType, actionTaken?: string) => void;
  onSalvage: () => void;
}) {
  if (activeUrge) {
    return (
      <Intervention
        urge={activeUrge}
        onBack={() => setActiveUrge(null)}
        safeReplacements={state.profile.safeReplacements}
        preferredEmergencyAction={state.profile.preferredEmergencyAction}
        onLogUrge={onLogUrge}
        onSalvage={onSalvage}
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card className="border-floor-danger/60">
        <Kicker>Emergency Mode</Kicker>
        <h2 className="mt-2 font-command text-4xl font-black uppercase tracking-[0.08em]">I&apos;m About to Break</h2>
        <p className="mt-4 text-floor-muted">
          This screen exists to add friction between impulse and surrender. Pick the actual threat.
        </p>
      </Card>
      <div className="grid gap-3">
        {(Object.keys(URGE_LABELS) as UrgeType[]).map((urge) => (
          <Button
            key={urge}
            className="justify-start text-left"
            size="lg"
            variant={urge === "messed_up" ? "danger" : "secondary"}
            onClick={() => {
              setActiveUrge(urge);
              onLogUrge(urge);
            }}
          >
            {URGE_LABELS[urge]}
          </Button>
        ))}
      </div>
    </div>
  );
}

function Intervention({
  urge,
  onBack,
  safeReplacements,
  preferredEmergencyAction,
  onLogUrge,
  onSalvage
}: {
  urge: UrgeType;
  onBack: () => void;
  safeReplacements: string[];
  preferredEmergencyAction: string;
  onLogUrge: (urgeType: UrgeType, actionTaken?: string) => void;
  onSalvage: () => void;
}) {
  const [timer, setTimer] = useState(0);
  const minutes = Math.floor(timer / 60);
  const seconds = `${timer % 60}`.padStart(2, "0");
  const script = interventionScript(urge);

  useEffect(() => {
    if (timer <= 0) {
      return;
    }
    const id = window.setInterval(() => setTimer((current) => current - 1), 1000);
    return () => window.clearInterval(id);
  }, [timer]);

  function startSprint(action: string) {
    setTimer(600);
    onLogUrge(urge, action);
  }

  return (
    <div className="space-y-4">
      <Card className="border-floor-danger/60">
        <button className="mb-4 text-sm text-floor-muted underline underline-offset-4" onClick={onBack}>
          Back to emergency choices
        </button>
        <Kicker>{URGE_LABELS[urge]}</Kicker>
        <h2 className="mt-2 font-command text-3xl font-black uppercase tracking-[0.08em]">{script.title}</h2>
        <p className="mt-4 whitespace-pre-line text-lg leading-8 text-floor-text">{script.body}</p>
      </Card>

      {timer > 0 && (
        <Card className="text-center">
          <Kicker>Command Sprint Active</Kicker>
          <p className="mt-2 font-command text-6xl font-black tracking-[0.08em] text-floor-gold">
            {minutes}:{seconds}
          </p>
          <p className="mt-3 text-floor-muted">The urge can exist. You do not have to obey it.</p>
        </Card>
      )}

      <Card>
        <div className="grid gap-3">
          {script.actions.map((action) => (
            <Button key={action.label} variant={action.variant ?? "secondary"} size="lg" onClick={() => action.run(startSprint, onSalvage)}>
              {action.label}
            </Button>
          ))}
        </div>
      </Card>

      {urge === "junk" && (
        <Card>
          <Kicker>Safe Replacement</Kicker>
          <div className="mt-3 grid gap-2">
            {safeReplacements.map((food) => (
              <button
                key={food}
                className="rounded-xl border border-floor-border bg-black/20 p-3 text-left text-sm text-floor-muted"
                onClick={() => onLogUrge(urge, `safe_replacement:${food}`)}
              >
                {food}
              </button>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <p className="whitespace-pre-line text-base leading-7 text-floor-muted">{script.footer}</p>
        <p className="mt-3 border-t border-floor-border pt-3 text-sm text-floor-text">
          Personal default: {preferredEmergencyAction}
        </p>
      </Card>
    </div>
  );
}

function interventionScript(urge: UrgeType) {
  const sprint = (label: string): InterventionAction => ({
    label,
    run: (start: (action: string) => void) => start(label.toLowerCase().replaceAll(" ", "_"))
  });

  const logOnly = (label: string, action: string): InterventionAction => ({
    label,
    run: (_start: (action: string) => void, salvage: () => void) => {
      if (action === "salvage") {
        salvage();
      }
    },
    variant: action === "salvage" ? ("success" as const) : ("secondary" as const)
  });

  if (urge === "junk") {
    return {
      title: "Pause. Fork in the Road.",
      body: "You do not need to win the next 6 months right now.\nYou only need to win the next 10 minutes.",
      actions: [sprint("Delay 10 Minutes"), sprint("Walk 10 Minutes"), sprint("Log the Urge")],
      footer:
        "You are not hungry for junk.\nYou are hungry for relief.\nRelief is not command.\nWalk for 10 minutes. Then decide."
    };
  }

  if (urge === "messed_up") {
    return {
      title: "Damage Control Mode.",
      body: "You do not need to punish yourself.\nYou need to stop the bleeding.",
      actions: [sprint("Drink Water"), sprint("Walk 10 Minutes"), logOnly("Salvage the Day", "salvage")],
      footer:
        "A bad meal is not a failed day.\nA failed day is when you surrender the rest of the day."
    };
  }

  if (urge === "procrastinating") {
    return {
      title: "Stop Negotiating.",
      body: "You are negotiating with resistance. Stop negotiating.\nPick the smallest next action.",
      actions: [
        sprint("Walk for 10 Minutes"),
        sprint("Log Today's Score"),
        sprint("Prep One Protein Meal"),
        sprint("Clean Kitchen 5 Minutes"),
        sprint("Do One Work Sprint")
      ],
      footer: "You do not need motivation.\nYou need motion.\nMotion came back online."
    };
  }

  if (urge === "doubt") {
    return {
      title: "Evidence Required.",
      body: "Belief is not required today.\nEvidence is required.\nExecute the floor and let the evidence accumulate.",
      actions: [sprint("Get One Point Now"), sprint("Read Evidence Log"), sprint("Walk 10 Minutes")],
      footer: "You are not trying to feel transformed.\nYou are building a record that makes doubt look stupid."
    };
  }

  if (urge === "low_mood") {
    return {
      title: "No Trial Today.",
      body: "You are not disgusting. You are overwhelmed.\nBut you still have to act.",
      actions: [sprint("Drink Water"), sprint("Go Outside 10 Minutes"), sprint("Log One Honest Note")],
      footer: "The floor is small on purpose. Keep the small promise."
    };
  }

  if (urge === "angry_stressed") {
    return {
      title: "Pressure Is Not Permission.",
      body: "Stress wants a release valve.\nFood is the old valve.\nCommand chooses a better one.",
      actions: [sprint("Walk Hard 10 Minutes"), sprint("Cold Water Reset"), sprint("Protein Before Anything Else")],
      footer: "Anger can move through the body without becoming a binge."
    };
  }

  return {
    title: "Do Not Vote Against Yourself.",
    body: "The skip is never neutral.\nIt teaches drift.\nShrink the task until obedience is possible.",
    actions: [sprint("Log One Point"), sprint("Walk 10 Minutes"), sprint("Protein First")],
    footer: "You do not need a heroic day. You need a non-zero day."
  };
}

function ProgressScreen({ state }: { state: AppState }) {
  const points = totalPoints(state.logs, state.profile);
  const level = currentLevel(points);
  const week = rollingWeek(state.logs, state.profile);
  const weight = weightStats(state.logs, state.profile);
  const commandStreak = streak(state.logs, (log) => scoreLog(log, state.profile).commandDay);
  const perfectStreak = streak(state.logs, (log) => scoreLog(log, state.profile).perfectDay);
  const noSpiralStreak = streak(state.logs, (log) => noSpiral(log, state.profile));
  const insights = patternInsights(state);
  const review = weeklyReview(state);
  const lastLog = state.logs.at(-1);
  const chartData = lastNDays(14).map((day) => {
    const log = state.logs.find((entry) => entry.logDate === day);
    return {
      day: displayDate(day),
      score: scoreLog(log, state.profile).score,
      weight: log?.weight
    };
  });

  return (
    <div className="space-y-4">
      <Card>
        <Kicker>Progress</Kicker>
        <h2 className="mt-2 font-command text-3xl font-black uppercase tracking-[0.1em]">{level.name}</h2>
        <p className="mt-3 text-floor-muted">
          {points} total points. Weekly target is {week.target} out of {week.maxPoints}. Current rolling week: {week.points}/{week.maxPoints}, {week.grade}.
        </p>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        <MetricTile icon={Flame} label="Command" value={`${commandStreak}d`} />
        <MetricTile icon={Trophy} label="Perfect" value={`${perfectStreak}d`} />
        <MetricTile icon={Shield} label="No Spiral" value={`${noSpiralStreak}d`} />
      </div>

      <Card>
        <Kicker>Operational Read</Kicker>
        <p className="mt-3 text-floor-muted">{debriefSummary(lastLog, state.profile)}</p>
        {insights.length > 0 ? (
          <div className="mt-4 space-y-3">
            {insights.slice(0, 3).map((insight) => (
              <div key={insight.title} className="rounded-xl border border-floor-border bg-black/20 p-3">
                <p className="font-command text-sm font-bold uppercase tracking-[0.16em] text-floor-gold">{insight.title}</p>
                <p className="mt-2 text-sm text-floor-muted">{insight.detail}</p>
                <p className="mt-2 text-sm text-floor-text">{insight.countermeasure}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-floor-muted">No strong pattern yet. Keep logging until the enemy exposes itself.</p>
        )}
      </Card>

      <Card className="border-floor-gold/50">
        <Kicker>Weekly Review</Kicker>
        <h3 className="mt-2 font-command text-2xl font-black uppercase tracking-[0.1em]">{review.title}</h3>
        <div className="mt-4 space-y-3">
          <BriefLine label="Read" value={review.read} />
          <BriefLine label="Keep" value={review.keep} />
          <BriefLine label="Fix" value={review.fix} />
          <BriefLine label="Order" value={review.order} />
        </div>
      </Card>

      <Card>
        <Kicker>Weight Trend</Kicker>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <Stat label="Latest" value={weight.latest ? `${weight.latest.toFixed(1)}` : "--"} />
          <Stat label="7-Day Avg" value={weight.sevenDayAverage ? `${weight.sevenDayAverage.toFixed(1)}` : "--"} />
          <Stat label="Lost" value={`${weight.totalLost.toFixed(1)}`} />
        </div>
        <div className="mt-5 h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid stroke="#2A2A2A" strokeDasharray="4 4" />
              <XAxis dataKey="day" stroke="#A8A29E" tick={{ fontSize: 11 }} />
              <YAxis stroke="#A8A29E" tick={{ fontSize: 11 }} width={32} />
              <Tooltip contentStyle={{ background: "#151515", border: "1px solid #2A2A2A", color: "#F5F1E8" }} />
              <Line type="monotone" dataKey="weight" stroke="#D4B44A" strokeWidth={3} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <Kicker>Score Pattern</Kicker>
        <div className="mt-5 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <CartesianGrid stroke="#2A2A2A" strokeDasharray="4 4" />
              <XAxis dataKey="day" stroke="#A8A29E" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, scoreLog(undefined, state.profile).possibleScore]} stroke="#A8A29E" tick={{ fontSize: 11 }} width={24} />
              <Tooltip contentStyle={{ background: "#151515", border: "1px solid #2A2A2A", color: "#F5F1E8" }} />
              <Area type="stepAfter" dataKey="score" stroke="#65A30D" fill="#65A30D33" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <Kicker>Milestones</Kicker>
        <div className="mt-3 space-y-2">
          {MILESTONES.map((milestone) => {
            const breached = typeof weight.latest === "number" && weight.latest <= milestone.weight;
            return (
              <div key={milestone.weight} className="flex items-center justify-between rounded-xl border border-floor-border bg-black/20 p-3">
                <div>
                  <p className="font-command text-sm font-bold uppercase tracking-[0.16em]">{milestone.weight}</p>
                  <p className="text-sm text-floor-muted">{milestone.label}</p>
                </div>
                <span className={cn("font-command text-xs uppercase tracking-[0.18em]", breached ? "text-floor-success" : "text-floor-muted")}>
                  {breached ? "breached" : "ahead"}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function EvidenceScreen({ state }: { state: AppState }) {
  const weight = weightStats(state.logs, state.profile);
  const lies = evidenceAgainstLies(state);
  const strengths = strengthMirror(state);
  const winLessons = recentWinLessons(state);
  const stats = [
    ["Days tracked", state.logs.length],
    ["Total points", totalPoints(state.logs, state.profile)],
    ["Walks completed", state.logs.filter((log) => log.hitSteps).length],
    ["Command days", state.logs.filter((log) => scoreLog(log, state.profile).commandDay).length],
    ["Salvaged days", state.logs.filter((log) => log.salvagedDay).length],
    ["Pounds down", weight.totalLost.toFixed(1)],
    ["Longest no-spiral", longestStreak(state.logs, (log) => noSpiral(log, state.profile))],
    ["Resisted junk", state.urges.filter((urge) => urge.urgeType === "junk" && urge.resolved).length],
    ["Logged despite shame", state.logs.filter((log) => log.loggedDespiteShame).length]
  ];

  return (
    <div className="space-y-4">
      <Card>
        <Kicker>Evidence Log</Kicker>
        <h2 className="mt-2 font-command text-3xl font-black uppercase tracking-[0.1em]">Doubt Meets Record</h2>
        <p className="mt-3 text-floor-muted">
          You are not trying to feel transformed. You are building a record that makes doubt look stupid.
        </p>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        {stats.map(([label, value]) => (
          <Card key={label} className="p-3">
            <p className="font-command text-[10px] uppercase tracking-[0.2em] text-floor-muted">{label}</p>
            <p className="mt-2 font-command text-3xl font-black text-floor-gold">{value}</p>
          </Card>
        ))}
      </div>
      <Card>
        <Kicker>Lies vs Record</Kicker>
        <div className="mt-3 space-y-3">
          {lies.map((item) => (
            <div key={item.lie} className="rounded-xl border border-floor-border bg-black/20 p-3">
              <p className="font-command text-xs font-bold uppercase tracking-[0.18em] text-floor-danger">Lie: {item.lie}</p>
              <p className="mt-2 text-sm leading-6 text-floor-text">Evidence: {item.evidence}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card className="border-floor-gold/50">
        <Kicker>Strength Mirror</Kicker>
        <div className="mt-3 space-y-3">
          {strengths.map((item) => (
            <div key={item.strength} className="rounded-xl border border-floor-border bg-black/20 p-3">
              <p className="font-command text-xs font-bold uppercase tracking-[0.18em] text-floor-gold">{item.strength}</p>
              <p className="mt-2 text-sm leading-6 text-floor-text">{item.proof}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <Kicker>Win / Lesson Log</Kicker>
        {winLessons.length > 0 ? (
          <div className="mt-3 space-y-3">
            {winLessons.map((entry) => (
              <div key={`${entry.date}-${entry.win}-${entry.lesson}`} className="rounded-xl border border-floor-border bg-black/20 p-3">
                <p className="font-command text-xs font-bold uppercase tracking-[0.18em] text-floor-gold">{entry.date}</p>
                {entry.win && <p className="mt-2 text-sm leading-6 text-floor-text">Win: {entry.win}</p>}
                {entry.lesson && <p className="mt-2 text-sm leading-6 text-floor-muted">Lesson: {entry.lesson}</p>}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-floor-muted">No wins or lessons logged yet. Add them in the evening debrief.</p>
        )}
      </Card>
      <Card>
        <Kicker>Captured Doctrine</Kicker>
        {state.commandInputs.length > 0 ? (
          <div className="mt-3 space-y-3">
            {state.commandInputs.slice(-5).reverse().map((input) => (
              <div key={input.id} className="rounded-xl border border-floor-border bg-black/20 p-3">
                <p className="text-sm leading-6 text-floor-text">{input.content}</p>
                <p className="mt-2 text-xs text-floor-muted">{commandInputRead(input)}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-floor-muted">No doctrine captured yet. Use Command Intake on Home.</p>
        )}
      </Card>
    </div>
  );
}

function RulesScreen({ profile }: { profile: Profile }) {
  const rules = [...new Set([...profile.personalRules, ...RULES])].filter(Boolean);

  return (
    <div className="space-y-4">
      <Card>
        <Kicker>Constitution</Kicker>
        <h2 className="mt-2 font-command text-3xl font-black uppercase tracking-[0.1em]">Rules of Command</h2>
      </Card>
      <Card className="border-floor-gold/50">
        <Kicker>Mission</Kicker>
        <p className="mt-3 text-lg leading-8 text-floor-text">{profile.mission}</p>
        <p className="mt-4 text-sm leading-6 text-floor-muted">{profile.identityStatement}</p>
        <p className="mt-4 border-t border-floor-border pt-4 text-sm leading-6 text-floor-muted">
          Stakes: {profile.stakes}
        </p>
      </Card>
      <Card>
        <Kicker>Goal Stack</Kicker>
        <div className="mt-3 space-y-2">
          {profile.goalStack.map((goal, index) => (
            <p key={goal} className="rounded-xl border border-floor-border bg-black/20 p-3 text-sm text-floor-muted">
              {index + 1}. {goal}
            </p>
          ))}
        </div>
      </Card>
      <Card>
        <Kicker>Strengths</Kicker>
        <div className="mt-3 space-y-2">
          {profile.strengths.map((strength) => (
            <p key={strength} className="rounded-xl border border-floor-border bg-black/20 p-3 text-sm text-floor-muted">
              {strength}
            </p>
          ))}
        </div>
      </Card>
      <div className="space-y-3">
        {rules.map((rule, index) => (
          <Card key={rule} className="flex gap-3">
            <span className="font-command text-2xl font-black text-floor-gold">{index + 1}</span>
            <p className="text-lg leading-8 text-floor-text">{rule}</p>
          </Card>
        ))}
      </div>
      <Card>
        <Kicker>Known Enemies</Kicker>
        <div className="mt-3 space-y-2">
          {profile.knownEnemies.map((enemy) => (
            <p key={enemy} className="rounded-xl border border-floor-border bg-black/20 p-3 text-sm text-floor-muted">
              {enemy}
            </p>
          ))}
        </div>
      </Card>
    </div>
  );
}

function SettingsScreen({
  state,
  profile,
  onSave,
  onReplaceState
}: {
  state: AppState;
  profile: Profile;
  onSave: (profile: Profile) => void;
  onReplaceState: (state: AppState) => void;
}) {
  const [draft, setDraft] = useState(profile);
  const [personalRulesText, setPersonalRulesText] = useState(linesToText(profile.personalRules));
  const [knownEnemiesText, setKnownEnemiesText] = useState(linesToText(profile.knownEnemies));
  const [goalStackText, setGoalStackText] = useState(linesToText(profile.goalStack));
  const [strengthsText, setStrengthsText] = useState(linesToText(profile.strengths));
  const [safeReplacementsText, setSafeReplacementsText] = useState(linesToText(profile.safeReplacements));
  const [personalMantrasText, setPersonalMantrasText] = useState(linesToText(profile.personalMantras));
  const [ifThenPlansText, setIfThenPlansText] = useState(linesToText(profile.ifThenPlans));
  const [section, setSection] = useState<"mode" | "home" | "targets" | "identity" | "memory" | "doctrine" | "system">("mode");
  const [syncStatus, setSyncStatus] = useState("");
  const [backupStatus, setBackupStatus] = useState("");
  const [systemStatus, setSystemStatus] = useState("");

  function saveSettings() {
    const possibleScore = [
      draft.floorWeighEnabled,
      draft.floorProteinEnabled,
      draft.floorCaloriesEnabled,
      draft.floorStepsEnabled
    ].filter(Boolean).length || 1;

    onSave({
      ...draft,
      proteinTarget: clampNumber(draft.proteinTarget, 0, 400, 150),
      calorieTarget: clampNumber(draft.calorieTarget, 0, 10_000, 2300),
      stepTarget: clampNumber(draft.stepTarget, 0, 50_000, 7000),
      commandDayTarget: clampNumber(draft.commandDayTarget, 1, possibleScore, Math.min(3, possibleScore)),
      weeklyPointTarget: clampNumber(draft.weeklyPointTarget, 1, possibleScore * 7, Math.min(22, possibleScore * 7)),
      floorProteinLabel: draft.floorProteinLabel.trim() || "Protein",
      floorCaloriesLabel: draft.floorCaloriesLabel.trim() || "Bounds",
      floorStepsLabel: draft.floorStepsLabel.trim() || "Walk",
      personalRules: textToLines(personalRulesText),
      knownEnemies: textToLines(knownEnemiesText),
      goalStack: textToLines(goalStackText),
      strengths: textToLines(strengthsText),
      safeReplacements: textToLines(safeReplacementsText),
      personalMantras: textToLines(personalMantrasText),
      ifThenPlans: textToLines(ifThenPlansText),
      homeModules: normalizeHomeModules(draft.homeModules),
      homeLayoutPreset: inferHomeLayoutPreset(draft.homeModules)
    });
  }

  async function syncNow() {
    setSyncStatus("Syncing...");
    const result = await syncToSupabase(state);
    setSyncStatus(result.message);
  }

  async function pullNow() {
    setSyncStatus("Pulling...");
    const result = await loadFromSupabase();
    if (result.ok && result.state) {
      onReplaceState(result.state);
    }
    setSyncStatus(result.message);
  }

  async function checkSystem() {
    try {
      const response = await fetch("/api/status");
      const status = await response.json();
      let dbStatus = "not checked";
      let authStatus = "not checked";

      if (supabase) {
        const [{ error: dbError }, { data: authData, error: authError }] = await Promise.all([
          supabase.from("messages").select("id").limit(1),
          supabase.auth.getUser()
        ]);

        dbStatus = dbError ? `unreachable: ${dbError.message}` : "reachable";
        authStatus = authError ? `unknown: ${authError.message}` : authData.user ? "signed in" : "not signed in";
      }

      setSystemStatus(
        `AI: ${status.aiProvider}. OpenAI ${status.openAiConfigured ? "ready" : "missing"}. NVIDIA ${
          status.nvidiaConfigured ? "ready" : "missing"
        }. Supabase config ${status.supabaseConfigured ? "ready" : "missing"}. DB ${dbStatus}. Auth ${authStatus}.`
      );
    } catch {
      setSystemStatus("System check failed.");
    }
  }

  async function requestNotifications() {
    if (!("Notification" in window)) {
      setSyncStatus("This browser does not support local notifications.");
      return;
    }

    const permission = await Notification.requestPermission();
    setDraft({ ...draft, remindersEnabled: permission === "granted" });
    setSyncStatus(permission === "granted" ? "Notifications enabled. Save settings to keep them active." : "Notifications were not enabled.");
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `the-floor-backup-${todayKey()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setBackupStatus("Backup exported.");
  }

  async function importBackup(file?: File) {
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppState;
      onReplaceState(parsed);
      setBackupStatus("Backup imported.");
    } catch {
      setBackupStatus("Backup import failed. File was not valid command data.");
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-3">
        <Kicker>Settings</Kicker>
        <h2 className="mt-2 font-command text-3xl font-black uppercase tracking-[0.1em]">Control Panel</h2>
        <p className="mt-2 text-sm leading-6 text-floor-muted">
          The defaults are starters. Your targets, doctrine, and recovery protocol are yours to adjust.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <SegmentButton active={section === "mode"} label="Mode" onClick={() => setSection("mode")} />
          <SegmentButton active={section === "home"} label="Home" onClick={() => setSection("home")} />
          <SegmentButton active={section === "targets"} label="Targets" onClick={() => setSection("targets")} />
          <SegmentButton active={section === "identity"} label="Identity" onClick={() => setSection("identity")} />
          <SegmentButton active={section === "memory"} label="Memory" onClick={() => setSection("memory")} />
          <SegmentButton active={section === "doctrine"} label="Doctrine" onClick={() => setSection("doctrine")} />
          <SegmentButton active={section === "system"} label="System" onClick={() => setSection("system")} />
        </div>
      </Card>

      {section === "mode" && (
        <Card className="space-y-4">
          <Kicker>Operating Mode</Kicker>
          <p className="mt-2 text-sm leading-6 text-floor-muted">
            Pick the stance for the next stretch. This updates the floor defaults, tone, and weekly target in one move.
          </p>
          <div className="grid gap-2">
            {OPERATING_MODES.map((mode) => (
              <button
                key={mode.value}
                className={cn(
                  "rounded-2xl border p-3 text-left",
                  draft.operatingMode === mode.value
                    ? "border-floor-gold bg-floor-gold text-black"
                    : "border-floor-border bg-black/20 text-floor-muted"
                )}
                onClick={() => setDraft(applyModePreset(draft, mode.value))}
              >
                <span className="block font-command text-sm font-bold uppercase tracking-[0.16em]">{mode.label}</span>
                <span className="mt-1 block text-sm leading-6">{mode.description}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {section === "home" && (
        <Card className="space-y-4">
          <Kicker>Home Layout</Kicker>
          <p className="mt-2 text-sm leading-6 text-floor-muted">
            Choose what appears on Home. The first items are shown first.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {HOME_LAYOUT_PRESETS.map((preset) => (
              <button
                key={preset.value}
                className={cn(
                  "rounded-2xl border p-3 text-left",
                  draft.homeLayoutPreset === preset.value
                    ? "border-floor-gold bg-floor-gold text-black"
                    : "border-floor-border bg-black/20 text-floor-muted"
                )}
                onClick={() => setDraft(applyHomeLayoutPreset(draft, preset.value))}
              >
                <span className="block font-command text-sm font-bold uppercase tracking-[0.16em]">{preset.label}</span>
                <span className="mt-1 block text-sm leading-6">{preset.description}</span>
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {HOME_MODULES.map((module) => {
              const active = draft.homeModules.includes(module.value);
              const index = draft.homeModules.indexOf(module.value);
              return (
                <div
                  key={module.value}
                  className={cn(
                    "rounded-2xl border p-3",
                    active ? "border-floor-gold bg-floor-gold/10" : "border-floor-border bg-black/20"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-command text-sm font-black uppercase tracking-[0.14em] text-floor-text">{module.label}</p>
                      <p className="mt-1 text-sm leading-6 text-floor-muted">{module.description}</p>
                    </div>
                    <CheckRow
                      label={active ? "Shown" : "Hidden"}
                      checked={active}
                      onChange={() =>
                        setDraft({
                          ...draft,
                          homeLayoutPreset: "custom",
                          homeModules: active
                            ? draft.homeModules.filter((value) => value !== module.value)
                            : [...draft.homeModules, module.value]
                        })
                      }
                    />
                  </div>
                  {active && (
                    <div className="mt-3 flex gap-2">
                      <Button
                        variant="secondary"
                        className="flex-1"
                        disabled={index <= 0}
                        onClick={() => setDraft({ ...draft, homeLayoutPreset: "custom", homeModules: moveItem(draft.homeModules, index, index - 1) })}
                      >
                        Up
                      </Button>
                      <Button
                        variant="secondary"
                        className="flex-1"
                        disabled={index >= draft.homeModules.length - 1}
                        onClick={() => setDraft({ ...draft, homeLayoutPreset: "custom", homeModules: moveItem(draft.homeModules, index, index + 1) })}
                      >
                        Down
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {section === "targets" && (
        <Card className="space-y-4">
          <Kicker>Daily Targets</Kicker>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Protein Target" value={draft.proteinTarget} suffix="g" onChange={(proteinTarget) => setDraft({ ...draft, proteinTarget })} />
            <NumberField label="Calories" value={draft.calorieTarget} suffix="cal" onChange={(calorieTarget) => setDraft({ ...draft, calorieTarget })} />
            <NumberField label="Step Goal" value={draft.stepTarget} suffix="steps" onChange={(stepTarget) => setDraft({ ...draft, stepTarget })} />
            <NumberField label="Command Day" value={draft.commandDayTarget} suffix="pts" onChange={(commandDayTarget) => setDraft({ ...draft, commandDayTarget })} />
            <NumberField label="Weekly Target" value={draft.weeklyPointTarget} suffix="pts" onChange={(weeklyPointTarget) => setDraft({ ...draft, weeklyPointTarget })} />
            <NumberField label="Starting Weight" value={draft.startWeight} suffix="lb" onChange={(startWeight) => setDraft({ ...draft, startWeight })} />
            <NumberField label="Goal Weight" value={draft.goalWeight} suffix="lb" onChange={(goalWeight) => setDraft({ ...draft, goalWeight })} />
          </div>
          <div className="rounded-2xl border border-floor-border bg-black/20 p-3">
            <Kicker>Scored Floor Items</Kicker>
            <p className="mt-2 text-sm leading-6 text-floor-muted">
              Turn off anything that should be tracked but not counted. Rename the labels to match your language.
            </p>
            <div className="mt-3 grid gap-2">
              <CheckRow
                label="Score Weigh-In"
                checked={draft.floorWeighEnabled}
                onChange={() => setDraft({ ...draft, floorWeighEnabled: !draft.floorWeighEnabled })}
              />
              <CheckRow
                label="Score Protein"
                checked={draft.floorProteinEnabled}
                onChange={() => setDraft({ ...draft, floorProteinEnabled: !draft.floorProteinEnabled })}
              />
              <CheckRow
                label="Score Calories / Bounds"
                checked={draft.floorCaloriesEnabled}
                onChange={() => setDraft({ ...draft, floorCaloriesEnabled: !draft.floorCaloriesEnabled })}
              />
              <CheckRow
                label="Score Walk / Steps"
                checked={draft.floorStepsEnabled}
                onChange={() => setDraft({ ...draft, floorStepsEnabled: !draft.floorStepsEnabled })}
              />
            </div>
            <div className="mt-3 grid gap-3">
              <TextField
                label="Protein Label"
                value={draft.floorProteinLabel}
                onChange={(floorProteinLabel) => setDraft({ ...draft, floorProteinLabel })}
              />
              <TextField
                label="Calories Label"
                value={draft.floorCaloriesLabel}
                onChange={(floorCaloriesLabel) => setDraft({ ...draft, floorCaloriesLabel })}
              />
              <TextField
                label="Steps Label"
                value={draft.floorStepsLabel}
                onChange={(floorStepsLabel) => setDraft({ ...draft, floorStepsLabel })}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-floor-border bg-black/20 p-3">
            <Kicker>Quick Protein Presets</Kicker>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {[120, 140, 150, 170].map((target) => (
                <button
                  key={target}
                  className={cn(
                    "min-h-11 rounded-xl border font-command text-xs font-bold uppercase tracking-[0.14em]",
                    draft.proteinTarget === target ? "border-floor-gold bg-floor-gold text-black" : "border-floor-border text-floor-muted"
                  )}
                  onClick={() => setDraft({ ...draft, proteinTarget: target })}
                >
                  {target}g
                </button>
              ))}
            </div>
          </div>
          <TextField
            label="Current Constraint / Injury"
            value={draft.currentConstraint}
            onChange={(currentConstraint) => setDraft({ ...draft, currentConstraint })}
          />
          <TextField
            label="Weekly Focus"
            value={draft.weeklyFocus}
            onChange={(weeklyFocus) => setDraft({ ...draft, weeklyFocus })}
          />
          <TextField
            label="Default Emergency Action"
            value={draft.preferredEmergencyAction}
            onChange={(preferredEmergencyAction) => setDraft({ ...draft, preferredEmergencyAction })}
          />
        </Card>
      )}

      {section === "identity" && (
        <Card className="space-y-4">
          <Kicker>Identity</Kicker>
          <div className="space-y-2">
            {fieldLabel("Display Name")}
            <input className={inputClass()} value={draft.displayName} onChange={(event) => setDraft({ ...draft, displayName: event.target.value })} />
          </div>
          <TextField label="Mission" value={draft.mission} onChange={(mission) => setDraft({ ...draft, mission })} />
          <TextField
            label="Identity Statement"
            value={draft.identityStatement}
            onChange={(identityStatement) => setDraft({ ...draft, identityStatement })}
          />
          <TextField label="Why Now" value={draft.whyNow} onChange={(whyNow) => setDraft({ ...draft, whyNow })} />
          <TextField label="Stakes" value={draft.stakes} onChange={(stakes) => setDraft({ ...draft, stakes })} />
          <TextareaField label="Goal Stack" value={goalStackText} onChange={setGoalStackText} />
          <TextareaField label="Strengths" value={strengthsText} onChange={setStrengthsText} />
        </Card>
      )}

      {section === "memory" && (
        <Card className="space-y-4">
          <Kicker>Memory</Kicker>
          <p className="mt-2 text-sm leading-6 text-floor-muted">
            This is the part that should get smarter over time. It can be edited by hand or refreshed from the record.
          </p>
          <div className="grid gap-3">
            <TextareaField label="Failure Windows" value={linesToText(draft.failureWindows)} onChange={(value) => setDraft({ ...draft, failureWindows: textToLines(value) })} />
            <TextareaField label="Common Triggers" value={linesToText(draft.commonTriggers)} onChange={(value) => setDraft({ ...draft, commonTriggers: textToLines(value) })} />
            <TextareaField label="Best Rescues" value={linesToText(draft.bestRescues)} onChange={(value) => setDraft({ ...draft, bestRescues: textToLines(value) })} />
            <TextareaField label="Voice Phrases" value={linesToText(draft.voicePhrases)} onChange={(value) => setDraft({ ...draft, voicePhrases: textToLines(value) })} />
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              const learned = deriveMemory(state);
              setDraft({
                ...draft,
                failureWindows: mergeLines(draft.failureWindows, [learned.failureWindow]),
                commonTriggers: mergeLines(draft.commonTriggers, [learned.trigger]),
                bestRescues: mergeLines(draft.bestRescues, [learned.rescue]),
                voicePhrases: mergeLines(draft.voicePhrases, [learned.voice])
              });
            }}
          >
            Refresh Memory From Record
          </Button>
        </Card>
      )}

      {section === "doctrine" && (
        <Card className="space-y-4">
          <Kicker>Doctrine</Kicker>
        <div className="space-y-2">
          {fieldLabel("Preferred Tone")}
          <div className="grid gap-2">
            {TONES.map((tone) => (
              <button
                key={tone.value}
                className={cn(
                  "rounded-xl border p-3 text-left",
                  draft.preferredTone === tone.value
                    ? "border-floor-gold bg-floor-gold text-black"
                    : "border-floor-border bg-black/20 text-floor-muted"
                )}
                onClick={() => setDraft({ ...draft, preferredTone: tone.value as Tone })}
              >
                <span className="block font-command text-sm font-bold uppercase tracking-[0.16em]">{tone.label}</span>
                <span className="text-sm">{tone.description}</span>
              </button>
            ))}
          </div>
        </div>
        <CheckRow
          label="Enable Father Mode"
          checked={draft.fatherModeEnabled}
          onChange={() => setDraft({ ...draft, fatherModeEnabled: !draft.fatherModeEnabled })}
        />
          <TextareaField label="Personal Rules" value={personalRulesText} onChange={setPersonalRulesText} />
          <TextareaField label="Known Enemies" value={knownEnemiesText} onChange={setKnownEnemiesText} />
          <TextareaField label="Safe Replacements" value={safeReplacementsText} onChange={setSafeReplacementsText} />
          <TextareaField label="Personal Mantras" value={personalMantrasText} onChange={setPersonalMantrasText} />
          <TextareaField label="If-Then Plans" value={ifThenPlansText} onChange={setIfThenPlansText} />
        </Card>
      )}

      {section === "system" && (
        <Card className="space-y-4">
          <Kicker>System</Kicker>
        <div className="rounded-2xl border border-floor-border bg-black/20 p-3">
          <Kicker>Reminders</Kicker>
          <p className="mt-2 text-sm leading-6 text-floor-muted">
            Local reminders fire while the installed PWA/browser is active. Push notifications can come later.
          </p>
          <CheckRow
            label="Enable Reminders"
            checked={draft.remindersEnabled}
            onChange={() => setDraft({ ...draft, remindersEnabled: !draft.remindersEnabled })}
          />
          <div className="mt-3 grid grid-cols-3 gap-3">
            <TimeField label="Morning" value={draft.morningReminder} onChange={(morningReminder) => setDraft({ ...draft, morningReminder })} />
            <TimeField label="Midday" value={draft.middayReminder} onChange={(middayReminder) => setDraft({ ...draft, middayReminder })} />
            <TimeField label="Evening" value={draft.eveningReminder} onChange={(eveningReminder) => setDraft({ ...draft, eveningReminder })} />
          </div>
          <Button className="mt-3 w-full" variant="secondary" onClick={requestNotifications}>
            Allow Notifications
          </Button>
        </div>
        <div className="rounded-2xl border border-floor-border bg-black/20 p-3">
          <Kicker>Cloud Sync</Kicker>
          <p className="mt-2 text-sm leading-6 text-floor-muted">
            Sync requires Supabase env vars and an authenticated magic-link session.
          </p>
          <Button className="mt-3 w-full" variant="secondary" onClick={syncNow}>
            Push to Supabase
          </Button>
          <Button className="mt-2 w-full" variant="secondary" onClick={pullNow}>
            Pull from Supabase
          </Button>
          {syncStatus && <p className="mt-3 text-sm text-floor-muted">{syncStatus}</p>}
        </div>
        <div className="rounded-2xl border border-floor-border bg-black/20 p-3">
          <Kicker>System Check</Kicker>
          <p className="mt-2 text-sm leading-6 text-floor-muted">
            Checks config, live database reachability, and auth state without exposing secrets.
          </p>
          <Button className="mt-3 w-full" variant="secondary" onClick={checkSystem}>
            Run System Check
          </Button>
          {systemStatus && <p className="mt-3 text-sm text-floor-muted">{systemStatus}</p>}
        </div>
        <div className="rounded-2xl border border-floor-border bg-black/20 p-3">
          <Kicker>Backup</Kicker>
          <p className="mt-2 text-sm leading-6 text-floor-muted">
            Export before major changes. Import replaces local state with the selected backup.
          </p>
          <Button className="mt-3 w-full" variant="secondary" onClick={exportBackup}>
            Export Backup
          </Button>
          <label className="mt-2 flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-floor-border px-4 font-command text-sm font-bold uppercase tracking-[0.18em] text-floor-muted">
            Import Backup
            <input className="hidden" type="file" accept="application/json" onChange={(event) => importBackup(event.target.files?.[0])} />
          </label>
          {backupStatus && <p className="mt-3 text-sm text-floor-muted">{backupStatus}</p>}
        </div>
      </Card>
      )}
      <Button size="lg" className="w-full" onClick={saveSettings}>
        Save Settings
      </Button>
    </div>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = fieldId(label);

  return (
    <div className="space-y-2">
      {fieldLabel(label, id)}
      <input id={id} className={inputClass()} type="time" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = fieldId(label);

  return (
    <div className="space-y-2">
      {fieldLabel(label, id)}
      <input id={id} className={inputClass()} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function TextareaField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = fieldId(label);

  return (
    <div className="space-y-2">
      {fieldLabel(label, id)}
      <textarea id={id} className={inputClass("min-h-32 py-3")} value={value} onChange={(event) => onChange(event.target.value)} />
      <p className="text-xs text-floor-muted">One per line.</p>
    </div>
  );
}

function linesToText(lines: string[]) {
  return lines.join("\n");
}

function textToLines(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function mergeLines(existing: string[], next: string[]) {
  return Array.from(new Set([...existing, ...next].map((item) => item.trim()).filter(Boolean))).slice(0, 8);
}

function normalizeHomeModules(modules: HomeModule[]) {
  const ordered = HOME_MODULES.map((module) => module.value).filter((value) => modules.includes(value));
  return ordered.length > 0 ? ordered : HOME_MODULES.map((module) => module.value);
}

function moveItem(items: HomeModule[], from: number, to: number) {
  if (to < 0 || to >= items.length || from === to) {
    return items;
  }

  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function clampNumber(value: number, min: number, max: number, fallback: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

function SegmentButton({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      className={cn(
        "min-h-11 rounded-xl border px-3 font-command text-xs font-bold uppercase tracking-[0.16em] transition",
        active ? "border-floor-gold bg-floor-gold text-black" : "border-floor-border bg-black/20 text-floor-muted"
      )}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function NumberField({
  label,
  value,
  suffix,
  onChange
}: {
  label: string;
  value: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  const id = fieldId(label);

  return (
    <div className="space-y-2">
      {fieldLabel(label, id)}
      <div className="relative">
        <input
          id={id}
          className={inputClass(suffix ? "pr-16" : undefined)}
          type="number"
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-command text-[10px] uppercase tracking-[0.12em] text-floor-muted">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function MetricTile({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: string }) {
  return (
    <Card className="p-3">
      <Icon className="text-floor-gold" size={18} />
      <p className="mt-3 font-command text-[10px] uppercase tracking-[0.2em] text-floor-muted">{label}</p>
      <p className="mt-1 font-command text-xl font-black uppercase tracking-[0.08em]">{value}</p>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-floor-border bg-black/20 p-3">
      <p className="font-command text-[10px] uppercase tracking-[0.2em] text-floor-muted">{label}</p>
      <p className="mt-1 font-command text-2xl font-black text-floor-gold">{value}</p>
    </div>
  );
}

function BottomNav({ current, setScreen }: { current: Screen; setScreen: (screen: Screen) => void }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const items: Array<{ screen: Screen; label: string; icon: typeof Home }> = [
    { screen: "home", label: "Home", icon: Home },
    { screen: "log", label: "Log", icon: ListChecks },
    { screen: "progress", label: "Progress", icon: BarChart3 }
  ];
  const moreItems: Array<{ screen: Screen; label: string; icon: typeof Home }> = [
    { screen: "evidence", label: "Evidence", icon: Shield },
    { screen: "rules", label: "Rules", icon: BookOpen },
    { screen: "settings", label: "Settings", icon: Settings }
  ];
  const moreActive = moreItems.some((item) => item.screen === current);

  return (
    <>
      {moreOpen && (
        <button
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]"
          aria-label="Close menu"
          onClick={() => setMoreOpen(false)}
        />
      )}
      <div
        className={cn(
          "fixed inset-x-3 bottom-24 z-50 mx-auto max-w-md rounded-3xl border border-floor-border bg-floor-panel p-3 shadow-command transition",
          moreOpen ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        )}
      >
        <Kicker>More</Kicker>
        <div className="mt-3 grid gap-2">
          {moreItems.map((item) => {
            const Icon = item.icon;
            const active = current === item.screen;
            return (
              <button
                key={item.screen}
                className={cn(
                  "flex min-h-14 items-center gap-3 rounded-2xl border px-4 text-left transition",
                  active ? "border-floor-gold bg-floor-gold text-black" : "border-floor-border bg-black/20 text-floor-muted"
                )}
                onClick={() => {
                  setScreen(item.screen);
                  setMoreOpen(false);
                }}
              >
                <Icon size={19} />
                <span className="font-command text-sm font-bold uppercase tracking-[0.18em]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        className="fixed bottom-[calc(max(env(safe-area-inset-bottom),0.75rem)+5.35rem)] right-[max(1rem,calc((100vw-28rem)/2+1rem))] z-50 grid size-14 place-items-center rounded-full border border-floor-danger bg-floor-danger text-white shadow-command"
        aria-label="I'm About to Break"
        onClick={() => setScreen("emergency")}
      >
        <AlertTriangle size={24} />
      </button>

      <nav className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-2">
        <div className="rounded-[1.6rem] border border-floor-border bg-floor-black/94 p-2 shadow-command backdrop-blur-xl">
          <div className="grid grid-cols-4 gap-1">
            {items.map((item) => {
              const Icon = item.icon;
              const active = current === item.screen;
              return (
                <TabButton
                  key={item.screen}
                  active={active}
                  icon={Icon}
                  label={item.label}
                  onClick={() => {
                    setScreen(item.screen);
                    setMoreOpen(false);
                  }}
                />
              );
            })}
            <button
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] uppercase tracking-[0.12em] transition",
                moreActive || moreOpen ? "bg-floor-gold text-black" : "text-floor-muted"
              )}
              onClick={() => setMoreOpen((open) => !open)}
            >
              <MoreHorizontal size={20} />
              <span className="font-command font-bold">More</span>
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}

function TabButton({
  active,
  icon: Icon,
  label,
  onClick
}: {
  active: boolean;
  icon: typeof Home;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] uppercase tracking-[0.12em] transition",
        active ? "bg-floor-gold text-black" : "text-floor-muted"
      )}
      onClick={onClick}
    >
      <Icon size={20} />
      <span className="font-command font-bold">{label}</span>
    </button>
  );
}
