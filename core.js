// Pure logbook logic: times, night split, spreadsheet import and export. No page code here.
(function(G){
const HOME='Australia/Perth', DAY=864e5, MIN=6e4;
// Column letters match the Logbook sheet, so an export lines up with the original.
const COLS=['G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH'];
const HOURS=COLS.slice(0,14);
const LABEL={G:'Day',H:'Night',I:'Day',J:'Night',K:'Day',L:'Night',M:'Day',N:'Night',O:'Day',P:'Night',Q:'Day',R:'Night',S:'Day',T:'Night',U:'In flight',V:'Sim',W:'Azimuth app',X:'CDI app',Y:'2D app',Z:'3D app',AA:'As instructor',AB:'ICUS given',AC:'Checks',AD:'Other',AE:'Day',AF:'Night',AG:'Day',AH:'Night'};
const ROLE={multi:{icus:['M','N'],dual:['O','P'],command:['Q','R'],copilot:['S','T']},single:{icus:['G','H'],dual:['I','J'],command:['K','L']}};
const pad=n=>String(n).padStart(2,'0');
const r1=n=>Math.round((n+1e-9)*10)/10;
const hm=m=>m==null?'':pad(Math.floor(m/60)%24)+':'+pad(Math.round(m)%60);
const dur=m=>Math.floor(m/60)+':'+pad(Math.round(m)%60);
// "629", "0629", "6:29" -> minutes after midnight, or null
function pt(s){s=String(s??'').trim();const m=/^(\d{1,2})[:.]?(\d{2})$/.exec(s);if(!m||+m[1]>23||+m[2]>59)return null;return +m[1]*60+ +m[2]}
const iso=ms=>new Date(ms).toISOString().slice(0,10);
const fmtC={};
function tzOff(ms,tz){const f=fmtC[tz]??=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
 const p={};for(const x of f.formatToParts(ms))p[x.type]=+x.value;return Math.round((Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(ms/MIN)*MIN)/MIN)}
const today=(tz=HOME)=>{const n=Date.now();return iso(n+tzOff(n,tz)*MIN)};
function port(c,extra){c=String(c||'').trim().toUpperCase();const x=extra?.[c];if(x)return{lat:x[0],lon:x[1],tz:x[2]||HOME};
 const a=G.AIR.a[c]||(c.length===4&&/^Y/.test(c)?G.AIR.a[c.slice(1)]:null);return a?{lat:a[0],lon:a[1],tz:G.AIR.z[a[2]]}:null}
// Sun altitude in degrees; night is the sun more than 6 degrees below the horizon (civil twilight).
function sunAlt(ms,lat,lon){const R=Math.PI/180,d=ms/DAY+2440587.5-2451545,g=(357.529+.98560028*d)*R,q=280.459+.98564736*d,L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,e=(23.439-36e-8*d)*R,
 ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L)),H=(280.46061837+360.98564736629*d+lon)*R-ra;
 return Math.asin(Math.sin(lat*R)*Math.sin(dec)+Math.cos(lat*R)*Math.cos(dec)*Math.cos(H))/R}
const isNight=(ms,p)=>sunAlt(ms,p.lat,p.lon)<-6;
function between(a,b,f){const R=Math.PI/180,v=p=>[Math.cos(p.lat*R)*Math.cos(p.lon*R),Math.cos(p.lat*R)*Math.sin(p.lon*R),Math.sin(p.lat*R)],A=v(a),B=v(b),w=Math.acos(Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2]));
 if(w<1e-6)return a;const s=Math.sin(w),x=A.map((q,i)=>(q*Math.sin((1-f)*w)+B[i]*Math.sin(f*w))/s);return{lat:Math.asin(x[2])/R,lon:Math.atan2(x[1],x[0])/R}}
