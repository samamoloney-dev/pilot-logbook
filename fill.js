// Writes flights into the user's own workbook. Only the cells for new or changed flights are touched, so the
// formatting, formulas, Dashboard, Reports and Print sheets stay as they are.
(function(G){
const {COLS,HOURS,pt,r1,total,work}=G.LB,F=()=>G.fflate,X1=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const serial=d=>Math.round(Date.parse(d+'T00:00Z')/864e5)+25569,rnd=x=>Math.round((x||0)*100)/100;
const key=e=>[e.date,e.reg||'',e.details,r1(total(e)),r1(e.v.V||0)].join('|').toUpperCase();
const T4=['date','type','reg','pic','other','details'],like=(a,b)=>T4.filter(k=>(a[k]||'')===(b[k]||'')).length>=4;
const same=(a,b)=>T4.every(k=>(a[k]||'')===(b[k]||''))&&(a.on||'')===(b.on||'')&&(a.off||'')===(b.off||'')&&COLS.every(c=>rnd(a.v[c])===rnd(b.v[c]));
const rowOf=e=>e.xr||(/^x\d+$/.test(e.id)?+e.id.slice(1):null);
// Decide what has to be written before anything is changed
function plan(X,buf,all){const r=G.LB.importBook(X,buf),at=new Map(r.list.map(e=>[e.n,e])),live=all.filter(e=>!e.del),used=new Set(),p={add:[],edit:[],lost:[],gone:[],next:Math.max(...r.list.map(e=>e.n))+1,leg:r.lastLeg+1,link:[]};
 const rest=[];for(const e of live){const n=rowOf(e),s=n&&at.get(n);if(s&&!used.has(n)&&(like(s,e)||key(s)===key(e))){used.add(n);if(!same(s,e)||(s.flag&&e.u&&!e.flag&&/text/.test(s.flag)))p.edit.push({e,n})}else rest.push(e)}
 for(const e of rest){const s=r.list.find(s=>!used.has(s.n)&&key(s)===key(e));if(s){used.add(s.n);p.link.push({e,n:s.n,s})}else if(/^x\d+$/.test(e.id))p.lost.push(e);else p.add.push(e)}
 for(const e of all)if(e.del){const n=rowOf(e),s=n&&at.get(n);if(s&&!used.has(n)&&like(s,e))p.gone.push({e,n})}
 p.add.sort(G.LB.order);p.add.forEach((e,i)=>e&&(p.add[i]={e,n:p.next+i}));return p}
// Small XML row editor
function sheet(xml){const rows={},s={xml,
 row(n){if(rows[n])return rows[n];const a=xml.indexOf('<row r="'+n+'"');if(a<0)return null;const g=xml.indexOf('>',a),empty=xml[g-1]==='/',b=empty?g+1:xml.indexOf('</row>',g)+6,src=xml.slice(a,b),o={a,b,open:empty?src.slice(0,-2)+'>':src.slice(0,g-a+1),cells:[]};
  for(const m of src.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g))o.cells.push({c:m[1],at:m[2],in:m[3]||''});return rows[n]=o},
 make(n){return rows[n]??={a:null,open:'<row r="'+n+'">',cells:[]}},
 style(n,c){const x=s.row(n)?.cells.find(x=>x.c===c);return x&&/ s="(\d+)"/.exec(x.at)?.[1]},
 set(n,c,v,st,f){const w=s.row(n)||s.make(n);let x=w.cells.find(x=>x.c===c);if(!x){x={c,at:'',in:''};w.cells.push(x);w.cells.sort((a,b)=>a.c.length-b.c.length||(a.c<b.c?-1:1))}
  const old=/ s="(\d+)"/.exec(x.at)?.[1],fx=/<f[\s\S]*?(?:\/>|<\/f>)/.exec(x.in)?.[0],sty=st??old;x.at=sty!=null?' s="'+sty+'"':'';
  const form=f===undefined?'':fx&&(f===true||/ref=/.test(fx))?fx:typeof f==='string'?'<f>'+X1(f)+'</f>':'';
  if(typeof v==='string'&&!form){if(v===''){x.in='';return}x.at+=' t="inlineStr"';x.in='<is><t xml:space="preserve">'+X1(v)+'</t></is>'}
  else{if(typeof v==='string')x.at+=' t="str"';x.in=form+(v==null?'':'<v>'+X1(v)+'</v>')}},
 out(){const put=(n,o)=>o.open+o.cells.map(x=>'<c r="'+x.c+n+'"'+x.at+(x.in?'>'+x.in+'</c>':'/>')).join('')+'</row>';let r='',p=0,end=xml.indexOf('</sheetData>');
  for(const[n,o]of Object.entries(rows).filter(([,o])=>o.a!=null).sort((a,b)=>a[1].a-b[1].a)){r+=xml.slice(p,o.a)+put(n,o);p=o.b}
  r+=xml.slice(p,end);const nw=Object.entries(rows).filter(([,o])=>o.a==null).sort((a,b)=>a[0]-b[0]);for(const[n,o]of nw)r+=put(n,o);r+=xml.slice(end);
  if(nw.length)r=r.replace(/<dimension ref="([A-Z]+\d+:[A-Z]+)\d+"/,(m,a)=>'<dimension ref="'+a+nw.at(-1)[0]+'"');return r}};return s}
function fill(buf,p,ports){const z=F().unzipSync(new Uint8Array(buf)),S=n=>F().strFromU8(z[n]),W=(n,s)=>z[n]=F().strToU8(s),wb=S('xl/workbook.xml'),rel=S('xl/_rels/workbook.xml.rels');
 const path=name=>{const t=[...wb.matchAll(/<sheet [^>]*>/g)].map(m=>m[0]).find(t=>t.includes('name="'+name+'"')),id=t&&/r:id="([^"]+)"/.exec(t)[1],q=id&&[...rel.matchAll(/<Relationship [^>]*>/g)].map(m=>m[0]).find(t=>t.includes('Id="'+id+'"'));return q&&'xl/'+/Target="([^"]+)"/.exec(q)[1].replace(/^\/xl\//,'')};
 const lp=path('Logbook'),L=sheet(S(lp)),info=[];
 for(const{e,n}of[...p.edit,...p.add]){if(!L.row(n))throw Error('Your Logbook table has no prepared rows left after row '+(n-1)+'. Extend the table in Excel, then try again.');
  L.set(n,'A',serial(e.date));['type','reg','pic','other','details'].forEach((k,i)=>L.set(n,'BCDEF'[i],e[k]||''));for(const c of COLS)L.set(n,c,e.v[c]?rnd(e.v[c]):null);
  const a=pt(e.on),b=pt(e.off);L.set(n,'AI',a==null?null:a/1440);L.set(n,'AJ',b==null?null:b/1440);
  L.set(n,'AK',a!=null&&b!=null?((b-a+1440)%1440)/1440:'',undefined,'IF(AJ'+n+'="","",MOD(AJ'+n+'-AI'+n+',1))');L.set(n,'AL',rnd(HOURS.reduce((s,c)=>s+(e.v[c]||0),0)),undefined,'SUM(G'+n+':T'+n+')');
  L.set(n,'AM',['U','V','W','X','Y','Z'].some(c=>e.v[c])?serial(e.date):'',undefined,'IF(SUM(U'+n+':Z'+n+')>0,$A'+n+',"")')}
 W(lp,L.out());
 // Sector times. That sheet is headed LOCAL TIME and its sums need times that do not cross 0000Z, so blocks go in as Perth time.
 const op=path('OOOI');let legs=0;if(op){const O=sheet(S(op));let n=p.leg;const last=p.leg-1,sty={};for(const c of'BCDEFGHIJKLM')sty[c]=O.style(last,c);for(let k=last;k>2;k--){const c=O.row(k)?.cells.find(x=>x.c==='A');if(c?.in){sty.A=O.style(k,'A');break}}
  const write=(e,from)=>{const w=work(e.date,e.sec,ports),day=Date.parse(e.date+'T00:00Z')-480*6e4,z0=from+e.sec.length-1;let sum=0;e.sec.forEach((s,i)=>{const g=w.legs[i],q=from+i,base=Math.floor((g.off-day)/864e5)*864e5+day,fr=(ms,raw)=>ms!=null?(ms-base)/864e5:pt(raw)==null?null:pt(raw)/1440,o=fr(g.off),t=fr(g.to,s.t),l=fr(g.ldg,s.l),h=fr(g.on),bl=g.block/60;sum+=bl;
    const R=(c,v,f)=>O.set(q,c,v,sty[c],f);R('A',i?null:serial(e.date));R('B',s.d);R('C',s.a);R('D',i?'':(e.pic==='SELF'?e.other:e.pic).split(/[ .]+/).pop()||'');R('E',o);R('F',t);R('G',l);R('H',h);
    const air=t!=null&&l!=null?l-t:0;R('I',air,'SUM(G'+q+'-F'+q+')');R('J',air*24,'HOUR(I'+q+')+(MINUTE(I'+q+')/60)');R('K',h-o,'SUM(H'+q+'-E'+q+')');R('L',bl,'HOUR(K'+q+')+(MINUTE(K'+q+')/60)');O.set(q,'M',q===z0?sum:null,sty.M,q===z0?'SUM(L'+from+':L'+z0+')':undefined)});legs+=e.sec.length};
  for(const{e}of p.add)if(e.sec?.length){write(e,n);info.push({e,o:n});n+=e.sec.length}
  // a day total left over from the sheet's two-sectors-a-day pattern would count a sector twice
  const nx=legs&&O.row(n)?.cells.find(x=>x.c==='M'),m=nx&&/SUM\(L(\d+):/.exec(nx.in);if(m&&+m[1]<n)O.set(n,'M',null);
  for(const{e}of p.edit)if(e.sec?.length&&e.orow){const ok=e.sec.every((s,i)=>O.row(e.orow+i));if(ok&&e.orow+e.sec.length<=p.leg&&e.osec===e.sec.length)write(e,e.orow)}
  if(legs)W(op,O.out())}
 // Excel rebuilds the calculation order and recalculates every sheet when it opens the file
 delete z['xl/calcChain.xml'];W('[Content_Types].xml',S('[Content_Types].xml').replace(/<Override[^>]*calcChain[^>]*\/>/,''));W('xl/_rels/workbook.xml.rels',rel.replace(/<Relationship [^>]*calcChain[^>]*\/>/,''));W('xl/workbook.xml',wb.replace(/<calcPr(?![^>]*fullCalcOnLoad)/,'<calcPr fullCalcOnLoad="1"'));
 return{bytes:F().zipSync(z,{level:6}),legs,info}}
G.LB.plan=plan;G.LB.fill=fill;G.LB.key=key;G.LB.rowOf=rowOf;G.LB.like=like;
// When a logged flight turns out to be a row already in the workbook, keep what only the workbook has (approaches, duty and so on)
G.LB.blend=(e,s)=>{const v={...e.v};for(const c in s.v)if(!HOURS.includes(c)&&!v[c])v[c]=s.v[c];return{...e,v,on:e.on||s.on,off:e.off||s.off,pic:e.pic||s.pic,other:e.other||s.other}};
// Flights saved by the first version of this app (all times local)
const OLD=['sid','sin','sdd','sdn','scd','scn','mid','min','mdd','mdn','mcd','mcn','mpd','mpn','ifr','sim','az','cdi','a2','a3','fi','ig','ck',null,'tod','ton','ldd','ldn'];
G.LB.fromOld=(years,tz=8)=>Object.values(years).flat().filter(o=>o&&/^\d{4}-\d\d-\d\d$/.test(o.d)).map(o=>{const v={};OLD.forEach((k,i)=>{if(k&&+o[k])v[COLS[i]]=+o[k]});const u=t=>{const m=pt(t);return m==null?'':G.LB.hm((m-tz*60+2880)%1440)};
 const sec=(o.sec||[]).filter(s=>s.dep&&s.arr&&pt(s.out)!=null&&pt(s.in)!=null).map(s=>({d:s.dep,a:s.arr,o:u(s.out),t:s.off||'',l:s.on||'',i:u(s.in),...(s.pf&&!String(o.id).startsWith('x')?{mt:true,ml:true}:{})}));
 return{id:'m'+String(o.id).replace(/[^\w-]/g,''),n:+o.n||0,date:o.d,type:o.t||'',reg:o.r||'',pic:o.p||'',other:o.o||'',details:o.x||'',v,on:o.don||undefined,off:o.doff||undefined,sec:sec.length?sec:undefined}});
})(typeof window!=='undefined'?window:globalThis);
