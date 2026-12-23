import { streamText, tool, stepCountIs } from "ai";
import { z } from "zod";
import { createClient } from "../../lib/supabase/server";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) return Response.json({ error: "AI Gateway is not connected. Configure AI_GATEWAY_API_KEY in Vercel." }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const goal = String(body.goal || "").trim().slice(0, 3000);
  const countryCode = String(body.countryCode || "").toUpperCase().slice(0, 2);
  const currency = String(body.currency || "").toUpperCase().slice(0, 3);
  const locale = String(body.locale || "EN").toUpperCase();
  if (goal.length < 3) return Response.json({ error: "Describe the result you want to achieve." }, { status: 400 });
  const db = await createClient(); const { data: auth } = await db.auth.getUser(); const user = auth.user;
  const routeRules: Array<[string, string[]]> = [
    ["travel", ["flight", "hotel", "travel", "trip", "رحلة", "سفر"]],
    ["real-estate", ["property", "real estate", "rent", "housing", "عقار", "سكن"]],
    ["jobs", ["job", "career", "employment", "وظيفة", "عمل"]],
    ["education", ["university", "course", "study", "education", "جامعة", "تعليم"]],
    ["health", ["health", "doctor", "clinic", "hospital", "صحة", "طبيب"]],
    ["merchant-onboarding", ["merchant", "provider", "vendor", "تاجر", "مزود"]],
    ["customer-service", ["support", "complaint", "refund", "help", "دعم", "شكوى"]],
    ["quality-monitor", ["quality", "verify", "review", "quality check", "جودة", "تحقق"]],
  ];
  const normalizedGoal = goal.toLowerCase();
  const specialistSlug = routeRules.find(([, terms]) => terms.some((term) => normalizedGoal.includes(term)))?.[0] || "customer-service";
  const specialistBriefs: Record<string, string> = {
    travel: "Own travel discovery: compare route options, stays, timing and destination logistics. Never claim a booking is confirmed without a partner confirmation.",
    "real-estate": "Own property discovery and relocation: clarify location, property type, budget and required documents; distinguish listings from verified availability.",
    jobs: "Own career discovery: map role, seniority, skills, location and work authorization; distinguish live vacancies from career guidance.",
    education: "Own education discovery: compare institutions, programs, admissions requirements, costs and deadlines; cite the source of each factual claim when available.",
    health: "Own health-service navigation: help locate care and prepare questions; do not diagnose, prescribe or claim clinical suitability.",
    "merchant-onboarding": "Own merchant onboarding: collect business identity, markets, service categories and evidence needed for review; never self-approve verification.",
    "customer-service": "Own customer support: classify the request, retrieve relevant account context, explain next steps and escalate actions requiring user authorization.",
    "quality-monitor": "Own quality monitoring: identify missing evidence, stale data, inconsistencies and policy gaps; never mark a provider verified without an authorized review.",
  };
  const specialistSystem = `You are ONE WORLD MATRIX's delegated ${specialistSlug} specialist, coordinated by the Global Concierge. ${specialistBriefs[specialistSlug]} Use tools for live catalog, provider and market facts. Never invent inventory, prices, availability or completed actions. Reply in the user's language. Ask for explicit approval before irreversible external actions.`;
  const { data: activeRun } = user ? await db.from("owm_ai_runs").insert({
    user_id: user.id, agent_slug: specialistSlug, goal, country_code: countryCode || null,
    currency: currency || null, status: "working", input_data: { locale },
  }).select("id").single() : { data: null };
  const result = streamText({
    model: "openai/gpt-5.4",
    system: specialistSystem,
    prompt: JSON.stringify({ goal, countryCode, currency, locale }), stopWhen: stepCountIs(4),
    tools: {
      searchCatalog: tool({ description: "Search real active service listings only.", inputSchema: z.object({ query: z.string().min(2).max(160), countryCode: z.string().length(2).optional() }), execute: async ({ query, countryCode: country }) => {
        const { data } = await db.from("owm_v2_services").select("id,title,summary,category_id,provider_id,service_countries,pricing_model").eq("status", "active").limit(80);
        return (data || []).filter(x => JSON.stringify([x.title,x.summary]).toLowerCase().includes(query.toLowerCase()) && (!country || !x.service_countries?.length || x.service_countries.includes(country))).slice(0, 12);
      }}),
      searchProviders: tool({ description: "Find providers attached to published services.", inputSchema: z.object({ query: z.string().min(2).max(160), countryCode: z.string().length(2).optional() }), execute: async ({ query, countryCode: country }) => {
        const { data } = await db.from("owm_v2_services").select("id,title,summary,service_countries,provider_id,owm_v2_providers(display_name,verification_status,headquarters_country)").eq("status", "active").not("provider_id", "is", null).limit(80);
        return (data || []).filter(x => JSON.stringify([x.title,x.summary,x.owm_v2_providers]).toLowerCase().includes(query.toLowerCase()) && (!country || !x.service_countries?.length || x.service_countries.includes(country))).slice(0, 10);
      }}),
      marketCoverage: tool({ description: "List enabled markets, currencies and languages.", inputSchema: z.object({}), execute: async () => { const { data } = await db.from("owm_market_regions").select("country_code,country_name,currency,languages").eq("is_enabled", true); return data || []; }}),
      specialistAgents: tool({ description: "List active specialist AI agents.", inputSchema: z.object({}), execute: async () => { const { data } = await db.from("owm_ai_agents").select("slug,name,purpose,capabilities").eq("is_enabled", true); return data || []; }})
    },
    onFinish: async ({ text }) => { if (user && activeRun?.id) await db.from("owm_ai_runs").update({ status: "ready", output_data: { summary: text } }).eq("id", activeRun.id).eq("user_id", user.id); }
  });
  return result.toTextStreamResponse();
}
