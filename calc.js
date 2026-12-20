/* Calcoli e dati di riferimento — bilanciamento reti aria
   Fonte: volume AiCARR "Misure, bilanciamento e collaudo dei circuiti aria e acqua",
   cap. 1 (traverse), cap. 6 (misure e tolleranze), cap. 7 (procedure aria). */
'use strict';

const TOLL={ // Tab. 6.1 [min%, max%] per n. terminali nel locale: 1, 2, 3+
 G:{nome:'Generico',v:[[-5,10],[-10,10],[-15,15]]},
 I:{nome:'Industriale / commerciale',v:[[-5,10],[-15,15],[-15,15]]},
 S:{nome:'Sale operatorie / locali speciali',v:[[-5,5],[-5,5],[-10,10]]}};
const TOLL_CONDOTTI=[-5,5], TOLL_VENT=[-5,10];
const CIRC={6:[.043,.146,.296,.704,.854,.957],8:[.032,.105,.194,.323,.677,.806,.895,.968],10:[.026,.082,.146,.226,.342,.658,.774,.854,.918,.974]}; // Tab. 1.1
const CHECK=[
 ['Condizioni di cantiere (§2.1.1)',['Quadri elettrici di comando e controllo installati','Potenza elettrica disponibile','Porte e finestre installate','Controsoffitti non ancora chiusi / punti di taratura accessibili','Stagione idonea alle prove (estiva / invernale)']],
 ['Ispezione (§7.2.0)',['Disegni di progetto, specifiche e fogli tecnici acquisiti','Fogli di collaudo compilati con i dati di targa','Prova di tenuta eseguita o classe di perdita indicata dal progettista','Ventilatori installati e funzionanti','Sistema e canali puliti','Tutte le serrande completamente aperte','Alette dei diffusori nella posizione corretta','La regolazione consente di agire sulle cassette terminali']],
 ['Foglio di controllo sistema aeraulico',['Disegni come costruito','Test report preparati','Serrande manuali aperte','Portine di ispezione chiuse','Serrande tagliafuoco aperte e accessibili','Cassette terminali','Diffusori e bocchette','Griglie','Prove di tenuta (verifica sigillature)','Fori per misure','Finestre chiuse','Porte chiuse','Controsoffitti a tenuta','Serrande di taratura aperte','Lavaggio del sistema','Punti di misura portata','Punti di misura pressione']],
 ['Operazioni preliminari di taratura (§7.3.0)',['Sistema alla portata massima (VAV: massima richiesta di freddo)','Batteria fredda bagnata simulata (Δp verificato)','Corrente massima assorbita confrontata con targa e protezione','Estrattori e cappe dei locali in funzione','Serranda aria esterna al minimo di progetto','Δp di progetto dei filtri simulato','Portata totale del ventilatore misurata','Economizzatore: misure con AE minima e al 100%']]];
const METODI={bal:'Balometro (m³/h)',ak:'Anemometro × Ak',gr:'Griglia/bocca ripresa (Kpr)',gm:'Griglia/bocca mandata (Kpm)',man:'Portata nota (m³/h)'};
const LIV=['Principale','Secondario','Diramazione','Sottodiramazione'];

