{
/* ---------- Utilidades ---------- */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],clone=o=>JSON.parse(JSON.stringify(o));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)&&n>=0?n:null};
const f=(n,d=1)=>Number(n).toLocaleString('es-ES',{maximumFractionDigits:d,useGrouping:false});
const iso=(d=new Date)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,(b||1)-1,c||1)};
const fd=(s,o={day:'numeric',month:'short'})=>day(s).toLocaleDateString('es-ES',o),LONG={day:'numeric',month:'long',year:'numeric'};
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),monday=(d=new Date)=>add(d,-((d.getDay()+6)%7));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pl=(n,a,b)=>n+' '+(n===1?a:b),cap=s=>s.replace(/^./,c=>c.toUpperCase());
const exn=x=>EX[x]?.n||String(x),T=x=>EX[x]?.t||'rep';
const P={share:'M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2',gear:'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM8 14.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',chev:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',left:'M15 6l-6 6 6 6',check:'M5 13l5 5 9-11',plus:'M12 5v14M5 12h14',minus:'M5 12h14',more:'M5 12h.01M12 12h.01M19 12h.01',x:'M6 6l12 12M18 6L6 18',find:'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16.2 16.2L20 20',bell:'M2 12h2M20 12h2M9 12h6M6 6v12M9 8v8M18 6v12M15 8v8',swap:'M4 8h14l-3-3M20 16H6l3 3',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',flag:'M5 21V4h13l-3 4 3 4H5',bike:'M6 13a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM18 13a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM6 17l4-8h6l2 8M9 6h3M10 9l3 8 3-8',up:'M6 15l6-6 6 6',play:'M8 5l11 7-11 7z'};
const ic=(k,l)=>`<svg class="i" viewBox="0 0 24 24" ${l?`role="img" aria-label="${l}"`:'aria-hidden="true"'}><path d="${P[k]}"/></svg>`;

/* ---------- Guardado: copia local + base de datos privada ---------- */
/* LOCAL: abierta como web normal (GitHub Pages); los datos viven solo en este dispositivo */
const LOCAL=!window.claude?.use;
const K='gymcasa1',COL={s:'sessions',b:'body',m:'meta'};
let C={s:{},b:{},m:{}},pend={},owner=null,db=null,base='',cloud='wait',busy=false,loaded={},dirty=false,dTimer=0,stale=false;
try{const x=JSON.parse(localStorage.getItem(K));if(x){C=x.C;pend=x.pend||{};owner=x.owner||null}}catch{}
const persist=()=>{try{localStorage.setItem(K,JSON.stringify({C,pend,owner}))}catch{if(LOCAL)toast('No queda espacio en este dispositivo: haz una copia en Ajustes')}};
const put=(c,id,v)=>{if(v)C[c][id]=v;else delete C[c][id];if(!LOCAL)pend[c+'/'+id]={v:v?clone(v):null};persist();flush()};
async function flush(){
  if(busy||!db||!loaded.s||!loaded.m)return;busy=true;let ok=true;
  try{for(const k of Object.keys(pend)){const p=pend[k],[c,id]=k.split('/'),ref=db.doc(base+COL[c]+'/'+id);
    if(p.v)await ref.set(p.v);else await ref.delete();
    if(pend[k]===p)delete pend[k];persist()}
    cloud='on'}
  catch(e){ok=false;cloud=['invalid_argument','revoked','not_granted'].includes(e?.code)?'off':e?.code==='quota_exceeded'?'full':'err';if(cloud==='err')setTimeout(flush,15000)}
  busy=false;status();if(ok&&Object.keys(pend).length)flush();
}
const STAT={wait:'Conectando con tu cuenta…',on:'Todo guardado en tu cuenta, visible solo para ti.',err:'Sin conexión: guardado en este dispositivo. Se subirá al volver la conexión.',off:LOCAL?'Se guarda solo en este dispositivo. Haz una copia de seguridad de vez en cuando.':'Guardado solo en este dispositivo.',full:'No queda espacio en tu cuenta: lo nuevo está solo en este dispositivo.'};
const status=()=>{const e=$('#stat');if(e)e.textContent=STAT[cloud]};
function adopt(c,snap){
  if(snap.metadata.fromCache&&(Object.keys(C[c]).length||!snap.size))return;
  const n={};for(const d of snap.docs)n[d.id]=clone(d.data());
  for(const k in pend){const[pc,id]=k.split('/');if(pc===c){if(pend[k].v)n[id]=pend[k].v;else delete n[id]}}
  if(c==='m'){const l=C.m.draft;if(l&&(dirty||pend['m/draft']||(n.draft&&n.draft.upd<=l.upd)))n.draft=l;else if(!l&&pend['m/draft'])delete n.draft}
  const ch=JSON.stringify(n)!==JSON.stringify(C[c]);C[c]=n;
  if(!snap.metadata.fromCache){const first=!loaded[c];loaded[c]=1;if(loaded.s&&loaded.m&&cloud!=='on'){cloud='on';status();flush()}if(first)soft()}
  if(ch){persist();soft()}
}
async function connect(){
  const t=setTimeout(()=>{if(cloud==='wait'){cloud='err';status();soft()}},10000);
  try{
    const[d,u]=window.claude?.use?await Promise.all([claude.use('db'),claude.use('user')]):[];
    const id=await u?.id();
    if(!d||!id){clearTimeout(t);cloud='off';status();soft();return}
    if(owner&&owner!==id){C={s:{},b:{},m:{}};pend={}}
    owner=id;persist();db=d;base='data/users/'+id+'/gym/';
    const bad=e=>{cloud=e?.code==='unavailable'?'err':'off';status();soft()};
    for(const c of['m','s','b']){const q=db.collection(base+COL[c]);
      (c==='m'?q:q.orderBy('date','desc').limit(1000)).onSnapshot(s=>{clearTimeout(t);adopt(c,s)},bad)}
  }catch{clearTimeout(t);cloud='off';status();soft()}
}
const typing=()=>document.activeElement?.matches?.('#main input,#main textarea,#main select')||$('#sheet').open||$('#pick').open;
const soft=()=>{if(typing())stale=true;else render()};
document.addEventListener('focusout',()=>setTimeout(()=>{if(stale&&!typing()){stale=false;render()}},150));

/* ---------- Datos derivados ---------- */
const S=()=>C.m.settings||{days:4,pull:'1',db:null};
/* Rutinas guardadas con la versión anterior (con pierna) solo se respetan si las editaste tú */
const routines=()=>{const s=S();return s.routines&&(s.plan===2||s.custom)?s.routines:buildPlan(s.days,s.pull)};
const planDays=()=>PLANS[S().days]?+S().days:4;
/* Un entreno abierto de la versión anterior sin nada apuntado se ignora */
const draft=()=>{const d=C.m.draft;return d&&(d.v||d.edit||d.items.some(i=>i.rows.some(r=>r.d||r.r)))?d:null};
const sessions=()=>Object.values(C.s).sort((a,b)=>b.date<a.date?-1:b.date>a.date?1:(b.ts||0)-(a.ts||0));
/* Pesos que marca la rueda de tus mancuernas (de 2,5 a 24 kg): no suben de forma regular, por eso es una lista */
const MANC=[2.5,3.5,4.5,5.5,6.5,8,9,10,11.5,13.5,16,18,20.5,22.5,24];
const kgs=()=>{const d=S().db;return d?.type==='fija'?[d.w]:d?.type==='lista'&&Array.isArray(d.ws)&&d.ws.length?d.ws:MANC};
const lastOf=(ex,skip)=>{for(const s of sessions())if(s.id!==skip){const i=s.items.find(i=>i.ex===ex);if(i)return{s,rows:i.rows}}return null};
const UNIT={w:'kg',bw:'reps',rep:'reps',sec:'s',car:'min'};
const e1=r=>r.w?r.w*(1+r.r/30):0;
function best(ex,rows){const t=T(ex);if(t==='w')return Math.max(0,...rows.map(e1));if(t==='car')return rows.reduce((a,r)=>a+(r.m||0),0);if(t==='sec')return Math.max(0,...rows.map(r=>r.t||0));return Math.max(0,...rows.map(r=>r.r||0))}
const vol=s=>s.items.reduce((a,i)=>a+(T(i.ex)==='w'?i.rows.reduce((b,r)=>b+(r.w||0)*(r.r||0),0)*(EX[i.ex]?.one&&!EX[i.ex]?.s?1:2):0),0);
const rowTxt=(ex,rows)=>{const t=T(ex);
  if(t==='car')return rows.map(r=>f(r.m||0)+' min'+(r.km?', '+f(r.km)+' km':'')+(r.lv?', nivel '+f(r.lv):'')).join(' y ');
  if(t==='sec')return rows.map(r=>f(r.t)).join(', ')+' s';
  if(t==='w'||rows.some(r=>r.w)){const g=[];for(const r of rows){const l=g.at(-1);if(l&&l.w===r.w)l.r.push(r.r);else g.push({w:r.w,r:[r.r]})}return g.map(x=>(x.w?f(x.w,2)+' kg':'sin peso')+' × '+x.r.join(', ')).join(' · ')}
  return rows.map(r=>r.r).join(', ')+' reps'};
