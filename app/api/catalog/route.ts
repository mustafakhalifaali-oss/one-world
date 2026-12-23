import { NextResponse } from "next/server";
import { createClient } from "../../lib/supabase/server";
export const revalidate = 120;
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url); const sector = searchParams.get("sector"); const q = (searchParams.get("q") || "").toLowerCase().trim();
  const db = await createClient();
  let query = db.from("owm_v2_domains").select("id,name,description,icon,sort_order").eq("is_active", true).order("sort_order").limit(60);
  if (sector) query = query.eq("id", sector);
  const [{ data: domains, error }, { data: categories }, { data: services }] = await Promise.all([
    query,
    db.from("owm_v2_categories").select("id,domain_id,name,description,sort_order").eq("is_active", true).order("sort_order").limit(1200),
    db.from("owm_v2_services").select("id,category_id,title,summary,provider_id").eq("status", "active").limit(100)
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const cats = categories || []; const live = services || [];
  const sectors = (domains || []).map(d => {
    const own = cats.filter(c => c.domain_id === d.id);
    return { ...d, categoryCount: own.length, activeServiceCount: live.filter(s => own.some(c => c.id === s.category_id)).length, categories: own };
  }).filter(d => !q || JSON.stringify([d.name,d.description,d.categories]).toLowerCase().includes(q));
  return NextResponse.json({ sectors, totals: { sectors: domains?.length || 0, categories: cats.length, activeServices: live.length }, source: "supabase" }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } });
}
