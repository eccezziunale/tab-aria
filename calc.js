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
function tollTerm(rete,t){const k=(rete.cl||'G'),loc=(t.loc||'').trim();let n=1;if(loc)n=rete.tratti.filter(x=>num(x.q)>0&&(x.loc||'').trim()===loc).length;return TOLL[k].v[Math.min(Math.max(n,1),3)-1].concat([n])}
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


/* Tabelle digitalizzate dal manuale Woods (cap. 6), le stesse del calcolatore Greenhaus: K(x, p) con interpolazione bilineare */
const WOODS={"F69":{"p":[1],"x":[0,0.04,0.09,0.14,0.15,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1,1.2,1.4,1.5,1.6,1.8,2,2.2,2.4,2.5,2.6,2.8,3],"k":[[1],[0.9],[0.8],[0.7],[0.66],[0.47],[0.355],[0.292],[0.25],[0.226],[0.209],[0.197],[0.187],[0.177],[0.163],[0.155],[0.151],[0.148],[0.144],[0.14],[0.136],[0.139],[0.14],[0.144],[0.152],[0.16]]},"F610":{"p":[0.2,0.3,0.5,1,2],"x":[0,0.05,0.1,0.15,0.2,0.25,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1,1.2,1.4,1.5],"k":[[1.12,1.12,1.03,1.03,1.03],[0.98,0.95,0.92,0.9,0.88],[0.89,0.82,0.78,0.76,0.73],[0.813,0.746,0.696,0.669,0.578],[0.733,0.655,0.578,0.514,0.435],[0.649,0.559,0.465,0.407,0.356],[0.586,0.492,0.404,0.353,0.31],[0.506,0.424,0.333,0.287,0.248],[0.461,0.382,0.286,0.242,0.203],[0.436,0.353,0.251,0.21,0.172],[0.423,0.333,0.23,0.191,0.152],[0.414,0.319,0.217,0.183,0.138],[0.407,0.316,0.21,0.176,0.131],[0.4,0.314,0.204,0.168,0.124],[0.398,0.31,0.204,0.161,0.121],[0.4,0.306,0.202,0.151,0.115],[0.4,0.304,0.201,0.148,0.112]]},"F613":{"p":[0.25,0.5,0.75,1],"x":[0.3,0.325,0.35,0.375,0.4,0.425,0.45,0.475,0.5,0.525,0.55,0.575,0.6,0.625,0.65,0.675,0.7,0.725,0.75,0.775,0.8,0.825,0.85,0.875,0.9,0.925,0.95,0.975,1,1.05,1.1,1.15,1.2,1.25,1.3,1.35,1.4,1.45,1.5,1.55,1.6,1.65,1.7,1.75,1.8,1.85,1.9,1.95,2],"k":[[4,4,4,4],[4,4,4,4],[4,4,4,4],[4,4,4,4],[4,4,4,4],[4,4,4,3.9142],[4,4,4,3.7193],[4,4,3.8432,3.5243],[4,4,3.6369,3.3286],[4,4,3.4306,3.1234],[4,4,3.2243,2.9182],[4,3.795,3.0259,2.7379],[4,3.5104,2.828,2.5586],[3.9943,3.2257,2.63,2.3793],[3.8512,2.941,2.432,2.2],[3.7081,2.7771,2.3163,2.0947],[3.565,2.6132,2.2007,1.9894],[3.4361,2.4493,2.085,1.8841],[3.3071,2.2879,1.9706,1.78],[3.1782,2.1865,1.8851,1.7042],[3.0618,2.085,1.7997,1.6285],[2.9461,1.9836,1.7143,1.5528],[2.8303,1.8821,1.6288,1.4771],[2.7418,1.8128,1.5697,1.4206],[2.6557,1.7463,1.5128,1.3658],[2.5696,1.6798,1.4559,1.311],[2.4834,1.6132,1.3991,1.3],[2.3973,1.5467,1.3422,1.3],[2.3112,1.4802,1.2853,1.3],[2.1769,1.3721,1.1904,1.3],[2.0749,1.2853,1.1116,1.3],[1.9741,1.1993,1.0341,1.3],[1.9017,1.1326,0.9871,1.3],[1.8294,1.0658,0.94,1.3],[1.757,0.999,0.893,1.3],[1.71,0.966,0.8615,1.3],[1.663,0.933,0.83,1.3],[1.6166,0.9,0.83,1.3],[1.5987,0.8745,0.83,1.3],[1.5808,0.849,0.83,1.3],[1.5629,0.8235,0.83,1.3],[1.545,0.798,0.83,1.3],[1.5498,0.7948,0.83,1.3],[1.5545,0.7917,0.83,1.3],[1.5689,0.7921,0.83,1.3],[1.5937,0.7965,0.83,1.3],[1.6185,0.8009,0.83,1.3],[1.6591,0.8154,0.83,1.3],[1.7,0.83,0.83,1.3]]},"F611":{"p":[0.25,0.5,0.75,1],"x":[0.3,0.325,0.35,0.375,0.4,0.425,0.45,0.475,0.5,0.525,0.55,0.575,0.6,0.625,0.65,0.675,0.7,0.725,0.75,0.775,0.8,0.825,0.85,0.875,0.9,0.925,0.95,0.975,1,1.05,1.1,1.15,1.2,1.25,1.3,1.35,1.4,1.45,1.5,1.55,1.6,1.65,1.7,1.75,1.8,1.85,1.9,1.95,2],"k":[[-0.979,-0.979,-0.979,-0.979],[-0.979,-0.979,-0.3511,-0.979],[-0.979,-0.979,0.5821,-0.979],[-0.979,-0.979,1.2,-0.979],[-0.979,-0.979,1.3684,-0.979],[-0.979,-0.979,1.4878,-0.979],[-0.979,-0.979,1.5539,-0.3914],[-0.979,-0.979,1.6201,0.4399],[-0.979,-0.979,1.6463,0.7566],[-0.979,-0.9534,1.6599,0.9217],[-0.9642,-0.3183,1.6735,0.996],[-0.595,0.174,1.6871,1.0703],[-0.2967,0.6673,1.6864,1.1152],[-0.0393,0.8339,1.6775,1.1436],[0.113,0.951,1.6687,1.1721],[0.2253,0.976,1.6599,1.2005],[0.3107,1.001,1.6418,1.2182],[0.3865,1.0227,1.6163,1.2275],[0.4241,1.0311,1.5909,1.2368],[0.4617,1.0395,1.5654,1.2461],[0.4993,1.0479,1.54,1.2554],[0.5369,1.0563,1.5146,1.2642],[0.5745,1.0646,1.4891,1.2672],[0.5958,1.0689,1.4464,1.2701],[0.6108,1.0716,1.3969,1.269],[0.6258,1.0742,1.3475,1.2607],[0.6408,1.0768,1.2981,1.2523],[0.6558,1.0795,1.2486,1.244],[0.6708,1.0821,1.2086,1.238],[0.6974,1.085,1.1774,1.238],[0.7199,1.085,1.1462,1.238],[0.7424,1.085,1.115,1.238],[0.7645,1.085,1.0831,1.238],[0.7774,1.085,1.0358,1.238],[0.7902,1.0824,0.9886,1.238],[0.8031,1.0748,0.964,1.238],[0.811,1.0672,0.964,1.238],[0.8159,1.0596,0.964,1.238],[0.8208,1.0519,0.964,1.238],[0.8257,1.044,0.964,1.238],[0.8306,1.035,0.964,1.238],[0.8339,1.0261,0.964,1.238],[0.8356,1.0171,0.964,1.238],[0.8373,1.0081,0.964,1.238],[0.8391,0.9994,0.964,1.238],[0.8408,0.993,0.964,1.238],[0.8425,0.9867,0.964,1.238],[0.8443,0.9803,0.964,1.238],[0.846,0.974,0.964,1.238]]}};
function kTab(T,x,p){const X=T.x,P=T.p,cl=(v,a)=>Math.max(a[0],Math.min(a[a.length-1],v));x=cl(x,X);p=cl(p,P);
 let i=0;while(i<X.length-2&&x>X[i+1])i++;let j=0;while(j<P.length-2&&p>P[j+1])j++;
 const tx=X[i+1]>X[i]?(x-X[i])/(X[i+1]-X[i]):0,K=(ii,jj)=>T.k[ii][Math.min(jj,P.length-1)];
 if(P.length===1)return K(i,0)+(K(i+1,0)-K(i,0))*tx;
 const tp=P[j+1]>P[j]?(p-P[j])/(P[j+1]-P[j]):0;return (1-tx)*(1-tp)*K(i,j)+tx*(1-tp)*K(i+1,j)+(1-tx)*tp*K(i,j+1)+tx*tp*K(i+1,j+1)}