const goalTxt=i=>{const t=T(i.ex);return t==='car'?`${i.lo}–${i.hi} min`:`${i.sets} × ${i.lo}–${i.hi}${t==='sec'?' s':''}`};
const restTxt=s=>s>=60?Math.floor(s/60)+(s%60?':'+String(s%60).padStart(2,'0'):' min'):s+' s';
const estMin=its=>Math.max(5,Math.round(its.reduce((a,i)=>a+(T(i.ex)==='car'?i.hi*60:i.sets*((EX[i.ex]?.s?80:45)+i.rest)),0)/300)*5);
const nSets=its=>its.reduce((a,i)=>a+i.sets,0);
function nextIdx(){const rs=routines();for(const s of sessions()){const i=rs.findIndex(r=>r.id===s.rid);if(i>=0)return(i+1)%rs.length}return 0}
/* Doble progresión: primero repeticiones, después peso */
function suggest(i,skip){
  const e=EX[i.ex],L=lastOf(i.ex,skip),t=T(i.ex);
  if(!L){const k=kgs();
    return t==='w'?{w:k?.length===1?k[0]:null,r:i.lo,x:`Primera vez: busca un peso que te cueste a partir de la repetición ${i.lo}.`}
    :t==='car'?{r:i.lo,x:'Primera vez: ritmo cómodo y apunta el nivel.'}:{r:i.lo,x:t==='sec'?'Primera vez: para cuando la postura empiece a fallar.':'Primera vez: para cuando te queden 1 o 2 repeticiones.'}}
  const rows=L.rows;
  if(t==='car'){const m=rows.reduce((a,r)=>a+(r.m||0),0);return m>=i.hi?{r:i.hi,lv:rows[0].lv,x:`Ya llegas a ${i.hi} min: prueba con un nivel más.`}:{r:Math.min(i.hi,m+2),lv:rows[0].lv,x:`Prueba ${f(Math.min(i.hi,m+2))} minutos.`}}
  if(t==='sec'){const m=Math.min(...rows.map(r=>r.t||0));return m>=i.hi?{r:m+5,x:`Dominado: aguanta ${f(m+5)} s.`}:{r:Math.min(i.hi,m+5),x:`Busca ${f(Math.min(i.hi,m+5))} s en cada serie.`}}
  const rs=rows.map(r=>r.r||0),mn=Math.min(...rs),all=rows.length>=i.sets&&mn>=i.hi,w=Math.max(0,...rows.map(r=>r.w||0));
  if(t==='w'){const k=kgs(),up=k?k.find(x=>x>w+.01):null,dn=k?k.filter(x=>x<w-.01).at(-1):null;
    /* Si el siguiente peso es más de un 14 % mayor, primero 2 repeticiones extra */
    if(all&&up/w>1.14&&mn<i.hi+2)return{w,r:mn+1,x:`Casi listo para ${f(up,2)} kg. Es un salto grande: llega antes a ${i.hi+2} repeticiones con ${f(w,2)} kg.`};
    if(all)return up?{w:up,r:i.lo,x:`Completaste todo: sube a ${f(up,2)} kg y vuelve a ${i.lo} repeticiones.`}:k?{w,r:mn+1,x:`Es tu peso máximo: baja en 3 segundos y busca ${mn+1} repeticiones.`}:{w,r:i.lo,x:'Completaste todo: toca subir un poco el peso.'};
    if(Math.max(...rs)<i.lo&&dn)return{w:dn,r:i.lo,x:`Baja a ${f(dn,2)} kg para llegar a ${i.lo} repeticiones.`};
    const r=Math.max(i.lo,Math.min(i.hi,mn+1));return{w,r,x:`Repite ${f(w,2)} kg y busca ${r} repeticiones por serie.`}}
  if(all)return{w:w||null,r:mn+1,x:i.ex==='negativas'?'Dominado: intenta hoy una dominada completa al empezar.':'Completaste todo: baja en 3 segundos o añade lastre.'};
  const r=Math.max(1,Math.min(i.hi,mn+1));return{w:w||null,r,x:`Busca ${pl(r,'repetición','repeticiones')} por serie.`};
}
const series=ex=>sessions().filter(s=>s.items.some(i=>i.ex===ex)).map(s=>{const r=s.items.find(i=>i.ex===ex).rows;return{d:s.date,v:best(ex,r),rows:r}}).filter(p=>p.v>0).reverse();
const bodies=()=>Object.values(C.b).sort((a,b)=>a.date<b.date?-1:1);
const streak=()=>{const by={};for(const s of sessions()){const k=iso(monday(day(s.date)));by[k]=(by[k]||0)+1}let m=monday(),n=0;const g=planDays();if((by[iso(m)]||0)>=g)n++;for(m=add(m,-7);(by[iso(m)]||0)>=g;m=add(m,-7))n++;return n};

/* ---------- Fotos ---------- */
const pic=(k,n)=>`img/${k}-${n}.webp`,has=k=>EX[k]&&!EX[k].old;
const th=k=>has(k)?`<img class="th" src="${pic(k,'t')}" width="60" height="60" alt="" loading="lazy" decoding="async">`:`<span class="th">${ic('bell')}</span>`;
const player=k=>!has(k)?'<div class="player"></div>':`<div class="player" data-k="${k}">${(EX[k].foto?[0]:[0,1]).map(n=>`<figure><img src="${pic(k,n)}" width="760" height="570" alt="${EX[k].n}, posición ${n?'final':'inicial'}"><figcaption>${EX[k].foto?'Posición':n?'Final':'Inicio'}</figcaption></figure>`).join('')}</div>`;
const COVER={dominadas:1,dominadas_sup:1,arnold:0,press_hombro:0,laterales_sent:1,press_incl:0,curl_incl:1,curl:1,concentrado:1,pajaros_sent:1,ext_sobre:0};
const cover=its=>{const c=Object.keys(COVER).map(k=>its.find(i=>i.ex===k)).find(Boolean)||its.find(i=>has(i.ex));return c?pic(c.ex,COVER[c.ex]??0):pic('dominadas',1)};
const musOf=its=>[...new Set(its.map(i=>EX[i.ex]?.m))].filter(m=>MUS.includes(m)).map((m,i)=>i&&m!=='Core'?m.toLowerCase():m==='Core'&&i?'core':m).join(', ').replace(/, ([^,]*)$/,' y $1');

/* ---------- Pantallas ---------- */
const TABS=['hoy','rutinas','ejercicios','progreso','historial'];
let tab='hoy',live=false,sel=null,seg='fuerza',month=null,mus='',find='',chartEx=null,limitB=5,sheetKind='';
const V={};
const title=(t,b='')=>`<div class="top pad"><h1>${t}</h1>${b}</div>`;
const gearBtn=`<button class="round" data-a="settings" aria-label="Ajustes">${ic('gear')}</button>`;

V.hoy=()=>{
  const d=draft(),rs=routines(),n=nextIdx(),r=rs[n],today=iso(),done=sessions().some(s=>s.date===today),mo=monday();
  const wk=[...Array(7)].map((_,i)=>add(mo,i)),wn=sessions().filter(s=>s.date>=iso(mo)&&s.date<=iso(wk[6]));
  const hd=`<div class="hd pad"><span>Gimnasio en casa</span>${gearBtn}</div>`;
  const hero=d?`<section class="hero"><img src="${cover(d.items)}" alt="">${hd}<div class="say pad"><h1>${esc(d.name)}</h1><p>${rowsDone(d)} de ${pl(rowsAll(d),'serie hecha','series hechas')}</p><div class="pbar"><i style="width:${pct(d)}%"></i></div><button class="big" data-a="resume">Continuar</button></div></section>`
   :r?`<section class="hero"><img src="${cover(r.items)}" alt="">${hd}<div class="say pad"><h1>${done?'Hoy ya has cumplido':esc(r.name)}</h1><p>${done?'Lo siguiente: '+esc(r.name.toLowerCase())+'. Descansa para crecer.':`${pl(r.items.length,'ejercicio','ejercicios')}, ${nSets(r.items)} series, unos ${estMin(r.items)} min`}</p><button class="big" data-a="start" data-i="${n}">${done?'Empezar igualmente':'Empezar'}</button></div></section>`
   :`<section class="hero"><img src="${pic('dominadas',1)}" alt="">${hd}<div class="say pad"><h1>Crea tu primera rutina</h1><button class="big" data-a="newr">Nueva rutina</button></div></section>`;
  const ask=!S().db&&(loaded.m||cloud==='off'||cloud==='err'),inst=LOCAL&&navigator.standalone===false;
  return`${hero}<div class="stack">
${inst?`<div class="pad"><div class="note">${ic('share')}<span class="mid"><b>Instálala antes de empezar</b><br><span class="mut sm">En Safari, toca Compartir y «Añadir a pantalla de inicio». Úsala siempre desde el icono: guarda sus propios datos.</span></span></div></div>`:''}
${ask?`<div class="pad"><button class="note" data-a="settings">${ic('bell')}<span class="mid"><b>¿Cuántas dominadas haces?</b><br><span class="mut sm">Dímelo y ajusto la rutina. Tus mancuernas de 2,5 a 24 kg ya están puestas.</span></span>${ic('right')}</button></div>`:''}
<section class="sec pad"><div class="row sp"><h2>Esta semana</h2><span class="mut">${wn.length} de ${planDays()}</span></div><div class="week">${wk.map(x=>{const k=iso(x),h=wn.some(s=>s.date===k);return`<span class="${h?'d ':''}${k===today?'t':''}">${'DLMXJVS'[x.getDay()]}<i aria-label="${fd(k)}${h?', entrenado':''}">${x.getDate()}</i></span>`}).join('')}</div></section>
${r&&!d?`<section class="sec pad"><h2>${done?'Próxima sesión':'Lo que toca hoy'}</h2><ul class="cells">${r.items.map(i=>{const L=lastOf(i.ex);return cell(i.ex,goalTxt(i),L?'Última vez: '+rowTxt(i.ex,L.rows):EX[i.ex]?.m)}).join('')}</ul><p class="mut sm">Calienta 5 minutos en la bici y haz una serie ligera del primer ejercicio.</p></section>`:''}
${d?'':`<section class="sec"><h2 class="pad">Otras opciones</h2><div class="hs">${rs.map((x,i)=>i===n?'':`<button class="poster" data-a="start" data-i="${i}"><img src="${cover(x.items)}" alt="" loading="lazy"><span>${esc(x.name)}<small>${estMin(x.items)} min</small></span></button>`).join('')}<button class="poster flat" data-a="free">${ic('plus')}<span>Entreno libre<small>Eliges sobre la marcha</small></span></button><button class="poster flat" data-a="bike">${ic('bike')}<span>Solo bici<small>Cardio suave</small></span></button></div></section>`}</div>`;
};
const cell=(k,right,sub)=>`<li><button data-a="ex" data-ex="${esc(k)}">${th(k)}<span class="mid"><b>${esc(exn(k))}</b><span>${esc(sub||'')}</span></span><span class="num">${right}</span></button></li>`;

