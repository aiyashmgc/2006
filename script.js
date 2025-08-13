(function(){
  const STORAGE_KEY='mgcp_projects_v4'; const TEAMS_KEY='mgcp_teams_v4'; const PRICING_KEY='mgcp_pricing_v1';
  let teams=[
    {id:'gypsum',name:'Gypsum Team',color:'#1abc9c'},
    {id:'paint',name:'Gypsum Paint Team',color:'#f39c12'},
    {id:'wiring',name:'Wiring Team',color:'#9b59b6'},
    {id:'ac',name:'AC Team',color:'#3498db'},
    {id:'plumbing',name:'Plumbing Team',color:'#e67e22'},
    {id:'other',name:'Other',color:'#7f8c8d'},
  ];
  let projects=[]; let pricingOverrides={};

  function loadAll(){
    try{projects=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');}catch{projects=[];}
    if(projects.length===0){
      projects.push({id:generateUUID(),name:'Default Project',areas:[{id:generateUUID(),name:'Area A',sqft:1000,workTypes:['GCS','P'],tasks:[{id:generateUUID(),team:'gypsum',teamNameCustom:'',startDate:formatDateDMY(new Date()),endDate:formatDateDMY(new Date()),notes:'',completed:false}]}]});
    }
    try{const t=JSON.parse(localStorage.getItem(TEAMS_KEY)||'[]'); if(Array.isArray(t)&&t.length) teams=t;}catch{}
    try{pricingOverrides=JSON.parse(localStorage.getItem(PRICING_KEY)||'{}');}catch{}
  }
  function saveAll(){localStorage.setItem(STORAGE_KEY,JSON.stringify(projects));localStorage.setItem(TEAMS_KEY,JSON.stringify(teams));localStorage.setItem(PRICING_KEY,JSON.stringify(pricingOverrides));}

  document.addEventListener('DOMContentLoaded',()=>{loadAll();const page=document.body.dataset.page;if(page==='planner')initPlanner();if(page==='dashboard')initDashboard();});

  // ===== Planner =====
  function initPlanner(){
    const projectSelect=document.getElementById('project-select');
    const btnNewProject=document.getElementById('btn-new-project');
    const btnDeleteProject=document.getElementById('btn-delete-project');
    const areasContainer=document.getElementById('areas-container');
    const btnAddArea=document.getElementById('btn-add-area');
    const btnDownload=document.getElementById('btn-download');
    const btnGantt=document.getElementById('btn-gantt-view');
    const btnLegend=document.getElementById('btn-legend-view');
    const btnPricing=document.getElementById('btn-pricing-view');
    const legendContainer=document.getElementById('legend-container');
    const teamLegendList=document.getElementById('team-legend-list');
    const btnAddTeam=document.getElementById('btn-add-team');
    const ganttPlanner=document.getElementById('gantt-planner');
    const pricingContainer=document.getElementById('pricing-container');
    const pricingTables=document.getElementById('pricing-tables');

    let currentProjectId=projects[0].id;
    let saveDebounced=debounce(saveAll,400);

    function renderProjectSelect(){projectSelect.innerHTML='';projects.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;if(p.id===currentProjectId)o.selected=true;projectSelect.appendChild(o);});}
    function buildTaskRow(area,task){
      const tr=document.createElement('tr');
      const tdT=document.createElement('td');
      const sel=document.createElement('select');teams.forEach(tm=>{const o=document.createElement('option');o.value=tm.id;o.textContent=tm.name;if(task.team===tm.id)o.selected=true;sel.appendChild(o);});
      const custom=document.createElement('input');custom.type='text';custom.placeholder='Enter custom team name';custom.className='input';custom.style.display=(task.team==='other')?'block':'none';if(task.teamNameCustom)custom.value=task.teamNameCustom;
      sel.onchange=()=>{task.team=sel.value;if(sel.value==='other'){custom.style.display='block';}else{custom.style.display='none';task.teamNameCustom='';}saveAll();renderPlannerGantt();};
      custom.oninput=()=>{task.teamNameCustom=custom.value;saveDebounced();renderPlannerGantt();};
      tdT.appendChild(sel);tdT.appendChild(custom);tr.appendChild(tdT);
      const tdS=document.createElement('td');const iS=document.createElement('input');iS.type='date';iS.value=toISODate(task.startDate);iS.onchange=()=>{task.startDate=fromISODate(iS.value);saveDebounced();renderPlannerGantt();};tdS.appendChild(iS);tr.appendChild(tdS);
      const tdE=document.createElement('td');const iE=document.createElement('input');iE.type='date';iE.value=toISODate(task.endDate);iE.onchange=()=>{task.endDate=fromISODate(iE.value);saveDebounced();renderPlannerGantt();};tdE.appendChild(iE);tr.appendChild(tdE);
      const tdN=document.createElement('td');const iN=document.createElement('input');iN.type='text';iN.value=task.notes||'';iN.placeholder='Optional notes';iN.oninput=()=>{task.notes=iN.value;saveDebounced();};tdN.appendChild(iN);tr.appendChild(tdN);
      const tdC=document.createElement('td');const chk=document.createElement('input');chk.type='checkbox';chk.checked=!!task.completed;chk.onchange=()=>{task.completed=chk.checked;saveDebounced();renderAreas();};tdC.appendChild(chk);tr.appendChild(tdC);
      const tdD=document.createElement('td');const del=document.createElement('button');del.className='btn btn-danger delete-task';del.textContent='Delete';del.onclick=()=>{if(confirm('Delete this task?')){area.tasks=area.tasks.filter(t=>t.id!==task.id);saveAll();renderAreas();renderPlannerGantt();}};tdD.appendChild(del);tr.appendChild(tdD);
      return tr;
    }
    function renderAreas(){
      areasContainer.innerHTML='';const project=projects.find(p=>p.id===currentProjectId);if(!project)return;
      project.areas.forEach(area=>{
        const d=document.createElement('div');d.className='area card';d.dataset.areaId=area.id;
        const allDone=(area.tasks||[]).length>0&&area.tasks.every(t=>t.completed);if(allDone)d.classList.add('area-complete');else d.classList.remove('area-complete');
        const header=document.createElement('div');header.className='area-header';
        const left=document.createElement('div');left.className='area-info';
        const nm=document.createElement('input');nm.className='area-name';nm.placeholder='Area name';nm.value=area.name;nm.oninput=()=>{area.name=nm.value;saveDebounced();renderPlannerGantt();renderPricing();};
        const sqft=document.createElement('input');sqft.type='number';sqft.min='0';sqft.step='1';sqft.className='input';sqft.style.width='140px';sqft.placeholder='Sqft';sqft.value=area.sqft||0;sqft.oninput=()=>{area.sqft=parseFloat(sqft.value)||0;saveDebounced();renderPricing();};
        const selector=document.createElement('select');selector.multiple=true;selector.size=3;selector.className='input';selector.style.width='260px';WORK_TYPES.forEach(w=>{const o=document.createElement('option');o.value=w.id;o.textContent=w.name;if(area.workTypes?.includes(w.id))o.selected=true;selector.appendChild(o);});selector.onchange=()=>{area.workTypes=Array.from(selector.selectedOptions).map(o=>o.value);saveDebounced();renderPricing();};
        left.appendChild(nm);left.appendChild(sqft);const lab=document.createElement('label');lab.textContent='Work Types';lab.className='label-strong';left.appendChild(lab);left.appendChild(selector);
        const right=document.createElement('div');right.className='area-info';const del=document.createElement('button');del.className='btn btn-danger';del.textContent='Delete Area';del.onclick=()=>{if(confirm('Delete this area?')){project.areas=project.areas.filter(a=>a.id!==area.id);saveAll();renderAreas();renderPlannerGantt();renderPricing();}};right.appendChild(del);
        header.appendChild(left);header.appendChild(right);d.appendChild(header);
        const table=document.createElement('table');table.className='task-list';table.innerHTML='<thead><tr><th>Team</th><th>Start Date</th><th>End Date</th><th>Notes</th><th>Completed</th><th>Delete</th></tr></thead><tbody></tbody>';
        const tb=table.querySelector('tbody');(area.tasks||[]).forEach(t=>tb.appendChild(buildTaskRow(area,t)));d.appendChild(table);
        const addTask=document.createElement('button');addTask.className='btn btn-secondary';addTask.textContent='Add New Task';addTask.onclick=()=>{const t={id:generateUUID(),team:'gypsum',teamNameCustom:'',startDate:formatDateDMY(new Date()),endDate:formatDateDMY(new Date()),notes:'',completed:false};area.tasks.push(t);saveAll();renderAreas();renderPlannerGantt();};d.appendChild(addTask);
        areasContainer.appendChild(d);
      });
    }
    function getTeamNameFromKey(key){if(key.startsWith('other:'))return key.replace('other:','');const t=teams.find(x=>x.id===key);return t?t.name:key;}
    function getTeamColorFromKey(key){if(key.startsWith('other:'))return teams.find(x=>x.id==='other')?.color||'#777';const t=teams.find(x=>x.id===key);return t?t.color:'#777';}
    function renderPlannerGantt(){
      const wrap=document.getElementById('gantt-planner');wrap.innerHTML='<h2>Project Timeline (by Team)</h2>';
      const project=projects.find(p=>p.id===currentProjectId);if(!project)return;const all=[];project.areas.forEach(a=>a.tasks.forEach(t=>all.push({...t,areaName:a.name})));if(all.length===0){wrap.appendChild(document.createTextNode('No tasks yet.'));return;}
      const starts=all.map(t=>parseDateDMY(t.startDate)).filter(Boolean);const ends=all.map(t=>parseDateDMY(t.endDate)).filter(Boolean);const min=new Date(Math.min(...starts));const max=new Date(Math.max(...ends));const totalDays=diffDays(min,max)+1;
      const gantt=document.createElement('div');gantt.className='gantt';
      const months=document.createElement('div');months.className='gantt-months';const spacer=document.createElement('div');spacer.className='gantt-label';months.appendChild(spacer);monthSpanCells(min,totalDays,'var(--day-width)').forEach(m=>{const c=document.createElement('div');c.className='gantt-month-cell';c.style.width=m.widthPx;c.textContent=m.label;months.appendChild(c);});gantt.appendChild(months);
      const header=document.createElement('div');header.className='gantt-header';const lab=document.createElement('div');lab.className='gantt-label';lab.textContent='Team';header.appendChild(lab);for(let i=0;i<totalDays;i++){const d=new Date(min);d.setDate(d.getDate()+i);const cell=document.createElement('div');cell.className='gcell';cell.textContent=d.getDate();cell.title=d.toDateString();header.appendChild(cell);}gantt.appendChild(header);
      const byTeam=new Map();all.forEach(t=>{const key=(t.team==='other'&&t.teamNameCustom)?'other:'+t.teamNameCustom.toLowerCase():t.team;if(!byTeam.has(key))byTeam.set(key,[]);byTeam.get(key).push(t);});
      byTeam.forEach((tasks,key)=>{const row=document.createElement('div');row.className='gantt-row';const lab=document.createElement('div');lab.className='gantt-label';const teamName=getTeamNameFromKey(key);lab.textContent=teamName;row.appendChild(lab);const canvas=document.createElement('div');canvas.className='gantt-canvas';canvas.style.width=`calc(${totalDays} * var(--day-width))`;tasks.forEach(t=>{const s=parseDateDMY(t.startDate),e=parseDateDMY(t.endDate);if(!s||!e)return;const left=diffDays(min,s),dur=diffDays(s,e)+1;const bar=document.createElement('div');bar.className='gantt-bar';bar.style.left=`calc(${left} * var(--day-width))`;bar.style.width=`calc(${dur} * var(--day-width))`;bar.style.background=getTeamColorFromKey(key);const initials=(t.areaName||'').split(/\s+/).map(w=>w[0]).join('').toUpperCase()||'A';bar.textContent=initials;bar.title=`${teamName} • ${t.areaName}\n${t.startDate} - ${t.endDate}`+(t.notes?`\n${t.notes}`:'');canvas.appendChild(bar);});row.appendChild(canvas);gantt.appendChild(row);});
      wrap.appendChild(gantt);
    }
    function renderLegend(){const list=document.getElementById('team-legend-list');list.innerHTML='';teams.forEach(tm=>{const li=document.createElement('li');const color=document.createElement('input');color.type='color';color.value=tm.color;color.oninput=()=>{tm.color=color.value;saveAll();renderPlannerGantt();};const name=document.createElement('input');name.type='text';name.value=tm.name;name.oninput=()=>{tm.name=name.value;saveAll();};const del=document.createElement('button');del.className='btn btn-danger';del.textContent='Delete';del.disabled=(tm.id==='gypsum'||tm.id==='paint'||tm.id==='other');del.onclick=()=>{if(confirm('Delete this team? Tasks using it will switch to Other.')){teams=teams.filter(t=>t.id!==tm.id);projects.forEach(p=>p.areas.forEach(a=>a.tasks.forEach(t=>{if(t.team===tm.id)t.team='other';})));saveAll();renderLegend();renderAreas();renderPlannerGantt();}};li.appendChild(color);li.appendChild(name);li.appendChild(del);list.appendChild(li);});}
    function renderPricing(){
      const project=projects.find(p=>p.id===currentProjectId);if(!project)return;const areas=project.areas||[];const materialsSet=new Map();areas.forEach(a=>{(a.workTypes||[]).forEach(wt=>{(DEFAULT_RECIPES[wt]||[]).forEach(m=>materialsSet.set(m.key,m.name));});});const materialKeys=Array.from(materialsSet.keys());const thAreas=areas.map((a,i)=>`<th>Area ${i+1} (${a.name})</th>`).join('');let t1=`<h3>Cost Components by Area</h3><table class="table"><thead><tr><th>Component</th>${thAreas}<th>Total</th></tr></thead><tbody>`;const rowTotals=new Array(areas.length).fill(0);materialKeys.forEach(mKey=>{let row=`<tr><td>${materialsSet.get(mKey)}</td>`;let total=0;areas.forEach((a,idx)=>{const cost=costForAreaMaterial(a,mKey);row+=`<td>${fmtMoney(cost)}</td>`;total+=cost;rowTotals[idx]+=cost;});row+=`<td>${fmtMoney(total)}</td></tr>`;t1+=row;});t1+=`</tbody><tfoot><tr><td>Total</td>${rowTotals.map(v=>`<td>${fmtMoney(v)}</td>`).join('')}<td>${fmtMoney(rowTotals.reduce((a,b)=>a+b,0))}</td></tr></tfoot></table>`;
      const summary={};areas.forEach(a=>{(a.workTypes||[]).forEach(wt=>{(DEFAULT_RECIPES[wt]||[]).forEach(entry=>{const def=entry;const qty=computeQuantity(def,a.sqft||0);if(!summary[entry.key])summary[entry.key]={name:entry.name,qty:0,uom:def.uom,unitPrice:def.unitPrice||0};summary[entry.key].qty+=qty;});});});let t2=`<h3>Material Purchase Summary</h3><table class="table"><thead><tr><th>Material</th><th>Quantity</th><th>UoM</th><th>Unit Price</th><th>Total Cost</th></tr></thead><tbody>`;let sumCost=0;Object.values(summary).forEach(s=>{const cost=s.qty*s.unitPrice;sumCost+=cost;t2+=`<tr><td>${s.name}</td><td>${fmtNum(s.qty)}</td><td>${s.uom||''}</td><td>${fmtMoney(s.unitPrice)}</td><td>${fmtMoney(cost)}</td></tr>`;});t2+=`</tbody><tfoot><tr><td colspan="4">Total</td><td>${fmtMoney(sumCost)}</td></tr></tfoot></table>`;
      const byType={};areas.forEach(a=>{(a.workTypes||[]).forEach(wt=>{const c=costForAreaByType(a,wt);if(!byType[wt])byType[wt]={areaTotal:0,costTotal:0};byType[wt].areaTotal+=(a.sqft||0);byType[wt].costTotal+=c;});});let t3=`<h3>Pricing & Profit</h3><table class="table"><thead><tr><th>Type of Work</th><th>Total Area</th><th>Total Cost</th><th>Price / sqft (editable)</th><th>Margin % (editable)</th><th>Total Price</th><th>Profit</th></tr></thead><tbody>`;let totalPriceAll=0,totalProfitAll=0,totalCostAll=0,totalAreaAll=0;Object.keys(byType).forEach(wt=>{const row=byType[wt];totalCostAll+=row.costTotal;totalAreaAll+=row.areaTotal;const ov=pricingOverrides[wt]||{};const priceSqft=ov.priceSqft??200;const margin=ov.margin??20;const totalPrice=priceSqft*row.areaTotal;const profit=totalPrice-row.costTotal;totalPriceAll+=totalPrice;totalProfitAll+=profit;t3+=`<tr data-wt="${wt}"><td>${findWorkTypeName(wt)}</td><td>${fmtNum(row.areaTotal)}</td><td>${fmtMoney(row.costTotal)}</td><td contenteditable data-field="priceSqft">${fmtNum(priceSqft)}</td><td contenteditable data-field="margin">${fmtNum(margin)}</td><td>${fmtMoney(totalPrice)}</td><td>${fmtMoney(profit)}</td></tr>`;});t3+=`</tbody><tfoot><tr><td>Total</td><td>${fmtNum(totalAreaAll)}</td><td>${fmtMoney(totalCostAll)}</td><td></td><td></td><td>${fmtMoney(totalPriceAll)}</td><td>${fmtMoney(totalProfitAll)}</td></tr></tfoot></table>`;
      pricingTables.innerHTML=t1+t2+t3;
      pricingTables.querySelectorAll('[contenteditable][data-field]').forEach(cell=>{cell.addEventListener('input',debounce(()=>{const tr=cell.closest('tr');const wt=tr.dataset.wt;const field=cell.dataset.field;pricingOverrides[wt]=pricingOverrides[wt]||{};const val=parseFloat(cell.textContent.replace(/[^0-9.\-]/g,''))||0;pricingOverrides[wt][field]=val;saveAll();renderPricing();},500));});
    }
    function costForAreaMaterial(area,materialKey){let total=0;(area.workTypes||[]).forEach(wt=>{const entry=(DEFAULT_RECIPES[wt]||[]).find(e=>e.key===materialKey);if(!entry)return;const qty=computeQuantity(entry,area.sqft||0);total+=qty*(entry.unitPrice||0);});return total;}
    function costForAreaByType(area,wt){let total=0;(DEFAULT_RECIPES[wt]||[]).forEach(entry=>{const qty=computeQuantity(entry,area.sqft||0);total+=qty*(entry.unitPrice||0);});return total;}
    function findWorkTypeName(id){return(WORK_TYPES.find(w=>w.id===id)||{}).name||id;}function fmtMoney(n){return isFinite(n)?n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}):'0.00';}function fmtNum(n){return isFinite(n)?n.toLocaleString(undefined,{maximumFractionDigits:2}):'0';}
    btnNewProject.onclick=()=>{const name=prompt('New project name?');if(!name)return;const p={id:generateUUID(),name:name.trim(),areas:[]};projects.push(p);saveAll();currentProjectId=p.id;renderProjectSelect();renderAreas();renderPlannerGantt();renderPricing();};
    btnDeleteProject.onclick=()=>{if(!confirm('Delete current project?'))return;projects=projects.filter(p=>p.id!==currentProjectId);if(projects.length===0)projects.push({id:generateUUID(),name:'Default Project',areas:[]});currentProjectId=projects[0].id;saveAll();renderProjectSelect();renderAreas();renderPlannerGantt();renderPricing();};
    projectSelect.onchange=(e)=>{currentProjectId=e.target.value;renderAreas();renderPlannerGantt();renderPricing();};
    btnAddArea.onclick=()=>{const nm=prompt('Area name?');if(!nm)return;const sqft=parseFloat(prompt('Area size (sqft)?')||'0')||0;const p=projects.find(x=>x.id===currentProjectId);if(!p)return;p.areas.push({id:generateUUID(),name:nm.trim(),sqft,workTypes:['GCS'],tasks:[]});saveAll();renderAreas();renderPlannerGantt();renderPricing();};
    btnDownload.onclick=()=>downloadPageAsImage('Planner.png');
    btnGantt.onclick=()=>setTab('gantt');btnLegend.onclick=()=>setTab('legend');btnPricing.onclick=()=>setTab('pricing');
    function setTab(w){document.getElementById('areas-container').style.display=(w==='legend')?'none':'block';document.getElementById('btn-add-area').style.display=(w==='legend')?'none':'inline-block';legendContainer.classList.toggle('hidden',w!=='legend');ganttPlanner.classList.toggle('hidden',w!=='gantt');pricingContainer.classList.toggle('hidden',w!=='pricing');btnGantt.classList.toggle('active',w==='gantt');btnLegend.classList.toggle('active',w==='legend');btnPricing.classList.toggle('active',w==='pricing');}
    btnAddTeam.onclick=()=>{const nm=prompt('New team name?');if(!nm)return;const id=nm.toLowerCase().replace(/\s+/g,'-');if(teams.some(t=>t.id===id)){alert('Team id already exists');return;}const color=randomColor();teams.push({id,name:nm.trim(),color});saveAll();renderLegend();renderAreas();renderPlannerGantt();};
    function randomColor(){const letters='0123456789ABCDEF';let c='#';for(let i=0;i<6;i++)c+=letters[Math.floor(Math.random()*16)];return c;}
    renderProjectSelect();renderAreas();renderLegend();renderPlannerGantt();renderPricing();
  }

  // ===== Dashboard =====
  function initDashboard(){
    const container=document.getElementById('dashboard-container');
    const btnDownload=document.getElementById('btn-download-dashboard');btnDownload.onclick=()=>downloadPageAsImage('Dashboard.png');
    const collected={};
    projects.forEach(p=>{p.areas?.forEach(a=>{a.tasks?.forEach(t=>{const nameNorm=(t.team==='other'&&t.teamNameCustom)?t.teamNameCustom.toLowerCase():(t.team||'').toLowerCase();const isGypsum=nameNorm.includes('gypsum');const isPaint=nameNorm.includes('paint');if(!(isGypsum||isPaint))return;const key=isGypsum?`gypsum:${nameNorm}`:`paint:${nameNorm}`;if(!collected[key])collected[key]=[];collected[key].push({...t,areaName:a.name,projectName:p.name,projectId:p.id});});});});
    const projectPalette={};const palette=['#1abc9c','#3498db','#9b59b6','#f39c12','#e74c3c','#27ae60','#16a085','#8e44ad','#c0392b','#2c3e50'];projects.forEach((p,i)=>projectPalette[p.id]=palette[i%palette.length]);
    const keys=Object.keys(collected);if(keys.length===0){const empty=document.createElement('p');empty.textContent='No gypsum or paint tasks found.';container.appendChild(empty);return;}
    keys.forEach(k=>{
      const tasks=collected[k];const dates=[];tasks.forEach(t=>{const s=parseDateDMY(t.startDate),e=parseDateDMY(t.endDate);if(s)dates.push(s);if(e)dates.push(e);});const min=new Date(Math.min.apply(null,dates));const max=new Date(Math.max.apply(null,dates));const totalDays=diffDays(min,max)+1;
      const section=document.createElement('section');section.className='team-calendar';const h2=document.createElement('h2');h2.textContent=prettyTeamKey(k);section.appendChild(h2);
      const timeline=document.createElement('div');timeline.className='timeline';
      const months=document.createElement('div');months.className='timeline-months';monthSpanCells(min,totalDays,'var(--day-width)').forEach(m=>{const c=document.createElement('div');c.className='timeline-month-cell';c.style.width=m.widthPx;c.textContent=m.label;months.appendChild(c);});timeline.appendChild(months);
      const header=document.createElement('div');header.className='timeline-header';for(let i=0;i<totalDays;i++){const d=new Date(min);d.setDate(d.getDate()+i);const cell=document.createElement('div');cell.className='gcell';cell.textContent=d.getDate();cell.title=d.toDateString();header.appendChild(cell);}timeline.appendChild(header);
      const row=document.createElement('div');row.className='timeline-row';row.style.width=`calc(${totalDays} * var(--day-width))`;
      tasks.forEach(t=>{const s=parseDateDMY(t.startDate),e=parseDateDMY(t.endDate);if(!s||!e)return;const left=diffDays(min,s),dur=diffDays(s,e)+1;const bar=document.createElement('div');bar.className='timeline-bar';bar.style.left=`calc(${left} * var(--day-width))`;bar.style.width=`calc(${dur} * var(--day-width))`;bar.style.background=projectPalette[t.projectId]||'#666';const initials=(t.areaName||'').split(/\s+/).map(w=>w[0]).join('').toUpperCase()||'A';bar.textContent=initials;bar.title=`${t.projectName} • ${t.areaName}\n${t.startDate} - ${t.endDate}`;row.appendChild(bar);});
      timeline.appendChild(row);section.appendChild(timeline);container.appendChild(section);
    });
  }
  function prettyTeamKey(k){const name=k.split(':')[1]||k;return name.split(/[-_]/).map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' ');}
})();

