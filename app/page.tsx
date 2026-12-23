"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Globe2,
  Layers3,
  Search,
  ShieldCheck,
  Sparkles,
  Compass,
  Plane,
  Building2,
  GraduationCap,
  HeartPulse,
  BriefcaseBusiness,
  Cpu,
  Wallet,
  Truck,
  Scale,
  ShoppingBag,
  CalendarDays,
  CarFront,
  Zap,
  HardHat,
  Factory,
  Sprout,
  Clapperboard,
  Radio,
  Umbrella,
  Lightbulb,
  Leaf,
  Trophy,
  Landmark,
  FlaskConical,
  Shield,
  Palette
} from "lucide-react";

import {
  catalogStats,
  getCatalogPage,
  getFeaturedSectors
} from "./catalog-matrix";

import {
  getLocaleData,
  locales
} from "./lib/i18n";
import AIActionBar from "./components/ai-action-bar";

const sectorIcons = [
  Plane, Building2, Building2, GraduationCap, HeartPulse,
  BriefcaseBusiness, Cpu, Wallet, Truck, Scale,
  Compass, ShieldCheck, ShoppingBag, CalendarDays, CarFront,
  Zap, HardHat, Factory, Sprout, Clapperboard,
  Radio, Umbrella, Lightbulb, ShoppingBag, Leaf,
  Trophy, Landmark, FlaskConical, Shield, Palette
];

const sectorImages = [
  "photo-1436491865332-7a61a109cc05",
  "photo-1566073771259-6a8506099945",
  "photo-1600607687939-ce8a6c25118c",
  "photo-1523050854058-8df90110c9f1",
  "photo-1576091160399-112ba8d25d1d",
  "photo-1521737711867-e3b97375f902",
  "photo-1518770660439-4636190af475",
  "photo-1526304640581-d334cdbbf45e",
  "photo-1586528116311-ad8dd3c8310d",
  "photo-1589829545856-d10d557cf95f"
];

const featured = getFeaturedSectors(30);

