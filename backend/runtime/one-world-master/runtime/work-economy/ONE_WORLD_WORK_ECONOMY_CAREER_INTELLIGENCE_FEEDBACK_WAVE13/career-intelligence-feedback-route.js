'use strict';
const express=require('express');
const engine=require('./career-intelligence-feedback-loop');
const router=express.Router();
router.post('/career/intelligence-feedback',(req,res)=>{
  try { return res.json(engine.buildFeedbackLoop(req.body||{})); }
  catch(e){ return res.status(400).json({state:'ERROR',error:e.message}); }
});
router.post('/career/compare-paths',(req,res)=>{
  try { return res.json({state:'ANALYSIS_ONLY',paths:engine.comparePaths((req.body||{}).paths||[]),safety:{causalClaims:false}}); }
  catch(e){ return res.status(400).json({state:'ERROR',error:e.message}); }
});
module.exports=router;