const volBars=o=>`<ul class="vol">${Object.entries(o).map(([k,n])=>`<li><span>${k}</span><span class="tr"><i style="width:${Math.min(100,n/26*100)}%"></i></span><span class="num">${f(n)}</span></li>`).join('')}</ul>`;
V.rutinas=()=>{const s=S(),rs=routines();
  return`${title('Rutina',`<button class="round" data-a="newr" aria-label="Nueva rutina">${ic('plus')}</button>`)}<div class="stack pad" style="padding-top:14px">
<section class="sec"><div class="seg" role="group" aria-label="Días por semana">${[3,4,5].map(n=>`<button data-a="plan" data-n="${n}" aria-pressed="${!s.custom&&planDays()===n}">${n} días</button>`).join('')}</div>
<p>${s.custom?'Estás usando tu versión editada. Elegir 3, 4 o 5 días la sustituye por el plan original.':'Solo tren superior. Cada músculo trabaja al menos dos veces por semana, que es lo que más ayuda a crecer.'}</p></section>
<section class="sec">${rs.map((r,i)=>`<details class="ses"><summary><span class="row sp"><span><h3 style="font-size:20px">${esc(r.name)}</h3><span class="mut sm">${nSets(r.items)} series, unos ${estMin(r.items)} min</span></span><span class="chev">${ic('chev')}</span></span><span class="pile">${r.items.slice(0,7).map(i=>th(i.ex)).join('')}</span></summary><ul class="cells">${r.items.map(i=>cell(i.ex,goalTxt(i),i.rest?'Descanso '+restTxt(i.rest):EX[i.ex]?.m)).join('')}</ul><div class="foot"><button data-a="editr" data-i="${i}">Editar</button><button class="go" data-a="start" data-i="${i}">Empezar</button></div></details>`).join('')}</section>
<section class="sec"><h2>Series por músculo a la semana</h2>${volBars(countSets(rs.flatMap(r=>r.items.map(i=>[i.ex,i.sets]))))}<p class="mut sm">La zona marcada va de 10 a 20 series, la referencia habitual para ganar músculo. Los músculos que ayudan suman media serie.</p></section>
<section class="sec"><h2>Cómo crecer con este plan</h2><ol class="steps"><li><span><b>Acércate al fallo.</b> Termina cada serie con 1 o 2 repeticiones de margen. En los ejercicios de aislamiento, apura la última.</span></li><li><span><b>Sube cuando completes el rango.</b> Si haces todas las repeticiones, la app te propone más peso para la próxima vez.</span></li><li><span><b>Baja despacio.</b> 2 o 3 segundos en cada bajada, sobre todo si tus mancuernas se te quedan cortas.</span></li></ol></section></div>`};

const flat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const lib=(q,m)=>Object.entries(EX).filter(([,e])=>!e.old&&(!m||e.m===m)&&flat([e.n,e.m,...(e.x||[]),...e.q].join(' ')).includes(flat(q.trim()))).sort((a,b)=>[...MUS,'Antebrazo','Cardio'].indexOf(a[1].m)-[...MUS,'Antebrazo','Cardio'].indexOf(b[1].m));
const gridHtml=()=>lib(find,mus).map(([k,e])=>`<button data-a="ex" data-ex="${k}"><img src="${pic(k,'t')}" width="240" height="240" alt="" loading="lazy" decoding="async"><span><b style="color:var(--ink)">${e.n}</b>${e.m}</span></button>`).join('')||'<p class="mut">Ningún ejercicio coincide con la búsqueda.</p>';
V.ejercicios=()=>`${title('Ejercicios')}<div class="sec" style="padding-top:12px"><div class="search pad"><span style="position:relative;display:block">${ic('find')}<input id="q" type="search" enterkeyhint="search" autocomplete="off" aria-label="Buscar ejercicio" placeholder="Nombre, músculo o material" value="${esc(find)}"></span></div>
<div class="hs chips" role="group" aria-label="Músculo">${['',...MUS].map(m=>`<button data-a="mus" data-m="${m}" aria-pressed="${mus===m}">${m||'Todos'}</button>`).join('')}</div><div class="grid pad" id="grid" style="padding-top:6px">${gridHtml()}</div></div>`;

