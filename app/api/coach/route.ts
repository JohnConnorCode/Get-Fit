import { NextResponse } from "next/server";

type CoachState = {
  profile?: unknown;
  logs?: unknown[];
  urges?: unknown[];
  commandInputs?: unknown[];
};

const COACH_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    message: { type: "string" },
    immediate_action: { type: "string" },
    warning: { type: "string" },
    pattern: { type: "string" }
  },
  required: ["message", "immediate_action", "warning", "pattern"]
};

const COACH_INSTRUCTIONS =
  "You are a direct, high-conviction discipline coach. Help the user lose 50 pounds by keeping the daily floor: weigh in, hit protein, hit calories/no junk, walk/steps. No fluff, no shame, no therapy-speak, no rambling. Use the user's profile, rules, enemies, logs, and own language. Output concise JSON only with keys: message, immediate_action, warning, pattern.";

export async function POST(request: Request) {
  const provider = (process.env.AI_PROVIDER ?? "openai").toLowerCase();
  const state = (await request.json()) as CoachState;

  if (provider === "nvidia") {
    return callNvidia(state);
  }

  return callOpenAi(state);
}

async function callOpenAi(state: CoachState) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL ?? "gpt-5.2";

  if (!apiKey) {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 503 });
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      instructions: COACH_INSTRUCTIONS,
      input: coachContext(state),
      text: {
        format: {
          type: "json_schema",
          name: "command_coach_response",
          strict: true,
          schema: COACH_SCHEMA
        }
      }
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    return NextResponse.json({ error: detail }, { status: response.status });
  }

  const data = await response.json();
  const outputText = data.output_text ?? data.output?.[0]?.content?.[0]?.text;
  return parsedCoachResponse(outputText);
}

async function callNvidia(state: CoachState) {
  const apiKey = process.env.NVIDIA_API_KEY;
  const model = process.env.NVIDIA_MODEL ?? "deepseek-ai/deepseek-v4-flash";
  const baseUrl = process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1";

  if (!apiKey) {
    return NextResponse.json({ error: "NVIDIA_API_KEY is not configured." }, { status: 503 });
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      stream: false,
      temperature: 0.2,
      max_tokens: 500,
      messages: [
        {
          role: "system",
          content: COACH_INSTRUCTIONS
        },
        {
          role: "user",
          content: `Return valid JSON only. User state:\n${coachContext(state)}`
        }
      ]
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    return NextResponse.json({ error: detail }, { status: response.status });
  }

  const data = await response.json();
  const outputText = data.choices?.[0]?.message?.content;
  return parsedCoachResponse(outputText);
}

function parsedCoachResponse(outputText?: string) {
  try {
    return NextResponse.json(JSON.parse(extractJson(outputText ?? "")));
  } catch {
    return NextResponse.json({
      message: outputText ?? "No coach response returned.",
      immediate_action: "Keep the floor.",
      warning: "Do not outsource command.",
      pattern: "No structured pattern returned."
    });
  }
}

function coachContext(state: CoachState) {
  return JSON.stringify({
    profile: state.profile,
    recentLogs: state.logs?.slice?.(-14) ?? [],
    recentUrges: state.urges?.slice?.(-10) ?? [],
    commandInputs: state.commandInputs?.slice?.(-10) ?? []
  });
}

function extractJson(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith("{")) {
    return trimmed;
  }

  const match = trimmed.match(/\{[\s\S]*\}/);
  return match?.[0] ?? trimmed;
}
