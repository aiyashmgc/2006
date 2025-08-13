// Shared Utils
function generateUUID(){return'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0,v=c==='x'?r:(r&0x3|0x8);return v.toString(16);});}
function debounce(fn,wait){let t;return(...args)=>{clearTimeout(t);t=setTimeout(()=>fn.apply(this,args),wait);};}
// Date helpers dd/mm/yyyy
function parseDateDMY(str){if(!str)return null;const [dd,mm,yyyy]=str.split('/').map(n=>parseInt(n,10));if(!dd||!mm||!yyyy)return null;return new Date(yyyy,mm-1,dd);}
function formatDateDMY(date){if(!(date instanceof Date))return'';const dd=String(date.getDate()).padStart(2,'0');const mm=String(date.getMonth()+1).padStart(2,'0');const yyyy=date.getFullYear();return`${dd}/${mm}/${yyyy}`;}
function toISODate(dmy){const d=parseDateDMY(dmy);if(!d)return'';const tz=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));return tz.toISOString().slice(0,10);}
function fromISODate(iso){if(!iso)return'';const d=new Date(iso);return formatDateDMY(d);}
function diffDays(a,b){const A=Date.UTC(a.getFullYear(),a.getMonth(),a.getDate());const B=Date.UTC(b.getFullYear(),b.getMonth(),b.getDate());return Math.floor((B-A)/(1000*60*60*24));}
function monthSpanCells(startDate,totalDays,dayWidth){const arr=[];let cursor=new Date(startDate);let remaining=totalDays;while(remaining>0){const nextMonth=new Date(cursor.getFullYear(),cursor.getMonth()+1,1);const endOfMonth=new Date(nextMonth-24*3600*1000);const toMonthEnd=diffDays(cursor,endOfMonth)+1;const span=Math.min(remaining,toMonthEnd);arr.push({label:cursor.toLocaleString(undefined,{month:'short',year:'numeric'}),spanDays:span,widthPx:`calc(${span} * ${dayWidth})`});remaining-=span;cursor=new Date(endOfMonth);cursor.setDate(cursor.getDate()+1);}return arr;}
function downloadPageAsImage(filename='download.png'){html2canvas(document.body,{scrollY:-window.scrollY}).then(canvas=>{canvas.toBlob(blob=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();URL.revokeObjectURL(a.href);});});}
// Work types
const WORK_TYPES=[
{id:'GCS',name:'Gypsum Ceiling Slab (GCS)'},
{id:'GCHR',name:'Gypsum Ceiling Height Roof (GCHR)'},
{id:'GP1',name:'Gypsum Partition Single Side (GP1)'},
{id:'GP2',name:'Gypsum Partition Double Side (GP2)'},
{id:'SC',name:'Skim Coat & Filler (SC)'},
{id:'P',name:'Paint Only (P)'},
];
const DEFAULT_RECIPES={
GCS:[{key:'board',name:'Gypsum Board',uom:'board (32 sqft)',per:32,unitPrice:2700},{key:'gi',name:'GI Channel',uom:'8 ft bar',factor:0.25,unitPrice:265},{key:'skim',name:'Skim Coat Pack',uom:'10 kg pack',per:80,unitPrice:675},{key:'filler',name:'Wall Filler',uom:'20 L bucket',per:2500,unitPrice:7500},{key:'screws',name:'Gypsum Screws',uom:'1000 pcs box',per:2500,unitPrice:1600},{key:'rivets',name:'Rivet Screws',uom:'box (500 pcs)',factor:0.02,unitPrice:1500},{key:'labour',name:'Gypsum Labour',uom:'sqft',factor:1,unitPrice:120},],
GCHR:[{key:'board',name:'Gypsum Board',uom:'board (32 sqft)',per:32,unitPrice:2700},{key:'gi',name:'GI Channel',uom:'8 ft bar',factor:0.3,unitPrice:265},{key:'skim',name:'Skim Coat Pack',uom:'10 kg pack',per:80,unitPrice:675},{key:'filler',name:'Wall Filler',uom:'20 L bucket',per:2500,unitPrice:7500},{key:'labour',name:'Gypsum Labour',uom:'sqft',factor:1,unitPrice:130},],
GP1:[{key:'board',name:'Gypsum Board',uom:'board (32 sqft)',per:32,unitPrice:2700},{key:'gi',name:'GI Channel',uom:'8 ft bar',factor:0.25,unitPrice:265},{key:'screws',name:'Gypsum Screws',uom:'1000 pcs box',per:2500,unitPrice:1600},{key:'labour',name:'Gypsum Labour',uom:'sqft',factor:1,unitPrice:120},],
GP2:[{key:'board',name:'Gypsum Board',uom:'board (32 sqft)',per:32,unitPrice:2700},{key:'gi',name:'GI Channel',uom:'8 ft bar',factor:0.5,unitPrice:265},{key:'screws',name:'Gypsum Screws',uom:'1000 pcs box',per:2500,unitPrice:1600},{key:'labour',name:'Gypsum Labour',uom:'sqft',factor:1,unitPrice:180},],
SC:[{key:'skim',name:'Skim Coat Pack',uom:'10 kg pack',per:80,unitPrice:675},{key:'filler',name:'Wall Filler',uom:'20 L bucket',per:2500,unitPrice:7500},{key:'labour',name:'Skim Coat/Paint Labour',uom:'sqft',factor:1,unitPrice:80},],
P:[{key:'paint',name:'Paint (material)',uom:'sqft',factor:1,unitPrice:55},{key:'labour',name:'Paint Labour',uom:'sqft',factor:1,unitPrice:40},],
};
function computeQuantity(entry,area){if(entry.per){return area/entry.per;}if(entry.factor){return area*entry.factor;}return 0;}