function kCurva(t,rd,verticale){const a=num(t.a),b=num(t.b);if(!(a>0))return NaN;if(!(b>0))return kTab(WOODS.F69,rd,1);const lp=verticale?b:a,lo=verticale?a:b;return kTab(WOODS.F610,rd,lo/lp)}
const SERR={'Lindab RSK10 / OV SLT.50Z':0.58,'Lindab RSK20 / OV SA':0.23,'OV IRIDE ø80':0.49,'OV IRIDE ø100':0.23,'OV IRIDE ø125':0.40,'OV IRIDE ø150':0.14,'OV IRIDE ø160':0.34,'OV IRIDE ø200':0.14,'OV IRIDE ø250':0.08,'OV IRIDE ø315':0.09}; // ζ tutta aperta, schede Officine Volta / Lindab (calcolatore Greenhaus)
const IRIDE=[80,100,125,150,160,200,250,315],ALFA_OK=[9,19]; // α consigliato alette contrapposte: Δp aperta 5-10% del ramo
function serrDim(t){const c=t.comp||{},sa=num(c.sa);if(!(sa>0))return {a:t.a,b:t.b,ridotta:false};const circ=!(num(t.b)>0);return {a:sa,b:circ?'':(num(c.sb)>0?c.sb:t.b),ridotta:true}}
function serrModello(t){const m=t.comp&&t.comp.mod;if(m&&SERR[m]!=null)return m;const d=serrDim(t),a=num(d.a),b=num(d.b);if(a>0&&!(b>0)){const k='OV IRIDE ø'+a;return SERR[k]!=null?k:''}return 'Lindab RSK10 / OV SLT.50Z'}
function serrSugg(t,o,s,rho){if(!ok(s.sys)||!(s.sys>0)||!o.sz)return null;const q=o.q/3600,a=num(t.a),b=num(t.b),z=SERR[s.mod];
 if(!(b>0)){let best=null;IRIDE.filter(d=>d<=a).forEach(d=>{const zz=SERR['OV IRIDE ø'+d],A=Math.PI*Math.pow(d/1000,2)/4,dp=zz*rho*Math.pow(q/A,2)/2,al=s.sys/dp;if(al<=ALFA_OK[1]&&(!best||d>best.d))best={d,dp,al}});return best?{txt:'Ø'+best.d,dp:best.dp,alfa:best.al,dati:{sa:String(best.d)}}:null}
 if(!(z>0))return null;let best=null;for(let x=Math.floor(a/50)*50;x>=100;x-=50){const A=x*b/1e6,dp=z*rho*Math.pow(q/A,2)/2,al=s.sys/dp;if(al<=ALFA_OK[1]){best={x,dp,al};break}}
 return best?{txt:best.x+'×'+b,dp:best.dp,alfa:best.al,dati:{sa:String(best.x),sb:String(b)}}:null}
