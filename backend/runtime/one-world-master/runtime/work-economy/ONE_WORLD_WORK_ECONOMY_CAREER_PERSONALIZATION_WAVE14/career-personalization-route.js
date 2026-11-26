const express=require("express"),e=require("./career-personalization-engine");const r=express.Router();
r.post("/api/runtime/work-economy/career/personalization",(q,x)=>{try{x.json(e.build(q.body||{}))}catch(z){x.status(400).json({error:"INVALID_INPUT",message:z.message})}});
r.post("/api/runtime/work-economy/career/personalization/ingest-outcome",(q,x)=>{try{x.json(e.ingestOutcome(q.body.profile||{},q.body.outcome||{}))}catch(z){x.status(400).json({error:"INVALID_INPUT",message:z.message})}});
module.exports=r;