/* Progreso, historial y peso */
const sesHtml=s=>`<details class="ses"><summary><span class="row sp"><span><h3>${esc(s.name)}</h3><span class="mut sm">${cap(fd(s.date,{weekday:'long',day:'numeric',month:'long'}))}${s.dur?', '+s.dur+' min':''}</span></span><span class="chev">${ic('chev')}</span></span></summary><ul class="cells">${s.items.map(i=>cell(i.ex,'',rowTxt(i.ex,i.rows))).join('')}</ul>${s.feel||s.note?`<p class="sm" style="padding:8px 14px 0">${s.feel?'Sensación: '+(['','fácil','bien','duro'][s.feel]||'')+'. ':''}${esc(s.note||'')}</p>`:''}<div class="foot"><button data-a="srep" data-id="${esc(s.id)}">Repetir</button><button data-a="sedit" data-id="${esc(s.id)}">Editar</button><button data-a="sdel" data-id="${esc(s.id)}">Borrar</button></div></details>`;
const SEG={fuerza(){
  const ss=sessions();if(!ss.length)return`<section class="sec" style="justify-items:start"><h2>Tu primer punto está a un entreno</h2><p>Al terminar una sesión verás la gráfica de cada ejercicio, tus récords y las series por músculo.</p><button class="go" data-a="tohoy">Ver el entreno de hoy</button></section>`;
  const mo=iso(monday()),wn=ss.filter(s=>s.date>=mo).length,used=[...new Set(ss.flatMap(s=>s.items.map(i=>i.ex)))].filter(x=>EX[x]&&series(x).length).sort((a,b)=>series(b).length-series(a).length);
  if(!used.includes(chartEx))chartEx=used[0]||null;
  const m30=ss.filter(s=>s.date>=iso(add(new Date,-29))).reduce((a,s)=>a+vol(s),0),from=iso(add(new Date,-6));
  const p=chartEx?series(chartEx):[],t=T(chartEx),dl=p.length>1?p.at(-1).v-p[0].v:0;
  return`<section class="kpi"><div><b class="num">${wn}/${planDays()}</b><span>esta semana</span></div><div><b class="num">${streak()}</b><span>semanas seguidas cumplidas</span></div><div><b class="num">${m30>=1e3?f(m30/1000)+' t':f(m30,0)}</b><span>${m30>=1e3?'movidas':'kg movidos'} en 30 días</span></div></section>
${chartEx?`<section class="sec"><h2>Evolución</h2><button class="note" style="padding:8px 14px 8px 8px" data-a="chartpick">${th(chartEx)}<span class="mid"><b>${exn(chartEx)}</b><br><span class="mut sm">Cambiar ejercicio</span></span>${ic('chev')}</button>
<p><b>${{w:'Fuerza estimada en kg',bw:'Repeticiones en la mejor serie',rep:'Repeticiones en la mejor serie',sec:'Segundos en la mejor serie',car:'Minutos por sesión'}[t]}</b>${p.length>1?`<br><span class="mut sm">${dl>0?'+':''}${f(dl)} ${UNIT[t]} desde el ${fd(p[0].d)}</span>`:''}</p>
<div class="chart" data-c="ex" role="img" aria-label="Evolución de ${exn(chartEx)}"></div>${t==='w'?'<p class="mut sm">Une peso y repeticiones en un número: lo que podrías levantar una sola vez.</p>':''}
<details class="more"><summary>Ver datos</summary><div class="scroll"><table><tr><th>Fecha</th><th>Series</th><th>${UNIT[t]}</th></tr>${p.slice().reverse().map(q=>`<tr><td>${fd(q.d)}</td><td>${esc(rowTxt(chartEx,q.rows))}</td><td>${f(q.v)}</td></tr>`).join('')}</table></div></details></section>`:''}
<section class="sec"><h2>Series en los últimos 7 días</h2>${volBars(countSets(ss.filter(s=>s.date>=from).flatMap(s=>s.items.map(i=>[i.ex,i.rows.length]))))}<p class="mut sm">Intenta que cada músculo llegue a la zona marcada, de 10 a 20 series por semana.</p></section>
<section class="sec"><h2>Récords</h2><ul class="cells">${used.map(x=>{const b=series(x).reduce((m,q)=>q.v>m.v?q:m),top=T(x)==='w'?b.rows.reduce((m,r)=>e1(r)>e1(m)?r:m):null;return cell(x,top?f(top.w,2)+' kg × '+top.r:f(b.v)+' '+UNIT[T(x)],fd(b.d,LONG))}).join('')}</ul></section>`},
historial(){const now=new Date;month??=new Date(now.getFullYear(),now.getMonth(),1);
  const k=iso(month).slice(0,7),ss=sessions().filter(s=>s.date.startsWith(k)),ds=new Set(ss.map(s=>s.date)),off=(month.getDay()+6)%7,nd=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  return`<section class="sec"><div class="row sp"><button class="round" data-a="mon" data-n="-1" aria-label="Mes anterior">${ic('left')}</button><h2>${cap(month.toLocaleDateString('es-ES',{month:'long',year:'numeric'}))}</h2><button class="round" data-a="mon" data-n="1" aria-label="Mes siguiente" ${k>=iso().slice(0,7)?'disabled':''}>${ic('right')}</button></div><div class="cal">${[...'LMXJVSD'].map(x=>`<span>${x}</span>`).join('')}${'<b></b>'.repeat(off)}${[...Array(nd)].map((_,i)=>{const d=k+'-'+String(i+1).padStart(2,'0');return`<i class="${ds.has(d)?'d ':''}${d===iso()?'t':''}">${i+1}</i>`}).join('')}</div></section><section class="sec" id="hist"><h2>${ss.length?pl(ss.length,'entreno','entrenos'):'Sin entrenos este mes'}</h2>${ss.map(sesHtml).join('')||'<p class="mut">Cada sesión que termines quedará aquí. Podrás repetirla o corregirla.</p>'}</section>`},
cuerpo(){const B=bodies(),l=B.at(-1);
  return`<section class="sec"><h2>Peso corporal</h2><form id="bform" class="row" style="align-items:end"><label class="f" style="flex:1">Kilos de hoy<input id="bkg" inputmode="decimal" autocomplete="off" placeholder="${l?f(l.kg):'75'}"></label><button class="go" style="min-height:50px">Apuntar</button></form>${B.length?`<div class="chart" data-c="body" role="img" aria-label="Evolución del peso corporal"></div>`:'<p class="mut">Pésate por la mañana, siempre en las mismas condiciones. Cuenta la tendencia, no un día suelto.</p>'}</section>
${l?`<section class="sec"><h2>Comer para crecer</h2><div class="kpi duo"><div><b class="num">${f(l.kg*1.6,0)}–${f(l.kg*2.2,0)} g</b><span>de proteína al día</span></div><div><b class="num">${f(l.kg*.0025*4,1)}–${f(l.kg*.005*4,1)} kg</b><span>de subida al mes, como guía</span></div></div><p class="mut sm">Referencias generales para adultos sanos: de 1,6 a 2,2 g de proteína por kilo y subir entre un 0,25 y un 0,5 % de tu peso por semana.</p></section>
<section class="sec"><h2>Registros</h2><ul class="cells plain">${B.slice().reverse().slice(0,limitB).map(b=>`<li><div><span class="mid"><b class="num">${f(b.kg)} kg</b><span>${fd(b.date,LONG)}</span></span><button class="txt" data-a="bdel" data-id="${esc(b.id)}">Borrar</button></div></li>`).join('')}</ul>${B.length>limitB?'<button data-a="bmore">Ver más</button>':''}</section>`:''}`}};
V.progreso=()=>`${title('Progreso')}<div class="stack pad" style="padding-top:14px"><div class="seg" role="group" aria-label="Vista">${[['fuerza','Fuerza'],['historial','Historial'],['cuerpo','Cuerpo']].map(([k,n])=>`<button data-a="seg" data-s="${k}" aria-pressed="${seg===k}">${n}</button>`).join('')}</div>${SEG[seg]()}</div>`;
addEventListener('claude:export',e=>{if(tab==='progreso'&&seg==='historial')e.detail.setRows('#hist',sessions().map(s=>({Fecha:s.date,Rutina:s.name,Minutos:s.dur||'',Ejercicios:s.items.map(i=>exn(i.ex)+': '+rowTxt(i.ex,i.rows)).join('; '),Nota:s.note||''})))});

/* ---------- Entrenamiento en marcha ---------- */
const rowsDone=d=>d.items.reduce((a,i)=>a+i.rows.filter(r=>r.d).length,0),rowsAll=d=>d.items.reduce((a,i)=>a+i.rows.length,0),pct=d=>rowsAll(d)?rowsDone(d)/rowsAll(d)*100:0;
const full=i=>i.rows.length>0&&i.rows.every(r=>r.d);
const curX=d=>Math.max(0,Math.min(d.cur||0,d.items.length-1));
const actJ=i=>{if(sel!=null&&i.rows[sel])return sel;const j=i.rows.findIndex(r=>!r.d);return j<0?null:j};
const FIELDS={w:['w','r'],bw:['w','r'],rep:['r'],sec:['t'],car:['m','km','lv']},LAB={r:'Reps',t:'Segundos',m:'Minutos',km:'Km',lv:'Nivel'};
const lab=(ex,k)=>k==='w'?(T(ex)==='bw'?'Lastre (kg)':EX[ex]?.one?'Kg':'Kg cada una'):k==='r'&&EX[ex]?.s?'Reps por lado':LAB[k];
/* Valor que se muestra: lo escrito, lo de la serie anterior o la sugerencia */
function shown(i,j,k,sg){const v=i.rows[j][k];if(v!==''&&v!=null)return v;const pv=i.rows.slice(0,j).reverse().find(r=>r.d&&r[k]!==''&&r[k]!=null);if(pv)return pv[k];
  if(k==='w')return sg.w!=null?f(sg.w,2):T(i.ex)==='bw'?'0':'';if(k==='r'||k==='t'||k==='m')return f(sg.r);if(k==='lv')return sg.lv?f(sg.lv):'';return''}
