// The spreadsheet's Print sheet, drawn at the same size: A4 landscape, 0.7 / 0.75 inch margins, 57% scale,
// 16 columns of 101 px, rows of 30 pt, 21 entries a page. Page "a" holds the details, page "b" the hours.
(function(G){
const LB=G.LB,{COLS,HOURS}=LB,A4=[841.89,595.28],CW=75.75,RH=30,PER=21,LEAD=20.1,PX=.75;
// Same slots as the sheet: a flight keeps the row it has in the workbook, and new flights follow the last row
function slots(all){const live=all.filter(e=>!e.del),s=[],rest=[];for(const e of live){const r=LB.rowOf(e);if(r&&r>4&&!s[r-5])s[r-5]=e;else rest.push(e)}rest.sort(LB.order).forEach(e=>s.push(e));return s}
const pages=s=>Math.max(1,Math.ceil(s.length/PER));
const CP={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
const enc=t=>[...String(t).normalize('NFC')].map(c=>{const u=c.codePointAt();return u<128||(u>=160&&u<256)?u:CP[u]||63});
const width=(t,b)=>enc(t).reduce((n,c)=>n+(G.CARLITO[b?'B':'R'].w[c-32]||0),0)/1000;
function sheet(){const o={r:[],l:[],t:[]};
 o.fill=(c,y,w,h)=>o.r.push([c*CW,y,w*CW,h]);
 // weight: 1 thin, 2 medium, 3 double
 o.h=(y,a,b,w=1)=>w===3?(o.l.push([a*CW,y-PX,b*CW,y-PX,PX],[a*CW,y+PX,b*CW,y+PX,PX])):o.l.push([a*CW,y,b*CW,y,w*PX]);
 o.v=(x,y,z,w=1)=>o.l.push([x*CW,y,x*CW,z,w*PX]);
 o.text=(s,c,w,y,h,{z=14,b=0,al='c',wrap=0}={})=>{s=String(s??'');if(!s)return;const room=w*CW-4*PX;let L=[s];
  if(wrap&&width(s,b)*z>room){L=[''];for(const p of s.split(' ')){const n=(L.at(-1)+' '+p).trim();if(width(n,b)*z>room&&L.at(-1))L.push(p);else L[L.length-1]=n}}
  const wd=Math.max(...L.map(x=>width(x,b)));if(wd*z>room)z=room/wd;const lh=z*1.22,y0=y+h/2-lh*L.length/2;L.forEach((x,i)=>{const q=width(x,b)*z;o.t.push([x,al==='l'?c*CW+2*PX:c*CW+(w*CW-q)/2,y0+lh*i+z*.952,z,b])})};
 return o}
const d1=x=>(Math.round(x*10+1e-7)/10).toFixed(1),val=x=>x?d1(x):'';
const date=d=>+d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
function ctx(s,p){const a=(p-1)*PER,row=p<1?[]:Array.from({length:PER},(_,i)=>s[a+i]),here=LB.sums(row.filter(Boolean)),fwd=LB.sums(p<1?[]:s.slice(0,a).filter(Boolean)),td={};for(const c of COLS)td[c]=here[c]+fwd[c];return{row,here,fwd,td}}
const foot=(o,p,k,n,y)=>o.text('Page '+p+k+' of '+n,14,2,y,LEAD);
function pageA(s,p,opt){const o=sheet(),c=ctx(s,p),n=pages(s),X=(t,a,w,r,h=1,f)=>o.text(t,a,w,LEAD+r*RH,h*RH,f),y=r=>LEAD+r*RH,B={b:1,wrap:1};
 const first=c.row.find(Boolean);X(first?first.date.slice(0,4):'',0,1,0,1,B);X('AIRCRAFT',1,2,0,1,B);X('PILOT IN COMMAND',3,2,0,3,B);X('OTHER PILOT or CREW',5,2,0,3,B);X('DETAILS',7,5,0,3,B);X('SPECIALIST/INSTRUCTOR',12,4,0,1,B);
 X('DATE',0,1,1,2,B);X('TYPE',1,1,1,2,B);X('REG.',2,1,1,2,B);if(opt.all)['AS FLIGHT INSTRUCTOR','ICUS GIVEN','CHECKS'].forEach((t,i)=>X(t,12+i,1,1,2,B));
 c.row.forEach((e,i)=>{if(!e)return;const r=3+i;X(date(e.date),0,1,r);X(e.type,1,1,r);X(e.reg,2,1,r);X(e.pic,3,2,r);X(e.other,5,2,r);X(e.details,7,5,r);if(opt.all)['AA','AB','AC','AD'].forEach((k,j)=>X(val(e.v[k]),12+j,1,r))});
 const H=t=>HOURS.reduce((q,k)=>q+t[k],0);
 X('Entries Certified Correct:',0,4,24,1,{al:'l'});X('Signature',0,1,25,1,{al:'l'});X('Date',0,1,26,1,{al:'l'});for(const r of[25,26])X('_____________________',1,2,r,1,{al:'l'});
 X('TOTAL FLYING THIS PAGE',4,2,24,1,{z:12});X('GRAND TOTAL FLYING HOURS',4,2,25,1,{z:12,b:1});X('TOTAL AERONAUTICAL EXPERIENCE',4,2,26,1,{z:12});
 X(d1(H(c.here)),6,2,24,1,{z:20});X(d1(H(c.td)),6,2,25,1,{z:20,b:1});X(d1(H(c.td)+c.td.V),6,2,26,1,{z:20});
 X('(SUM OF COLUMNS 1-14)',8,2,24,1,{z:12});X('(SUM OF COLUMNS 1-14)',8,2,25,1,{z:12});X('(SUM OF COLUMNS 1-14+16)',8,2,26,1,{z:12});
 X('TOTALS THIS PAGE',10,2,24,1,{z:12,b:1});X('TOTALS BROUGHT FWD FROM PREVIOUS PAGE',10,2,25,1,{z:12,b:1,wrap:1});X('TOTALS TO DATE',10,2,26,1,{z:12,b:1});
 if(opt.all)[c.here,c.fwd,c.td].forEach((t,r)=>['AA','AB','AC','AD'].forEach((k,j)=>X(d1(t[k]),12+j,1,24+r)));
 for(const[x,t,b]of[[1,0,24],[2,1,24],[3,0,24],[5,0,24],[7,0,24],[12,0,27],[13,1,27],[14,1,27],[15,1,27],[4,24,27],[6,24,27],[8,24,27],[10,24,27]])o.v(x,y(t),y(b));
 o.h(y(1),0,3);o.h(y(1),12,16);for(let r=4;r<24;r++)o.h(y(r),0,16);o.h(y(25),4,16);o.h(y(26),4,16);o.h(y(3),0,16,2);o.h(y(24),0,16,3);frame(o,y(0),y(27));if(opt.all)foot(o,p,'a',n,y(27)+LEAD);return o}
function frame(o,a,b){o.h(a,0,16,2);o.h(b,0,16,2);o.v(0,a,b,2);o.v(16,a,b,2)}
function pageB(s,p,opt,lead=LEAD){const o=sheet(),c=ctx(s,p),n=pages(s),y=r=>lead+r*RH,X=(t,a,w,r,h=1,f)=>o.text(t,a,w,y(r),h*RH,f),B={b:1,wrap:1},K=[...HOURS,'U','V'];
 for(let x=1;x<14;x+=2)o.fill(x,y(2),1,25*RH);
 X('SINGLE-ENGINE',0,6,0,1,B);X('MULTI-ENGINE',6,8,0,1,B);X('INSTRUMENT',14,2,0,1,B);['I.C.U.S.','DUAL','COMMAND','I.C.U.S.','DUAL','COMMAND','CO-PILOT'].forEach((t,i)=>{X(t,i*2,2,1,1,B);X('DAY',i*2,1,2,1,B);X('NIGHT',i*2+1,1,2,1,B)});X('IN FLIGHT',14,1,1,2,B);X('SIM.',15,1,1,2,B);
 c.row.forEach((e,i)=>e&&K.forEach((k,j)=>X(val(e.v[k]),j,1,3+i)));[c.here,c.fwd,c.td].forEach((t,r)=>K.forEach((k,j)=>X(d1(t[k]),j,1,24+r)));K.forEach((k,j)=>o.text('('+(j+1)+')',j,1,y(27),LEAD));
 for(let x=1;x<16;x++)o.v(x,y(x===6||x===14?0:x%2&&x<14?2:1),y(27));
 o.h(y(1),0,16);o.h(y(2),0,14);for(let r=4;r<24;r++)o.h(y(r),0,16);o.h(y(25),0,16);o.h(y(26),0,16);o.h(y(3),0,16,2);o.h(y(24),0,16,3);frame(o,y(0),y(27));if(opt.all&&p>0)foot(o,p,'b',n,y(27)+LEAD);return o}
// Double-sided puts the page before first, so that each sheet has page b on its front and the next page a on its back
function build(s,from,to,opt){const out=[];if(opt.duplex)out.push({n:from-1,k:'b',o:pageB(s,from-1,opt,0)});for(let p=from;p<=to;p++)out.push({n:p,k:'a',o:pageA(s,p,opt)},{n:p,k:'b',o:pageB(s,p,opt,opt.duplex&&p<to?0:LEAD)});return out}
const f2=x=>(Math.round(x*1000)/1000).toString(),X0=50.4,Y0=54;
function pdf(list,scale=57){const k=scale/100,parts=[],off=[],te=new TextEncoder();let len=0;const put=b=>{if(typeof b==='string')b=te.encode(b);parts.push(b);len+=b.length},obj=(n,d,s)=>{off[n]=len;put(n+' 0 obj\n');if(s){put('<<'+d+'/Length '+s.length+'>>\nstream\n');put(s);put('\nendstream')}else put(d);put('\nendobj\n')};
 put('%PDF-1.5\n%');put(new Uint8Array([226,227,207,211,10]));const N=list.length,base=9;
 obj(1,'<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None/Duplex/DuplexFlipShortEdge>>>>');obj(2,'<</Type/Pages/Count '+N+'/Kids['+list.map((_,i)=>base+i*2+' 0 R').join(' ')+']>>');
 ['R','B'].forEach((w,i)=>{const F=G.CARLITO[w],nm='LOGBKA+Carlito'+(w==='B'?'-Bold':''),q=3+i*3,raw=Uint8Array.from(atob(F.ttf),c=>c.charCodeAt());
  obj(q,'<</Type/Font/Subtype/TrueType/BaseFont/'+nm+'/FirstChar 32/LastChar 255/Widths['+F.w.join(' ')+']/Encoding/WinAnsiEncoding/FontDescriptor '+(q+1)+' 0 R>>');
  obj(q+1,'<</Type/FontDescriptor/FontName/'+nm+'/Flags 32/FontBBox['+F.box.join(' ')+']/ItalicAngle 0/Ascent '+F.asc+'/Descent '+F.desc+'/CapHeight '+F.cap+'/StemV '+(w==='B'?140:80)+'/FontFile2 '+(q+2)+' 0 R>>');
  obj(q+2,'/Filter/FlateDecode/Length1 '+raw.length,G.fflate.zlibSync(raw))});
 list.forEach((p,i)=>{const o=p.o,x=v=>f2(X0+v*k),y=v=>f2(A4[1]-Y0-v*k);let c='0.851 g\n';for(const r of o.r)c+=x(r[0])+' '+y(r[1]+r[3])+' '+f2(r[2]*k)+' '+f2(r[3]*k)+' re f\n';c+='0 g 0 G 2 J\n';for(const l of o.l)c+=f2(l[4]*k)+' w '+x(l[0])+' '+y(l[1])+' m '+x(l[2])+' '+y(l[3])+' l S\n';
  c+='BT\n';for(const t of o.t)c+='/F'+(t[4]?2:1)+' '+f2(t[3]*k)+' Tf 1 0 0 1 '+x(t[1])+' '+y(t[2])+' Tm <'+enc(t[0]).map(b=>b.toString(16).padStart(2,'0')).join('')+'> Tj\n';c+='ET';
  obj(base+i*2,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+A4.join(' ')+']/Resources<</Font<</F1 3 0 R/F2 6 0 R>>>>/Contents '+(base+i*2+1)+' 0 R>>');obj(base+i*2+1,'/Filter/FlateDecode',G.fflate.zlibSync(te.encode(c)))});
 const at=len,tot=base+N*2;put('xref\n0 '+tot+'\n0000000000 65535 f \n');for(let i=1;i<tot;i++)put(String(off[i]).padStart(10,'0')+' 00000 n \n');put('trailer\n<</Size '+tot+'/Root 1 0 R>>\nstartxref\n'+at+'\n%%EOF\n');
 const r=new Uint8Array(len);let q=0;for(const b of parts){r.set(b,q);q+=b.length}return r}
const E=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
function svg(p,scale=57){const k=scale/100,o=p.o;return`<svg viewBox="0 0 ${A4.join(' ')}" role="img" aria-label="Page ${p.n}${p.k}"><rect width="100%" height="100%" fill="#fff"/><g transform="translate(${X0} ${Y0}) scale(${k})" font-family="Carlito,Calibri,sans-serif" fill="#000">${o.r.map(r=>`<rect x="${f2(r[0])}" y="${f2(r[1])}" width="${f2(r[2])}" height="${f2(r[3])}" fill="#d9d9d9"/>`).join('')}<g stroke="#000" stroke-linecap="square">${o.l.map(l=>`<path d="M${f2(l[0])} ${f2(l[1])}L${f2(l[2])} ${f2(l[3])}" stroke-width="${l[4]}"/>`).join('')}</g>${o.t.map(t=>`<text x="${f2(t[1])}" y="${f2(t[2])}" font-size="${f2(t[3])}"${t[4]?' font-weight="700"':''}>${E(t[0])}</text>`).join('')}</g></svg>`}
G.LBPRINT=LB.print={slots,pages,build,pdf,svg,PER};
})(typeof window!=='undefined'?window:globalThis);