export default function HomePage() {
  const [locale, setLocale] = useState("EN");
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("all");
  const [page, setPage] = useState(1);
  const [showResults, setShowResults] = useState(false);

  const { messages, currency } = getLocaleData(locale);

  const result = useMemo(() => getCatalogPage({
    query,
    sector,
    page,
    pageSize: 12
  }), [query, sector, page]);

  function changeLocale(value: string) {
    setLocale(value);
    document.documentElement.lang = value.toLowerCase();
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setShowResults(true);
  }

  function chooseSector(id: string) {
    setSector(id);
    setPage(1);
    setShowResults(true);
    document.getElementById("catalog-results")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  return (
    <main className="min-h-screen overflow-hidden">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#080b13]/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <a href="#" className="flex min-w-0 items-center gap-3">
            <div className="planet-mark grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-teal-200/30 bg-teal-200/10">
              <Globe2 className="h-6 w-6 text-teal-200" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-black tracking-[.17em]">
                ONE WORLD <span className="text-teal-200">MATRIX</span>
              </div>
              <div className="text-[9px] tracking-[.22em] text-slate-500">
                GLOBAL EXECUTION NETWORK
              </div>
            </div>
          </a>

          <nav className="hidden items-center gap-7 text-sm text-slate-300 lg:flex">
            <a href="#sectors" className="hover:text-teal-200">{messages.sectors}</a>
            <a href="#catalog-results" className="hover:text-teal-200">{messages.all}</a>
            <a href="#global" className="hover:text-teal-200">{messages.global}</a>
            <a href="/agents" className="hover:text-teal-200">AI Agents</a>
            <a href="/markets" className="hover:text-teal-200">Markets</a>
            <a href="/integrations" className="hover:text-teal-200">Integrations</a>
            <a href="/providers" className="hover:text-teal-200">Providers</a>
          </nav>

          <div className="flex items-center gap-2">
            <select
              aria-label="Language"
              value={locale}
              onChange={(event) => changeLocale(event.target.value)}
              className="soft-input max-w-[76px] rounded-xl px-2 py-2 text-xs text-white"
            >
              {locales.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
            <span className="hidden rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300 sm:block">
              {currency}
            </span>
            <a
              href="#account"
              className="hidden rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:border-teal-200/50 sm:block"
            >
              {messages.account}
            </a>
          </div>
        </div>
      </header>

      <section className="matrix-grid hero-glow relative">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-[1.2fr_.8fr] md:py-28">
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teal-200/20 bg-teal-200/5 px-4 py-2 text-xs text-teal-100">
              <span className="h-2 w-2 rounded-full bg-teal-300 shadow-[0_0_14px_#78e7d0]" />
              {messages.global}
              <span className="text-slate-500">/</span>
              16 TARGET MARKETS
            </div>

            <h1 className="max-w-3xl text-5xl font-black leading-[1.06] tracking-[-.055em] sm:text-6xl lg:text-7xl">
              One World.
              <br />
              <span className="bg-gradient-to-r from-teal-200 via-cyan-100 to-indigo-300 bg-clip-text text-transparent">
                Every Service.
              </span>
              <br />
              Instant Execution.
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              {messages.tagline}
            </p>

            <form onSubmit={submitSearch} data-tilt data-reveal className="glass mt-9 flex max-w-2xl flex-col gap-3 rounded-2xl p-3 sm:flex-row">
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                <Search className="h-5 w-5 shrink-0 text-teal-200" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={messages.search}
                  className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-500"
                />
              </div>
              <button className="primary-button flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold">
                {messages.explore}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-teal-200" /> Trust-oriented network</span>
              <span className="flex items-center gap-2"><Globe2 className="h-4 w-4 text-teal-200" /> Multi-market architecture</span>
              <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-teal-200" /> AI-ready execution</span>
            </div>
          </div>

          <div className="relative flex min-h-[300px] items-center justify-center">
            <div className="absolute h-72 w-72 rounded-full bg-teal-300/10 blur-3xl" />
            <div className="matrix-orb" />
            <div data-tilt data-reveal className="glass absolute left-0 top-10 rounded-2xl px-4 py-3">
              <div className="text-[10px] tracking-widest text-slate-500">GLOBAL INDEX</div>
              <div className="mt-1 text-xl font-bold text-teal-100">31,500+</div>
              <div className="text-[10px] text-slate-400">Indexed service entries</div>
            </div>
            <div data-tilt data-reveal className="glass absolute bottom-8 right-0 rounded-2xl px-4 py-3">
              <div className="text-[10px] tracking-widest text-slate-500">MATRIX ENGINE</div>
              <div className="mt-1 flex items-center gap-2 text-sm font-semibold">
                <span className="h-2 w-2 rounded-full bg-teal-300" />
                Ready to explore
              </div>
            </div>
            <div className="absolute bottom-0 left-8 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-[10px] text-slate-400">
              30 sectors · 1,050 domains
            </div>
          </div>
        </div>
      </section>

      <AIActionBar />

      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-5 py-8 md:grid-cols-4">
        {[
          { label: messages.sectors, value: catalogStats.sectors.toLocaleString() },
          { label: messages.domains, value: catalogStats.domains.toLocaleString() },
          { label: messages.services, value: catalogStats.services.toLocaleString() },
          { label: "Languages", value: "08" }
        ].map((item) => (
          <div key={item.label} data-tilt data-reveal className="glass rounded-2xl p-5">
            <div className="text-3xl font-black tracking-tight text-teal-100">{item.value}</div>
            <div className="mt-2 text-xs text-slate-400">{item.label}</div>
          </div>
        ))}
      </section>

      <section id="sectors" className="mx-auto max-w-7xl px-5 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.22em] text-teal-200">
              <Layers3 className="h-4 w-4" />
              THE GLOBAL MATRIX
            </div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {messages.sectors}
            </h2>
            <p className="mt-3 text-sm text-slate-400">
              Explore the connected service universe by sector.
            </p>
          </div>
          <button
            onClick={() => chooseSector("all")}
            className="flex items-center gap-2 text-sm text-teal-200 hover:text-white"
          >
            {messages.all} <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {featured.map((item, index) => {
            const Icon = sectorIcons[index];
            const imageId = sectorImages[index] || "photo-1486406146926-c627a92ad1ab";

            return (
              <button
                key={item.id}
                onClick={() => { window.location.href = "/sectors/" + item.id; }}
                className="service-card glass group rounded-2xl p-5 text-left"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-[.13] transition duration-500 group-hover:scale-105 group-hover:opacity-[.22]"
                  style={{
                    backgroundImage: `linear-gradient(90deg, #0b1020, transparent), url(https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=700&q=75)`
                  }}
                />
                <div className="relative z-10 flex h-full flex-col">
                  <div className="mb-7 flex items-center justify-between">
                    <div className="grid h-11 w-11 place-items-center rounded-xl border border-teal-200/20 bg-teal-200/10">
                      <Icon className="h-5 w-5 text-teal-100" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-500 transition group-hover:text-teal-200" />
                  </div>
                  <h3 className="max-w-[220px] text-base font-bold leading-6">{item.name}</h3>
                  <div className="mt-auto pt-4 text-xs text-slate-400">
                    {item.serviceCount.toLocaleString()} indexed service entries
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section id="catalog-results" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-14">
        <div data-tilt data-reveal className="glass rounded-3xl p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-[.2em] text-teal-200">
                <Compass className="h-4 w-4" />
                MATRIX CATALOG
              </div>
              <h2 className="mt-3 text-2xl font-bold">{messages.results}</h2>
              <p className="mt-2 text-sm text-slate-400">
                {result.pagination.total.toLocaleString()} matching entries
              </p>
            </div>
            <select
              value={sector}
              onChange={(event) => {
                setSector(event.target.value);
                setPage(1);
                setShowResults(true);
              }}
              className="soft-input max-w-full rounded-xl px-3 py-3 text-sm text-white"
            >
              <option value="all">{messages.all}</option>
              {getFeaturedSectors(30).map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </div>

          <div className="mt-7 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {(showResults ? result.items : getCatalogPage({ page: 1, pageSize: 6 }).items).map((item: any) => (
              <article key={item.id} className="rounded-2xl border border-white/10 bg-white/[.035] p-4 transition hover:border-teal-200/30">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full border border-teal-200/20 bg-teal-200/5 px-2.5 py-1 text-[10px] text-teal-100">
                    {item.sector}
                  </span>
                  <span className="text-[10px] text-slate-600">#{item.index}</span>
                </div>
                <h3 className="mt-4 text-sm font-semibold leading-6">{item.title}</h3>
                <p className="mt-2 text-xs text-slate-500">{item.specialization}</p>
                <button
                  onClick={() => setQuery(item.title)}
                  className="mt-4 flex items-center gap-2 text-xs font-semibold text-teal-200"
                >
                  {messages.action} <ArrowRight className="h-3 w-3" />
                </button>
              </article>
            ))}
          </div>

          {showResults && (
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <span className="text-xs text-slate-500">
                Page {result.pagination.page} of {result.pagination.pages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={!result.pagination.hasPrevious}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="rounded-xl border border-white/10 px-4 py-2 text-xs disabled:opacity-30"
                >
                  Previous
                </button>
                <button
                  disabled={!result.pagination.hasNext}
                  onClick={() => setPage((value) => value + 1)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-xs disabled:opacity-30"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section id="global" className="mx-auto max-w-7xl px-5 py-14">
        <div data-tilt data-reveal className="glass relative overflow-hidden rounded-3xl p-8 sm:p-12">
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-indigo-400/10 blur-3xl" />
          <div className="relative z-10 max-w-3xl">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[.2em] text-teal-200">
              <Sparkles className="h-4 w-4" /> ONE WORLD EXECUTION LAYER
            </div>
            <h2 className="mt-5 text-3xl font-bold leading-tight sm:text-4xl">
              One connected entry point to global services and opportunities.
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400">
              A unified interface for discovery, comparison, provider connection
              and service execution across international markets.
            </p>
            <a href="#sectors" className="primary-button mt-7 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold">
              {messages.explore} <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <footer id="account" className="border-t border-white/10 px-5 py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 text-xs text-slate-500 sm:flex-row">
          <div>
            <span className="font-bold tracking-[.15em] text-slate-300">ONE WORLD MATRIX</span>
            <p className="mt-2">{messages.tagline}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>30 sectors</span>
            <span>1,050 domains</span>
            <span>31,500 service entries</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