const parsed=r=>{const o={};for(const k of['w','r','t','m','km','lv']){const n=num(r[k]);if(n!==null&&(n||k==='w'))o[k]=n}return o};
function panel(d){
  const x=curX(d),i=d.items[x];
  const strip=`<div class="hs dots" aria-label="Ejercicios del entreno">${d.items.map((q,n)=>`<button class="${full(q)?'fin':''}" data-a="jump" data-x="${n}" ${n===x?'aria-current="true"':''} aria-label="${esc(exn(q.ex))}${full(q)?', completado':''}">${th(q.ex)}${full(q)?`<span class="ck">${ic('check')}</span>`:''}</button>`).join('')}<button data-a="exadd" class="plus" aria-label="Añadir ejercicio">${ic('plus')}</button></div>`;
  if(!i)return strip+`<div class="pad sec"><h1>Entreno libre</h1><p>Elige el primer ejercicio y ve añadiendo los que quieras.</p></div>`;
  const e=EX[i.ex]||{},sg=suggest(i,d.id),L=lastOf(i.ex,d.id),a=actJ(i),F=FIELDS[T(i.ex)];
  return`${strip}<div class="pad"><h1 style="font-size:30px">${esc(exn(i.ex))}</h1><div class="goal"><span>${goalTxt(i)}${e.s?' por lado':''}</span>${i.rest?`<span>Descanso ${restTxt(i.rest)}</span>`:''}</div></div>
<div class="pad hint"><p><b>${esc(sg.x)}</b></p>${L?`<p class="mut">El ${fd(L.s.date)}: ${esc(rowTxt(i.ex,L.rows))}</p>`:''}</div>
${a!=null?[i.rows[a]].map(r=>{const j=a;return`<div class="pad"><div class="act"><div class="row sp"><b>Serie ${j+1} de ${i.rows.length}</b><span class="mut sm">${r.d?'Corrigiendo':e.iso&&j===i.rows.length-1&&j?'Hasta el límite':T(i.ex)==='car'?'':'Deja 1 o 2 en reserva'}</span></div><div class="dials">${F.map(k=>`<div class="dial"><label for="v_${k}">${lab(i.ex,k)}</label><div><button data-a="step" data-k="${k}" data-d="-1" aria-label="Menos ${lab(i.ex,k).toLowerCase()}">${ic('minus')}</button><input class="num" id="v_${k}" data-k="${k}" inputmode="decimal" autocomplete="off" value="${esc(shown(i,j,k,sg))}" placeholder="–"><button data-a="step" data-k="${k}" data-d="1" aria-label="Más ${lab(i.ex,k).toLowerCase()}">${ic('plus')}</button></div></div>`).join('')}</div>${r.d?`<button class="txt" data-a="undoset" data-j="${j}">Marcar como no hecha</button>`:''}</div></div>`}).join(''):''}
<div class="pad">${i.rows.map((r,j)=>`<button class="srow${j===a?' now':r.d?'':' off'}" data-a="sel" data-j="${j}" aria-label="Serie ${j+1}${r.d?', hecha':', pendiente'}"><span>${j+1}</span><span class="num">${r.d?esc(rowTxt(i.ex,[parsed(r)])):j===a?'Ahora':'Pendiente'}</span>${r.d?ic('check'):'<span></span>'}</button>`).join('')}</div>`;
}
const clock=d=>{const s=Math.max(0,Math.floor((Date.now()-d.start)/1000)),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return(h?h+' h ':'')+m+' min'};
const liveHead=d=>`<button class="round" data-a="hide" aria-label="Salir sin terminar">${ic('chev')}</button><span id="lh">${d.edit?'Editando el '+fd(d.date):d.items.length?`${rowsDone(d)} de ${rowsAll(d)} series, <span id="clk">${clock(d)}</span>`:''}</span><button class="round" data-a="menu" aria-label="Opciones">${ic('more')}</button>`;
function drawLive(d){
  const k=d.items[curX(d)]?.ex||'dominadas',s=$('.shot');
  if(!s||s.dataset.k!==k)$('#main').innerHTML=`<div class="shot" data-k="${esc(k)}"><div class="hd">${liveHead(d)}</div>${player(k)}${has(k)?`<button class="how" data-a="ex" data-ex="${k}">Cómo se hace</button>`:''}</div><div class="panel"></div>`;
  else s.querySelector('.hd').innerHTML=liveHead(d);
  const old=$('.dots')?.scrollLeft||0;$('.panel').innerHTML=panel(d);const st=$('.dots'),c=st.querySelector('[aria-current]');st.scrollLeft=old;if(c&&(c.offsetLeft<st.scrollLeft+10||c.offsetLeft+70>st.scrollLeft+st.clientWidth))st.scrollLeft=c.offsetLeft-60;
  const nx=d.items[curX(d)+1];if(nx&&has(nx.ex)){const im=new Image;im.src=pic(nx.ex,0)}
}
function drawBar(){
  const b=$('#bar'),d=draft();if(!live||!d){b.hidden=true;return}b.hidden=false;
  const i=d.items[curX(d)],a=i?actJ(i):null,next=d.items.findIndex(q=>!full(q));let c;
  if(!i)c=['exadd','Elegir ejercicio'];
  else if(a!=null)c=['set',i.rows[a].d||d.edit?'Guardar serie '+(a+1):T(i.ex)==='car'?'Hecho':`Serie ${a+1} hecha`];
  else if(next>=0)c=['jump','Siguiente: '+exn(d.items[next].ex),next];
  else c=['finish',d.edit?'Guardar cambios':'Terminar entreno'];
  b.innerHTML=`<div>${rEnd?`<div class="restrow"><svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19" stroke="var(--line)"/><circle id="ring" cx="23" cy="23" r="19" stroke="var(--hot)" stroke-linecap="round" stroke-dasharray="119.4"/></svg><div class="mid"><b class="num" id="rnum" role="timer"></b><span>Descanso</span></div><button data-a="rest+">+15 s</button><button data-a="rest0">Saltar</button></div>`:''}<button class="${c[0]==='jump'?'dark':'go'} big" data-a="${c[0]}" ${c[2]!=null?`data-x="${c[2]}"`:''}>${esc(c[1])}</button></div>`;
  if(rEnd)paintRest();
}
const defItem=ex=>{const t=T(ex),iso=EX[ex]?.iso;return{ex,sets:t==='car'?1:3,lo:t==='car'?15:t==='sec'?30:t==='bw'?5:iso?10:8,hi:t==='car'?30:t==='sec'?60:t==='bw'?10:iso?15:12,rest:t==='car'?0:iso?60:t==='bw'?150:120}};
const mkItem=i=>({...i,rows:[...Array(T(i.ex)==='car'?1:i.sets)].map(()=>({}))});
const begin=(name,rid,items)=>{const now=Date.now();sel=null;C.m.draft={v:2,id:uid(),rid:rid||null,name,start:now,date:iso(),cur:0,items:items.map(mkItem),upd:now};saveDraft(true);live=true;render();scrollTo(0,0);showAct();if(!items.length)A.exadd()};
function saveDraft(now){const d=C.m.draft;if(!d)return;d.upd=Date.now();dirty=true;persist();clearTimeout(dTimer);const w=()=>{if(dirty&&C.m.draft){dirty=false;put('m','draft',C.m.draft)}};if(now)w();else dTimer=setTimeout(w,1500)}
const dropDraft=()=>{clearTimeout(dTimer);dirty=false;put('m','draft',null);stopRest();live=false;sel=null};
const upd=()=>{saveDraft();render()};

/* ---------- Gráfica ---------- */
function line(el,pts,unit){
  const W=el.clientWidth,H=el.clientHeight,l=36,r=18,t=34,b=26;if(!W)return;
  let lo=Math.min(...pts.map(p=>p.v)),hi=Math.max(...pts.map(p=>p.v)),pad=Math.max((hi-lo)*.15,hi*.03,1);lo=Math.max(0,lo-pad);hi+=pad;
  const st=[.5,1,2,5,10,20,50,100,200].find(s=>(hi-lo)/s<=4)||500,x0=+day(pts[0].d),x1=+day(pts.at(-1).d),one=x1===x0;
  const X=p=>one?(l+W-r)/2:l+8+(+day(p.d)-x0)/(x1-x0)*(W-l-r-8),Y=v=>H-b-(v-lo)/(hi-lo)*(H-t-b);
  let g='';for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st)g+=`<line x1="${l}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-8}" y="${Y(v)+4}" text-anchor="end">${f(v)}</text>`;
  const e=pts.at(-1),path=pts.map(p=>X(p).toFixed(1)+' '+Y(p.v).toFixed(1)).join('L'),an=one?'middle':'end',ex=one?X(e):W-4;
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}">${g}${one?'':`<path d="M${X(pts[0])} ${H-b}L${path}L${X(e)} ${H-b}Z" fill="var(--hot)" opacity=".1"/>`}<path d="M${path}" fill="none" stroke="var(--hot)" stroke-width="2" stroke-linejoin="round"/><line class="cx" y1="${t-6}" y2="${H-b}" stroke="var(--ink)" visibility="hidden"/>${(pts.length>16?[e]:pts).map(p=>`<circle cx="${X(p)}" cy="${Y(p.v)}" r="4.5" fill="var(--hot)" stroke="var(--bg)" stroke-width="2"/>`).join('')}<text x="${l+4}" y="${H-6}">${one?'':fd(pts[0].d)}</text><text x="${ex}" y="${H-6}" text-anchor="${an}">${fd(e.d)}</text><text class="v" x="${ex}" y="${Math.max(18,Math.min(...pts.filter(p=>X(p)>X(e)-84).map(p=>Y(p.v)))-13)}" text-anchor="${an}">${f(e.v)} ${unit}</text></svg><div class="tipbox" hidden></div>`;
  const tip=el.querySelector('.tipbox'),cx=el.querySelector('.cx');
  el.onpointermove=el.onpointerdown=ev=>{const px=ev.clientX-el.getBoundingClientRect().left,p=pts.reduce((m,q)=>Math.abs(X(q)-px)<Math.abs(X(m)-px)?q:m);tip.hidden=false;tip.textContent=fd(p.d)+': '+f(p.v)+' '+unit;tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,X(p)-tip.offsetWidth/2))+'px';for(const k of['x1','x2'])cx.setAttribute(k,X(p));cx.setAttribute('visibility','visible')};
  el.onpointerleave=()=>{tip.hidden=true;cx.setAttribute('visibility','hidden')};
}
const charts=()=>{for(const c of $$('.chart')){const p=c.dataset.c==='body'?bodies().map(b=>({d:b.date,v:b.kg})):series(chartEx);if(p.length)line(c,p,c.dataset.c==='body'?'kg':UNIT[T(chartEx)])}};
let lastW=0;const chartRO=new ResizeObserver(()=>{if(innerWidth!==lastW){lastW=innerWidth;charts()}});chartRO.observe(document.documentElement);

/* ---------- Render y navegación ---------- */
function render(){
  const d=draft();if(!d)live=false;document.body.classList.toggle('live',live);
  if(live)drawLive(d);else $('#main').innerHTML=V[tab]();
  for(const a of $$('.tabs a'))a.hash==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  $('meta[name=theme-color]').content=live||tab==='hoy'?'#0b0909':getComputedStyle(document.body).backgroundColor;
  drawBar();charts()}
/* La serie actual nunca queda debajo de la barra inferior */
const showAct=()=>{const a=$('.act');if(live&&a){const over=a.getBoundingClientRect().bottom+10-$('#bar').getBoundingClientRect().top;if(over>0)scrollBy(0,over)}};
const go=(t,top=true)=>{if(t==='historial'){t='progreso';seg='historial'}tab=t;live=false;if(location.hash.slice(1)!==t)location.hash=t;render();if(top)scrollTo(0,0)};
addEventListener('hashchange',()=>{const t=location.hash.slice(1);if(TABS.includes(t)&&t!==tab)go(t)});
$('.tabs').addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();go(a.hash.slice(1))}});