function kTee(v1v3,A1A3,ripresa){return kTab(ripresa?WOODS.F611:WOODS.F613,v1v3,A1A3)}

/* ===== Perdite di carico (Darcy-Weisbach + Colebrook, diametro equivalente di Huebscher) ===== */
const PDC_DEF={eps:'0.15',rd:'0.5',dpt:'25',marg:'10',T:'20',vmax:'7'};
function pdcPar(R){const p=Object.assign({},PDC_DEF,R.pdc||{}),g=k=>num(p[k]);return {eps:g('eps')/1000,rd:g('rd'),dpt:g('dpt'),marg:g('marg')/100,T:g('T'),vmax:g('vmax')}}
function sezione(t){const a=num(t.a),b=num(t.b);if(!(a>0))return null;if(b>0){const A=a*b/1e6,De=1.30*Math.pow(a*b,0.625)/Math.pow(a+b,0.25)/1000;return {A,De,txt:a+'×'+b}}const D=a/1000;return {A:Math.PI*D*D/4,De:D,txt:'Ø'+a}}
function colebrook(Re,eD){if(!(Re>0))return NaN;if(Re<2300)return 64/Re;let f=0.02;for(let i=0;i<30;i++){f=Math.pow(-2*Math.log10(eD/3.7+2.51/(Re*Math.sqrt(f))),-2)}return f}
function lunghezza(t){if(ok(num(t.L)))return {L:num(t.L),fonte:'inserita'};if(!t.geo)return {L:NaN,fonte:''};
 if(t.geo.mont){const dz=Math.abs(num(t.z2)-num(t.z1));return ok(dz)?{L:dz,fonte:'dislivello'}:{L:NaN,fonte:''}}
 const T=S.tav.find(x=>x.id===t.geo.tav);if(!T||!(num(T.scala)>0))return {L:NaN,fonte:'manca la scala'};
 return {L:Math.hypot((t.geo.x2-t.geo.x1)*T.w,(t.geo.y2-t.geo.y1)*T.h)*num(T.scala),fonte:'dal disegno'}}
