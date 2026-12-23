import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const revalidate = 300;
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 120);
  if (q.length < 2) return NextResponse.json({ places: [] }, { status: 400 });
  const headers = { "User-Agent": "OneWorldMatrix/3.0 global-discovery" };
  const url = new URL("https://nominatim.openstreetmap.org/search"); url.searchParams.set("q", q); url.searchParams.set("format", "jsonv2"); url.searchParams.set("limit", "1"); url.searchParams.set("addressdetails", "1");
  try {
    const geoRes = await fetch(url, { headers, next: { revalidate: 300 } }); if (!geoRes.ok) throw new Error("Geocoding unavailable");
    const geo = await geoRes.json(); if (!geo.length) return NextResponse.json({ places: [], source: "OpenStreetMap" });
    const place = geo[0]; const lat = Number(place.lat); const lon = Number(place.lon);
    const query = "[out:json][timeout:15];(node(around:2500," + lat + "," + lon + ")[amenity];way(around:2500," + lat + "," + lon + ")[amenity];node(around:2500," + lat + "," + lon + ")[tourism];way(around:2500," + lat + "," + lon + ")[tourism];node(around:2500," + lat + "," + lon + ")[shop];);out center tags 35;";
    const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { ...headers, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(20000), next: { revalidate: 300 } });
    const data = res.ok ? await res.json() : { elements: [] };
    const places = (data.elements || []).map((x: any) => ({ id: x.id, name: x.tags?.name || x.tags?.brand || x.tags?.amenity || x.tags?.tourism || x.tags?.shop || "Local place", category: x.tags?.amenity || x.tags?.tourism || x.tags?.shop || "place", lat: x.lat ?? x.center?.lat, lon: x.lon ?? x.center?.lon, website: x.tags?.website || null })).filter((x: any) => x.lat && x.lon).slice(0, 35);
    return NextResponse.json({ searchedLocation: { name: place.display_name, lat, lon, countryCode: place.address?.country_code?.toUpperCase() || null }, places, source: "OpenStreetMap / Overpass" }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } });
  } catch { return NextResponse.json({ error: "Live place discovery is temporarily unavailable." }, { status: 502 }); }
}