/* ---------- Avisos, descanso y hojas ---------- */
let tT=0,undo=null;
const toast=(m,u)=>{undo=u;const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>${u?'<button data-a="undo">Deshacer</button>':''}`;const h=$('#pick').open?$('#pick'):$('#sheet').open?$('#sheet'):document.body;h.append(t);t.hidden=false;clearTimeout(tT);tT=setTimeout(()=>t.hidden=true,u?8000:3500)};
let rEnd=0,rLen=0,rI=0,ac=null;
function stopRest(){clearInterval(rI);if(rEnd){rEnd=0;drawBar()}}
function beep(){try{for(const k of[0,.25,.5]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=k===.5?1175:880;g.gain.setValueAtTime(.25,ac.currentTime+k);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+k+.2);o.connect(g).connect(ac.destination);o.start(ac.currentTime+k);o.stop(ac.currentTime+k+.22)}}catch{}try{navigator.vibrate?.([200,100,200])}catch{}}
const paintRest=()=>{const s=Math.max(0,Math.ceil((rEnd-Date.now())/1000)),n=$('#rnum');if(n){n.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');$('#ring').style.strokeDashoffset=119.4*(1-Math.min(1,s/rLen))}return s};
const tickRest=()=>{if(paintRest()<=0){stopRest();beep();toast('Descanso terminado: a por la siguiente')}};
const startRest=s=>{if(!s)return;try{ac??=new(window.AudioContext||window.webkitAudioContext);ac.resume()}catch{}rLen=s;rEnd=Date.now()+s*1000;clearInterval(rI);rI=setInterval(tickRest,250)};
setInterval(()=>{const d=draft(),c=$('#clk');if(d&&c)c.textContent=clock(d)},10000);
const sheet=(h,kind='',photo='')=>{sheetKind=kind;const d=$('#sheet');if($('#toast').parentNode===d)document.body.append($('#toast'));d.innerHTML=`<div class="grab${photo?' on':''}"></div>${photo}<div class="in"${photo?' style="padding-top:18px"':''}>${h}</div>${photo?`<button class="round x" data-a="close" aria-label="Cerrar">${ic('x')}</button>`:''}`;if(!d.open)d.showModal();d.scrollTop=0};
const close=()=>{$('#sheet').open&&$('#sheet').close()};
const sheetTop=(t,b='Cerrar')=>`<div class="row sp"><h2>${t}</h2><button data-a="close">${b}</button></div>`;
for(const s of['#sheet','#pick']){const d=$(s);let y0=null,dy=0;
  d.addEventListener('pointerdown',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right||e.clientY>r.bottom)d.close();return}if(e.target.closest('.grab')){y0=e.clientY;dy=0;e.target.setPointerCapture(e.pointerId)}});
  d.addEventListener('pointermove',e=>{if(y0!=null){dy=Math.max(0,e.clientY-y0);d.style.transform=`translateY(${dy}px)`}});
  for(const ev of['pointerup','pointercancel'])d.addEventListener(ev,()=>{if(y0!=null){y0=null;d.style.transform='';if(dy>90)d.close()}});
  d.addEventListener('close',()=>{if($('#toast').parentNode===d)document.body.append($('#toast'));if(s==='#sheet')sheetKind='';if(stale&&!typing()){stale=false;render()}})}

function exSheet(k){const e=EX[k],p=series(k),b=p.length?p.reduce((m,q)=>q.v>m.v?q:m):null,L=p.at(-1);
  if(e?.old||!e)return sheet(`${sheetTop(esc(exn(k)))}<p>Este ejercicio era de la rutina anterior y ya no está en tu plan. Sus datos siguen en el historial.</p>${b?`<p>Tu mejor marca: ${esc(rowTxt(k,b.rows))}</p>`:''}`);
  sheet(`<div><h1 style="font-size:30px">${e.n}</h1><p class="mut" style="margin-top:4px">${e.m}${e.x?`, con ayuda de ${e.x.map(m=>m.toLowerCase()).join(' y ')}`:''}</p></div>
${e.foto?'':`<div class="seg" role="group" aria-label="Ver foto"><button data-a="frame" data-f="0" aria-pressed="false">Inicio</button><button data-a="frame" data-f="1" aria-pressed="false">Final</button><button data-a="frame" data-f="" aria-pressed="true">Movimiento</button></div>`}
<ol class="steps">${e.g.map(g=>`<li><span>${g}</span></li>`).join('')}</ol><p class="avoid"><b>Evita:</b> ${e.e.charAt(0).toLowerCase()+e.e.slice(1)}</p>
<p class="mut">${e.q.length?'Material: '+e.q.map(q=>GEAR[q]).join(' y '):'Sin material'}</p>
${L?`<div class="cells plain" style="padding-block:4px"><li><div><span class="mid"><span>Última vez, ${fd(L.d)}</span><b>${esc(rowTxt(k,L.rows))}</b></span></div></li><li><div><span class="mid"><span>Tu mejor marca, ${fd(b.d)}</span><b>${esc(rowTxt(k,b.rows))}</b></span></div></li></div>${live?'':`<button data-a="toChart" data-ex="${k}">Ver evolución</button>`}`:''}`,'ex',player(k))}

let onPick=null;
const pickList=(q,only)=>{$('#pl').innerHTML=(only?only.filter(k=>flat(exn(k)).includes(flat(q))).map(k=>[k,EX[k]]):lib(q,'')).map(([k,e])=>`<li><button data-a="picked" data-ex="${k}">${th(k)}<span class="mid"><b>${e.n}</b><span>${e.m}${e.q?.length?', '+e.q.map(g=>GEAR[g]).join(' y '):''}</span></span></button></li>`).join('')||'<li><div class="mid" style="padding:16px">Ningún ejercicio coincide.</div></li>'};
let pickOnly=null;
const picker=(cb,only)=>{onPick=cb;pickOnly=only||null;const p=$('#pick');p.innerHTML=`<div class="grab"></div><div class="in"><div class="row sp"><h2>Elige un ejercicio</h2><button data-a="pclose">Cerrar</button></div><span class="search" style="display:block">${ic('find')}<input id="pq" type="search" autocomplete="off" aria-label="Buscar ejercicio" placeholder="Nombre, músculo o material"></span><ul class="cells" id="pl"></ul></div>`;pickList('',pickOnly);if(!p.open)p.showModal();p.scrollTop=0};

/* Ajustes */
const setupForm=s=>{const d=s.db||{};return`<form id="setup">
<fieldset><legend>Tus dos mancuernas</legend><div class="seg"><label><input type="radio" name="dt" id="dt1" value="ajustable" ${d.type!=='fija'?'checked':''}><span>Ajustables</span></label><label><input type="radio" name="dt" id="dt2" value="fija" ${d.type==='fija'?'checked':''}><span>Peso fijo</span></label></div>
<label class="f" id="adj" ${d.type==='fija'?'hidden':''}>Pesos que puedes poner, en kg<textarea id="dws" rows="3" autocomplete="off">${(d.type==='fija'?MANC:kgs()).map(w=>f(w,2)).join(' · ')}</textarea><span style="color:var(--mut)">Son los de tus mancuernas. Cámbialos solo si usas otras.</span></label>
<label class="f" id="fix" ${d.type==='fija'?'':'hidden'}>Kilos de cada una<input id="dw" inputmode="decimal" autocomplete="off" value="${d.w??''}" placeholder="10"></label></fieldset>
<fieldset><legend>¿Cuántas dominadas seguidas haces?</legend><div class="seg">${[['0','Ninguna'],['1','De 1 a 5'],['2','6 o más']].map(([v,n])=>`<label><input type="radio" name="pull" id="pull${v}" value="${v}" ${(s.pull??'1')===v?'checked':''}><span>${n}</span></label>`).join('')}</div></fieldset>
<p id="serr" class="err" role="alert" hidden></p><button class="go big">Guardar</button></form>`};
/* Sin Claude: en el móvil abre el menú Compartir (Guardar en Archivos) y en el ordenador descarga */
const localSave={save:async({filename,data})=>{const F=new File([data],filename,{type:filename.endsWith('.csv')?'text/csv':'application/json'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[F]}))return navigator.share({files:[F]});
  const a=document.createElement('a');a.href=URL.createObjectURL(F);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}};
let dls=LOCAL?localSave:null;window.claude?.use?.('downloads').then(d=>{dls=d}).catch(()=>{});
const save=async(name,data)=>{try{await dls.save({filename:name,data});toast('Archivo preparado')}catch{toast('No se ha descargado el archivo')}};
const settingsDlg=()=>{sheet(`${sheetTop('Ajustes')}${setupForm(S())}<section class="sec"><h2>Tus datos</h2><p id="stat" class="mut"></p>${dls?'<div class="two"><button data-a="json">Copia de seguridad</button><button data-a="csv">Tabla para Excel</button></div>':''}<label class="f">Restaurar una copia (.json)<input type="file" id="imp" accept=".json,application/json"></label>${LOCAL?'':'<claude-share></claude-share>'}</section>`,'settings');status()};

/* Editor de rutinas */
let ed=null,edI=-1;
const editor=()=>sheet(`${sheetTop(edI<0?'Nueva rutina':'Editar rutina','Cancelar')}<label class="f">Nombre<input id="edn" maxlength="60" autocomplete="off" value="${esc(ed.name)}"></label><div class="sec" style="gap:10px">${ed.items.map((i,x)=>{const t=T(i.ex),u=t==='car'?'min':t==='sec'?'s':'reps';return`<div class="edrow"><div class="row">${th(i.ex)}<b style="flex:1;line-height:1.2">${esc(exn(i.ex))}</b><button class="round" data-a="edup" data-x="${x}" aria-label="Subir" ${x?'':'disabled'}>${ic('up')}</button><button class="round" data-a="eddn" data-x="${x}" aria-label="Bajar" ${x<ed.items.length-1?'':'disabled'}>${ic('chev')}</button><button class="round" data-a="eddel" data-x="${x}" aria-label="Quitar">${ic('x')}</button></div><div class="four">${[['sets','Series'],['lo','Mín. '+u],['hi','Máx. '+u],['rest','Pausa, s']].map(([k,n])=>`<label class="f">${n}<input id="ed${x}${k}" data-ed="${x}" data-k="${k}" inputmode="numeric" autocomplete="off" value="${i[k]}"></label>`).join('')}</div></div>`}).join('')||'<p class="mut">Aún no tiene ejercicios.</p>'}</div><button data-a="edadd">Añadir ejercicio</button><p id="ederr" class="err" role="alert" hidden></p><button class="go big" data-a="edsave">Guardar rutina</button>${edI>=0?'<button class="txt" data-a="edrm">Eliminar rutina</button>':''}`,'ed');
const saveRoutines=rs=>put('m','settings',{...S(),routines:rs,custom:true,plan:2,upd:Date.now()});
const keepScroll=fn=>{const y=$('#sheet').scrollTop;fn();$('#sheet').scrollTop=y};

const finishDlg=()=>{const d=draft(),n=rowsDone(d),miss=rowsAll(d)-n;
  if(!n){close();return toast('Marca al menos una serie como hecha')}
  sheet(`<h1>${d.edit?'Guardar cambios':'Buen trabajo'}</h1>${miss?`<p>${miss===1?'Queda 1 serie':'Quedan '+miss+' series'} sin hacer. No se guardarán.</p>`:''}<form id="fin"><fieldset><legend>¿Cómo ha ido?</legend><div class="seg">${['Fácil','Bien','Duro'].map((x,i)=>`<label><input type="radio" name="feel" id="feel${i+1}" value="${i+1}" ${(d.feel||2)===i+1?'checked':''}><span>${x}</span></label>`).join('')}</div></fieldset><div class="two"><label class="f">Fecha<input type="date" id="fdate" max="${iso()}" value="${esc(d.date)}" required></label><label class="f">Minutos<input id="fdur" inputmode="numeric" value="${d.edit?d.dur||'':Math.min(180,Math.max(1,Math.round((Date.now()-d.start)/6e4)))}"></label></div><label class="f">Nota<textarea id="fnote" maxlength="500" placeholder="Molestias, sueño, cambios de técnica…">${esc(d.note||'')}</textarea></label><button class="go big">Guardar entreno</button><button type="button" data-a="close">${d.edit?'Seguir editando':'Seguir entrenando'}</button></form>`,'fin')};

/* ---------- Acciones ---------- */
const cur=()=>{const d=draft();return d.items[curX(d)]};
const A={
start:b=>{if(draft())return toast('Ya tienes un entreno en marcha');const r=routines()[+b.dataset.i];begin(r.name,r.id,r.items)},
bike:()=>begin('Bici',null,[defItem('bici')]),free:()=>begin('Entreno libre',null,[]),tohoy:()=>go('hoy'),
resume:()=>{live=true;render();scrollTo(0,0);showAct()},hide:()=>go('hoy'),
ex:b=>exSheet(b.dataset.ex),frame:b=>{$('#sheet .player').dataset.f=b.dataset.f;for(const x of $$('#sheet [data-a=frame]'))x.setAttribute('aria-pressed',x===b)},
toChart:b=>{chartEx=b.dataset.ex;seg='fuerza';close();go('progreso')},
jump:b=>{const d=draft();d.cur=+b.dataset.x;sel=null;upd();scrollTo(0,0);showAct()},
sel:b=>{sel=+b.dataset.j;render();scrollTo(0,0);showAct()},
step:b=>{const i=cur(),k=b.dataset.k,dir=+b.dataset.d,el=$('#v_'+k),v=num(el.value);let n;
  const ks=k==='w'&&T(i.ex)==='w'?kgs():null;
  if(ks&&ks.length>1)n=v==null?ks[0]:dir>0?ks.find(x=>x>v+.01)??v:ks.filter(x=>x<v-.01).at(-1)??v;
  else n=Math.max(0,(v??(ks?ks[0]-dir:0))+dir*({t:5,km:.5}[k]||1));
  el.value=f(n,2);setField(k,el.value)},
set:()=>{const d=draft(),i=cur(),j=actJ(i),r=i.rows[j],t=T(i.ex);
  for(const k of FIELDS[t])r[k]=$('#v_'+k).value;
  const main=t==='car'?'m':t==='sec'?'t':'r';
  if(t==='w'&&num(r.w)===null){$('#v_w').focus();return toast('Pon los kilos de esta serie')}
  if(!num(r[main]))return toast('Pon un número mayor que cero');
  const was=r.d;r.d=true;sel=null;document.activeElement?.blur?.();
  if(!was&&!d.edit){const next=d.items.findIndex((q,n)=>n>curX(d)&&!full(q)),any=d.items.findIndex(q=>!full(q));if(any>=0)startRest(i.rest);else stopRest();if(full(i)&&any>=0){d.cur=next>=0?next:any;saveDraft();render();scrollTo(0,0);showAct();return}}
  upd();showAct()},
undoset:b=>{cur().rows[+b.dataset.j].d=false;sel=null;upd()},
menu:()=>{const d=draft(),i=cur();sheet(`${sheetTop('Opciones')}${i?`<div class="menu"><button data-a="rowadd">${ic('plus')}Añadir una serie</button><button data-a="rowdel" ${i.rows.length<2?'disabled':''}>${ic('minus')}Quitar la última serie</button><button data-a="swap">${ic('swap')}Cambiar por otro ejercicio</button><button data-a="exdel">${ic('trash')}Quitar ${esc(exn(i.ex).toLowerCase())}</button></div>`:''}<div class="menu"><button data-a="exadd">${ic('plus')}Añadir ejercicio</button><button data-a="finish">${ic('flag')}${d.edit?'Guardar cambios':'Terminar ahora'}</button><button data-a="discard" style="color:var(--hot)">${ic('x')}${d.edit?'Cancelar edición':'Descartar entreno'}</button></div>`,'menu')},
rowadd:()=>{cur().rows.push({});sel=null;close();upd()},rowdel:()=>{cur().rows.pop();sel=null;close();upd()},
exdel:()=>{const d=draft(),x=curX(d),[i]=d.items.splice(x,1);sel=null;close();upd();toast(exn(i.ex)+': quitado',()=>{const c=draft();if(c){c.items.splice(x,0,i);c.cur=x;upd()}})},
swap:()=>{close();picker(ex=>{const d=draft();d.items[curX(d)]=mkItem(defItem(ex));sel=null;upd()})},
exadd:()=>{close();picker(ex=>{const d=draft();d.items.push(mkItem(defItem(ex)));d.cur=d.items.length-1;sel=null;upd();scrollTo(0,0)})},
finish:finishDlg,
discard:()=>{const d=draft();if(d.edit||!rowsDone(d)){dropDraft();close();go(d.edit?'historial':'hoy');return}sheet(`<h2>¿Descartar este entreno?</h2><p>${rowsDone(d)===1?'Se perderá la serie que has marcado':'Se perderán las '+rowsDone(d)+' series que has marcado'}.</p><button class="go big" data-a="close">Seguir entrenando</button><button data-a="discard2">Descartar</button>`)},
discard2:()=>{dropDraft();close();go('hoy')},
'rest+':()=>{rEnd+=15000;rLen+=15;paintRest()},rest0:()=>stopRest(),
undo:()=>{$('#toast').hidden=true;undo?.();undo=null},close,pclose:()=>$('#pick').close(),
picked:b=>{$('#pick').close();onPick?.(b.dataset.ex)},settings:settingsDlg,
seg:b=>{seg=b.dataset.s;render()},mus:b=>{mus=b.dataset.m;for(const x of $$('[data-a=mus]'))x.setAttribute('aria-pressed',x===b);$('#grid').innerHTML=gridHtml()},
chartpick:()=>{picker(ex=>{chartEx=ex;render()},[...new Set(sessions().flatMap(s=>s.items.map(i=>i.ex)))].filter(x=>EX[x]&&series(x).length))},
plan:b=>{const n=+b.dataset.n,old=C.m.settings?clone(C.m.settings):null;put('m','settings',{...S(),days:n,custom:false,plan:2,routines:buildPlan(n,S().pull),upd:Date.now()});render();toast(`Plan de ${n} días activado`,()=>{put('m','settings',old);render()})},
newr:()=>{ed={id:uid(),name:'',items:[]};edI=-1;editor()},editr:b=>{edI=+b.dataset.i;ed=clone(routines()[edI]);editor()},
edup:b=>{const x=+b.dataset.x;ed.items.splice(x-1,0,ed.items.splice(x,1)[0]);keepScroll(editor)},eddn:b=>{const x=+b.dataset.x;ed.items.splice(x+1,0,ed.items.splice(x,1)[0]);keepScroll(editor)},
eddel:b=>{ed.items.splice(+b.dataset.x,1);keepScroll(editor)},edadd:()=>picker(ex=>{ed.items.push(defItem(ex));editor();$('#sheet').scrollTop=1e5}),
edsave:()=>{const bad=m=>{const e=$('#ederr');e.textContent=m;e.hidden=false;e.scrollIntoView({block:'center'})};if(!ed.name.trim())return bad('Ponle un nombre a la rutina.');if(!ed.items.length)return bad('Añade al menos un ejercicio.');
  for(const i of ed.items){for(const k of['sets','lo','hi','rest'])i[k]=Math.round(num(i[k])??-1);if(i.sets<1||i.sets>12||i.lo<1||i.hi<i.lo||i.rest<0||i.rest>900)return bad('Revisa '+exn(i.ex).toLowerCase()+': el máximo no puede ser menor que el mínimo y las series van de 1 a 12.')}
  ed.name=ed.name.trim();const rs=clone(routines());if(edI<0)rs.push(ed);else rs[edI]=ed;saveRoutines(rs);close();render();toast('Rutina guardada')},
edrm:()=>{const old=C.m.settings?clone(C.m.settings):null,rs=clone(routines());rs.splice(edI,1);saveRoutines(rs);close();render();toast('Rutina eliminada',()=>{put('m','settings',old);render()})},
mon:b=>{month=new Date(month.getFullYear(),month.getMonth()+ +b.dataset.n,1);render()},
sdel:b=>{const s=C.s[b.dataset.id];put('s',s.id,null);render();toast('Entreno borrado',()=>{put('s',s.id,s);render()})},
sedit:b=>{if(draft())return toast('Termina antes el entreno que tienes en marcha');const s=clone(C.s[b.dataset.id]);sel=null;
  C.m.draft={...s,v:2,cur:0,start:Date.now(),edit:true,upd:Date.now(),items:s.items.map(i=>({...defItem(i.ex),...(i.lo?{sets:i.sets,lo:i.lo,hi:i.hi}:{}),ex:i.ex,rest:0,rows:i.rows.map(r=>({...Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v==null?'':f(v,2)])),d:true}))}))};saveDraft(true);live=true;render();scrollTo(0,0)},
srep:b=>{if(draft())return toast('Ya tienes un entreno en marcha');const s=C.s[b.dataset.id],its=s.items.filter(i=>has(i.ex));if(!its.length)return toast('Esa sesión solo tenía ejercicios retirados');begin(s.name,s.rid,its.map(i=>({...defItem(i.ex),...(i.lo?{lo:i.lo,hi:i.hi}:{}),sets:i.rows.length})))},
bdel:b=>{const x=C.b[b.dataset.id];put('b',x.id,null);render();toast('Registro borrado',()=>{put('b',x.id,x);render()})},bmore:()=>{limitB+=20;render()},
json:()=>save('gimnasio-en-casa-'+iso()+'.json',JSON.stringify({app:'gimnasio-en-casa',v:2,sessions:sessions(),body:bodies(),settings:C.m.settings||null},null,1)),
csv:()=>{const q=v=>{v=v==null?'':typeof v==='number'?String(v).replace('.',','):String(v);if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
  const R=[['Fecha','Rutina','Ejercicio','Serie','Kg','Repeticiones','Segundos','Minutos','Km','Nivel']];for(const s of sessions().reverse())for(const i of s.items)i.rows.forEach((r,j)=>R.push([s.date,s.name,exn(i.ex),j+1,r.w,r.r,r.t,r.m,r.km,r.lv]));save('entrenos-'+iso()+'.csv','\ufeff'+R.map(r=>r.map(q).join(';')).join('\r\n'))}
};
const setField=(k,v)=>{const i=cur();i.rows[actJ(i)][k]=v;saveDraft()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&A[b.dataset.a]){if(b.closest('form'))e.preventDefault();A[b.dataset.a](b)}});
document.addEventListener('focusin',e=>{if(e.target.closest?.('.dial'))e.target.select?.()});
document.addEventListener('input',e=>{const t=e.target,D=t.dataset;
  if(t.closest('.dial'))setField(D.k,t.value);
  else if(D.ed!=null)ed.items[+D.ed][D.k]=t.value;else if(t.id==='edn')ed.name=t.value;else if(t.id==='pq')pickList(t.value,pickOnly);
  else if(t.id==='q'){find=t.value;$('#grid').innerHTML=gridHtml()}
  else if(t.name==='dt'){$('#adj').hidden=t.value==='fija';$('#fix').hidden=t.value!=='fija'}});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='imp'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text());if(j.app!=='gimnasio-en-casa')throw 0;const okId=x=>/^[\w-]{1,80}$/.test(x),okD=x=>/^\d{4}-\d\d-\d\d$/.test(x);let n=0;
    for(const s of j.sessions||[])if(okId(s.id)&&okD(s.date)&&Array.isArray(s.items)&&s.items.every(i=>Array.isArray(i.rows))){put('s',s.id,s);n++}
    for(const b of j.body||[])if(okId(b.id)&&okD(b.date)&&num(b.kg))put('b',b.id,{id:b.id,date:b.date,kg:num(b.kg)});
    if(j.settings&&!C.m.settings)put('m','settings',j.settings);close();render();toast('Copia restaurada: '+pl(n,'entreno','entrenos'))}catch{t.value='';toast('Ese archivo no es una copia de esta app')}}});
document.addEventListener('submit',e=>{e.preventDefault();const F=e.target;
  if(F.id==='setup'){const D=new FormData(F),er=m=>{const x=$('#serr');x.textContent=m;x.hidden=false};let d;
    if(D.get('dt')==='fija'){const w=num($('#dw').value);if(!w)return er('Escribe los kilos de cada mancuerna.');d={type:'fija',w}}
    else{const ws=[...new Set(($('#dws').value.match(/\d+(?:[.,]\d+)?/g)||[]).map(num))].filter(w=>w>0&&w<=100).sort((a,b)=>a-b);if(!ws.length)return er('Escribe los pesos separados por espacios, por ejemplo: 2,5 3,5 4,5.');d={type:'lista',ws}}
    const o=S(),pull=D.get('pull');put('m','settings',{...o,db:d,pull,days:planDays(),plan:2,custom:!!o.custom,routines:o.custom?o.routines:buildPlan(planDays(),pull),upd:Date.now()});document.activeElement?.blur();close();render();toast(o.custom?'Ajustes guardados. Tus rutinas editadas no cambian.':'Listo: rutina ajustada a ti')}
  if(F.id==='bform'){const kg=num($('#bkg').value);if(!kg||kg<20||kg>400)return toast('Escribe tu peso en kilos');const id=iso(),old=C.b[id];put('b',id,{id,date:id,kg});document.activeElement?.blur();render();toast('Peso apuntado: '+f(kg)+' kg',()=>{put('b',id,old||null);render()})}
  if(F.id==='fin'){const d=draft();if(!d)return;const items=d.items.map(i=>({ex:i.ex,sets:i.sets,lo:i.lo,hi:i.hi,rows:i.rows.filter(r=>r.d).map(parsed)})).filter(i=>i.rows.length);
    const prs=d.edit?[]:items.filter(i=>{const p=series(i.ex);return p.length&&best(i.ex,i.rows)>Math.max(...p.map(q=>q.v))+.01});
    const s={id:d.id,rid:d.rid||null,name:d.name,date:$('#fdate').value||d.date,ts:d.edit?d.ts||d.start:Date.now(),dur:Math.round(num($('#fdur').value)||0),feel:+new FormData(F).get('feel')||2,note:$('#fnote').value.trim(),items};
    const was=d.edit;put('s',s.id,s);dropDraft();document.activeElement?.blur();
    if(was){close();const x=day(s.date);month=new Date(x.getFullYear(),x.getMonth(),1);go('historial');toast('Cambios guardados');return}
    go('hoy');const v=vol(s);sheet(`<h1>Entreno guardado</h1><div class="kpi"><div><b class="num">${s.items.reduce((a,i)=>a+i.rows.length,0)}</b><span>series</span></div><div><b class="num">${s.dur}</b><span>minutos</span></div><div><b class="num">${f(v,0)}</b><span>kg movidos</span></div></div>${prs.length?`<ul class="cells">${prs.map(i=>`<li><div>${th(i.ex)}<span class="mid"><b>${esc(exn(i.ex))}</b><span>${esc(rowTxt(i.ex,i.rows))}</span></span><span class="pr">Récord</span></div></li>`).join('')}</ul>`:''}<button class="go big" data-a="close">Hecho</button>`)}
});

/* ---------- Arranque ---------- */
const boot=d=>{const h=location.hash.slice(1);tab=TABS.includes(h)?h:TABS.includes(d?.tab)?d.tab:'hoy';if(SEG[d?.seg])seg=d.seg;if(tab==='historial'){tab='progreso';seg='historial'}
  const dr=draft();live=!!dr&&(d?d.live!==false:true)&&Date.now()-dr.upd<3*36e5;render();
  if(d?.k==='settings')settingsDlg();if(d?.k==='fin'&&dr)finishDlg();
  for(const[k,v]of d?.f||[]){const e=document.getElementById(k);if(e)e.type==='radio'?(e.checked=v):(e.value=v)}
  connect()};
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({tab,seg,live,k:sheetKind,f:$$('#main form input,#sheet form input:not([type=file]),#sheet form textarea').filter(e=>e.id).map(e=>[e.id,e.type==='radio'?e.checked:e.value])}));
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
if(LOCAL){navigator.serviceWorker?.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>render())}
}