const num=v=>{if(v===''||v==null)return NaN;const x=parseFloat(String(v).replace(',','.'));return isFinite(x)?x:NaN};
const ok=x=>typeof x==='number'&&isFinite(x);
function interp(x,pts){if(x<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(x<=pts[i][0]){const a=pts[i-1],b=pts[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return pts[pts.length-1][1]}
const arch=c=>S.archivio.find(a=>a.cod&&a.cod===c);

function qTerm(t,g){ // portata m3/h della lettura g del terminale t
 const m=t.mis||{}, v=num((m.let||[])[g]);
 if(!ok(v))return {q:NaN};
 const met=m.met||'bal';
 if(met==='bal'||met==='man')return {q:v};
 if(met==='ak'){const Ak=num(m.Ak)||num(arch(t.mod)?.Ak),K=num(m.K)||1;return {q:v*Ak*K*3600,w:ok(Ak)?'':'manca Ak'}}
 const St=num(m.St),Sn=num(m.Sn),lm=num(m.lm),w=[];
 if(met==='gr'){ // (6.15)
  const Kvr=v<2?interp(v,[[1,1.07],[1.5,1.03],[2,1]]):1, Ksr=St>0.37?interp(St,[[.37,1],[.645,1.07],[.9675,1.14],[1.29,1.16]]):1;
  if(v<1||v>7.6)w.push('v fuori campo 1–7,6 m/s');if(St>1.29)w.push('St oltre la tabella');if(ok(lm)&&lm<100)w.push('lato < 100 mm');if(ok(Sn)&&Sn<.6*St)w.push('Sn < 60% St');
  if((v>1.5&&v<2)||(St>.37&&St<.645))w.push('fattore interpolato');
  return {q:.85*Kvr*Ksr*v*St*3600,w:w.join('; ')}}
 if(met==='gm'){ // (6.16)
  const Kvm=v<2?interp(v,[[1,1.1],[1.5,1.06],[2,1]]):1;
  if(v<1||v>7.6)w.push('v fuori campo');if(St>.15)w.push('St > 0,15 m²');if(ok(lm)&&lm<100)w.push('lato < 100 mm');if(ok(Sn)&&Sn<.7*St)w.push('Sn < 70% St');if(v>1.5&&v<2)w.push('fattore interpolato');
  return {q:1.03*Kvm*v*(St+Sn)/2*3600,w:w.join('; ')}}
 return {q:NaN}}
function lastQ(t){const L=(t.mis?.let)||[];for(let g=L.length-1;g>=0;g--){const r=qTerm(t,g);if(ok(r.q))return {q:r.q,g}}return {q:NaN,g:-1}}
function firstQ(t){const L=(t.mis?.let)||[];for(let g=0;g<L.length;g++){const r=qTerm(t,g);if(ok(r.q))return r.q}return NaN}
function tollTerm(rete,t){const k=(t.cl||rete.cl||'G'),loc=(t.loc||'').trim();let n=1;if(loc)n=rete.tratti.filter(x=>num(x.q)>0&&(x.loc||'').trim()===loc).length;return TOLL[k].v[Math.min(Math.max(n,1),3)-1].concat([n])}
function esitoTerm(R,t){const L=lastQ(t),[lo,hi]=tollTerm(R,t),sc=(L.q/num(t.q)-1)*100;return ok(sc)?(sc>=lo-1e-9&&sc<=hi+1e-9):null}

function modello(rete){ // rami, membri, portate
 const T=rete.tratti.filter(t=>t.nome), by=new Map(T.map(t=>[t.nome,t])), err=[];
 const rOf=new Map(), rami=new Map();
 function ramoDi(t,seen=new Set()){
  if(rOf.has(t.nome))return rOf.get(t.nome);
  if(seen.has(t.nome)){err.push('Ciclo su '+t.nome);return null}seen.add(t.nome);
  const p=t.padre?by.get(t.padre):null;if(t.padre&&!p)err.push(t.nome+': padre «'+t.padre+'» inesistente');
  let r;
  if(p&&t.inn==='Diritto'){r=ramoDi(p,seen)}
  else{r={id:t.nome,tratti:[],padreT:p?p.nome:null,figli:[],terms:[]};rami.set(t.nome,r)}
  if(r){r.tratti.push(t);rOf.set(t.nome,r)}return r}
 T.forEach(t=>ramoDi(t));
 for(const r of rami.values()){r.padre=r.padreT?rOf.get(r.padreT):null;if(r.padre)r.padre.figli.push(r);r.terms=r.tratti.filter(t=>num(t.q)>0)}
 const radici=[...rami.values()].filter(r=>!r.padre);
 function giro(r,d){r.liv=d;r.leaf=!r.figli.length;
  if(r.leaf&&r.terms.length!==1)err.push('Ramo '+r.id+': '+(r.terms.length?'più terminali in serie':'termina senza terminale'));
  r.figli.forEach(c=>giro(c,d+1));
  r.qp=r.terms.reduce((s,t)=>s+num(t.q),0)+r.figli.reduce((s,c)=>s+c.qp,0)}
 radici.forEach(r=>giro(r,0));
 const unita=new Map();
 function unitaDi(r){
  if(unita.has(r.id))return unita.get(r.id);
  let u;
  if(r.leaf){const t=r.terms[0];u={id:r.id,nome:t?t.nome:r.id,tipo:'terminale',t,qp:r.qp,qm:t?lastQ(t).q:NaN,q1:t?firstQ(t):NaN,fonte:'terminale'}}
  else{const tr=travDi(rete,r.id),mem=membri(r),sum=mem.reduce((s,m)=>s+m.qm,0),sum1=mem.reduce((s,m)=>s+m.q1,0);
   u={id:r.id,nome:r.id,tipo:'ramo',r,qp:r.qp,qm:ok(tr.q)?tr.q:sum,q1:ok(tr.q1)?tr.q1:sum1,fonte:ok(tr.q)?'traversa '+tr.sig:(ok(sum)?'somma membri':'—')}}
  unita.set(r.id,u);return u}
 function membri(r){if(r.leaf)return[];const m=r.figli.map(unitaDi);
  r.terms.forEach(t=>m.push({id:t.nome,nome:t.nome,tipo:'terminale in linea',t,qp:num(t.q),qm:lastQ(t).q,q1:firstQ(t),fonte:'terminale'}));return m}
 radici.forEach(unitaDi);
 return {rami,radici,err,unitaDi,membri,rOf}}
function travDi(rete,ramo){let q=NaN,q1=NaN,sig='';for(const tv of S.trav)if(tv.rete===rete.id&&tv.ramo===ramo){const r=travCalc(tv);if(ok(r.q)){if(!ok(q1))q1=r.q;q=r.q;sig=tv.sig}}return {q,q1,sig}}
function livNome(r){return r.leaf?'Stacco':LIV[Math.min(r.liv,3)]+(r.liv>3?' '+(r.liv-2):'')}

function travPunti(tv){
 if(tv.forma==='C'){const D=num(tv.D);if(!(D>0))return null;const N=D<=225?6:D<=300?8:10;
  return {n:N,righe:2,cols:N,pos:CIRC[N].map(k=>k*D),A:Math.PI*D*D/4e6,w:D>900?'Ø oltre 900 mm: la Tab. 1.1 prevede al massimo 10 punti':''}}
 const a=num(tv.a),b=num(tv.b);if(!(a>0&&b>0))return null;
 let nx=Math.max(1,Math.ceil(a/150)),ny=Math.max(1,Math.ceil(b/150));
 while(nx*ny<16){if(a/nx>=b/ny)nx++;else ny++}
 return {nx,ny,righe:ny,cols:nx,px:[...Array(nx)].map((_,i)=>(i+.5)*a/nx),py:[...Array(ny)].map((_,i)=>(i+.5)*b/ny),A:a*b/1e6,w:''}}
function travCalc(tv){
 const P=travPunti(tv);if(!P)return {q:NaN};
 const rho=num(tv.rho)||1.2,L=tv.let||[],tot=P.righe*P.cols;let s=0,n=0,neg=0;
 for(let i=0;i<tot;i++){const p=num(L[i]);if(!ok(p))continue;n++;if(p<0)neg++;s+=Math.sqrt(2*Math.max(p,0)/rho)}
 const v=n?s/n:NaN;return {P,n,tot,neg,v,q:n===tot?v*P.A*3600:NaN,qp:n<tot&&n?v*P.A*3600:NaN}}
function ventCalc(vt){
 const V=(vt.V||[]).map(num).filter(ok),I=(vt.I||[]).map(num).filter(ok);
 const Vm=V.length?V.reduce((a,b)=>a+b)/V.length:NaN,Im=I.length?I.reduce((a,b)=>a+b)/I.length:NaN,cf=num(vt.cos);
 const P=1.73*Vm*Im*cf/1000; // (6.1)
 let qm=num(vt.qm),fonte='inserita';if(vt.qtrav){const tv=S.trav.find(x=>x.id===vt.qtrav);if(tv){const r=travCalc(tv);if(ok(r.q)){qm=r.q;fonte='traversa '+tv.sig}}}
 const qp=num(vt.qp),sc=qm/qp-1,dps=num(vt.pm)-num(vt.pa),n1=num(vt.n),n2=n1*qp/qm,k=n2/n1;
 return {Vm,Im,P,qm,fonte,sc,dps,n2,dps2:dps*k*k,P2:P*k*k*k,esito:ok(sc)?(sc>=TOLL_VENT[0]/100&&sc<=TOLL_VENT[1]/100):null,Iover:ok(Im)&&num(vt.In)>0&&Im>num(vt.In)}}
