import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const agents = [
  { slug: "travel", name: "Travel Agent", domain: "Flights, stays and itineraries" },
  { slug: "real-estate", name: "Real Estate Agent", domain: "Property discovery and relocation" },
  { slug: "jobs", name: "Career Agent", domain: "Jobs and professional mobility" },
  { slug: "education", name: "Education Agent", domain: "Universities and learning" },
  { slug: "health", name: "Health Navigator", domain: "Care discovery and health services" },
  { slug: "merchant-onboarding", name: "Merchant Agent", domain: "Provider onboarding and catalog setup" },
  { slug: "customer-service", name: "Customer Agent", domain: "Customer requests and support" },
  { slug: "quality-monitor", name: "Quality Monitor", domain: "Service integrity and quality signals" },
];

export async function GET() {
  const db = await createClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return NextResponse.json({ agents, activity: [], authenticated: false });
  const { data, error } = await db.from("owm_ai_runs")
    .select("id,agent_slug,goal,status,created_at")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false }).limit(20);
  if (error) return NextResponse.json({ agents, activity: [], authenticated: true, error: "Activity feed is temporarily unavailable." }, { status: 200 });
  return NextResponse.json({ agents, activity: data || [], authenticated: true }, { headers: { "Cache-Control": "no-store" } });
}