function angolo(a,b){if(!a||!b||!a.geo||!b.geo||a.geo.mont||b.geo.mont)return 0;const Ta=S.tav.find(x=>x.id===a.geo.tav),W=Ta?Ta.w:1,H=Ta?Ta.h:1;const ax=(a.geo.x2-a.geo.x1)*W,ay=(a.geo.y2-a.geo.y1)*H,bx=(b.geo.x2-b.geo.x1)*W,by=(b.geo.y2-b.geo.y1)*H,la=Math.hypot(ax,ay),lb=Math.hypot(bx,by);if(!la||!lb)return 0;return Math.acos(Math.max(-1,Math.min(1,(ax*bx+ay*by)/(la*lb))))*180/Math.PI}
function pdc(R){const P=pdcPar(R),rho=101325/(287.05*(P.T+273.15)),mu=1.458e-6*Math.pow(P.T+273.15,1.5)/(P.T+273.15+110.4),nu=mu/rho,Q=qTratti(R),by=new Map(R.tratti.map(t=>[t.nome,t])),figli=new Set(R.tratti.map(t=>t.padre)),out=new Map();
 R.tratti.forEach(t=>{const q=(Q.get(t.nome)||0)/3600,sz=sezione(t),zero=t.geo&&!t.geo.mont&&t.geo.x1===t.geo.x2&&t.geo.y1===t.geo.y2,Lr=zero?{L:0,fonte:''}:lunghezza(t),leaf=!figli.has(t.nome),pT=t.padre?by.get(t.padre):null,w=[];
  let v=NaN,R1=NaN,dpd=NaN,z=0,dpc=0;
  if(zero){}else if(sz&&q>0){v=q/sz.A;const vE=q/(Math.PI*sz.De*sz.De/4),Re=vE*sz.De/nu,fr=colebrook(Re,P.eps/sz.De);R1=fr/sz.De*rho*vE*vE/2;dpd=ok(Lr.L)?R1*Lr.L:NaN;
   const ripresa=R.tipo==='Ripresa',nf=pT?R.tratti.filter(c=>c.padre===pT.nome).length:0,szP=pT?sezione(pT):null,qP=pT?(Q.get(pT.nome)||0)/3600:0;let ncurve=0,ztee=0,tipoTee='';
   if(t.geo&&t.geo.mont){ncurve=2;z+=2*kCurva(t,P.rd,true)}
   else if(pT&&t.inn==='Diritto'){const an=angolo(pT,t);if(an>60){ncurve=Math.round(an/90);z+=ncurve*kCurva(t,P.rd,false)}}
   if(pT){if(t.inn==='Diritto'){if(nf>1){const rid=szP&&Math.abs(szP.A-sz.A)>1e-4;ztee=rid?0.2:0.1;tipoTee=rid?'tee ridotto, passaggio':'tee, passaggio'}}
    else if(szP&&qP>0){const v3=qP/szP.A;ztee=kTee(v/v3,sz.A/szP.A,ripresa);tipoTee='tee 90° '+(ripresa?'convergente':'divergente')}}
   z+=ztee+(num(t.zeta)||0);dpc=z*rho*v*v/2;if(v>P.vmax)w.push('velocità oltre '+f(P.vmax,1)+' m/s');out.set(t.nome+'#c',{ncurve,ztee,tipoTee})}
  else{if(!sz)w.push('sezione mancante');if(!(q>0))w.push('portata nulla')}
  if(!zero&&!ok(Lr.L))w.push('lunghezza mancante');
  let dpSerr=0,serr=null;if(t.comp&&t.comp.tipo==='ser'&&ok(v)){const m=serrModello(t),d=serrDim(t),szs=sezione(d)||sz,vs=q/szs.A;serr={mod:m,txt:szs.txt,ridotta:d.ridotta,vs,dp:NaN};if(m){dpSerr=SERR[m]*rho*vs*vs/2;serr.dp=dpSerr}else w.push('serranda: modello senza ζ (Ø fuori dalle IRIDE)')}
  const dpComp=(t.comp&&t.comp.tipo!=='ser'&&ok(num(t.comp.dp))?num(t.comp.dp):0)+dpSerr,dpT=leaf&&num(t.q)>0?(ok(num(t.dpt))?num(t.dpt):P.dpt):0;
  const tot=(ok(dpd)?dpd:0)+dpc+dpComp+dpT;
  const ex=out.get(t.nome+'#c')||{};out.delete(t.nome+'#c');out.set(t.nome,{t,q:q*3600,sz,L:Lr.L,Lf:Lr.fonte,v,R1,dpd,z,dpc,dpComp,dpT,tot,w,leaf,ncurve:ex.ncurve||0,tipoTee:ex.tipoTee||'',serr})});
 // cumulata dall'UTA a valle
 const cum=new Map(),go=(t,seen=new Set())=>{if(cum.has(t.nome))return cum.get(t.nome);if(seen.has(t.nome))return 0;seen.add(t.nome);const p=t.padre?by.get(t.padre):null,c=(p?go(p,seen):0)+out.get(t.nome).tot;cum.set(t.nome,c);return c};
 R.tratti.forEach(t=>go(t));
 let crit=null;R.tratti.forEach(t=>{const o=out.get(t.nome);o.cum=cum.get(t.nome);if(o.leaf&&num(t.q)>0&&(!crit||o.cum>crit.cum))crit={t,cum:o.cum}});
 const maxL=new Map();R.tratti.forEach(t=>{const o=out.get(t.nome);if(!o.leaf||!(num(t.q)>0))return;let u=t;while(u){if(!(maxL.get(u.nome)>=o.cum))maxL.set(u.nome,o.cum);u=u.padre?by.get(u.padre):null}});
 const path0=new Set();if(crit){let t=crit.t;while(t){path0.add(t.nome);t=t.padre?by.get(t.padre):null}}
 R.tratti.forEach(t=>{const o=out.get(t.nome),s=o.serr;if(!s)return;const pc=t.padre&&cum.has(t.padre)?cum.get(t.padre):0;s.sys=(maxL.get(t.nome)||NaN)-pc-(ok(s.dp)?s.dp:0);s.alfa=ok(s.dp)&&s.dp>0?s.sys/s.dp:NaN;s.crit=path0.has(t.nome);s.sugg=serrSugg(t,o,s,rho)});
 const path=new Set();if(crit){let t=crit.t;while(t){path.add(t.nome);t=t.padre?by.get(t.padre):null}}
 const incompleti=[...out.values()].filter(o=>o.w.some(x=>x==='sezione mancante'||x==='lunghezza mancante')&&!(o.t.geo&&!o.t.geo.mont&&o.t.geo.x1===o.t.geo.x2&&o.t.geo.y1===o.t.geo.y2)).length;
 return {P,rho,out,crit,path,incompleti,prev:crit?crit.cum*(1+P.marg):NaN}}
