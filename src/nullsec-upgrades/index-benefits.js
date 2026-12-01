'use strict';
const path = require('node:path');
const { applyStrategicStartup } = require('./strategic-index');
function create(config,log,warn,observation){
 let sov; const cached=new Map(); let ready=false;
 function points(state){if(!state?.claimStructureID)return 0;const d=state.devIndices||{};return Math.max(0,Math.min(15,sov.getOperationalIndexLevel(d.industrialPoints)+sov.getOperationalIndexLevel(d.militaryPoints)+sov.getStrategicIndexLevel(d.claimedForDays)));}
 function getIndexPoints(id){if(!config.indexPoints||!sov)return 0;try{return points(sov.getSystemState(Number(id)));}catch(e){warn(e.message);return 0;}}
 function snapshot(state){if(!state?.claimStructureID)return;const id=Number(state.solarSystemID);if(!cached.has(id)){const n=points(state);cached.set(id,n);if(observation.active())observation.emit("index.snapshot",{systemID:id,points:n,indices:state.devIndices});}}
 function attach(exports,filename){if((!config.indexPoints&&!config.forceStrategicIndex)||sov||!filename.endsWith('/services/sovereignty/sovState.js'))return;sov=exports;
  const original=sov.upsertSystemState;if(typeof original!=='function')return;
  if(config.indexPoints) sov.upsertSystemState=function(id){const result=original.apply(this,arguments);if(ready)try{snapshot(result);}catch(e){warn(e.message);}return result;};
  setImmediate(()=>{
   if(config.forceStrategicIndex){
    const dir=path.dirname(filename);
    const world=require(path.join(dir,"../../space/worldData"));
    const corps=require(path.join(dir,"../corporation/corporationState"));
    const thresholds=require(path.join(dir,"sovConstants")).STRATEGIC_INDEX_DAY_THRESHOLDS;
    const gm=require(path.join(dir,"sovGmState"));
    const {currentFileTime}=require(path.join(dir,"../_shared/serviceHelpers"));
    const changed=applyStrategicStartup(sov,world,corps,thresholds,gm,currentFileTime,observation);
    if(config.verbose)log(`Strategic index startup: ${changed} systems updated`);
   }
   if(config.indexPoints){try{for(const state of sov.listAllSovereigntySystemStates())snapshot(state);ready=true;}catch(e){warn(`Index snapshot failed: ${e.message}`);}}
  }).unref();
 }
 function bonus(id){return cached.get(Number(id))||0;}
 return {attach,getIndexPoints,debugSnapshot:id=>{if(!sov||!ready)return null;const s=sov.getSystemState(id);if(!s?.claimStructureID)return null;const d=s.devIndices||{};return {industrial:sov.getOperationalIndexLevel(d.industrialPoints),military:sov.getOperationalIndexLevel(d.militaryPoints),strategic:sov.getStrategicIndexLevel(d.claimedForDays),live:points(s),cached:cached.get(Number(id))??null};},debugReady:()=>ready&&!!sov,escalationBonus:id=>config.indexEscalation?bonus(id):0,boostResources:(id,local)=>{const n=config.indexResources?bonus(id):0;const result=n?{power:Math.round(local.power*(1+n/100)),workforce:Math.round(local.workforce*(1+n/100))}:local; if(observation.active())observation.emit("resources.bonus",{systemID:id,points:n,local,result}); return result;}};
}
module.exports={create};
