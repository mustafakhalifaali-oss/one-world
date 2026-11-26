'use strict';
const engine = require('./skill-graph-engine');

async function skillGraphRoute(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (req.method !== 'POST') return false;
  if (url.pathname !== '/api/runtime/work-economy/career/skill-graph') return false;
  let body = '';
  req.on('data', c => { body += c; });
  req.on('end', () => {
    try {
      const data = JSON.parse(body || '{}');
      const graph = engine.buildSkillGraph(data);
      const gaps = engine.prioritizeSkillGaps({ required: data.requiredSkills, preferred: data.preferredSkills, candidate: data.candidateSkills });
      const learning = engine.buildLearningPath({ missingSkills: gaps.priorityOrder, learningItems: data.learningItems });
      const alternatives = engine.suggestCareerAlternatives({ currentSkills: data.candidateSkills, occupations: data.alternativeOccupations });
      res.writeHead(200, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify({ status:'ok', capability:'CAREER_SKILL_GRAPH_AND_LEARNING_PATH', graph, gaps, learning, alternatives, trust:{ mode:'decision-support', note:'Learning and occupation recommendations require source-backed data; no course or vacancy is fabricated.' } }));
    } catch (e) {
      res.writeHead(400, {'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify({ error:'INVALID_JSON_OR_INPUT', message:e.message }));
    }
  });
  return true;
}
module.exports = skillGraphRoute;