// ---- Progetto della rete: portate per locale, canali a perdita costante, terminali dall'archivio del calcolatore Greenhaus ----
const CAT_PROG={ // codice, tipo app, portate e Δp dai dati nominali (archivio della skill greenhaus-perdite-canali)
 diff:[['TSN-F-125-600-SW',[109,139,167],[3,5,8]],['TSN-F-160-600-SW',[200,275,363],[7,14.4,26.7]],['TSN-F-200-600-SW',[240,370,510],[7,16.5,30.6]],['TSN-F-250-600-SW',[334,420,500],[6,10,14]],['TSN-F-315-600-SW',[447,626,753],[5,10,14]],['TSN-F-400-600-SW',[632,794,945],[5,8,11]]],
 val:[['EFF-080-SW',[21,30,37],[11,22,35]],['EFF-100-SW',[47,69,86],[11,23,35]],['EFF-125-SW',[73,106,128],[15,30,44]],['EFF-160-SW',[106,156,186],[12,27,38]],['EFF-200-SW',[134,191,226],[14,28,39]]],
 gri:[['NOVA-A-1-1-300x100-H-AN',[330,431,534],[7,12,18]]],
 boc:[['NOVA-A-2-2-300x100-H-AN',[304,401,502],[7,12,19]]]};

// Griglie Officine Volta (schede AL.FOE, AL.FOE.SR, AL.MQE.SR, AL.RGO.E.40). Aeff in dm². Δp e potenza sonora dal diagramma
// «bocchetta completa di serranda di regolazione» (uguale nelle schede AL.FOE e AL.RGO.E.40), serranda aperta α = 0°, letto a vista:
// Δp ≈ 4,4·v_eff² Pa; Lw 20/25/30/35/40 dB(A) a v_eff 1,0/1,55/2,4/3,6/5,5 m/s per Aeff 10 dm², correzione −8/−4/0/+3/+6/+9 per Aeff 1/5/10/20/40/80 dm².
const GRIGLIE={
 'AL.FOE':{des:'Griglia di ripresa Officine Volta AL.FOE, alette fisse a 45°, con serranda SVE',vr:[1.5,4],dp:4.4,rip:1,mis:[[200, 100, 0.86], [250, 100, 1.1], [300, 100, 1.34], [350, 100, 1.58], [400, 100, 1.82], [500, 100, 2.3], [600, 100, 2.78], [700, 100, 3.26], [800, 100, 3.74], [900, 100, 4.22], [1000, 100, 4.7], [200, 150, 1.4], [250, 150, 1.79], [300, 150, 2.18], [350, 150, 2.57], [400, 150, 2.96], [500, 150, 3.74], [600, 150, 4.52], [700, 150, 5.3], [800, 150, 6.08], [900, 150, 6.86], [1000, 150, 7.64], [200, 200, 1.94], [250, 200, 2.48], [300, 200, 3.02], [350, 200, 3.56], [400, 200, 4.1], [500, 200, 5.18], [600, 200, 6.26], [700, 200, 7.34], [800, 200, 8.42], [900, 200, 9.5], [1000, 200, 10.58], [200, 250, 2.48], [250, 250, 3.17], [300, 250, 3.86], [350, 250, 4.55], [400, 250, 5.24], [500, 250, 6.62], [600, 250, 8.0], [700, 250, 9.38], [800, 250, 10.76], [900, 250, 12.14], [1000, 250, 13.52], [200, 300, 3.02], [250, 300, 3.86], [300, 300, 4.7], [350, 300, 5.54], [400, 300, 6.38], [500, 300, 8.06], [600, 300, 9.74], [700, 300, 11.42], [800, 300, 13.1], [900, 300, 14.78], [1000, 300, 16.46], [200, 400, 4.1], [250, 400, 5.24], [300, 400, 6.38], [350, 400, 7.52], [400, 400, 8.66], [500, 400, 10.94], [600, 400, 13.22], [700, 400, 15.5], [800, 400, 17.78], [900, 400, 20.06], [1000, 400, 22.34], [200, 500, 5.18], [250, 500, 6.62], [300, 500, 8.06], [350, 500, 9.5], [400, 500, 10.94], [500, 500, 13.82], [600, 500, 16.7], [700, 500, 19.58], [800, 500, 22.46], [900, 500, 25.34], [1000, 500, 28.22], [200, 600, 6.26], [250, 600, 8.0], [300, 600, 9.74], [350, 600, 11.48], [400, 600, 13.22], [500, 600, 16.7], [600, 600, 20.18], [700, 600, 23.66], [800, 600, 27.14], [900, 600, 30.62], [1000, 600, 34.1], [595, 595, 17.82]],fonte:'Aeff dalla tabella della scheda'},
 'AL.FOE.SR':{des:'Griglia di ripresa portafiltro Officine Volta AL.FOE.SR, alette fisse a 45°, sgancio rapido',vr:[1.5,4],dp:null,rip:1,mis:[[200, 200, 1.22], [200, 600, 4.47], [300, 200, 2.1], [300, 300, 3.51], [400, 200, 2.97], [400, 600, 11.02], [600, 300, 7.91], [800, 600, 24.07], [900, 300, 12.31], [1000, 600, 30.56], [595, 595, 14.74]],fonte:'Aeff stimata dal diagramma di scelta rapida (fine barra = 4 m/s); Δp non in scheda'},
 'AL.MQE.SR':{des:'Griglia di ripresa portafiltro ad alveare Officine Volta AL.MQE.SR, sgancio rapido',vr:[1.5,5],dp:null,rip:1,mis:[[200, 200, 1.47], [250, 250, 2.76], [300, 250, 3.64], [350, 300, 5.61], [400, 300, 6.59], [500, 400, 12.39], [600, 400, 15.24], [700, 400, 18.09], [800, 500, 27.33], [900, 600, 38.25], [1000, 600, 42.87]],fonte:'Aeff stimata dal diagramma di scelta rapida (fine barra = 5 m/s); Δp non in scheda'},
 'AL.RGO.E.40':{des:'Griglia di espulsione/presa aria esterna Officine Volta AL.RGO.E.40, alette antigoccia',vr:[1.5,4.5],dp:4.4,rip:1,est:1,mis:[[200, 200, 2.64], [300, 200, 3.96], [400, 200, 5.28], [500, 200, 6.6], [600, 200, 7.92], [700, 200, 9.24], [800, 200, 10.56], [900, 200, 11.88], [1000, 200, 13.2], [1100, 200, 14.52], [1200, 200, 15.84], [1300, 200, 17.16], [1400, 200, 18.48], [1500, 200, 19.8], [1600, 200, 21.12], [200, 300, 3.96], [300, 300, 5.94], [400, 300, 7.92], [500, 300, 9.9], [600, 300, 11.88], [700, 300, 13.86], [800, 300, 15.84], [900, 300, 17.82], [1000, 300, 19.8], [1100, 300, 21.78], [1200, 300, 23.76], [1300, 300, 25.74], [1400, 300, 27.72], [1500, 300, 29.7], [1600, 300, 31.68], [200, 400, 5.28], [300, 400, 7.92], [400, 400, 10.56], [500, 400, 13.2], [600, 400, 15.84], [700, 400, 18.48], [800, 400, 21.12], [900, 400, 23.76], [1000, 400, 26.4], [1100, 400, 29.04], [1200, 400, 31.68], [1300, 400, 34.32], [1400, 400, 36.96], [1500, 400, 39.6], [1600, 400, 42.24], [200, 500, 6.6], [300, 500, 9.9], [400, 500, 13.2], [500, 500, 16.5], [600, 500, 19.8], [700, 500, 23.1], [800, 500, 26.4], [900, 500, 29.7], [1000, 500, 33.0], [1100, 500, 36.3], [1200, 500, 39.6], [1300, 500, 42.9], [1400, 500, 46.2], [1500, 500, 49.5], [1600, 500, 52.8], [200, 600, 7.92], [300, 600, 11.88], [400, 600, 15.84], [500, 600, 19.8], [600, 600, 23.76], [700, 600, 27.72], [800, 600, 31.68], [900, 600, 35.64], [1000, 600, 39.6], [1100, 600, 43.56], [1200, 600, 47.52], [1300, 600, 51.48], [1400, 600, 55.44], [1500, 600, 59.4], [1600, 600, 63.36], [200, 700, 9.24], [300, 700, 13.86], [400, 700, 18.48], [500, 700, 23.1], [600, 700, 27.72], [700, 700, 32.34], [800, 700, 36.96], [900, 700, 41.58], [1000, 700, 46.2], [1100, 700, 50.82], [1200, 700, 55.44], [1300, 700, 60.06], [1400, 700, 64.68], [1500, 700, 69.3], [1600, 700, 73.92], [200, 800, 10.56], [300, 800, 15.84], [400, 800, 21.12], [500, 800, 26.4], [600, 800, 31.68], [700, 800, 36.96], [800, 800, 42.24], [900, 800, 47.52], [1000, 800, 52.8], [1100, 800, 58.08], [1200, 800, 63.36], [1300, 800, 68.64], [1400, 800, 73.92], [1500, 800, 79.2], [1600, 800, 84.48], [200, 900, 11.88], [300, 900, 17.82], [400, 900, 23.76], [500, 900, 29.7], [600, 900, 35.64], [700, 900, 41.58], [800, 900, 47.52], [900, 900, 53.46], [1000, 900, 59.4], [1100, 900, 65.34], [1200, 900, 71.28], [1300, 900, 77.22], [1400, 900, 83.16], [1500, 900, 89.1], [1600, 900, 95.04], [200, 1000, 13.2], [300, 1000, 19.8], [400, 1000, 26.4], [500, 1000, 33.0], [600, 1000, 39.6], [700, 1000, 46.2], [800, 1000, 52.8], [900, 1000, 59.4], [1000, 1000, 66.0], [1100, 1000, 72.6], [1200, 1000, 79.2], [1300, 1000, 85.8], [1400, 1000, 92.4], [1500, 1000, 99.0], [1600, 1000, 105.6]],fonte:'Aeff dalla tabella della scheda (0,66·B·H)'}};
