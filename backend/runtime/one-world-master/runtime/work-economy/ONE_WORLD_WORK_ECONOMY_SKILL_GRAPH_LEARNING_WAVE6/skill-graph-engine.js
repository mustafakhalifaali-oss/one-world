'use strict';

function norm(v) { return String(v || '').trim().toLowerCase(); }
function unique(arr) { return [...new Set((arr || []).map(norm).filter(Boolean))]; }

function buildSkillGraph({ occupations = [], skills = [], relations = [] } = {}) {
  const nodes = new Map();
  for (const s of skills) {
    const id = String(s.id || s.name || '').trim();
    if (!id) continue;
    nodes.set(id, { id, name: s.name || id, source: s.source || null, type: s.type || 'skill' });
  }
  const edges = [];
  for (const r of relations) {
    if (!r.from || !r.to || r.from === r.to) continue;
    edges.push({ from: String(r.from), to: String(r.to), type: r.type || 'RELATED', weight: Number.isFinite(r.weight) ? r.weight : 1 });
  }
  return { nodes: [...nodes.values()], edges };
}

function prioritizeSkillGaps({ required = [], preferred = [], candidate = [] } = {}) {
  const have = new Set(unique(candidate));
  const req = unique(required);
  const pref = unique(preferred);
  const requiredMissing = req.filter(x => !have.has(x));
  const preferredMissing = pref.filter(x => !have.has(x));
  const score = req.length ? Math.round(((req.length - requiredMissing.length) / req.length) * 100) : 100;
  return {
    matchScore: score,
    requiredMissing,
    preferredMissing,
    priorityOrder: [...requiredMissing, ...preferredMissing]
  };
}

function buildLearningPath({ missingSkills = [], learningItems = [], maxSteps = 12 } = {}) {
  const missing = unique(missingSkills);
  const items = Array.isArray(learningItems) ? learningItems : [];
  const ranked = missing.map((skill, index) => {
    const matches = items.filter(item => unique(item.skills).includes(skill));
    return {
      skill,
      priority: index + 1,
      opportunities: matches.slice(0, 20).map(item => ({ id: item.id, title: item.title, provider: item.provider || null, url: item.url || null }))
    };
  });
  return { steps: ranked.slice(0, maxSteps), uncoveredSkills: ranked.filter(x => x.opportunities.length === 0).map(x => x.skill) };
}

function suggestCareerAlternatives({ currentSkills = [], occupations = [], limit = 10 } = {}) {
  const have = new Set(unique(currentSkills));
  return (occupations || []).map(o => {
    const required = unique(o.skills);
    const missing = required.filter(s => !have.has(s));
    const overlap = required.length ? Math.round(((required.length - missing.length) / required.length) * 100) : 0;
    return { occupationId: o.id || o.code, title: o.title || o.name, overlap, missingSkills: missing, brightOutlook: o.brightOutlook === true };
  }).sort((a,b) => (b.overlap + (b.brightOutlook ? 5 : 0)) - (a.overlap + (a.brightOutlook ? 5 : 0))).slice(0, limit);
}

module.exports = { buildSkillGraph, prioritizeSkillGaps, buildLearningPath, suggestCareerAlternatives };