const place=c=>G.AIR.a[c]?.[3]||'';
const nextAt=(from,tod)=>{const d=Math.floor(from/DAY)*DAY+tod*MIN;return d>=from?d:d+DAY};
// date: local date of the first departure. Off/on blocks are UTC, take-off/landing are airport local time.
// Logged time comes only from off and on blocks.
function work(date,sec,extra){
 const out={legs:[],min:0,night:0,known:true,warn:[],done:sec.length>0,to:[0,0],ld:[0,0]};let prev=null;
 sec.forEach((s,i)=>{const o=pt(s.o),n=pt(s.i),D=port(s.d,extra),A=port(s.a,extra),g={},nm='Sector '+(i+1)+': ';out.legs.push(g);
  if(o==null||n==null){out.done=false;return}
  const dtz=D?.tz||HOME,atz=A?.tz||HOME,mid=Date.parse(date+'T00:00Z');
  if(isNaN(mid)){out.done=false;return}
  g.off=nextAt(prev??mid-tzOff(mid,dtz)*MIN,o);g.on=nextAt(g.off+MIN,n);
  if(prev!=null&&g.off-prev>14*36e5)out.warn.push(nm+'off blocks is earlier than the last on blocks. Check the times.');
  prev=g.on;g.block=(g.on-g.off)/MIN;out.min+=g.block;
  if(g.block>600)out.warn.push(nm+'block time is '+dur(g.block)+'. Check off and on blocks (both UTC).');
  const loc=(txt,tz,from)=>{const m=pt(txt);if(m==null)return null;for(const z of[tz,HOME]){const x=nextAt(from,((m-tzOff(from,z))%1440+1440)%1440);if(x<=g.on)return x}return -1};
  let t=loc(s.t,dtz,g.off);if(t===-1){out.warn.push(nm+'take-off (local) falls outside the block times.');t=null}
  let l=loc(s.l,atz,t??g.off);if(l===-1){out.warn.push(nm+'landing (local) falls outside the block times.');l=null}
  g.air=t!=null&&l!=null?(l-t)/MIN:null;g.to=t;g.ldg=l;
  if(!D||!A){out.known=false;if(s.d&&s.a)out.warn.push(nm+'no position held for '+(!D?s.d:s.a)+', so enter day and night yourself.');return}
  const T=t??Math.min(g.off+10*MIN,g.on),L=Math.max(l??g.on-5*MIN,T);g.night=0;
  for(let m=0;m<g.block;m++){const x=g.off+(m+.5)*MIN;if(isNight(x,x<=T?D:x>=L?A:between(D,A,(x-T)/(L-T))))g.night++}
  out.night+=g.night;g.tn=isNight(T,D);g.ln=isNight(L,A);if(s.mt)out.to[+g.tn]++;if(s.ml)out.ld[+g.ln]++});
 out.total=r1(out.min/60);out.nightH=Math.min(out.total,r1(out.night/60));out.dayH=r1(out.total-out.nightH);return out}
