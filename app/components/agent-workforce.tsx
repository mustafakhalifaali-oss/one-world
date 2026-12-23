"use client";

import { useEffect, useState } from "react";
import { Activity, Bot, CircleDot, RefreshCw } from "lucide-react";

type Agent = { slug: string; name: string; domain: string };
type Run = { id: string; agent_slug: string; goal: string; status: string; created_at: string };
type Feed = { agents: Agent[]; activity: Run[]; authenticated: boolean };
const fallback: Agent[] = [
  { slug: "travel", name: "Travel Agent", domain: "Flights, stays and itineraries" },
  { slug: "real-estate", name: "Real Estate Agent", domain: "Property discovery and relocation" },
  { slug: "jobs", name: "Career Agent", domain: "Jobs and professional mobility" },
  { slug: "education", name: "Education Agent", domain: "Universities and learning" },
  { slug: "health", name: "Health Navigator", domain: "Care discovery and health services" },
  { slug: "merchant-onboarding", name: "Merchant Agent", domain: "Provider onboarding and catalog setup" },
  { slug: "customer-service", name: "Customer Agent", domain: "Customer requests and support" },
  { slug: "quality-monitor", name: "Quality Monitor", domain: "Service integrity and quality signals" },
];
export default function AgentWorkforce() {
  const [feed, setFeed] = useState<Feed>({ agents: fallback, activity: [], authenticated: false });
  const [updated, setUpdated] = useState<Date | null>(null);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try { const response = await fetch("/api/agents/activity", { cache: "no-store" }); if (!response.ok) return; const value = await response.json(); if (active) { setFeed(value); setUpdated(new Date()); } } catch { /* transient network interruption */ }
    };
    void refresh(); const timer = window.setInterval(refresh, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  const latestByAgent = new Map<string, Run>();
  for (const run of feed.activity) if (!latestByAgent.has(run.agent_slug)) latestByAgent.set(run.agent_slug, run);
  return <section className="mt-10" aria-label="Autonomous AI workforce">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-teal-200"><Activity className="h-4 w-4"/> Live agent activity</p><h2 className="mt-2 text-2xl font-black">Eight specialist agents</h2><p className="mt-2 text-sm text-slate-400">Activity refreshes every five seconds from your authenticated task history.</p></div><div className="flex items-center gap-2 text-xs text-slate-500"><RefreshCw className="h-3.5 w-3.5"/>{updated ? `Updated ${updated.toLocaleTimeString()}` : "Connecting"}</div></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{(feed.agents?.length ? feed.agents : fallback).map((agent) => { const run = latestByAgent.get(agent.slug); const working = run?.status === "working"; return <article key={agent.slug} data-tilt data-reveal className="glass rounded-2xl p-5"><div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-300/10 text-teal-200"><Bot className="h-5 w-5"/></span><span className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${working ? "text-teal-200" : "text-slate-500"}`}><CircleDot className="h-3 w-3"/>{working ? "Working" : "Standby"}</span></div><h3 className="mt-4 font-bold">{agent.name}</h3><p className="mt-2 min-h-10 text-xs leading-5 text-slate-400">{agent.domain}</p>{run && <p className="mt-3 line-clamp-2 border-t border-white/10 pt-3 text-[11px] text-slate-500">Latest task: {run.goal}</p>}</article>; })}</div>
    <div className="glass mt-5 rounded-2xl p-5"><div className="flex items-center gap-2 text-sm font-bold"><Activity className="h-4 w-4 text-teal-200"/>Execution stream</div>{!feed.authenticated && <p className="mt-3 text-sm text-slate-400">Sign in to see your private task activity. Agent availability is shown above.</p>}{feed.authenticated && feed.activity.length === 0 && <p className="mt-3 text-sm text-slate-400">No tasks have been recorded yet. Start a request from the home page to populate this stream.</p>}{feed.activity.slice(0, 8).map((run) => <div key={run.id} className="mt-4 flex gap-3 border-t border-white/10 pt-3"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-300"/><div className="min-w-0"><div className="flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider text-teal-200"><span>{run.agent_slug}</span><span className="text-slate-500">{run.status}</span></div><p className="mt-1 text-sm text-slate-300">{run.goal}</p><time className="mt-1 block text-[10px] text-slate-600">{new Date(run.created_at).toLocaleString()}</time></div></div>)}</div>
  </section>;
}