const LW_V=[[1.0,20],[1.55,25],[2.4,30],[3.6,35],[5.5,40]],LW_A=[[1,-8],[5,-4],[10,0],[20,3],[40,6],[80,9]];
function interpLog(T,x){if(x<=T[0][0])return T[0][1]+(T[1][1]-T[0][1])*Math.log(x/T[0][0])/Math.log(T[1][0]/T[0][0]);for(let i=1;i<T.length;i++)if(x<=T[i][0]||i===T.length-1){const a=T[i-1],b=T[i];return a[1]+(b[1]-a[1])*Math.log(x/a[0])/Math.log(b[0]/a[0])}}
function sceltaGriglia(fam,q,vgr){const G=GRIGLIE[fam];if(!G)return null;const vt=Math.min(vgr||2.5,G.vr[1]);
 const c=G.mis.filter(m=>m[0]>=m[1]&&m[0]<=4*m[1]).map(m=>({b:m[0],h:m[1],A:m[2]/100,v:q/3600/(m[2]/100)})).filter(m=>m.v<=vt).sort((x,y)=>x.A-y.A||Math.abs(x.b/x.h-2)-Math.abs(y.b/y.h-2));
 if(!c.length){const mx=G.mis.reduce((a,m)=>m[2]>a[2]?m:a);return {mod:'',des:G.des,w:'portata oltre la '+fam+' più grande ('+mx[0]+'×'+mx[1]+') a '+vt+' m/s: più griglie'}}
 const m=c[0],lw=interpLog(LW_V,m.v)+interpLog(LW_A,m.A*100),w=[];if(m.v<G.vr[0])w.push('v effettiva '+m.v.toFixed(1).replace('.',',')+' m/s sotto il campo consigliato');if(!G.dp)w.push('Δp non in scheda: resta quello della rete');if(G.est)w.push('griglia per aria esterna');
 return {mod:fam+' '+m.b+'×'+m.h,des:G.des+' '+m.b+'×'+m.h,dp:G.dp?G.dp*m.v*m.v:NaN,veff:m.v,lw:G.dp?lw:NaN,w:w.join('; ')}}
