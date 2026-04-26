import { NextResponse } from "next/server";

export function GET() {
  const provider = (process.env.AI_PROVIDER ?? "openai").toLowerCase();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  return NextResponse.json({
    aiProvider: provider,
    openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
    nvidiaConfigured: Boolean(process.env.NVIDIA_API_KEY),
    supabaseConfigured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && supabaseKey)
  });
}