const route=sec=>{const p=[];for(const s of sec){const d=(s.d||'').toUpperCase(),a=(s.a||'').toUpperCase();if(d&&p.at(-1)!==d)p.push(d);if(a)p.push(a)}return p.join(' - ')};
const total=e=>HOURS.reduce((n,c)=>n+(e.v[c]||0),0);
const sums=list=>{const t={};for(const c of COLS)t[c]=0;for(const e of list)for(const c in e.v)t[c]+=e.v[c];return t};
const order=(a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.n||0)-(b.n||0);
const codes=d=>{const p=String(d||'').trim().split(/\s*-\s*/);return p.length>1&&p.every(x=>/^[A-Z]{3,4}$/.test(x))?p:null};
// --- spreadsheet import ---
function xdate(x){if(typeof x==='number')return iso(Math.round((Math.floor(x)-25569)*DAY));const m=/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(String(x||'').trim());if(!m)return null;let y=+m[3];if(y<100)y+=2000;return y+'-'+pad(m[2])+'-'+pad(m[1])}
const xt=x=>typeof x==='number'?Math.round((x%1)*1440)%1440:pt(x);
const dm=d=>d.split('-').reverse().join('/');
const txt=x=>x==null?'':String(x).trim();
function importBook(X,buf){const wb=X.read(buf,{type:'array',cellDates:false,cellFormula:false,cellStyles:false}),L=wb.Sheets.Logbook;if(!L)throw Error('That file has no sheet called Logbook.');
 const rows=X.utils.sheet_to_json(L,{header:1,raw:true,blankrows:true,defval:null}),list=[];
 const hdr=rows.findIndex(r=>txt(r[0]).toUpperCase()==='DATE');if(hdr<0)throw Error('The Logbook sheet has no DATE heading.');
 rows.forEach((r,i)=>{if(i<=hdr||r[0]==null||r[0]===''||r[0]==='TOTALS')return;const date=xdate(r[0]);if(!date)throw Error('Row '+(i+1)+' has a date I cannot read: '+r[0]);
  const e={id:'x'+(i+1),n:i+1,xr:i+1,date,type:txt(r[1]),reg:txt(r[2]),pic:txt(r[3]),other:txt(r[4]),details:txt(r[5]),v:{}};
  COLS.forEach((c,k)=>{const x=r[k+6];if(typeof x==='number'&&x)e.v[c]=x});
  if(r[34]!=null)e.on=hm(xt(r[34]));if(r[35]!=null)e.off=hm(xt(r[35]));
  if(typeof r[0]!=='number')e.flag='The spreadsheet had this date as text ('+r[0]+'), so its totals missed this flight. Read as '+dm(date)+'.';
  list.push(e)});
 // Dates that break the running order of the sheet
 const now=today();list.forEach((e,i)=>{const p=list[i-1],q=list[i+1];if(e.flag)return;if(e.date>now)e.flag='This date is in the future.';else if(p&&q&&p.date<=q.date&&i>3&&(e.date<p.date||e.date>q.date)&&p.date<=now)e.flag='This date is out of order: the rows either side are '+dm(p.date)+' and '+dm(q.date)+'.';
  if(e.flag&&p){const hi=q&&q.date>=p.date?q.date:now,[y,m,d]=e.date.split('-'),ok=new Set();for(const c of[p.date.slice(0,4)+'-'+m+'-'+d,p.date.slice(0,7)+'-'+d,hi.slice(0,7)+'-'+d])if(c!==e.date&&c>=p.date&&c<=hi)ok.add(c);if(ok.size===1)e.sug=[...ok][0]}});
 // Block times: the OOOI sheet holds all four in Perth time, so blocks become UTC here
 const O=wb.Sheets.OOOI,legs=[];let lastLeg=2;if(O){let d=null,k=0;for(const r of X.utils.sheet_to_json(O,{header:1,raw:true,blankrows:true,defval:null})){if(++k<3)continue;if(r[1]||r[2]||r[4]!=null)lastLeg=k;if(r[0]!=null&&xdate(r[0]))d=xdate(r[0]);if(!r[1]||!r[2]||r[4]==null||r[7]==null)continue;
  const u=x=>hm((xt(x)-480+1440)%1440);legs.push({date:d,s:{d:txt(r[1]).toUpperCase(),a:txt(r[2]).toUpperCase(),o:u(r[4]),t:r[5]==null?'':hm(xt(r[5])),l:r[6]==null?'':hm(xt(r[6])),i:u(r[7])}})}}
 const same=(a,b)=>{if(a===b)return true;const p=port(a),q=port(b);return p&&q&&Math.abs(p.lat-q.lat)+Math.abs(p.lon-q.lon)<.05};
 const by={};legs.forEach(l=>(by[l.date]??=[]).push(l));
 for(const e of list){const c=codes(e.details),d=by[e.sug]||by[e.date];if(!c||!d)continue;const n=c.length-1;
  for(let k=0;k+n<=d.length;k++){const w=d.slice(k,k+n);if(w.every((l,j)=>!l.used&&same(l.s.d,c[j])&&same(l.s.a,c[j+1]))){w.forEach(l=>l.used=1);e.sec=w.map(l=>l.s);break}}}
 return{list,lastLeg,legs:legs.length,used:legs.filter(l=>l.used).length,unused:legs.filter(l=>!l.used)}}
