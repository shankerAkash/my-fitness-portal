(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset()*60000).toISOString().slice(0,10); };
  const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const opts = ["Bench press","Smith machine bench press","Incline dumbbell press","Chest fly","Push-ups","Lat pulldown","Seated cable row","Dumbbell row","Barbell row","Triceps pushdown","Overhead triceps extension","Dumbbell curl","Hammer curl","Cable curl","Shoulder press","Lateral raise","Rear-delt fly","Squat","Smith machine squat","Romanian deadlift","Leg press","Lunges","Split squat","Calf raise","Plank","Crunches","Leg raises","Treadmill walk","Outdoor run","Treadmill run","Elliptical","Rowing machine","Ski erg","Cycling","Other / custom"];
  let sb, user, D={days:[],food:[],exercise:[],challenges:[],targets:{calories:2200,protein:150,steps:10000,exercise_minutes:35}}, cursor=new Date();
  cursor.setDate(1);
  function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2600)}
  function setSync(s){$("syncStatus").textContent=s}
  function showAuth(){ $("authView").classList.remove("hidden");$("appView").classList.add("hidden");$("signOutBtn").classList.add("hidden");$("userEmail").textContent=""; }
  function showApp(){ $("authView").classList.add("hidden");$("appView").classList.remove("hidden");$("signOutBtn").classList.remove("hidden");$("userEmail").textContent=user.email||""; }
  async function auth(action){
    $("authMessage").textContent="";$("authMessage").className="message";
    const email=$("authEmail").value.trim(),password=$("authPassword").value;
    if(!email||!password){$("authMessage").textContent="Enter your email and password.";return}
    const btn=action==="signup"?$("signUpBtn"):$("signInBtn");btn.disabled=true;
    try{
      const result=action==="signup"?await sb.auth.signUp({email,password}):await sb.auth.signInWithPassword({email,password});
      if(result.error)throw result.error;
      if(action==="signup"&&!result.data.session){$("authMessage").textContent="Account created. Check your email to confirm it, then sign in."; $("authMessage").classList.add("success");}
      else {user=result.data.user;await startApp();}
    }catch(e){$("authMessage").textContent=e.message||String(e);$("authMessage").classList.add("error")}
    finally{btn.disabled=false}
  }
  async function startApp(){if(!user)return;showApp();setSync("Loading cloud data…");try{await ensureTargets();await load();setSync("Synced");}catch(e){setSync("Sync error");toast(e.message||String(e));}}
  async function ensureTargets(){
    const {data,error}=await sb.from("targets").select("*").eq("user_id",user.id).maybeSingle();
    if(error)throw error;
    if(!data){const {error:e}=await sb.from("targets").insert({user_id:user.id});if(e)throw e;}
  }
  async function load(){
    setSync("Syncing…");
    const tables=["daily_logs","food_logs","exercise_logs","challenges","targets"];
    const results=await Promise.all(tables.map(t=>sb.from(t).select("*").eq("user_id",user.id).order(t==="targets"?"updated_at":t==="daily_logs"?"log_date":"created_at",{ascending:false}).limit(t==="targets"?1:2000)));
    for(let i=0;i<results.length;i++)if(results[i].error)throw results[i].error;
    const [days,food,exercise,challenges,targets]=results.map(x=>x.data||[]);
    D.days=days.map(x=>({date:x.log_date,steps:x.steps,exercise_minutes:x.exercise_minutes,weight:x.weight,notes:x.notes}));
    D.food=food.map(x=>({id:x.id,date:x.log_date,meal:x.meal,name:x.name,quantity:x.quantity,calories:x.calories,protein:x.protein,carbs:x.carbs,fat:x.fat}));
    D.exercise=exercise.map(x=>({id:x.id,date:x.log_date,exercise:x.exercise,sets:x.sets,reps:x.reps,load:x.load,duration:x.duration,distance:x.distance,rpe:x.rpe,notes:x.notes}));
    D.challenges=challenges.map(x=>({id:x.id,name:x.name,duration:x.duration,start_date:x.start_date,active:x.active,status:x.status}));
    D.targets=targets[0]||{calories:2200,protein:150,steps:10000,exercise_minutes:35};
    ["tc","tp","ts","te"].forEach((id,i)=>$(id).value=[D.targets.calories,D.targets.protein,D.targets.steps,D.targets.exercise_minutes][i]);
    const t=today();["fd","ed","dd","start"].forEach(id=>$(id).value=t);
    $("exerciseName").innerHTML=opts.map(x=>`<option>${esc(x)}</option>`).join("");
    render();setSync("Synced");
  }
  async function save(table,row){const {error}=await sb.from(table).upsert({...row,user_id:user.id});if(error)throw error;}
  function foods(d){return D.food.filter(x=>x.date===d)}
  function exs(d){return D.exercise.filter(x=>x.date===d)}
  function sums(d){const a=foods(d);return {c:a.reduce((s,x)=>s+(+x.calories||0),0),p:a.reduce((s,x)=>s+(+x.protein||0),0)}}
  function mins(d){return exs(d).reduce((s,x)=>s+(+x.duration||0),0)+ +(D.days.find(x=>x.date===d)?.exercise_minutes||0)}
  function state(d){
    const has=D.days.some(x=>x.date===d)||foods(d).length||exs(d).length;if(!has)return "none";
    const s=sums(d),day=D.days.find(x=>x.date===d)||{},t=D.targets;let ok=true;
    if(+t.calories>0&&s.c>+t.calories)ok=false;
    if(+t.protein>0&&s.p<+t.protein)ok=false;
    if(+t.steps>0&&(+day.steps||0)<+t.steps)ok=false;
    if(+t.exercise_minutes>0&&mins(d)<+t.exercise_minutes)ok=false;
    return ok?"green":"red";
  }
  function renderCal(){
    const y=cursor.getFullYear(),m=cursor.getMonth(),first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
    $("month").textContent=cursor.toLocaleDateString(undefined,{month:"long",year:"numeric"});
    let h=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(x=>`<div class="calhead">${x}</div>`).join("");
    for(let i=0;i<first;i++)h+='<div class="empty"></div>';
    for(let i=1;i<=n;i++){const d=`${y}-${String(m+1).padStart(2,"0")}-${String(i).padStart(2,"0")}`,s=state(d);h+=`<button class="day ${s} ${d===today()?"today":""}" data-d="${d}"><b>${i}</b><small>${s==="green"?"Complete":s==="red"?"Missed":""}</small></button>`}
    $("calendar").innerHTML=h;
    document.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{const d=D.days.find(x=>x.date===b.dataset.d)||{};$("dd").value=b.dataset.d;$("ds").value=d.steps??"";$("dm").value=d.exercise_minutes??"";$("dw").value=d.weight??"";$("dn").value=d.notes??"";tab("targets")});
  }
  function datefmt(s){return new Date(s+"T12:00:00").toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}
  function renderChallenge(){
    const c=D.challenges.find(x=>x.active);
    if(!c){$("challengeBadge").textContent="No active challenge";$("current").textContent="No active challenge. Start one whenever you like."}
    else{const diff=Math.floor((new Date(today()+"T12:00:00")-new Date(c.start_date+"T12:00:00"))/86400000)+1,day=Math.max(0,Math.min(c.duration,diff)),end=new Date(c.start_date+"T12:00:00");end.setDate(end.getDate()+c.duration-1);$("challengeBadge").textContent=`Day ${day}/${c.duration}`;$("current").innerHTML=`<b>${esc(c.name)}</b><p>${c.duration}-day challenge · ${datefmt(c.start_date)} – ${datefmt(end.toISOString().slice(0,10))}</p><div class="progress"><span style="width:${Math.max(0,Math.min(100,day/c.duration*100))}%"></span></div><p>Day ${day} of ${c.duration}</p><button data-end="${c.id}">End challenge</button>`}
    $("past").innerHTML=D.challenges.filter(x=>!x.active).map(x=>`<div class="item"><b>${esc(x.name)}</b> · ${x.duration} days · ${datefmt(x.start_date)} · ${esc(x.status)}</div>`).join("")||"No past challenges.";
    document.querySelectorAll("[data-end]").forEach(b=>b.onclick=()=>endChallenge(Number(b.dataset.end)));
  }
  function renderLists(){
    const ff=$("foodFilter").value,ef=$("exFilter").value;
    $("foodHistory").innerHTML=D.food.filter(x=>!ff||x.date===ff).map(x=>`<div class="item"><b>${esc(x.name)}</b> · ${x.calories||0} kcal<div class="muted">${x.date} · ${esc(x.meal)} · ${esc(x.quantity)} · P ${x.protein||0} · C ${x.carbs||0} · F ${x.fat||0}</div><button data-del="food_logs" data-id="${x.id}">Delete</button></div>`).join("")||"No food entries.";
    $("exHistory").innerHTML=D.exercise.filter(x=>!ef||x.date===ef).map(x=>`<div class="item"><b>${esc(x.exercise)}</b><div class="muted">${x.date} · ${x.sets||""} sets · ${esc(x.reps||"")} reps · ${esc(x.load||"")} · ${x.duration||0} min</div><button data-del="exercise_logs" data-id="${x.id}">Delete</button></div>`).join("")||"No exercise entries.";
    document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>deleteEntry(b.dataset.del,Number(b.dataset.id)));
  }
  function render(){
    const d=today(),s=sums(d),day=D.days.find(x=>x.date===d)||{},t=D.targets;
    $("cal").textContent=s.c?Math.round(s.c).toLocaleString():"—";$("pro").textContent=s.p?s.p.toFixed(1)+" g":"—";$("steps").textContent=day.steps||"—";
    $("calT").textContent="Ceiling "+t.calories;$("proT").textContent="Minimum "+t.protein+" g";$("stepsT").textContent="Minimum "+t.steps;
    $("status").textContent=state(d)==="green"?"Complete":state(d)==="red"?"Missed":"—";$("statusHint").textContent=mins(d)+" exercise min";
    $("todayFood").innerHTML=foods(d).map(x=>`<div class="item"><b>${esc(x.name)}</b><div class="muted">${esc(x.meal)} · ${x.calories||0} kcal · P ${x.protein||0}g</div></div>`).join("")||"No food logged.";
    $("todayExercise").innerHTML=exs(d).map(x=>`<div class="item"><b>${esc(x.exercise)}</b><div class="muted">${x.sets||""} sets · ${esc(x.reps||"")} reps · ${esc(x.load||"")} · ${x.duration||0} min</div></div>`).join("")||"No exercise logged.";
    renderCal();renderLists();renderChallenge();
  }
  function tab(t){document.querySelectorAll(".panel").forEach(s=>s.classList.toggle("hidden",s.id!==t));document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.tab===t))}
  async function deleteEntry(table,id){if(!confirm("Delete this log entry?"))return;const {error}=await sb.from(table).delete().eq("id",id).eq("user_id",user.id);if(error)throw error;await load();toast("Entry deleted")}
  async function endChallenge(id){const {error}=await sb.from("challenges").update({active:false,status:"Ended"}).eq("id",id).eq("user_id",user.id);if(error)throw error;await load();toast("Challenge ended")}
  async function run(fn){try{setSync("Saving…");await fn();await load();toast("Saved");}catch(e){setSync("Sync error");toast(e.message||String(e));}}
  $("signInBtn").onclick=e=>{e.preventDefault();auth("signin")};$("signUpBtn").onclick=()=>auth("signup");
  $("authForm").onsubmit=e=>{e.preventDefault();auth("signin")};
  $("signOutBtn").onclick=async()=>{await sb.auth.signOut();user=null;showAuth()};
  document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
  $("prev").onclick=()=>{cursor.setMonth(cursor.getMonth()-1);renderCal()};$("next").onclick=()=>{cursor.setMonth(cursor.getMonth()+1);renderCal()};
  $("foodForm").onsubmit=e=>{e.preventDefault();run(async()=>{const row={log_date:$("fd").value,meal:$("meal").value,name:$("foodName").value.trim(),quantity:$("qty").value,calories:$("fc").value||0,protein:$("fp").value||0,carbs:$("fcarb").value||0,fat:$("ffat").value||0};const {error}=await sb.from("food_logs").insert({...row,user_id:user.id});if(error)throw error;["foodName","qty","fc","fp","fcarb","ffat"].forEach(x=>$(x).value="")})};
  $("exForm").onsubmit=e=>{e.preventDefault();run(async()=>{let name=$("exerciseName").value;if(name==="Other / custom"){name=prompt("Exercise name?");if(!name)return}const row={log_date:$("ed").value,exercise:name,sets:$("sets").value||null,reps:$("reps").value,load:$("load").value,duration:$("duration").value||0,distance:$("distance").value||null,rpe:$("rpe").value||null,notes:$("enotes").value};const {error}=await sb.from("exercise_logs").insert({...row,user_id:user.id});if(error)throw error;["sets","reps","load","duration","distance","rpe","enotes"].forEach(x=>$(x).value="")})};
  $("targetForm").onsubmit=e=>{e.preventDefault();run(async()=>{const row={calories:+$("tc").value||0,protein:+$("tp").value||0,steps:+$("ts").value||0,exercise_minutes:+$("te").value||0,updated_at:new Date().toISOString()};const {error}=await sb.from("targets").upsert({...row,user_id:user.id},{onConflict:"user_id"});if(error)throw error})};
  $("dayForm").onsubmit=e=>{e.preventDefault();run(async()=>{const row={log_date:$("dd").value,steps:$("ds").value||0,exercise_minutes:$("dm").value||0,weight:$("dw").value||null,notes:$("dn").value};const {error}=await sb.from("daily_logs").upsert({...row,user_id:user.id},{onConflict:"user_id,log_date"});if(error)throw error})};
  $("challengeForm").onsubmit=e=>{e.preventDefault();run(async()=>{const {error:e1}=await sb.from("challenges").update({active:false,status:"Replaced by a new challenge"}).eq("user_id",user.id).eq("active",true);if(e1)throw e1;const {error:e2}=await sb.from("challenges").insert({user_id:user.id,name:$("cname").value,duration:+$("duration").value,start_date:$("start").value,active:true,status:"Active"});if(e2)throw e2})};
  $("foodFilter").onchange=renderLists;$("exFilter").onchange=renderLists;
  $("exportBtn").onclick=()=>{const payload={exported_at:new Date().toISOString(),targets:D.targets,days:D.days,food:D.food,exercise:D.exercise,challenges:D.challenges};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="my-fitness-portal-backup.json";a.click();URL.revokeObjectURL(a.href)};
  $("start").onchange=$("duration").onchange=()=>{const d=new Date($("start").value+"T12:00:00");d.setDate(d.getDate()+(+$("duration").value)-1);$("preview").textContent=$("start").value?`Ends ${datefmt(d.toISOString().slice(0,10))}`:""};
  async function init(){
    if(!window.supabase||!window.APP_CONFIG?.SUPABASE_URL||!window.APP_CONFIG?.SUPABASE_ANON_KEY){showAuth();$("authMessage").textContent="Supabase configuration is missing. Check config.js.";return}
    sb=window.supabase.createClient(window.APP_CONFIG.SUPABASE_URL,window.APP_CONFIG.SUPABASE_ANON_KEY);
    const {data:{session}}=await sb.auth.getSession();
    if(session){user=session.user;await startApp()}else showAuth();
    sb.auth.onAuthStateChange(async(_event,session)=>{if(session&&(!user||user.id!==session.user.id)){user=session.user;await startApp()}else if(!session){user=null;showAuth()}});
  }
  init().catch(e=>{showAuth();$("authMessage").textContent=e.message||String(e)});
})();