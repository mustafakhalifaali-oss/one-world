const express=require("express");const engine=require("./application-workspace-engine");const router=express.Router();
router.post("/api/runtime/work-economy/career/application-workspace",(req,res)=>{try{res.json(engine.buildApplicationWorkspace(req.body||{}));}catch(e){res.status(400).json({error:"INVALID_INPUT",message:e.message});}});
router.post("/api/runtime/work-economy/career/application-status",(req,res)=>{try{res.json(engine.updateApplicationStatus(req.body.application||{},req.body.status,req.body.note));}catch(e){res.status(400).json({error:e.message});}});
module.exports=router;