// --- spreadsheet export, same column layout as the original Logbook sheet ---
function exportBook(X,list){
 const E=d=>Math.round(Date.parse(d+'T00:00Z')/DAY)+25569,T=t=>{const m=pt(t);return m==null?null:{t:'n',v:m/1440,z:'hh:mm'}},H=(a,o)=>{const r=Array(39).fill(null);for(const k in o)r[k]=o[k];if(a!=null)r[0]=a;return r};
 const rows=[H('CASA PILOT LOGBOOK',{}),H(null,{1:'AIRCRAFT',3:'CREW',6:'SINGLE-ENGINE',12:'MULTI-ENGINE',20:'INSTRUMENT',26:'SPECIALIST/INSTRUCTOR',30:'TAKE-OFFS',32:'LANDINGS',34:'DUTY'}),
  H(null,{6:'I.C.U.S.',8:'DUAL',10:'COMMAND',12:'I.C.U.S.',14:'DUAL',16:'COMMAND',18:'CO-PILOT'}),
  ['DATE','TYPE','REG.','PILOT IN COMMAND','OTHER PILOT or CREW','DETAILS',...HOURS.map((c,i)=>i%2?'NIGHT':'DAY'),'IN FLIGHT','SIM.','AZIMUTH APPROACH','CDI APPROACH','2D APPROACH','3D APPROACH','AS FLIGHT INSTRUCTOR','ICUS GIVEN','CHECKS','','DAY','NIGHT','DAY','NIGHT','TIME ON','TIME OFF','TOTAL DUTY','FLIGHT HOURS']];
 for(const e of list){const a=pt(e.on),b=pt(e.off);rows.push([{t:'n',v:E(e.date),z:'dd/mm/yyyy'},e.type,e.reg,e.pic,e.other,e.details,...COLS.map(c=>e.v[c]??null),T(e.on),T(e.off),a!=null&&b!=null?{t:'n',v:((b-a+1440)%1440)/1440,z:'[h]:mm'}:null,r1(total(e))])}
 const t=sums(list);rows.push(['TOTALS',null,null,null,null,null,...COLS.map(c=>r1(t[c])||null),null,null,null,r1(HOURS.reduce((n,c)=>n+t[c],0))]);
 const ws=X.utils.aoa_to_sheet(rows);const M=(r,a,b)=>({s:{r,c:a},e:{r,c:b}});ws['!merges']=[M(1,1,2),M(1,3,4),M(1,6,11),M(1,12,19),M(1,20,25),M(1,26,29),M(1,30,31),M(1,32,33),M(1,34,36),...[6,8,10,12,14,16,18].map(c=>M(2,c,c+1))];
 ws['!cols']=[11,9,7,18,18,34,...COLS.map(()=>8),9,9,10,10].map(wch=>({wch}));
 const o=[['BLOCK TIMES: OFF/ON BLOCKS IN UTC, TAKE-OFF/LANDING IN LOCAL'],['DATE (LOCAL)','DEP','ARR','OFF BLOCKS (UTC)','TAKE-OFF (LOCAL)','LANDING (LOCAL)','ON BLOCKS (UTC)','BLOCK','DECIMAL']];
 for(const e of list)for(const s of e.sec||[]){const a=pt(s.o),b=pt(s.i),m=a!=null&&b!=null?(b-a+1440)%1440:null;o.push([{t:'n',v:E(e.date),z:'dd/mm/yyyy'},s.d,s.a,T(s.o),T(s.t),T(s.l),T(s.i),m==null?null:{t:'n',v:m/1440,z:'[h]:mm'},m==null?null:Math.round(m/60*100)/100])}
 const ws2=X.utils.aoa_to_sheet(o);ws2['!cols']=[13,7,7,17,17,17,17,8,9].map(wch=>({wch}));
 const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,'Logbook');X.utils.book_append_sheet(wb,ws2,'OOOI');return X.write(wb,{type:'array',bookType:'xlsx',compression:true})}
G.LB={HOME,DAY,COLS,HOURS,LABEL,ROLE,r1,hm,dur,pt,iso,tzOff,today,port,place,work,route,total,sums,order,codes,importBook,exportBook,isNight};
})(typeof window!=='undefined'?window:globalThis);
