const express=require("express");
const engine=require("./career-execution-progress-engine");
const router=express.Router();
router.post("/api/runtime/work-economy/career/execution-progress",(req,res)=>{
 try{res.json({capability:"CAREER_EXECUTION_AND_PROGRESS",execution:"USER_CONTROLLED_ANALYSIS",...engine.buildProgressSnapshot(req.body||{})});}
 catch(e){res.status(400).json({capability:"CAREER_EXECUTION_AND_PROGRESS",error:"INVALID_INPUT",message:e.message});}
});
module.exports=router;