const PROG_DEF={q0:'',R:'0.8',vmax:'6',hmax:'300',amin:'100',T:'20',gri:'',vgr:'2.5'};
const DES_CAT={'TSN-F':'Diffusore elicoidale Systemair TSN-F ø','EFF':'Valvola di ripresa Systemair EFF ø','NOVA-A-1-1':'Griglia di mandata Systemair NOVA-A, alette singole, 300×100','NOVA-A-2-2':'Bocchetta di mandata Systemair NOVA-A, doppio ordine di alette, 300×100'};
function desCat(c){if(/^TSN-F-(\d+)/.test(c))return DES_CAT['TSN-F']+(+RegExp.$1);if(/^EFF-0*(\d+)/.test(c))return DES_CAT.EFF+(+RegExp.$1);if(c.startsWith('NOVA-A-1-1'))return DES_CAT['NOVA-A-1-1'];if(c.startsWith('NOVA-A-2-2'))return DES_CAT['NOVA-A-2-2'];if(c.startsWith('BF.DRY'))return 'Diffusore lineare Officine Volta BF.DRY.70 con plenum, moduli da 1 m';return ''}
function dpCat(qs,dps,q){const X=qs.map(Math.log),Y=dps.map(Math.log),n=X.length,mx=X.reduce((a,b)=>a+b)/n,my=Y.reduce((a,b)=>a+b)/n;let sxy=0,sxx=0;for(let i=0;i<n;i++){sxy+=(X[i]-mx)*(Y[i]-my);sxx+=(X[i]-mx)**2}const e=sxx?sxy/sxx:2;return Math.exp(my+e*(Math.log(q)-mx))} // potenza Δp = a·q^n per minimi quadrati sui punti nominali
function sceltaTerm(tt,q,o){o=o||{};if(!(q>0))return {w:'portata nulla'};const r=sceltaTerm0(tt,q,o);if(r&&r.mod&&!r.des)r.des=desCat(r.mod);return r}
function sceltaTerm0(tt,q,o){if(tt==='gri'&&o.gri&&GRIGLIE[o.gri])return sceltaGriglia(o.gri,q,o.vgr);
 if(tt==='lin'){const k=2.75e-5;let n=1;while(k*Math.pow(q/n,2)>20&&n<20)n++;return {mod:'BF.DRY.70 L1000 + plenum',n,dp:k*Math.pow(q/n,2),w:'lineare: '+n+' modul'+(n>1?'i':'o')+' da 1 m (Δp = 2,75e-5·q² per modulo, da verificare sul fascicolo Officine Volta)'}}
 const L=CAT_PROG[tt];if(!L)return {w:'tipo senza dati in archivio: scegli il modello a mano'};
 for(const [c,qs,dps] of L)if(q<=qs[2])return {mod:c,dp:dpCat(qs,dps,q),w:q<qs[0]?'sotto il campo dei dati nominali':''};
 const u=L[L.length-1];return {mod:'',dp:NaN,w:'portata oltre il modello più grande in archivio ('+u[0]+', '+u[1][2]+' m³/h): più terminali o modello dal catalogo'}}
