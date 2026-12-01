import {useEffect,useState,type FormEvent} from "react";
type Program={_id:string;name:string;code:string;description:string;status:string;focusAreas:string[]};
type Opportunity={_id:string;title:string;code:string;summary:string;currency:string;minimumAward:number;maximumAward:number;opensAt:string;closesAt:string;status:string;eligibilityCriteria:Array<{key:string;label:string;responseType:string;required:boolean;options?:string[]}>};
const API=(import.meta.env.VITE_API_BASE_URL as string|undefined)||"http://localhost:4000";
async function call<T>(path:string,token:string,init:RequestInit={}):Promise<T>{const r=await fetch(API+path,{...init,credentials:"include",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token}});if(!r.ok){const b=await r.json().catch(()=>null);throw new Error(b?.error?.message||"Request failed");}return r.json() as Promise<T>;}
const dateInput=(date:Date)=>new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
export default function FundingWorkspace({token,organizationId,role}:{token:string;organizationId:string;role:string}){
 const [programs,setPrograms]=useState<Program[]>([]),[selected,setSelected]=useState(""),[opportunities,setOpportunities]=useState<Opportunity[]>([]);
 const [name,setName]=useState(""),[code,setCode]=useState(""),[description,setDescription]=useState(""),[focusAreas,setFocusAreas]=useState(""),[title,setTitle]=useState(""),[summary,setSummary]=useState(""),[details,setDetails]=useState(""),[currency,setCurrency]=useState("USD"),[minimum,setMinimum]=useState("1000"),[maximum,setMaximum]=useState("25000"),[opens,setOpens]=useState(dateInput(new Date())),[closes,setCloses]=useState(dateInput(new Date(Date.now()+30*86400000))),[criteria,setCriteria]=useState('[{"key":"registered_org","label":"Is the applicant a registered organization?","responseType":"boolean","required":true}]');
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[refresh,setRefresh]=useState(0);
 const base="/api/v1/organizations/"+organizationId;
 useEffect(()=>{let live=true;call<{items:Program[]}>(base+"/programs?page=1&limit=50",token).then(d=>{if(live){setPrograms(d.items);setSelected(v=>v||d.items[0]?._id||"");}}).catch(e=>{if(live)setError(e.message);});return()=>{live=false;};},[base,token,refresh]);
 useEffect(()=>{if(!selected){setOpportunities([]);return;}let live=true;call<{items:Opportunity[]}>(base+"/programs/"+selected+"/opportunities?page=1&limit=50",token).then(d=>{if(live)setOpportunities(d.items);}).catch(e=>{if(live)setError(e.message);});return()=>{live=false;};},[base,selected,token,refresh]);
 async function submitProgram(e:FormEvent){e.preventDefault();setBusy(true);setError("");setNotice("");try{const d=await call<{program:Program}>(base+"/programs",token,{method:"POST",body:JSON.stringify({name,code,description,focusAreas:focusAreas.split(",").map(x=>x.trim()).filter(Boolean)})});setPrograms(v=>[d.program,...v]);setSelected(d.program._id);setName("");setCode("");setDescription("");setFocusAreas("");setNotice("Grant program created.");}catch(e){setError(e instanceof Error?e.message:"Unable to create program");}finally{setBusy(false);}}
 async function submitOpportunity(e:FormEvent){e.preventDefault();if(!selected)return;setBusy(true);setError("");setNotice("");try{const parsed=JSON.parse(criteria);if(!Array.isArray(parsed))throw new Error("Eligibility criteria must be a JSON array");await call(base+"/programs/"+selected+"/opportunities",token,{method:"POST",body:JSON.stringify({title,code,summary,description:details,currency,minimumAward:Number(minimum),maximumAward:Number(maximum),opensAt:new Date(opens).toISOString(),closesAt:new Date(closes).toISOString(),eligibilityCriteria:parsed})});setTitle("");setCode("");setSummary("");setDetails("");setRefresh(v=>v+1);setNotice("Funding opportunity saved as draft.");}catch(e){setError(e instanceof Error?e.message:"Unable to create opportunity");}finally{setBusy(false);}}
 async function transition(id:string,action:"publish"|"close"|"archive"){setBusy(true);setError("");setNotice("");try{await call(base+"/programs/"+selected+"/opportunities/"+id+"/"+action,token,{method:"POST"});setRefresh(v=>v+1);setNotice("Opportunity "+action+" action completed.");}catch(e){setError(e instanceof Error?e.message:"Unable to update opportunity");}finally{setBusy(false);}}
 const canWrite=["owner","program_administrator","grants_officer"].includes(role);
 return <section className="panel funding-panel">
  <div className="funding-head"><div><p className="eyebrow">MILESTONE 3 · FUNDING OPERATIONS</p><h2>Programs & funding opportunities</h2><p className="muted">Manage funding calls and explicit eligibility questions. Publishing does not evaluate applicants.</p></div><span className="role">{role.replaceAll("_"," ")}</span></div>
  {error&&<p className="error" role="alert">{error}</p>}
  {notice&&<p className="success-note" role="status">{notice}</p>}
  <div className="funding-grid">
   <div>
    <h3>Grant programs</h3>
    {programs.map(p=><button type="button" key={p._id} className={"program-choice "+(selected===p._id?"active":"")} onClick={()=>setSelected(p._id)}><strong>{p.name}</strong><small>{p.code} · {p.status}</small></button>)}
    {!programs.length&&<p className="muted">No grant programs yet.</p>}
    {canWrite&&<form className="funding-form" onSubmit={submitProgram}>
     <h4>Create a program</h4>
     <label>Program name<input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
     <label>Program code<input required minLength={2} maxLength={32} value={code} onChange={e=>setCode(e.target.value.toUpperCase())}/></label>
     <label>Description<textarea required minLength={2} maxLength={4000} value={description} onChange={e=>setDescription(e.target.value)}/></label>
     <label>Focus areas (comma separated)<input value={focusAreas} onChange={e=>setFocusAreas(e.target.value)}/></label>
     <button className="primary" disabled={busy}>Create program</button>
    </form>}
   </div>
   <div>
    <h3>Funding opportunities</h3>
    {selected?<>
     {opportunities.map(o=><article className="opportunity-card" key={o._id}>
      <div className="opportunity-top"><strong>{o.title}</strong><span className={"status status-"+o.status}>{o.status}</span></div>
      <p>{o.summary}</p>
      <div className="opportunity-meta">{o.code} · {o.currency} {o.minimumAward.toLocaleString()}–{o.maximumAward.toLocaleString()}</div>
      <small>{new Date(o.opensAt).toLocaleDateString()} – {new Date(o.closesAt).toLocaleDateString()} · {o.eligibilityCriteria.length} eligibility questions</small>
      <div className="opportunity-actions">
       {canWrite&&o.status==="draft"&&<button type="button" className="secondary" disabled={busy} onClick={()=>transition(o._id,"publish")}>Publish</button>}
       {canWrite&&o.status==="published"&&<button type="button" className="secondary" disabled={busy} onClick={()=>transition(o._id,"close")}>Close call</button>}
       {canWrite&&["draft","closed"].includes(o.status)&&<button type="button" className="secondary" disabled={busy} onClick={()=>transition(o._id,"archive")}>Archive</button>}
      </div>
     </article>)}
     {!opportunities.length&&<p className="muted">No opportunities in this program yet.</p>}
     {canWrite&&<form className="funding-form" onSubmit={submitOpportunity}>
      <h4>Create an opportunity (draft)</h4>
      <label>Opportunity title<input required minLength={3} maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/></label>
      <label>Opportunity code<input required minLength={2} maxLength={32} value={code} onChange={e=>setCode(e.target.value.toUpperCase())}/></label>
      <label>Short summary<textarea required minLength={10} maxLength={500} value={summary} onChange={e=>setSummary(e.target.value)}/></label>
      <label>Full description<textarea required minLength={10} maxLength={8000} value={details} onChange={e=>setDetails(e.target.value)}/></label>
      <div className="amount-grid">
       <label>Currency<input required maxLength={3} minLength={3} value={currency} onChange={e=>setCurrency(e.target.value.toUpperCase())}/></label>
       <label>Minimum award<input type="number" min="0" step="0.01" required value={minimum} onChange={e=>setMinimum(e.target.value)}/></label>
       <label>Maximum award<input type="number" min="0" step="0.01" required value={maximum} onChange={e=>setMaximum(e.target.value)}/></label>
      </div>
      <div className="amount-grid">
       <label>Opens at<input type="datetime-local" required value={opens} onChange={e=>setOpens(e.target.value)}/></label>
       <label>Closes at<input type="datetime-local" required value={closes} onChange={e=>setCloses(e.target.value)}/></label>
      </div>
      <label>Eligibility questions (JSON array)<textarea className="criteria-input" spellCheck={false} value={criteria} onChange={e=>setCriteria(e.target.value)}/></label>
      <button className="primary" disabled={busy}>Save draft opportunity</button>
     </form>}
    </>:<p className="muted">Create or select a program to manage its opportunities.</p>}
   </div>
  </div>
 </section>;
}