/* // === Pricing Tool Enhancements === */
(function(){ 
  const rules = getGlobalRules();
  const jobTypeEl = document.getElementById('jobTypeSelect');
  const marginEl = document.getElementById('marginInput');
  const priceEl = document.getElementById('priceInput');
  const costTableBody = document.querySelector('#costTable tbody');
  const logicBtn = document.getElementById('btnLogic');
  const modal = document.getElementById('logicModal');
  const closeLogic = document.getElementById('closeLogic');
  const logicEditor = document.getElementById('logicEditor');
  const saveLogic = document.getElementById('saveLogic');

  // Populate job types
  (function initJobTypes(){ 
    const types = ['GCS','GCHR','GP1','GP2','SC','P'];
    jobTypeEl.innerHTML = types.map(t=>`<option value="${t}">${t}</option>`).join('');
  })();

  // Detect job type from area details field if exists
  function detectFromAreaDetails(){ 
    const i = document.getElementById('areaDetails');
    if(!i) return null;
    const v = (i.value||'').toUpperCase();
    const map = ['GCS','GCHR','GP1','GP2','SC','P'];
    for(const m of map){ if(v.includes(m)) return m; }
    return null;
  }
  const detected = detectFromAreaDetails();
  if(detected) jobTypeEl.value = detected;

  // Load/save prices per project
  const PRICE_KEY = 'pp_sync_state';
  function loadState(){ 
    try{ return JSON.parse(localStorage.getItem(PRICE_KEY)||'{}');}catch{return {};}
  }
  function saveState(s){ localStorage.setItem(PRICE_KEY, JSON.stringify(s)); }

  // Render breakdown
  function safeEval(expr, ctx){ 
    try{ return Function(...Object.keys(ctx), 'return '+expr)(...Object.values(ctx)); }
    catch(e){ return 0; }
  }
  function getArea(){ 
    const a = document.querySelector('#areaSqft');
    if(a) return parseFloat(a.value)||0;
    // fallback: sum of areas if such structure exists
    const cells = [...document.querySelectorAll('[data-area]')];
    return cells.map(c=>parseFloat(c.dataset.area)||0).reduce((a,b)=>a+b,0);
  }
  function computeCosts(){ 
    const area = getArea();
    const type = jobTypeEl.value || 'GCS';
    const r = (getGlobalRules()[type])||{};
    let rows = [];
    let totalCost = 0;
    Object.keys(COMPONENTS).forEach(key=>{ 
      const comp = COMPONENTS[key];
      // Skip logistic counters not used in formula unless present
      let expr = r[key];
      if(expr===undefined) return;
      // Allow quantity override
      const savedQ = localStorage.getItem('qty_'+key);
      let qty = savedQ!==null ? parseFloat(savedQ) : parseFloat(safeEval(expr, {area}))||0;
      let rate = parseFloat(comp.defaultRate);
      // Allow overrides saved per comp
      const overrideRate = localStorage.getItem('rate_'+key);
      if(overrideRate!==null) rate = parseFloat(overrideRate);
      const cost = qty * rate;
      if(cost>0 || qty>0){ 
        rows.push({group:comp.group, name:comp.name, key, uom:comp.uom, qty, rate, cost});
        totalCost += cost;
      }
    });
    const costPerSqft = area ? (totalCost/area) : 0;
    // Sync margin / price
    let margin = parseFloat(marginEl.value);
    let price = parseFloat(priceEl.value);
    if(!isFinite(margin) && isFinite(price)){ // calc margin from price
      margin = price>0 ? ((price - costPerSqft) / price) * 100 : 0;
      marginEl.value = margin.toFixed(2);
    } else if(!isFinite(price) && isFinite(margin)){ // calc price from margin
      price = costPerSqft / (1 - margin/100);
      priceEl.value = price.toFixed(2);
    } else if(isFinite(margin)){ // prefer margin as driver
      price = costPerSqft / (1 - margin/100);
      priceEl.value = price.toFixed(2);
    }
    document.getElementById('kpiArea').textContent = area.toFixed(2);
    document.getElementById('kpiCostSqft').textContent = costPerSqft.toFixed(2);
    document.getElementById('kpiCostTotal').textContent = totalCost.toFixed(2);
    document.getElementById('kpiPriceTotal').textContent = (price*area).toFixed(2);

    // Render table
    costTableBody.innerHTML = '';
    // Group rows
    const groups = [...new Set(rows.map(r=>r.group))];
    groups.forEach(g=>{ 
      rows.filter(r=>r.group===g).forEach((row, idx)=>{ 
        const tr = document.createElement('tr');
        const tdG = document.createElement('td'); tdG.textContent = idx===0?g:''; tr.appendChild(tdG);
        const tdN = document.createElement('td'); tdN.textContent = row.name; tr.appendChild(tdN);
        const tdQ = document.createElement('td'); 
        const q = document.createElement('input'); q.type='number'; q.step='0.0001'; q.value=row.qty.toFixed(4); 
        q.oninput = () => { localStorage.setItem('qty_'+row.key, q.value); computeCosts(); };
        tdQ.appendChild(q); tr.appendChild(tdQ);
        const tdU = document.createElement('td'); tdU.textContent=row.uom; tr.appendChild(tdU);
        const tdR = document.createElement('td'); 
        const rI = document.createElement('input'); rI.type='number'; rI.step='0.01'; rI.value=row.rate.toFixed(2);
        rI.oninput = () => { localStorage.setItem('rate_'+row.key, rI.value); computeCosts(); };
        tdR.appendChild(rI); tr.appendChild(tdR);
        const tdC = document.createElement('td'); tdC.textContent=(parseFloat(q.value)*parseFloat(rI.value)).toFixed(2); tr.appendChild(tdC);
        costTableBody.appendChild(tr);
      });
    });
  }
  jobTypeEl.addEventListener('change', computeCosts);
  marginEl.addEventListener('input', () => { priceEl.value=''; computeCosts(); });
  priceEl.addEventListener('input', () => { marginEl.value=''; computeCosts(); });
  ['areaSqft','areaDetails'].forEach(id=>{ const el=document.getElementById(id); if(el) el.addEventListener('input', computeCosts); });
  setTimeout(computeCosts, 300);

  // Calculation logic modal
  logicBtn && logicBtn.addEventListener('click', ()=>{ 
    const r = getGlobalRules();
    const type = jobTypeEl.value || 'GCS';
    const map = r[type]||{};
    logicEditor.innerHTML = Object.keys(map).map(k => 
      `<div class="grid-3" style="margin:.4rem 0">
        <div><label>${COMPONENTS[k]?.group||'Group'}</label><div class="badge">${k}</div></div>
        <div><label>${COMPONENTS[k]?.name||k}</label></div>
        <div><input data-rule="${k}" type="text" value="${map[k]}"/></div>
      </div>`
    ).join('');
    modal.classList.add('open');
  });
  closeLogic && closeLogic.addEventListener('click', ()=> modal.classList.remove('open'));
  saveLogic && saveLogic.addEventListener('click', ()=>{ 
    const type = jobTypeEl.value || 'GCS';
    const r = getGlobalRules();
    const inputs = logicEditor.querySelectorAll('input[data-rule]');
    inputs.forEach(i => { const k=i.getAttribute('data-rule'); r[type][k]=i.value; });
    saveGlobalRules(r);
    modal.classList.remove('open');
    computeCosts();
  });
})();
