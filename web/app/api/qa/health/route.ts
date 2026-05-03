import { NextResponse } from "next/server";
import { AVAILABLE_CHECKS } from "@/lib/server/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    architecture: "nextjs-claude-agent-sdk",
    checks_available: AVAILABLE_CHECKS,
    anthropic_configured: Boolean(process.env.ANTHROPIC_API_KEY),
  });
}
