// Catalogue applicability only. This module never approves, renders, or infers physical events from the style name.
import {createHash} from 'node:crypto';
const EXPECTED_IDS_SHA='455cc074f6766a96151554856a00ba13166679f7726c4f17d4653c31357ae578',EXPECTED_PIN='c1e9ccb2f19ba15d4435fd6d0832a6f352c9dc68';
const req=(ok,msg)=>{if(!ok)throw Error(msg)};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===keys.split(' ').sort().join('|');
const strings=v=>Array.isArray(v)&&v.length>0&&Array.from(v).every(x=>typeof x==='string'&&x.length>0)&&new Set(v).size===v.length;
export function validateRegistry(r){
 req(exact(r,'schema catalog baseline_checks check_fields action_profiles family_hints styles')&&r.schema==='nz-style-physics-registry/1','registry schema');
 req(exact(r.catalog,'commit path count sorted_ids_sha256')&&r.catalog.commit===EXPECTED_PIN&&r.catalog.path==='docs/NZ-STYLE-TEMPLATES.json'&&r.catalog.count===83&&r.catalog.sorted_ids_sha256===EXPECTED_IDS_SHA,'catalogue pin');
 const ids=r.styles?.map(x=>x.id);req(strings(ids)&&ids.length===83&&createHash('sha256').update(JSON.stringify([...ids].sort())+'\n').digest('hex')===EXPECTED_IDS_SHA,'catalogue ID set mismatch');
 req(r.check_fields&&typeof r.check_fields==='object'&&Object.values(r.check_fields).every(strings),'invalid field definitions');
 const checks=new Set(Object.keys(r.check_fields));req(strings(r.baseline_checks)&&r.baseline_checks.every(x=>checks.has(x)),'baseline checks');
 req(r.action_profiles&&Object.values(r.action_profiles).every(v=>strings(v)&&v.every(x=>checks.has(x))),'action check map');
 for(const name of ['native_clock','scene_space','visibility_layout','video_qc']){
  req(r.baseline_checks.includes(name),'missing baseline check: '+name);
 }
 for(const field of ['world_or_layout_bounds','screen_bounds','visibility_policy']){
  req(r.check_fields.visibility_layout.includes(field),'missing visibility sensor: '+field);
 }
 for(const check of ['wheel_rolling','support_contact','collision','swept_collision']){
  req(r.action_profiles.vehicle_roll?.includes(check),'missing vehicle check: '+check);
 }
 const acts=new Set(Object.keys(r.action_profiles));req(r.family_hints&&Object.values(r.family_hints).every(v=>strings(v)&&v.every(x=>acts.has(x))),'family hints');
 req(r.styles.every(s=>exact(s,'id family validation_status')&&s.validation_status==='unvalidated'&&typeof s.family==='string'&&Object.hasOwn(r.family_hints,s.family)),'style profile status');
 return r;
}
export function ALL_FIELDS(r){validateRegistry(r);return new Set(Object.values(r.check_fields).flat())}
export function resolveStyle(r,id,scene){
 validateRegistry(r);const style=r.styles.find(x=>x.id===id);req(style,'unknown public style ID');
 req(exact(scene,'space native_fps actions available')&&['2d','2.5d','3d'].includes(scene.space)&&[30,60].includes(scene.native_fps),'explicit native fps/space');
 const knownActions=new Set(Object.keys(r.action_profiles)),fields=ALL_FIELDS(r);
 req(Array.isArray(scene.actions)&&new Set(scene.actions).size===scene.actions.length&&Array.from(scene.actions).every(x=>knownActions.has(x)),'unknown or repeated action');
 req(Array.isArray(scene.available)&&new Set(scene.available).size===scene.available.length&&Array.from(scene.available).every(x=>fields.has(x)),'unknown or repeated sensor field');
 const declared=scene.actions.length>0,selected=new Set([...r.baseline_checks,...scene.actions.flatMap(x=>r.action_profiles[x])]),avail=new Set(scene.available);
 const checks=Object.entries(r.check_fields).map(([check,required_fields])=>{
  const applicable=selected.has(check);
  if(!applicable&&declared)return {check,status:'not_applicable',reason:'no explicitly declared event needing this check',required_fields:[],missing_fields:[]};
  const missing_fields=required_fields.filter(x=>!avail.has(x));
  return {check,status:'unvalidated',reason:!declared&&!applicable?'scene actions not declared':missing_fields.length?'required sensors missing':'field presence only; renderer/QA evidence still required',required_fields,missing_fields};
 });
 const unproven_actions=scene.actions.filter(x=>!r.family_hints[style.family].includes(x)),missing_base_fields=checks.filter(x=>r.baseline_checks.includes(x.check)).flatMap(x=>x.missing_fields);
 return {schema:'nz-style-physics-applicability/1',style_id:id,family:style.family,space:scene.space,native_fps:scene.native_fps,action_declaration:declared?'explicit':'missing',status:'unvalidated',unproven_actions,checks,missing_base_fields,ready_for_measurement:declared&&!unproven_actions.length&&checks.every(x=>x.status==='not_applicable'||!x.missing_fields.length),approval:false,publication:false,visualQA:'PENDING'};
}