function progetta(R){const P=Object.assign({},PROG_DEF,R.prog||{}),g=k=>num(P[k]),Rt=g('R'),vmax=g('vmax'),hmax=g('hmax'),amin=g('amin')||100,T=ok(g('T'))?g('T'):20,eps=0.15/1000;
 const rho=101325/(287.05*(T+273.15)),nu=1.458e-6*Math.pow(T+273.15,1.5)/(T+273.15+110.4)/rho,av=[];
 const ch=new Map();R.tratti.forEach(t=>{if(t.padre){if(!ch.has(t.padre))ch.set(t.padre,[]);ch.get(t.padre).push(t)}});
 const term=R.tratti.filter(t=>!(ch.get(t.nome)||[]).length&&!isMont(t));
 const locK=n=>String(n).replace(/\./g,'_'),locq=P.loc||{},gruppi=new Map();term.forEach(t=>{const l=t.loc||'';if(!gruppi.has(l))gruppi.set(l,[]);gruppi.get(l).push(t)});
 const q0=g('q0');let assegnata=0,nLib=0;const righeLoc=[];
 const qLoc=l=>{const v=num(locq[locK(l)]);if(ok(v)&&v>0)return v;return typeof locFlow==='function'?locFlow(l,R.tipo==='Ripresa'):NaN};gruppi.forEach((ts,l)=>{const ql=l?qLoc(l):NaN;if(ok(ql)&&ql>0)assegnata+=ql;else nLib+=ts.length});
 const qLib=nLib?((ok(q0)?q0:0)-assegnata)/nLib:0;if(nLib&&!(qLib>0))av.push('Terminali senza portata: dai la portata di partenza (maggiore della somma dei locali) o la portata dei locali.');
 if(!nLib&&ok(q0)&&Math.abs(assegnata-q0)>0.5)av.push('La somma dei locali ('+Math.round(assegnata)+' m³/h) non torna con la portata di partenza ('+Math.round(q0)+' m³/h).');
 const qT=new Map();gruppi.forEach((ts,l)=>{const ql=l?qLoc(l):NaN,qt=ok(ql)&&ql>0?ql/ts.length:qLib;ts.forEach(t=>qT.set(t.nome,qt>0?qt:0));righeLoc.push({loc:l,k:locK(l),n:ts.length,q:ok(ql)&&ql>0?ql:NaN,qt})});
 const Q=new Map(),go=(t,seen)=>{if(Q.has(t.nome))return Q.get(t.nome);if(seen.has(t.nome))return 0;seen.add(t.nome);const v=(qT.get(t.nome)||0)+(ch.get(t.nome)||[]).reduce((s,c)=>s+go(c,seen),0);Q.set(t.nome,v);return v};R.tratti.forEach(t=>go(t,new Set()));
 const Rpm=(a,b,q)=>{const A=a*b/1e6,De=1.30*Math.pow(a*b,0.625)/Math.pow(a+b,0.25)/1000,v=q/3600/A,Re=v*De/nu;return {v,R1:colebrook(Re,eps/De)/De*rho*v*v/2}};
 const sz=new Map(),by=new Map(R.tratti.map(t=>[t.nome,t]));
 const dim=(t,hP)=>{const q=Q.get(t.nome)||0;if(!(q>0))return null;const cand=[];
  for(let h=Math.min(100,hmax);h<=hmax;h+=50)for(let a=Math.max(amin,100);a<=3000;a+=50){if(a<h||a>4*h)continue;const r=Rpm(a,h,q);if(r.R1<=Rt&&r.v<=vmax){cand.push({a,b:h,A:a*h,...r});break}}
  if(!cand.length)return {q,w:'nessuna sezione con altezza ≤ '+hmax+' mm entro '+Rt+' Pa/m e '+vmax+' m/s (anche con rapporto 4:1)'};
  const Amin=Math.min(...cand.map(c=>c.A)),buoni=cand.filter(c=>c.A<=1.15*Amin);const c=buoni.find(c=>c.b===hP)||buoni.sort((x,y)=>y.b-x.b)[0];return {q,...c}};
 const visita=(t,hP)=>{let r=null;if(!lung0(t)){r=dim(t,hP);sz.set(t.nome,r)}const h=r&&r.b?r.b:hP;(ch.get(t.nome)||[]).forEach(c=>visita(c,h))};
 R.tratti.filter(t=>!t.padre||!by.has(t.padre)).forEach(t=>visita(t,null));
 const scelte=new Map();term.forEach(t=>scelte.set(t.nome,{tt:t.tt||(R.tipo==='Ripresa'?'gri':'diff'),q:qT.get(t.nome)||0,...sceltaTerm(t.tt||(R.tipo==='Ripresa'?'gri':'diff'),qT.get(t.nome)||0,{gri:P.gri||(R.tipo==='Ripresa'?'AL.FOE':''),vgr:g('vgr')})}));
 return {P,Q,sz,scelte,righeLoc,av,qLib,assegnata,qtot:[...qT.values()].reduce((s,x)=>s+x,0)}}
