/* TAB aria Greenhaus — interfaccia. Tutto resta sul telefono (IndexedDB) finché non si esporta. */
'use strict';
const VERSIONE='1.6.2';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=(x,d=0)=>ok(x)?x.toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
const pc=x=>ok(x)?(x>0?'+':'')+f(x*100,1)+'%':'–';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dataOra=t=>t?new Date(t).toLocaleString('it-IT',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):'mai';

/* ============ stato ============ */
const blank=()=>({id:uid(),v:2,upd:Date.now(),exp:0,commessa:{nome:'Nuova commessa',cliente:'',impianto:'',indirizzo:'',data:today(),tecnico:'',squadra:'',note:'',strumenti:[]},check:{},reti:[],vent:[],trav:[],archivio:[],rapide:{},tav:[],pin:[],foto:[],coll:[]});
function fix(s){const b=blank();s=Object.assign(b,s);s.commessa=Object.assign(blank().commessa,s.commessa);
 ['reti','vent','trav','archivio','tav','pin','foto','coll'].forEach(k=>{if(!Array.isArray(s[k]))s[k]=[]});
 s.reti.forEach(r=>{r.tratti=r.tratti||[];r.tratti.forEach(t=>{if(t.sez&&t.a==null&&t.b==null){const z=String(t.sez).replace(/\s/g,''),m=z.match(/^(\d+(?:[.,]\d+)?)[x×*](\d+(?:[.,]\d+)?)$/i),c=z.match(/^[Øø∅]?(\d+(?:[.,]\d+)?)$/);if(m){t.a=m[1];t.b=m[2]}else if(c){t.a=c[1];t.b=''}}delete t.sez});r.ngiri=r.ngiri||3;r.ref=r.ref||{};r.id=r.id||uid()});s.vent.forEach(v=>{v.id=v.id||uid();v.V=v.V||[];v.I=v.I||[]});s.trav.forEach(t=>{t.id=t.id||uid()});return s}
let S=blank(), tab='commessa', curRete=0, index=[], curTav=null, tavMode='vedi', zoom=1, guidaApri=null;
const urls=new Map();

/* ============ salvataggio ============ */
function dentro(pt,pts){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if(((a[1]>pt[1])!==(b[1]>pt[1]))&&(pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0]))c=!c}return c}
function area(pts){let a=0;for(let i=0,j=pts.length-1;i<pts.length;j=i++)a+=(pts[j][0]+pts[i][0])*(pts[j][1]-pts[i][1]);return Math.abs(a/2)}
function assegnaLocali(){let n=0;S.reti.forEach(R=>{const padri=new Set(R.tratti.map(t=>t.padre));R.tratti.forEach(t=>{if(t.locAuto&&(padri.has(t.nome)||isMont(t))){t.loc='';t.locAuto=false;n++}if(!t.geo||isMont(t)||padri.has(t.nome))return;if(t.loc&&!t.locAuto)return;const T=S.tav.find(x=>x.id===t.geo.tav);if(!T||!T.poli)return;
 let best=null;for(const pl of T.poli){if(!pl.chiuso||!pl.nome)continue;if(dentro([t.geo.x2,t.geo.y2],pl.pts)){const a=area(pl.pts);if(!best||a<best.a)best={a,nome:pl.nome}}}
 const v=best?best.nome:'';if(v!==(t.loc||'')&&(v||t.locAuto)){t.loc=v;t.locAuto=!!v;n++}})});return n}
let hist=[],fut=[],lastSnap=null;
function storiaReset(){hist=[];fut=[];lastSnap=JSON.stringify(S);undoBtns()}
function undoBtns(){const u=$('btnUndo'),r=$('btnRedo');if(u)u.disabled=!hist.length;if(r)r.disabled=!fut.length}
function annullaRipeti(dir){const da=dir<0?hist:fut,a=dir<0?fut:hist;if(!da.length)return;a.push(JSON.stringify(S));S=fix(JSON.parse(da.pop()));lastSnap=JSON.stringify(S);drawFrom=null;baseCur=null;clearTimeout(save.t);scrivi();undoBtns();render()}
function save(){assegnaLocali();{const js=JSON.stringify(S);if(lastSnap!==null&&js!==lastSnap){hist.push(lastSnap);if(hist.length>80)hist.shift();fut=[]}lastSnap=js;undoBtns()}S.upd=Date.now();clearTimeout(save.t);save.t=setTimeout(scrivi,500);banner()}
async function scrivi(){try{await DB.put(JSON.parse(JSON.stringify(S)));localStorage.setItem('tab-cur',S.id);upIndex()}catch(e){mostra('Errore di salvataggio sul telefono: '+e.message)}}
function upIndex(){const e={id:S.id,nome:S.commessa.nome,upd:S.upd},i=index.findIndex(x=>x.id===S.id);if(i<0)index.unshift(e);else index[i]=e;drawSel()}
function drawSel(){$('selCom').innerHTML=index.slice().sort((a,b)=>b.upd-a.upd).map(x=>`<option value="${esc(x.id)}"${x.id===S.id?' selected':''}>${esc(x.nome||'(senza nome)')}</option>`).join('')}
async function apri(id){const s=await DB.get(id);if(s){S=fix(s);storiaReset();curRete=0;curTav=null;localStorage.setItem('tab-cur',S.id);drawSel();render();banner()}}
function banner(){const b=$('banner'),dati=S.reti.length||S.foto.length||S.trav.length||S.vent.length;
 if(dati&&S.upd>S.exp+60000&&Date.now()-Math.max(S.exp,S.creato||0)>6*3600e3){b.hidden=false;b.innerHTML=`Modifiche non esportate (ultimo export: ${esc(dataOra(S.exp))}). <button class="sm" data-act="vaiExport">Esporta</button>`}else b.hidden=true}

/* ============ binding ============ */
function getP(p){return p.split('.').reduce((o,k)=>o==null?o:o[k],S)}
function setP(p,v){const k=p.split('.');let o=S;for(let j=0;j<k.length-1;j++){const x=k[j];if(o[x]==null)o[x]=/^\d+$/.test(k[j+1])?[]:{};o=o[x]}o[k[k.length-1]]=v}
const inp=(p,o={})=>`<input data-b="${p}" value="${esc(getP(p)??'')}"${o.n?' inputmode="decimal"':''}${o.ph?` placeholder="${esc(o.ph)}"`:''}${o.cls?` class="${o.cls}"`:''}${o.list?` list="${o.list}"`:''} aria-label="${esc(o.al||o.ph||p)}">`;
const sel=(p,opts,o={})=>{const v=getP(p)??'';return `<select data-b="${p}"${o.cls?` class="${o.cls}"`:''} aria-label="${esc(o.al||p)}">${opts.map(([k,t])=>`<option value="${esc(k)}"${String(k)===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select>`};
const fld=(lab,html)=>`<label>${esc(lab)}${html}</label>`;
const help=id=>`<button class="help" data-act="guida" data-g="${id}">Come si fa</button>`;
document.addEventListener('change',e=>{const el=e.target;
 if(el.id==='selRete'){curRete=+el.value;render();return}
 if(el.id==='selTav'){curTav=el.value;drawFrom=null;render();return}
 if(el.id==='montArr'){const z=$('montZ2'),T=S.tav.find(t=>t.id===el.value);if(z&&T&&T.quota!=null)z.value=T.quota;return}
 if(['montZ1','montZ2','montA','montB'].includes(el.id))return;
 if(el.id==='selDrawRete'){drawRete=el.value;drawFrom=null;render();return}
 if(!el.dataset||!el.dataset.b)return;{const m=el.dataset.b.match(/^reti\.(\d+)\.tratti\.(\d+)\.nome$/);if(m){const R=S.reti[+m[1]],v=el.value.trim();if(v&&R.tratti.some((t,j)=>j!==+m[2]&&t.nome===v)){el.value=getP(el.dataset.b);mostra('Esiste già un tratto «'+v+'» in questa rete.');return}rinomina(R,getP(el.dataset.b),v)}}setP(el.dataset.b,el.value);if(/\.tratti\.\d+\.loc$/.test(el.dataset.b)){const k=el.dataset.b.split('.');S.reti[+k[1]].tratti[+k[3]].locAuto=false}if(el.dataset.b==='commessa.nome')upIndex();save();
 if(el.closest('#dlg')){dlgRefresh&&dlgRefresh();return}
 setTimeout(()=>{const a=document.activeElement?.dataset?.b;const y=scrollY;render();scrollTo(0,y);if(a){const n=document.querySelector(`main [data-b="${CSS.escape(a)}"]`);n&&n.focus({preventScroll:true})}},0)});

/* ============ dialoghi ============ */
let dlgRefresh=null;
function dialogo(html,refresh){$('dlgBox').innerHTML=html;$('dlg').classList.add('on');dlgRefresh=refresh||null;hydrate()}
function chiudi(){$('dlg').classList.remove('on');$('dlgBox').innerHTML='';dlgRefresh=null;render()}
function conferma(t,m,fn){dialogo(`<h2>${esc(t)}</h2><p>${esc(m)}</p><div class="row"><button data-act="okConf">Conferma</button><button class="ghost" data-act="chiudi">Annulla</button></div>`);conferma.fn=fn}
function mostra(m){dialogo(`<p>${esc(m)}</p><div class="row"><button data-act="chiudi">Ok</button></div>`)}
$('dlg').addEventListener('click',e=>{if(e.target.id==='dlg')chiudi()});

/* ============ foto ============ */
async function blobURL(id){if(urls.has(id))return urls.get(id);const b=await DB.getBlob(id);if(!b)return '';const u=URL.createObjectURL(b);urls.set(id,u);return u}
function hydrate(){document.querySelectorAll('img[data-blob]:not([src])').forEach(async im=>{const u=await blobURL(im.dataset.blob);if(u)im.src=u})}
async function riduci(file,max,q){let bmp;try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){bmp=await createImageBitmap(file)}
 const k=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
 return {blob:await new Promise(r=>c.toBlob(r,'image/jpeg',q)),w:c.width,h:c.height}}
let fotoLink=null;
function prendiFoto(link,galleria){fotoLink=link;$(galleria?'galIn':'camIn').click()}
async function fotoIn(e){const fl=[...e.target.files];e.target.value='';if(!fl.length||!fotoLink)return;
 for(const file of fl){try{const r=await riduci(file,1800,.82),id=uid();await DB.putBlob(id,r.blob);S.foto.push({id,ts:Date.now(),k:fotoLink.k,r:fotoLink.r||'',pin:fotoLink.pin||null,nota:''})}catch(err){mostra('Foto non salvata: '+err.message)}}
 save();if($('dlg').classList.contains('on')&&dlgRefresh)dlgRefresh();else render()}
$('camIn').addEventListener('change',fotoIn);$('galIn').addEventListener('change',fotoIn);
const fotoDi=(k,r)=>S.foto.filter(x=>x.k===k&&x.r===r);
function fotoBtn(k,r,lab='Foto'){const n=fotoDi(k,r).length;return `<button class="sm ghost" data-act="fotoEl" data-k="${esc(k)}" data-r="${esc(r)}">${lab}${n?` (${n})`:''}</button>`}
const thumbs=L=>L.length?`<div class="thumbs">${L.map(x=>`<button data-act="fotoApri" data-id="${esc(x.id)}" aria-label="Apri foto"><img data-blob="${esc(x.id)}" alt="${esc(x.nota||'foto')}"></button>`).join('')}</div>`:'<p class="note">Nessuna foto.</p>';
function linkNome(x){if(x.pin){const p=S.pin.find(q=>q.id===x.pin);if(p){const t=S.tav.find(q=>q.id===p.tav);return 'Punto '+pinNum(p)+(t?' su '+t.nome:'')+(p.ref?' · '+refNome(p.tipo,p.ref):'')}}
 if(x.k==='libera'||!x.k)return 'Foto libera';return refNome(x.k,x.r)}
function refNome(k,r){if(!r)return k==='nota'?'Nota':'—';
 if(k==='term'){const[rid,n]=r.split('|');const R=S.reti.find(q=>q.id===rid);return 'Terminale '+n+(R?' ('+R.nome+')':'')}
 if(k==='trav'){const t=S.trav.find(q=>q.id===r);return 'Traversa '+(t?t.sig:'?')}
 if(k==='vent'){const v=S.vent.find(q=>q.id===r);return 'Ventilatore '+(v?v.sig:'?')}
 if(k==='coll'){const c=S.coll.find(q=>q.id===r);return 'Scheda '+(c?(COLL[c.tipo]?.nome||'')+(c.sigla?' '+c.sigla:''):'?')}
 if(k==='check')return 'Check list';if(k==='ramo'){const[rid,n]=r.split('|');return 'Ramo '+n}return r}
function dlgFotoElemento(k,r,tit){const draw=()=>dialogo(`<div class="hd"><h2>${esc(tit)}</h2><button class="sm ghost" data-act="chiudi">Chiudi</button></div><div class="row"><button data-act="scatta" data-k="${esc(k)}" data-r="${esc(r)}">Scatta foto</button><button class="ghost" data-act="galleria" data-k="${esc(k)}" data-r="${esc(r)}">Dalla galleria</button></div>${thumbs(fotoDi(k,r))}`,draw);draw()}
function dlgFoto(id){const x=S.foto.find(q=>q.id===id);if(!x)return;const i=S.foto.indexOf(x);
 dialogo(`<div class="hd"><h2>Foto</h2><button class="sm ghost" data-act="chiudi">Chiudi</button></div><img class="fbig" data-blob="${esc(id)}" alt=""><p class="note">${esc(linkNome(x))} · ${esc(dataOra(x.ts))}</p>${fld('Nota',`<textarea data-b="foto.${i}.nota" rows="2">${esc(x.nota)}</textarea>`)}<div class="row"><button class="ghost sm" data-act="fotoDel" data-id="${esc(id)}">Elimina foto</button></div>`)}

/* ============ schede ============ */
const TABS=[['commessa','Commessa'],['check','Check list'],['tav','Tavole e foto'],['rete','Rete'],['vent','Ventilatori'],['trav','Traverse'],['term','Terminali'],['bil','Bilanciamento'],['coll','Collaudo'],['rapide','Calcoli'],['guida','Guida'],['export','Export']];
$('tabs').innerHTML=TABS.map(([k,t])=>`<button role="tab" data-tab="${k}">${t}</button>`).join('');
$('tabs').addEventListener('click',e=>{const k=e.target.dataset.tab;if(k)vai(k)});
function vai(k,g){tab=k;guidaApri=g||null;try{localStorage.setItem('tab-tab',k)}catch(_){}render();scrollTo(0,0);const b=document.querySelector(`#tabs [data-tab="${k}"]`);b&&b.scrollIntoView({inline:'center',block:'nearest'});if(g){const el=$('g-'+g);el&&setTimeout(()=>el.scrollIntoView(),50)}}
function render(){document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===tab));document.querySelectorAll('section.tab').forEach(s=>s.classList.toggle('on',s.id==='t-'+tab));
 if(curRete>=S.reti.length)curRete=0;({commessa:rCom,check:rCheck,rete:rRete,vent:rVent,trav:rTrav,term:rTerm,bil:rBil,coll:rColl,tav:rTav,rapide:rRap,guida:rGuida,export:rExp})[tab]();hydrate()}
const reteSel=()=>S.reti.length?`<label style="max-width:320px">Rete<select id="selRete">${S.reti.map((r,i)=>`<option value="${i}"${i===curRete?' selected':''}>${esc(r.nome)} (${esc(r.tipo)})</option>`).join('')}</select></label>`:'';

function rCom(){const c='commessa.';$('t-commessa').innerHTML=`
<div class="card"><h2>Dati della commessa</h2><div class="grid">
${fld('Commessa',inp(c+'nome'))}${fld('Cliente / committente',inp(c+'cliente'))}${fld('Impianto',inp(c+'impianto'))}${fld('Indirizzo',inp(c+'indirizzo'))}${fld('Data',inp(c+'data'))}${fld('Direttore operazioni TAB',inp(c+'tecnico'))}${fld('Squadra',inp(c+'squadra'))}</div>
<label style="margin-top:10px">Note<textarea data-b="${c}note" rows="3">${esc(S.commessa.note)}</textarea></label></div>
<div class="card"><h2>Strumenti di misura</h2><p class="note">Con marca, matricola e data di taratura: vanno nell'export e nella relazione.</p>
<div class="scroll"><table class="stack"><thead><tr><th>Strumento</th><th>Marca e modello</th><th>Matricola</th><th>Taratura</th><th></th></tr></thead><tbody>
${S.commessa.strumenti.map((s,i)=>`<tr><td>${inp(`${c}strumenti.${i}.tipo`,{ph:'es. micromanometro'})}</td><td>${inp(`${c}strumenti.${i}.mod`)}</td><td>${inp(`${c}strumenti.${i}.mat`)}</td><td>${inp(`${c}strumenti.${i}.tar`,{ph:'gg/mm/aaaa'})}</td><td><button class="sm ghost" data-act="delStr" data-i="${i}">Togli</button></td></tr>`).join('')}
</tbody></table></div><div class="row"><button class="sm" data-act="addStr">Aggiungi strumento</button></div></div>
<div class="card"><h2>Come si lavora</h2><ol class="note" style="padding-left:20px;margin:0"><li>In ufficio: rete (anche da <code>rete.json</code> del calcolatore perdite di carico), tavole, archivio terminali.</li><li>In cantiere, anche senza rete: check list, ventilatore, traverse, terminali, foto sui punti delle tavole.</li><li>La scheda Bilanciamento dice cosa tarare e in che ordine; la Guida spiega come fare ogni misura.</li><li>A fine giornata: Export, un file .zip con dati, foto, tavole e tabelle Excel. Caricalo in chat a Claude per la relazione Word.</li></ol>
<div class="row"><button class="ghost sm" data-act="esempio">Carica una commessa di esempio</button><button class="ghost sm" data-act="delCom">Elimina questa commessa</button></div></div>`}

function rCheck(){let h='';CHECK.forEach(([tit,voci],gi)=>{h+=`<div class="card"><div class="hd"><h2>${esc(tit)}</h2>${gi===0?fotoBtn('check','cantiere','Foto'):''}</div><div class="scroll"><table class="stack"><thead><tr><th>Voce</th><th>Pronto</th><th>Note</th></tr></thead><tbody>`+
 voci.map((v,vi)=>{const k=`check.${gi}_${vi}`;return `<tr><td>${esc(v)}</td><td class="w80" data-l="Pronto">${sel(k+'.s',[['','–'],['SI','Sì'],['NO','No'],['NA','n.a.']],{al:v})}</td><td data-l="Note">${inp(k+'.n',{al:'Note '+v})}</td></tr>`}).join('')+'</tbody></table></div></div>'});
 $('t-check').innerHTML=h}

function rRete(){const R=S.reti[curRete];let h=`<div class="card"><div class="hd"><h2>Reti</h2>${help('tronchi')}</div><div class="row">${reteSel()}<button class="sm" data-act="addRete">Nuova rete</button><button class="sm ghost" data-act="impRete">Importa rete.json</button>${R?`<button class="sm ghost" data-act="delRete">Elimina rete</button>`:''}</div>
<p class="note">Il <code>rete.json</code> è quello del calcolatore Greenhaus delle perdite di carico: tratti, padri, innesti, terminali e portate passano così come sono.</p></div>`;
 if(R){const p=`reti.${curRete}.`,M=modello(R);
 h+=`<div class="card"><h2>${esc(R.nome)}</h2><div class="grid">${fld('Nome',inp(p+'nome'))}${fld('Tipo',sel(p+'tipo',[['Mandata','Mandata'],['Ripresa','Ripresa'],['Espulsione','Espulsione'],['Aria esterna','Aria esterna']]))}${fld('Perdite d\'aria a valle (%)',inp(p+'perd',{n:1,ph:'0'}))}${fld('Classe dei locali (Tab. 6.1)',sel(p+'cl',Object.entries(TOLL).map(([k,v])=>[k,v.nome])))}${fld('Ventilatore / UTA',sel(p+'uta',[['','–']].concat(S.vent.map(v=>[v.sig,v.sig]))))}</div>
<p class="note">Le perdite servono al metodo della misura traversa: ogni condotto si tara alla portata di progetto aumentata delle perdite a valle.</p></div>
${cardVerifiche(R,M)}${cardPdc(R,curRete)}<div class="card"><div class="hd"><h2>Tratti</h2>${help('innesti')}</div><p class="note">Un tratto per riga, da un nodo al successivo; la portata si scrive solo sui terminali, quelle dei rami si sommano da sole. <b>Nuovo ramo</b>: il tratto parte da uno stacco laterale del padre (un ramo che si stacca). <b>Prosegue il padre</b>: è lo stesso condotto che continua dopo uno stacco, magari con sezione ridotta. Canali circolari: scrivi solo il diametro nel lato a. Il locale serve alle tolleranze di Tab. 6.1 (conta quanti terminali ci sono nello stesso locale); la classe dei locali si sceglie sopra, una volta per tutta la rete.</p>
<datalist id="dlT">${R.tratti.map(t=>`<option value="${esc(t.nome)}">`).join('')}</datalist><datalist id="dlA">${S.archivio.map(a=>`<option value="${esc(a.cod)}">`).join('')}</datalist>
${det('tratti','Tabella dei tratti ('+R.tratti.length+')',`<div class="scroll"><table class="stack"><thead><tr><th>Tratto</th><th>Padre</th><th>Tipo di tratto</th><th>Descrizione</th><th>Lato a / Ø mm</th><th>Lato b mm</th><th class="n">q term. m³/h</th><th class="n">Portata tratto</th><th>Terminale</th><th>Modello terminale</th><th>Locale</th><th></th></tr></thead><tbody>
${(()=>{const QT=qTratti(R);return R.tratti.map((t,i)=>{const q=`${p}tratti.${i}.`;return `<tr><td data-l="Tratto">${inp(q+'nome',{cls:'w80',al:'Tratto'})}</td><td data-l="Padre">${inp(q+'padre',{cls:'w80',list:'dlT',al:'Padre'})}</td><td data-l="Tipo di tratto">${sel(q+'inn',[['Derivazione','Nuovo ramo'],['Diritto','Prosegue il padre']],{al:'Tipo di tratto'})}</td><td data-l="Descrizione">${inp(q+'des',{al:'Descrizione'})}</td><td data-l="Lato a / Ø mm">${inp(q+'a',{n:1,cls:'w80',ph:'a o Ø',al:'Lato a o diametro'})}</td><td data-l="Lato b mm">${inp(q+'b',{n:1,cls:'w80',ph:'vuoto se Ø',al:'Lato b'})}</td><td data-l="q terminale">${inp(q+'q',{n:1,cls:'w80',al:'Portata terminale'})}</td><td class="n" data-l="Portata tratto">${f(QT.get(t.nome)||0)}${isMont(t)?' <span class="lvl">montante</span>':''}</td><td data-l="Terminale">${sel(q+'tt',[['','–']].concat(Object.entries(TTIPI)),{al:'Tipo terminale'})}</td><td data-l="Modello">${inp(q+'mod',{list:'dlA',al:'Modello'})}</td><td data-l="Locale">${inp(q+'loc',{cls:'w80',al:'Locale'})}</td><td><button class="sm ghost" data-act="delTr" data-i="${i}" aria-label="Togli tratto">Togli</button></td></tr>`}).join('')})()}
</tbody></table></div>`)}<div class="row"><button class="sm" data-act="addTr">Aggiungi tratto</button></div></div>
<div class="card"><h2>Struttura per il bilanciamento</h2>${M.err.length?`<p class="ko">${M.err.map(esc).join('<br>')}</p>`:''}${det('albero','Albero dei rami',`<div class="tree">${albero(M)}</div>`)}</div>`}
 $('t-rete').innerHTML=h}
const aperti=new Set(['tratti']);
const det=(id,tit,html)=>`<details data-det="${id}"${aperti.has(id)?' open':''}><summary>${esc(tit)}</summary>${html}</details>`;
document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.det){if(d.open)aperti.add(d.dataset.det);else aperti.delete(d.dataset.det)}},true);
function verifiche(R,M){const v=[],figli=new Set(R.tratti.map(t=>t.padre)),D=pdc(R);
 R.tratti.forEach(t=>{const o=D.out.get(t.nome),leaf=!figli.has(t.nome);
  if(leaf&&!isMont(t)&&!(num(t.q)>0))v.push([t.nome,'terminale senza portata']);
  if(leaf&&isMont(t))v.push([t.nome,'montante senza rete a valle']);
  if(isMont(t)&&!t.geo.mont.tav)v.push([t.nome,'montante con arrivo da collocare']);
  if(leaf&&num(t.q)>0&&!t.loc)v.push([t.nome,'terminale senza locale (serve alle tolleranze)']);
  if(o&&!o.leaf&&o.w.length)o.w.forEach(w=>v.push([t.nome,w]));if(o&&o.leaf&&!lung0(t)&&o.w.length)o.w.forEach(w=>v.push([t.nome,w]))});
 const nomi=new Map();R.tratti.forEach(t=>nomi.set(t.nome,(nomi.get(t.nome)||0)+1));nomi.forEach((n,k)=>{if(n>1)v.push([k,'nome ripetuto '+n+' volte'])});
 M.err.forEach(e=>v.push(['',e]));return v}
function cardVerifiche(R,M){const v=verifiche(R,M);return `<div class="card"><div class="hd"><h2>Verifiche della rete</h2><span class="pill ${v.length?'wa':'ok'}">${v.length?v.length+' da sistemare':'Nessun problema'}</span></div>${v.length?`<div class="scroll"><table class="stack"><thead><tr><th>Tratto</th><th>Problema</th></tr></thead><tbody>${v.slice(0,80).map(([n,w])=>`<tr><td data-l="Tratto"><b>${esc(n)}</b></td><td data-l="Problema">${esc(w)}</td></tr>`).join('')}</tbody></table></div>${v.length>80?`<p class="note">e altri ${v.length-80}.</p>`:''}`:'<p class="note">Portate, sezioni, lunghezze e montanti sono completi.</p>'}</div>`}
function cardPdc(R,ri){const D=pdc(R),p=`reti.${ri}.pdc.`,P=D.P,crit=D.crit;
 const righe=R.tratti.filter(t=>!lung0(t)||num(t.q)>0).map(t=>{const o=D.out.get(t.nome),i=R.tratti.indexOf(t),q=`reti.${ri}.tratti.${i}.`,c=D.path.has(t.nome);
  return `<tr${c?' class="crit"':''}><td data-l="Tratto"><b>${esc(t.nome)}</b>${c?' <span class="ko">●</span>':''}</td><td class="n" data-l="Portata m³/h">${f(o.q)}</td><td data-l="Sezione">${o.sz?esc(o.sz.txt):'<span class="wa">–</span>'}</td><td data-l="L m">${lung0(t)?'–':inp(q+'L',{n:1,cls:'w60',ph:ok(o.L)&&o.Lf!=='inserita'?f(o.L,1):'m',al:'Lunghezza '+t.nome})}</td><td class="n${ok(o.v)&&o.v>P.vmax?' ko':''}" data-l="v m/s">${f(o.v,1)}</td><td class="n" data-l="R Pa/m">${f(o.R1,2)}</td><td class="n" data-l="Δp distr.">${f(o.dpd,1)}</td><td data-l="Curve · tee">${lung0(t)?'–':`<span class="lvl">${o.ncurve?o.ncurve+' curv'+(o.ncurve>1?'e':'a')+' · ':''}${esc(o.tipoTee)} ζ ${f(o.z-(num(t.zeta)||0),2)}+</span>${inp(q+'zeta',{n:1,cls:'w60',ph:'0',al:'ζ aggiuntivo '+t.nome})}`}</td><td class="n" data-l="Δp conc.">${f(o.dpc,1)}</td><td class="n" data-l="Comp. e term.">${f(o.dpComp+o.dpT,0)}${o.leaf&&num(t.q)>0?` ${inp(q+'dpt',{n:1,cls:'w60',ph:f(P.dpt),al:'Δp terminale '+t.nome})}`:''}</td><td class="n" data-l="Δp tratto"><b>${f(o.tot,1)}</b></td><td class="n" data-l="Da UTA">${f(o.cum,1)}</td></tr>`}).join('');
 return `<div class="card"><div class="hd"><h2>Perdite di carico</h2>${help('perdite').replace('Come si fa','Come calcola')}</div>
<p class="note">Darcy-Weisbach con Colebrook, diametro equivalente di Huebscher per i canali rettangolari. Lunghezze dal disegno (serve la scala della tavola) o scritte a mano; montanti lunghi quanto il dislivello. Curve raccordate (R/D o R/a = 0,5) e tee a 90° con i coefficienti del manuale Woods, gli stessi del calcolatore Greenhaus; il Δp dei terminali è un valore di primo tentativo da sostituire con quello del costruttore.</p><div class="row"><button class="sm ghost" data-act="reteJson">Esporta per il calcolatore (rete.json)</button></div>
<div class="grid">${fld('Rugosità mm',inp(p+'eps',{n:1,ph:PDC_DEF.eps}))}${fld('Temperatura aria °C',inp(p+'T',{n:1,ph:PDC_DEF.T}))}${fld('Curve: R/D e R/a',inp(p+'rd',{n:1,ph:PDC_DEF.rd}))}${fld('Δp terminale Pa',inp(p+'dpt',{n:1,ph:PDC_DEF.dpt}))}${fld('Margine %',inp(p+'marg',{n:1,ph:PDC_DEF.marg}))}${fld('Velocità massima m/s',inp(p+'vmax',{n:1,ph:PDC_DEF.vmax}))}</div>
<div class="kpis" style="margin-top:12px"><div class="kpi"><span>Percorso critico fino a</span><b class="big">${crit?esc(crit.t.nome):'–'}</b>${crit&&crit.t.loc?` <span class="lvl">${esc(crit.t.loc)}</span>`:''}</div><div class="kpi"><span>Δp percorso critico</span><b class="big">${f(crit?crit.cum:NaN)}</b> Pa</div><div class="kpi"><span>Prevalenza con margine ${f(P.marg*100)}%</span><b class="big">${f(D.prev)}</b> Pa</div><div class="kpi"><span>Tratti senza dati</span><b class="big ${D.incompleti?'wa':'ok'}">${D.incompleti}</b></div></div>
<div class="row"><label style="display:flex;gap:8px;align-items:center;font-size:15px;color:var(--ink)"><input type="checkbox" style="width:auto;min-height:0" data-act="critTog"${R.mostraCrit?' checked':''}> Evidenzia il percorso critico sulle tavole</label></div>
${det('pdc','Dettaglio per tratto',`<div class="scroll"><table class="stack"><thead><tr><th>Tratto</th><th class="n">Portata m³/h</th><th>Sezione</th><th>L m</th><th class="n">v m/s</th><th class="n">R Pa/m</th><th class="n">Δp distr. Pa</th><th>Curve · tee · ζ extra</th><th class="n">Δp conc. Pa</th><th class="n">Comp. e term. Pa</th><th class="n">Δp tratto</th><th class="n">Da UTA Pa</th></tr></thead><tbody>${righe}</tbody></table></div>`)}<p class="note">● = tratti del percorso critico. Δp terminale: lascialo vuoto per usare il valore della rete.</p>${cardSerr(R,ri,D)}</div>`}
function cardSerr(R,ri,D){const L=R.tratti.filter(t=>D.out.get(t.nome).serr);if(!L.length)return '';
 const righe=L.map(t=>{const o=D.out.get(t.nome),s=o.serr,i=R.tratti.indexOf(t),q=`reti.${ri}.tratti.${i}.comp.`,g=s.sugg,circ=!(num(t.b)>0);
  let es;if(!ok(s.alfa))es='<span class="wa">dati incompleti</span>';else if(s.crit)es='<span class="lvl">sul percorso critico: resta tutta aperta, non ridurla</span>';else if(s.alfa>ALFA_OK[1])es=`<span class="wa">poca autorità</span>${g?` → <b>${esc(g.txt)}</b> (Δp aperta ${f(g.dp,1)} Pa, α ${f(g.alfa,1)}) <button class="sm ghost" data-act="serrSugg" data-r="${esc(R.id)}" data-n="${esc(t.nome)}" data-sa="${esc(g.dati.sa)}" data-sb="${esc(g.dati.sb||'')}">Usa</button>`:' (anche la misura minima non basta)'}`;else if(s.alfa<5)es='<span class="wa">Δp aperta alta: oltre il 17% del ramo</span>';else es='<span class="ok">OK</span>';
  return `<tr><td data-l="Tratto"><b>${esc(t.nome)}</b></td><td data-l="Modello">${esc(s.mod||'–')}</td><td data-l="Serranda">${inp(q+'sa',{n:1,cls:'w60',ph:String(t.a||''),al:(circ?'Ø':'lato a')+' serranda '+t.nome})}${circ?'':' × '+inp(q+'sb',{n:1,cls:'w60',ph:String(t.b||''),al:'lato b serranda '+t.nome})}</td><td class="n" data-l="v serranda m/s">${f(s.vs,1)}</td><td class="n" data-l="Δp aperta Pa">${f(s.dp,1)}</td><td class="n" data-l="Δp ramo a valle Pa">${f(s.sys,0)}</td><td class="n" data-l="α">${f(s.alfa,1)}</td><td data-l="Esito">${es}</td></tr>`}).join('');
 return det('serr','Serrande di taratura: autorità',`<p class="note">Per tarare bene una serranda ad alette contrapposte, a tutta aperta deve dare il 5–10% del Δp del suo ramo, cioè α = Δp del ramo a valle / Δp serranda aperta tra ${ALFA_OK[0]} e ${ALFA_OK[1]}. Con la serranda grande quanto il canale di solito α è molto più alto e la taratura avviene quasi tutta negli ultimi gradi di chiusura: in quel caso si sceglie una serranda più piccola del canale (si propone la misura più grande con α ≤ ${ALFA_OK[1]}, a passi di 50 mm mantenendo il lato b; verifica la misura sul listino). Le riduzioni e gli allargamenti ai lati della serranda non sono conteggiati: aggiungili come ζ extra. ζ a serranda aperta dalle schede Officine Volta (SLT.50Z 0,58; IRIDE per diametro).</p><div class="scroll"><table class="stack"><thead><tr><th>Tratto</th><th>Modello</th><th>Serranda mm</th><th class="n">v serranda m/s</th><th class="n">Δp aperta Pa</th><th class="n">Δp ramo a valle Pa</th><th class="n">α</th><th>Esito</th></tr></thead><tbody>${righe}</tbody></table></div>`)}
function reteJson(R){const D=pdc(R),figli=new Map();R.tratti.forEach(t=>{if(t.padre){if(!figli.has(t.padre))figli.set(t.padre,[]);figli.get(t.padre).push(t)}});
 const by=new Map(R.tratti.map(t=>[t.nome,t])),out=[],stessa=(a,b)=>String(a.a||'')===String(b.a||'')&&String(b.b||'')===String(a.b||'');
 const radici=R.tratti.filter(t=>!t.padre||!by.has(t.padre));
 const visita=(t,padreOut,inn)=>{const catena=[t];let cur=t;
  while(true){const fs=figli.get(cur.nome)||[];if(fs.length!==1)break;const c=fs[0];if(c.inn!=='Diritto'||isMont(c)||isMont(cur)||lung0(c)||num(cur.q)>0||!stessa(cur,c)||(c.comp&&c.comp.tipo==='ser'&&catena.some(x=>x.comp&&x.comp.tipo==='ser')))break;catena.push(c);cur=c}
  const mt=isMont(t),o=D.out.get(t.nome);let L=0,Lok=true,curve=0,dp=0,note=[];
  catena.forEach((c,k)=>{const oc=D.out.get(c.nome);if(!lung0(c)){if(ok(oc.L))L+=oc.L;else Lok=false}curve+=oc.ncurve||0;if(c.comp&&c.comp.tipo&&c.comp.tipo!=='ser'&&ok(num(c.comp.dp))){dp+=num(c.comp.dp);note.push((CTIPI[c.comp.tipo]||CTIPI.alt)[0]+(c.comp.sigla?' '+c.comp.sigla:''))}if(num(c.zeta)>0){const oc2=D.out.get(c.nome);if(ok(oc2.v))dp+=num(c.zeta)*D.rho*oc2.v*oc2.v/2}});
  const last=catena[catena.length-1],e={tratto:t.nome};if(padreOut)e.padre=padreOut;if(inn==='Diritto')e.innesto='Diritto';
  let a=t.a,b=t.b;if(lung0(t)){const p=by.get(t.padre);a=p?p.a:'';b=p?p.b:''}if(mt&&num(b)>0){[a,b]=[b,a];note.push('montante: lati scambiati, a nel piano verticale delle curve')}
  if(num(a)>0)e.a=num(a);if(num(b)>0)e.b=num(b);if(Lok&&!lung0(t))e.L=Math.round(L*100)/100;if(curve)e.curve=curve;if(dp)e.dp_agg=Math.round(dp*10)/10;
  {const cs=catena.find(c=>c.comp&&c.comp.tipo==='ser');if(cs){const m=serrModello(cs);e.serranda=m||'Alette contrapposte';const d=serrDim(cs),sc=sezione(cs),ss=sezione(d);if(m&&d.ridotta&&sc&&ss){e.zeta_serr=Math.round(SERR[m]*Math.pow(sc.A/ss.A,2)*1000)/1000;note.push('serranda '+ss.txt+' su canale '+sc.txt+': ζ riferito alla velocità del canale; raccordi di riduzione esclusi')}}}
  if(num(last.q)>0){e.terminale=last.mod||TTIPI[last.tt]||'Terminale';e.q_term=num(last.q);if(!arch(last.mod))e.dp_term=ok(num(last.dpt))?num(last.dpt):D.P.dpt}
  e.descrizione=[mt?'Montante da '+tavNome(t.geo.tav)+' a '+tavNome(t.geo.mont.tav)+(ok(num(t.z1))&&ok(num(t.z2))?' ('+zTxt(t.z1)+' → '+zTxt(t.z2)+')':''):(catena.length>1?'tratti '+catena.map(c=>c.nome).join('+'):''),last.loc?last.loc:'',t.des||'',note.join(', ')].filter(Boolean).join(' – ');
  out.push(e);(figli.get(last.nome)||[]).forEach(c=>visita(c,t.nome,c.inn))};
 radici.forEach(r=>visita(r,null,'Derivazione'));
 return {titolo:S.commessa.nome+' – '+R.nome,rete:R.tipo==='Ripresa'?'Ripresa':'Mandata',margine:D.P.marg,curve_rd:D.P.rd,_app:'TAB aria Greenhaus '+VERSIONE,tratti:out}}
function albero(M){let h='';const go=r=>{h+=`<div style="padding-left:${Math.min(r.liv,8)*14}px"><b>${esc(r.id)}</b> <span class="lvl">${livNome(r)}${r.tratti.length>1?' · '+r.tratti.length+' tratti':''}</span> — ${f(r.qp)} m³/h${r.leaf&&r.terms[0]?.loc?' · '+esc(r.terms[0].loc):''}</div>`;r.figli.forEach(go)};M.radici.forEach(go);return h||'<p class="note">Nessun tratto.</p>'}

function rVent(){let h=`<div class="card"><div class="hd"><h2>Ventilatori e UTA</h2>${help('ventilatore')}</div><p class="note">P = 1,73 · V · I · cos φ (6.1). Tolleranza sulla portata −5 / +10%. Correzioni con le leggi dei ventilatori.</p><div class="row"><button class="sm" data-act="addVent">Aggiungi ventilatore</button></div></div>`;
 const tvOpts=[['','(portata inserita a mano)']].concat(S.trav.map(t=>[t.id,'Traversa '+(t.sig||'?')]));
 S.vent.forEach((v,i)=>{const p=`vent.${i}.`,c=ventCalc(v);h+=`<div class="card"><div class="hd"><h2>${esc(v.sig||'Ventilatore')}</h2>${fotoBtn('vent',v.id,'Foto targa e misure')}</div>
<h3>Dati</h3><div class="grid">${fld('Sigla',inp(p+'sig'))}${fld('Servizio',inp(p+'serv'))}${fld('Fabbricante e modello',inp(p+'mod'))}${fld('Portata progetto m³/h',inp(p+'qp',{n:1}))}${fld('Δps progetto Pa',inp(p+'psp',{n:1}))}${fld('Giri progetto',inp(p+'np',{n:1}))}${fld('Potenza targa motore kW',inp(p+'Pt',{n:1}))}${fld('Corrente targa A',inp(p+'In',{n:1}))}${fld('Protezione A',inp(p+'Ip',{n:1}))}</div>
<h3>Misure</h3><div class="grid">${fld('V R-S',inp(p+'V.0',{n:1}))}${fld('V S-T',inp(p+'V.1',{n:1}))}${fld('V T-R',inp(p+'V.2',{n:1}))}${fld('I R (A)',inp(p+'I.0',{n:1}))}${fld('I S (A)',inp(p+'I.1',{n:1}))}${fld('I T (A)',inp(p+'I.2',{n:1}))}${fld('cos φ',inp(p+'cos',{n:1,ph:'es. 0,85'}))}${fld('Giri misurati',inp(p+'n',{n:1}))}${fld('ps aspirazione Pa',inp(p+'pa',{n:1}))}${fld('ps mandata Pa',inp(p+'pm',{n:1}))}${fld('Portata da',sel(p+'qtrav',tvOpts))}${v.qtrav?'':fld('Portata misurata m³/h',inp(p+'qm',{n:1}))}</div>
<div class="kpis" style="margin-top:12px"><div class="kpi"><span>Portata (${esc(c.fonte)})</span><b class="big">${f(c.qm)}</b> m³/h</div><div class="kpi"><span>Scarto</span><b class="big ${c.esito===null?'':c.esito?'ok':'ko'}">${pc(c.sc)}</b></div><div class="kpi"><span>Potenza assorbita</span><b class="big">${f(c.P,2)}</b> kW</div><div class="kpi"><span>Δps ventilatore</span><b class="big">${f(c.dps)}</b> Pa</div></div>
${c.Iover?`<p class="ko">Corrente media ${f(c.Im,1)} A oltre la targa (${f(num(v.In),1)} A): fermare il ventilatore e cercarne la causa.</p>`:''}
${c.esito===false&&ok(c.n2)?`<h3>Correzione dei giri</h3><p>Per tornare a ${f(num(v.qp))} m³/h: <b>${f(c.n2)} giri/min</b> (da ${f(num(v.n))}). Δps circa ${f(c.dps2)} Pa, potenza assorbita circa <b>${f(c.P2,2)} kW</b>${num(v.Pt)>0?` contro ${f(num(v.Pt),2)} kW di targa`:''}.${num(v.Pt)>0&&c.P2>num(v.Pt)?' <span class="ko">Il motore non basta.</span>':''} Prima verifica ostruzioni e serrande.</p>`:''}
<label>Note<textarea data-b="${p}note" rows="2">${esc(v.note||'')}</textarea></label><div class="row"><button class="sm ghost" data-act="delVent" data-i="${i}">Elimina ventilatore</button></div></div>`});
 $('t-vent').innerHTML=h}

function rTrav(){let h=`<div class="card"><div class="hd"><h2>Traverse con tubo di Pitot</h2><div class="row" style="margin:0">${help('trav-rett')}${help('pitot').replace('Come si fa','Il Pitot')}</div></div><p class="note">Punti secondo il cap. 1: rettangolari ad aree uguali, almeno 16 letture e passo ≤ 150 mm; circolari su due diametri (Tab. 1.1). v = √(2·pv/ρ); letture negative = 0 nella media. Dimensioni interne.</p><div class="row"><button class="sm" data-act="addTrav">Nuova traversa</button></div></div>`;
 S.trav.forEach((tv,i)=>{const p=`trav.${i}.`,R=S.reti.find(r=>r.id===tv.rete),c=travCalc(tv),P=c.P,M=R?modello(R):null,rami=M?[...M.rami.values()].filter(r=>!r.leaf):[];
  h+=`<div class="card"><div class="hd"><h2>${esc(tv.sig||'Traversa')}</h2>${fotoBtn('trav',tv.id)}</div><div class="grid">${fld('Sigla',inp(p+'sig'))}${fld('Rete',sel(p+'rete',[['','–']].concat(S.reti.map(r=>[r.id,r.nome]))))}${fld('Ramo misurato',sel(p+'ramo',[['','–']].concat(rami.map(r=>[r.id,r.id+' · '+livNome(r)+' · '+f(r.qp)+' m³/h']))))}${fld('Giro',inp(p+'giro',{n:1,ph:'1'}))}${fld('Forma',sel(p+'forma',[['R','Rettangolare'],['C','Circolare']]))}${tv.forma==='C'?fld('Ø interno mm',inp(p+'D',{n:1})):fld('Lato a (prese) mm',inp(p+'a',{n:1}))+fld('Lato b mm',inp(p+'b',{n:1}))}${fld('Densità aria kg/m³',inp(p+'rho',{n:1,ph:'1,2'}))}</div>`;
  if(P){h+=P.w?`<p class="wa">${esc(P.w)}</p>`:'';
   if(tv.forma==='C')h+=`<p class="note">${P.n} punti per diametro. Distanza dal bordo (mm): ${P.pos.map(x=>f(x)).join(' · ')}</p><div class="scroll"><table><thead><tr><th>pv Pa</th>${P.pos.map((x,j)=>`<th class="n">${j+1}</th>`).join('')}</tr></thead><tbody>${[0,1].map(r=>`<tr><th>${r?'B':'A'}</th>${P.pos.map((x,j)=>`<td>${inp(`${p}let.${r*P.n+j}`,{n:1,cls:'w60',al:`Diametro ${r?'B':'A'} punto ${j+1}`})}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
   else h+=`<p class="note">Griglia ${P.nx} × ${P.ny} = ${P.nx*P.ny} punti. Colonne: fori lungo a; righe: profondità della sonda (mm dal bordo).</p><div class="scroll"><table><thead><tr><th>pv Pa</th>${P.px.map(x=>`<th class="n">${f(x)}</th>`).join('')}</tr></thead><tbody>${P.py.map((y,r)=>`<tr><th class="n">${f(y)}</th>${P.px.map((x,j)=>`<td>${inp(`${p}let.${r*P.nx+j}`,{n:1,cls:'w60',al:`Riga ${r+1} colonna ${j+1}`})}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
   const rr=M&&tv.ramo?M.rami.get(tv.ramo):null,tgt=rr?rr.qp*(1+(num(R.perd)||0)/100):NaN,sc=c.q/tgt-1;
   h+=`<div class="kpis" style="margin-top:10px"><div class="kpi"><span>Letture</span><b class="big">${c.n}/${c.tot}</b>${c.neg?` <span class="wa">${c.neg} negative</span>`:''}</div><div class="kpi"><span>Velocità media</span><b class="big">${f(c.v,2)}</b> m/s</div><div class="kpi"><span>Portata${ok(c.q)?'':' (parziale)'}</span><b class="big">${f(ok(c.q)?c.q:c.qp)}</b> m³/h</div>${ok(tgt)?`<div class="kpi"><span>Obiettivo ${esc(rr.id)}: ${f(tgt)} m³/h</span><b class="big ${Math.abs(sc)<=.05?'ok':'ko'}">${pc(sc)}</b></div>`:''}</div>`}
  h+=`<div class="row"><button class="sm ghost" data-act="dupTrav" data-i="${i}">Nuovo giro sullo stesso ramo</button><button class="sm ghost" data-act="delTrav" data-i="${i}">Elimina</button></div></div>`});
 $('t-trav').innerHTML=h}

function rTerm(){const R=S.reti[curRete];let h=`<div class="card"><div class="hd"><h2>Portate ai terminali</h2><div class="row" style="margin:0">${help('balometro').replace('Come si fa','Balometro')}${help('anemometro').replace('Come si fa','Anemometro')}${help('tolleranze').replace('Come si fa','Tolleranze')}</div></div><div class="row">${reteSel()}</div>
<p class="note">Una colonna per giro di misura. Balometro e «portata nota» in m³/h; gli altri metodi in m/s (velocità media). Griglie e bocche con (6.15) e (6.16). Tolleranze di Tab. 6.1.</p></div>`;
 if(!R){$('t-term').innerHTML=h+'<div class="card"><p>Prima crea o importa una rete.</p></div>';return}
 const p=`reti.${curRete}.`,M=modello(R),ng=R.ngiri||3,T=R.tratti.map((t,i)=>[t,i]).filter(([t])=>num(t.q)>0);
 h+=`<div class="card"><div class="row"><b>${T.length} terminali</b><button class="sm ghost" data-act="addGiro">Aggiungi giro</button>${ng>1?`<button class="sm ghost" data-act="delGiro">Togli ultimo giro</button>`:''}</div><div class="scroll"><table class="stack"><thead><tr><th>Terminale</th><th>Locale</th><th class="n">Progetto m³/h</th><th>Metodo</th><th>Parametri</th>${[...Array(ng)].map((_,g)=>`<th>Giro ${g+1}</th>`).join('')}<th class="n">Finale m³/h</th><th class="n">Scarto</th><th>Tol.</th><th></th></tr></thead><tbody>`;
 T.forEach(([t,i])=>{const q=`${p}tratti.${i}.`,m=t.mis||{},met=m.met||'bal',L=lastQ(t),sc=L.q/num(t.q)-1,[lo,hi,nl]=tollTerm(R,t),es=esitoTerm(R,t),ramo=M.rOf.get(t.nome);
  const par=met==='ak'?inp(q+'mis.Ak',{n:1,cls:'w80',ph:arch(t.mod)?.Ak?'Ak '+arch(t.mod).Ak:'Ak m²',al:'Ak'})+inp(q+'mis.K',{n:1,cls:'w60',ph:'K 1',al:'Fattore K'}):(met==='gr'||met==='gm')?inp(q+'mis.St',{n:1,cls:'w80',ph:'St m²',al:'St'})+inp(q+'mis.Sn',{n:1,cls:'w80',ph:'Sn m²',al:'Sn'})+inp(q+'mis.lm',{n:1,cls:'w60',ph:'lato mm',al:'Lato minore'}):'';
  h+=`<tr><td data-l="Terminale"><b>${esc(t.nome)}</b> <span class="lvl">${esc(t.mod||'')}${ramo&&ramo.padre?' · da '+esc(ramo.padre.id):''}</span></td><td data-l="Locale">${esc(t.loc||'')}</td><td class="n" data-l="Progetto">${f(num(t.q))} m³/h</td><td data-l="Metodo">${sel(q+'mis.met',Object.entries(METODI),{al:'Metodo'})}</td><td data-l="Parametri">${par}</td>`+
  [...Array(ng)].map((_,g)=>{const r=qTerm(t,g);return `<td data-l="Giro ${g+1}">${inp(`${q}mis.let.${g}`,{n:1,cls:'w80',al:`${t.nome} giro ${g+1}`})}${met!=='bal'&&met!=='man'&&ok(r.q)?`<div class="lvl">${f(r.q)} m³/h</div>`:''}${r.w?`<div class="lvl wa">${esc(r.w)}</div>`:''}</td>`}).join('')+
  `<td class="n" data-l="Finale"><b>${f(L.q)}</b></td><td class="n ${es===null?'':es?'ok':'ko'}" data-l="Scarto">${pc(sc)}</td><td class="lvl" data-l="Tolleranza">${lo}/+${hi}% · ${nl>=3?'3+':nl} nel locale</td><td>${fotoBtn('term',R.id+'|'+t.nome)}</td></tr>`});
 h+=`</tbody></table></div></div>`;
 h+=`<div class="card"><h2>Archivio terminali</h2><p class="note">Area effettiva Ak dai cataloghi (Officine Volta e altri), usata dal metodo «Anemometro × Ak» quando il terminale ha quel modello. Indica sempre la fonte.</p><div class="scroll"><table class="stack"><thead><tr><th>Codice</th><th>Produttore</th><th>Tipo</th><th>Ak m²</th><th>Fonte</th><th></th></tr></thead><tbody>${S.archivio.map((a,i)=>`<tr><td data-l="Codice">${inp(`archivio.${i}.cod`)}</td><td data-l="Produttore">${inp(`archivio.${i}.prod`)}</td><td data-l="Tipo">${inp(`archivio.${i}.tipo`)}</td><td data-l="Ak m²">${inp(`archivio.${i}.Ak`,{n:1,cls:'w80'})}</td><td data-l="Fonte">${inp(`archivio.${i}.fonte`)}</td><td><button class="sm ghost" data-act="delArc" data-i="${i}">Togli</button></td></tr>`).join('')}</tbody></table></div><div class="row"><button class="sm" data-act="addArc">Aggiungi modello</button></div></div>`;
 $('t-term').innerHTML=h}

function rBil(){const R=S.reti[curRete];let h=`<div class="card"><div class="hd"><h2>Bilanciamento</h2>${help(R&&R.met==='trav'?'traversa':'proporzionale')}</div><div class="row">${reteSel()}${R?`<label style="max-width:300px">Metodo${sel(`reti.${curRete}.met`,[['prop','Proporzionale (del rapporto)'],['trav','Misura traversa']])}</label>`:''}</div></div>`;
 if(!R){$('t-bil').innerHTML=h+'<div class="card"><p>Prima crea o importa una rete.</p></div>';return}
 const M=modello(R);if(M.err.length)h+=`<div class="card"><p class="ko">Struttura della rete da sistemare: ${M.err.map(esc).join('; ')}</p></div>`;
 const root=M.radici.length===1?M.unitaDi(M.radici[0]):null,vt=S.vent.find(v=>R.uta&&v.sig===R.uta);
 h+=R.met==='trav'?bilTrav(R,M):bilProp(R,M);
 if(root&&ok(root.qm)){const Rt=root.qm/root.qp;h+=`<div class="card"><h2>Portata totale</h2><div class="kpis"><div class="kpi"><span>Progetto</span><b class="big">${f(root.qp)}</b> m³/h</div><div class="kpi"><span>Misurata (${esc(root.fonte)})</span><b class="big">${f(root.qm)}</b> m³/h</div><div class="kpi"><span>Rapporto</span><b class="big ${Rt>=.95&&Rt<=1.1?'ok':'ko'}">${f(Rt,3)}</b></div></div>
<p>${Rt>=.95&&Rt<=1.1?'Portata totale entro −5 / +10%.':`Con la rete bilanciata in proporzione basta agire sul ventilatore: ${vt&&num(vt.n)>0?`da ${f(num(vt.n))} a circa <b>${f(num(vt.n)/Rt)} giri/min</b> (${esc(vt.sig)}); controlla potenza e corrente nella scheda Ventilatori.`:`giri × ${f(1/Rt,3)} (collega il ventilatore alla rete nella scheda Rete per avere i giri).`} Poi rimisura.`}</p></div>`}
 $('t-bil').innerHTML=h}
function bilProp(R,M){let h='';
 const gruppi=[...M.rami.values()].filter(r=>!r.leaf).sort((a,b)=>b.liv-a.liv||a.id.localeCompare(b.id,'it',{numeric:true}));
 if(!gruppi.length)return '<div class="card"><p>Nessun gruppo da bilanciare.</p></div>';
 for(const r of gruppi){const mem=M.membri(r),ord=mem.slice().sort((a,b)=>(ok(a.q1/a.qp)?a.q1/a.qp:9)-(ok(b.q1/b.qp)?b.q1/b.qp:9));
  const refId=R.ref[r.id]&&mem.some(m=>m.id===R.ref[r.id])?R.ref[r.id]:ord[0]?.id,i0=ord.findIndex(m=>m.id===refId);if(i0>0)ord.unshift(ord.splice(i0,1)[0]);
  let tutte=true,okg=true,prev=null,rows='';
  ord.forEach((m,k)=>{const Rm=m.qm/m.qp;let az='',cl='';
   if(!ok(Rm)){tutte=false;az='Misura mancante';cl='wa'}
   else if(k===0){az='Riferimento: serranda tutta aperta, non toccarla';cl='ok'}
   else if(ok(prev)){const lo=.95*prev,hi=1.1*prev;if(Rm<lo){okg=false;cl='ko';az=`Aprire fino a ${f(lo*m.qp)}–${f(hi*m.qp)} m³/h. Se è già tutta aperta: ostruzioni, o diventa il nuovo riferimento`}else if(Rm>hi){okg=false;cl='ko';az=`Chiudere fino a ${f(lo*m.qp)}–${f(hi*m.qp)} m³/h (obiettivo ${f(prev*m.qp)})`}else{az='Entro banda';cl='ok'}}
   rows+=`<tr><td data-l="Ordine">${k+1}</td><td data-l="Membro"><b>${esc(m.nome)}</b> <span class="lvl">${esc(m.tipo)}${m.t?.loc?' · '+esc(m.t.loc):''}</span></td><td class="n" data-l="Progetto">${f(m.qp)}</td><td class="n" data-l="Ultima misura">${f(m.qm)} <span class="lvl">${esc(m.fonte)}</span></td><td class="n" data-l="R"><b>${f(Rm,3)}</b></td><td class="n" data-l="Banda R">${k&&ok(prev)?f(.95*prev,3)+'–'+f(1.1*prev,3):'–'}</td><td class="${cl}" data-l="Cosa fare">${az}</td><td>${k?`<button class="sm ghost" data-act="setRef" data-g="${esc(r.id)}" data-m="${esc(m.id)}">Rif.</button>`:''}</td></tr>`;
   if(ok(Rm))prev=Rm});
  const u=M.unitaDi(r),Rg=u.qm/u.qp;
  h+=`<div class="card"><div class="hd"><h2>${esc(r.id)} <span class="lvl">${livNome(r)} · ${ord.length} membri · ${f(r.qp)} m³/h</span></h2><span class="pill ${!tutte?'wa':okg?'ok':'ko'}">${!tutte?'Misure da completare':okg?'Bilanciato, R ≈ '+f(Rg,2):'Da tarare'}</span></div>
<div class="scroll"><table class="stack"><thead><tr><th>Ord.</th><th>Membro</th><th class="n">Progetto m³/h</th><th class="n">Ultima misura</th><th class="n">R</th><th class="n">Banda R</th><th>Cosa fare</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="note">Ordine dal rapporto più basso al primo giro (il più sfavorito). «Rif.» sceglie un altro riferimento.</p></div>`}
 return h}
function bilTrav(R,M){const pr=(num(R.perd)||0)/100,rami=[...M.rami.values()].filter(r=>!r.leaf&&r.liv>0).sort((a,b)=>a.liv-b.liv||b.qp-a.qp);
 let h=`<div class="card"><h2>Sequenza di taratura dei condotti</h2><p class="note">Obiettivo = progetto${pr?` + ${f(pr*100,1)}% di perdite`:''}; tolleranza ±5%. Blocca e segna ogni serranda tarata.</p><div class="scroll"><table class="stack"><thead><tr><th>Ord.</th><th>Ramo</th><th>Livello</th><th class="n">Progetto</th><th class="n">Obiettivo</th><th class="n">Misurata</th><th class="n">Scarto</th><th>Esito</th></tr></thead><tbody>`+
 rami.map((r,k)=>{const tr=travDi(R,r.id),tg=r.qp*(1+pr),sc=tr.q/tg-1,es=ok(sc)?Math.abs(sc)<=.05:null;return `<tr><td data-l="Ordine">${k+1}</td><td data-l="Ramo"><b>${esc(r.id)}</b>${r.padre?` <span class="lvl">da ${esc(r.padre.id)}</span>`:''}</td><td data-l="Livello">${livNome(r)}</td><td class="n" data-l="Progetto">${f(r.qp)}</td><td class="n" data-l="Obiettivo">${f(tg)}</td><td class="n" data-l="Misurata">${f(tr.q)}${tr.sig?` <span class="lvl">${esc(tr.sig)}</span>`:''}</td><td class="n" data-l="Scarto">${pc(sc)}</td><td class="${es===null?'wa':es?'ok':'ko'}" data-l="Esito">${es===null?'Traversa da fare':es?'Entro ±5%':sc>0?'Chiudere la serranda':'Aprire / verificare ostruzioni'}</td></tr>`}).join('')+`</tbody></table></div></div>`;
 const T=R.tratti.filter(t=>num(t.q)>0),fuori=T.filter(t=>esitoTerm(R,t)===false);
 h+=`<div class="card"><h2>Terminali</h2><p>${T.filter(t=>ok(lastQ(t).q)).length} di ${T.length} misurati; <b class="${fuori.length?'ko':'ok'}">${fuori.length} fuori tolleranza</b>${fuori.length?': '+fuori.map(t=>esc(t.nome)).join(', '):''}.</p></div>`;
 return h}

/* ============ tavole e foto ============ */
const pinNum=p=>S.pin.filter(q=>q.tav===p.tav).indexOf(p)+1;
function pinClasse(p){if(p.tipo==='term'&&p.ref){const[rid,n]=p.ref.split('|'),R=S.reti.find(q=>q.id===rid),t=R&&R.tratti.find(x=>x.nome===n);if(!t)return 'na';const e=esitoTerm(R,t);return e===null?'na':e?'ok':'ko'}return p.tipo==='nota'?'nota':''}
let drawFrom=null,drawRete=null,ortho=true,ultimi=[],menuAz={},lp={t:0,fired:0},baseCur=null,scalaP=null;
const TTIPI={diff:'Diffusore',gri:'Griglia',boc:'Bocchetta',val:'Valvola',lin:'Diffusore lineare',alt:'Altro'};
const CTIPI={bat:['Batteria','B'],ser:['Serranda di taratura','S'],stf:['Serranda tagliafuoco','TF'],sil:['Silenziatore','SL'],fil:['Filtro','F'],cav:['Regolatore CAV/VAV','R'],rec:['Recuperatore','RC'],alt:['Altro','X']};
const isMont=t=>!!(t.geo&&t.geo.mont);
const lung0=t=>!!(t.geo&&!isMont(t)&&t.geo.x1===t.geo.x2&&t.geo.y1===t.geo.y2);
function segTav(R,tav){return R.tratti.filter(t=>t.geo&&(t.geo.tav===tav||(isMont(t)&&t.geo.mont.tav===tav)))}
function fine(t){return isMont(t)?{tav:t.geo.mont.tav,x:t.geo.mont.x,y:t.geo.mont.y}:{tav:t.geo.tav,x:t.geo.x2,y:t.geo.y2}}
function nuovoNome(R,pre='T'){let k=1;const n=new Set(R.tratti.map(t=>t.nome));while(n.has(pre+k))k++;return pre+k}
function proj(g,P){const dx=g.x2-g.x1,dy=g.y2-g.y1,L=dx*dx+dy*dy;let k=L?((P.x-g.x1)*dx+(P.y-g.y1)*dy)/L:0;k=Math.max(0,Math.min(1,k));return {x:g.x1+k*dx,y:g.y1+k*dy,k}}
function qTratti(R){const ch=new Map();R.tratti.forEach(t=>{if(t.padre){if(!ch.has(t.padre))ch.set(t.padre,[]);ch.get(t.padre).push(t)}});const m=new Map(),go=(t,seen)=>{if(m.has(t.nome))return m.get(t.nome);if(seen.has(t.nome))return 0;seen.add(t.nome);const v=(num(t.q)>0?num(t.q):0)+(ch.get(t.nome)||[]).reduce((s,c)=>s+go(c,seen),0);m.set(t.nome,v);return v};R.tratti.forEach(t=>go(t,new Set()));return m}
const tavNome=id=>{const T=S.tav.find(t=>t.id===id);return T?T.nome:'?'};
const zTxt=z=>ok(num(z))?(num(z)>0?'+':'')+f(num(z),2)+' m':'';
function rinomina(R,vecchio,nuovo){if(!vecchio||vecchio===nuovo)return;R.tratti.forEach(t=>{if(t.padre===vecchio)t.padre=nuovo});const o=R.id+'|'+vecchio,n2=R.id+'|'+nuovo;S.pin.forEach(p=>{if(p.ref===o)p.ref=n2});S.foto.forEach(x=>{if(x.r===o)x.r=n2});S.trav.forEach(tv=>{if(tv.rete===R.id&&tv.ramo===vecchio)tv.ramo=nuovo});if(R.ref){for(const k of Object.keys(R.ref)){if(R.ref[k]===vecchio)R.ref[k]=nuovo;if(k===vecchio){R.ref[nuovo]=R.ref[k];delete R.ref[k]}}}}
function spezza(R,t,pr){const t2={nome:nuovoNome(R),padre:t.nome,inn:'Diritto',a:t.a||'',b:t.b||'',geo:{tav:t.geo.tav,x1:pr.x,y1:pr.y,x2:t.geo.x2,y2:t.geo.y2}};
 R.tratti.forEach(c=>{if(c.padre===t.nome)c.padre=t2.nome});
 if(num(t.q)>0||t.mis||t.tt){['q','mis','loc','mod','tt'].forEach(k=>{if(t[k]!=null){t2[k]=t[k];delete t[k]}});const o=R.id+'|'+t.nome,n2=R.id+'|'+t2.nome;S.pin.forEach(p=>{if(p.ref===o)p.ref=n2});S.foto.forEach(x=>{if(x.r===o)x.r=n2})}
 t.geo.x2=pr.x;t.geo.y2=pr.y;R.tratti.splice(R.tratti.indexOf(t)+1,0,t2);return t2}
function simbolo(tt,x,y,sz,col){const h=sz/2;
 if(tt==='gri')return `<rect x="${x-h*1.4}" y="${y-h*.8}" width="${sz*1.4}" height="${sz*.8}" fill="#fff" stroke="${col}" stroke-width="${sz/7}"/>${[-.4,0,.4].map(k=>`<line x1="${x-h*1.4}" y1="${y+k*h}" x2="${x+h*1.4}" y2="${y+k*h}" stroke="${col}" stroke-width="${sz/12}"/>`).join('')}`;
 if(tt==='boc')return `<rect x="${x-h*1.2}" y="${y-h*.5}" width="${sz*1.2}" height="${sz*.5}" fill="${col}" stroke="#fff" stroke-width="${sz/10}"/>`;
 if(tt==='val')return `<circle cx="${x}" cy="${y}" r="${h}" fill="#fff" stroke="${col}" stroke-width="${sz/6}"/><circle cx="${x}" cy="${y}" r="${h/3}" fill="${col}"/>`;
 if(tt==='lin')return `<rect x="${x-sz*1.2}" y="${y-h*.35}" width="${sz*2.4}" height="${sz*.35}" fill="${col}" stroke="#fff" stroke-width="${sz/10}"/>`;
 if(tt==='diff')return `<rect x="${x-h}" y="${y-h}" width="${sz}" height="${sz}" fill="#fff" stroke="${col}" stroke-width="${sz/6}"/><path d="M${x-h} ${y-h}L${x+h} ${y+h}M${x+h} ${y-h}L${x-h} ${y+h}" stroke="${col}" stroke-width="${sz/8}"/>`;
 return `<rect x="${x-h}" y="${y-h}" width="${sz}" height="${sz}" fill="${col}" stroke="#fff" stroke-width="${sz/8}"/>`}
function baseSvg(T,W,H,sw,fs,perExport){let g='';(T.poli||[]).forEach(p=>{if(p.pts.length<2)return;const d=p.pts.map((q,k)=>(k?'L':'M')+q[0]*W+' '+q[1]*H).join('')+(p.chiuso?'Z':'');g+=`<path d="${d}" fill="${p.chiuso?'#94a3b81a':'none'}" stroke="#111" stroke-width="${sw*2.2}" stroke-linejoin="miter"/>`;
 if(p.chiuso&&p.nome){const cx=p.pts.reduce((s,q)=>s+q[0],0)/p.pts.length*W,cy=p.pts.reduce((s,q)=>s+q[1],0)/p.pts.length*H;g+=`<text x="${cx}" y="${cy}" font-size="${fs*1.4}" font-family="sans-serif" fill="#555" text-anchor="middle">${esc(p.nome)}</text>`}});
 if(baseCur&&!perExport&&baseCur.tav===T.id&&baseCur.pts.length){const d=baseCur.pts.map((q,k)=>(k?'L':'M')+q[0]*W+' '+q[1]*H).join('');g+=`<path d="${d}" fill="none" stroke="#e8251a" stroke-width="${sw*2.2}"/><circle cx="${baseCur.pts[0][0]*W}" cy="${baseCur.pts[0][1]*H}" r="${sw*5}" fill="none" stroke="#e8251a" stroke-width="${sw}"/>`}
 return g}
function reteSvg(T,perExport){const W=T.w||1000,H=T.h||1000,sw=Math.max(1,Math.max(W,H)/650),fs=Math.max(9,Math.round(Math.max(W,H)/170));let g=baseSvg(T,W,H,sw,fs,perExport),lab='';const boxes=[];
 S.reti.forEach(R=>{const segs=segTav(R,T.id);if(!segs.length)return;const cur=R.id===drawRete&&!perExport,col=R.tipo==='Ripresa'?'#c2410c':'#1d4ed8',lw=cur?1.25:1;const figli=new Set(R.tratti.map(t=>t.padre)),Q=qTratti(R);
  const testo=(x,y,t,vert)=>{const n=t.replace(/&[^;]+;/g,'x').length,w=n*fs*.56,h=fs*1.05,bx0=vert?x+sw*2.5:x-w/2,by0=vert?y+fs/3:y-sw*1.5,dys=vert?[0,-fs*1.3,fs*1.3,-fs*2.6,fs*2.6]:[0,-fs*1.2,fs*2,-fs*2.4,fs*3.2],dxs=vert?[0]:[0,w*.6,-w*.6];let bx=bx0,by=by0;
   prova:for(const dy of dys)for(const dx of dxs){const r=[bx0+dx,by0+dy-h,w,h];if(!boxes.some(q=>r[0]<q[0]+q[2]&&q[0]<r[0]+r[2]&&r[1]<q[1]+q[3]&&q[1]<r[1]+r[3])){bx=bx0+dx;by=by0+dy;break prova}}
   boxes.push([bx,by-h,w,h]);return `<text x="${vert?bx:bx+w/2}" y="${by}" font-size="${fs}" font-family="sans-serif" font-weight="700" fill="${col}" stroke="#fff" stroke-width="${fs/5}" paint-order="stroke" text-anchor="${vert?'start':'middle'}">${t}</text>`};
  
  segs.forEach(t=>{const leaf=!figli.has(t.nome),qt=Q.get(t.nome)||0;
   if(isMont(t)){const qui=t.geo.tav===T.id,px=(qui?t.geo.x1:t.geo.mont.x)*W,py=(qui?t.geo.y1:t.geo.mont.y)*H,r=sw*4.5,z1=num(t.z1),z2=num(t.z2),su=ok(z1)&&ok(z2)?z2>z1:true;
    g+=`<circle cx="${px}" cy="${py}" r="${r}" fill="#fff" stroke="${col}" stroke-width="${sw*lw}"/><path d="M${px-r*.7} ${py-r*.7}L${px+r*.7} ${py+r*.7}M${px+r*.7} ${py-r*.7}L${px-r*.7} ${py+r*.7}" stroke="${col}" stroke-width="${sw*.7}"/>`;
    const txt=qui?esc(t.nome)+' '+(su?'↑ sale':'↓ scende')+' '+(t.geo.mont.tav?'a '+esc(tavNome(t.geo.mont.tav)):'(arrivo da collocare)')+(ok(z2)?' '+zTxt(z2):''):esc(t.nome)+' '+(su?'arriva dal basso':'arriva dall\'alto')+' da '+esc(tavNome(t.geo.tav))+(ok(z1)?' '+zTxt(z1):'');
    lab+=testo(px,R.tipo==='Ripresa'?py+r+fs*1.2:py-r*1.1,txt+(qt?' · '+f(qt):''),false);if(!qui||!t.geo.mont.tav)return;return}
   const G=t.geo,x1=G.x1*W,y1=G.y1*H,x2=G.x2*W,y2=G.y2*H,mx=(x1+x2)/2,my=(y1+y2)/2,vert=Math.abs(y2-y1)>Math.abs(x2-x1);
   if(!lung0(t))g+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${sw*lw*(t.inn==='Diritto'||!t.padre?1.6:1)}" stroke-linecap="round" opacity=".9"/>`;
   if(!t.padre)g+=`<circle cx="${x1}" cy="${y1}" r="${sw*3.5}" fill="${col}"/>`;
   if(t.comp&&t.comp.tipo){const c=CTIPI[t.comp.tipo]||CTIPI.alt,bw=sw*(c[1].length>1?7:5),bh=sw*5;g+=`<rect x="${x1-bw/2}" y="${y1-bh/2}" width="${bw}" height="${bh}" fill="#fff" stroke="${col}" stroke-width="${sw*.8}"/><text x="${x1}" y="${y1+bh*.28}" font-size="${bh*.7}" font-family="sans-serif" font-weight="700" fill="${col}" text-anchor="middle">${c[1]}</text>`;if(t.comp.sigla)lab+=testo(x1,y1-bh*.6,esc(t.comp.sigla),false)}
   if(leaf){const e=num(t.q)>0?esitoTerm(R,t):null,c2=e===null?col:e?'#15803d':'#e8251a';g+=simbolo(t.tt||'',x2,y2,sw*5,c2);
    if(lung0(t)){const pT=R.tratti.find(q=>q.nome===t.padre),pv=pT&&pT.geo&&!isMont(pT)&&Math.abs(pT.geo.y2-pT.geo.y1)*H>Math.abs(pT.geo.x2-pT.geo.x1)*W;lab+=pv?testo(x2+sw*2,y2,esc(t.nome)+(num(t.q)>0?' '+f(num(t.q)):''),true):testo(x2,R.tipo==='Ripresa'?y2+sw*4+fs:y2-sw*2,esc(t.nome)+(num(t.q)>0?' '+f(num(t.q)):''),false)}else lab+=testo(mx,my,esc(t.nome)+(num(t.q)>0?' '+f(num(t.q)):''),vert)}
   else if(!lung0(t))lab+=testo(mx,my,esc(t.nome)+(qt?' · '+f(qt):''),vert)});
  if(R.mostraCrit){const D=pdc(R);segs.forEach(t=>{if(!D.path.has(t.nome)||isMont(t)||lung0(t))return;const G=t.geo;g+=`<line x1="${G.x1*W}" y1="${G.y1*H}" x2="${G.x2*W}" y2="${G.y2*H}" stroke="#e8251a" stroke-width="${sw*4}" stroke-dasharray="${sw*4} ${sw*3}" opacity=".55"/>`})}});
 if(drawFrom&&!perExport&&drawFrom.tav===T.id)g+=`<circle cx="${drawFrom.x*W}" cy="${drawFrom.y*H}" r="${sw*4}" fill="none" stroke="#e8251a" stroke-width="${sw}"/>`;
 return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">${g}${lab}</svg>`}
function inAttesa(T){const L=[];S.reti.forEach(R=>R.tratti.forEach(t=>{if(isMont(t)&&!t.geo.mont.tav&&t.geo.tav!==T.id)L.push([R,t])}));return L}
function tavMsg(){const dis=tavMode==='draw',ma=tavMode.startsWith('montArr:')?tavMode.slice(8).split('|'):null;return tavMode==='scala'?(scalaP?'Tocca il secondo punto di una misura nota.':'Tocca il primo punto di una misura nota (una quota, un muro, un asse).'):tavMode==='base'?(baseCur&&baseCur.pts.length?'Tocca i vertici successivi; tocca il primo punto (cerchio rosso) per chiudere il contorno.':'Tocca il primo vertice del contorno (perimetro o locale). I vertici vicini a contorni già disegnati si agganciano.'):tavMode==='add'?'Tocca il punto della pianta dove mettere il segnaposto.':tavMode==='sel'?'Tocca un canale, un nodo o un elemento per vedere cosa puoi inserire.':tavMode.startsWith('move:')?'Tocca la nuova posizione del punto.':ma?`Il montante ${ma[1]} arriva nello stesso punto della pianta di partenza. Tocca per spostarlo, oppure conferma.`:dis?(drawFrom?'Tocca il punto dove finisce il tratto, verso valle. «Fine linea» stacca la penna.':'Parti da monte: tocca l\'UTA per iniziare, la fine di un tratto o l\'arrivo di un montante per proseguire, un punto di un canale per uno stacco.'):'Tieni premuto (o tasto destro) su un canale o un nodo per inserire terminali, montanti, batterie e altri componenti.'}
function aggiornaTav(){const T=S.tav.find(t=>t.id===curTav),box=$('tavSvgBox'),hi=$('tavHint');if(!T||!box){render();return}box.innerHTML=reteSvg(T);if(hi)hi.textContent=tavMsg()}
function rTav(){if(curTav&&!S.tav.some(t=>t.id===curTav))curTav=null;if(!curTav&&S.tav.length)curTav=S.tav[0].id;const T=S.tav.find(t=>t.id===curTav);
 const W0=$('tavW'),sl=W0?W0.scrollLeft:0,st=W0?W0.scrollTop:0;
 if(drawRete&&!S.reti.some(r=>r.id===drawRete))drawRete=null;if(!drawRete&&S.reti[curRete])drawRete=S.reti[curRete].id;
 if(drawFrom&&drawFrom.tav!==curTav)drawFrom=null;
 let h=`<div class="card"><div class="hd"><h2>Tavole</h2><div class="row" style="margin:0">${help('disegno').replace('Come si fa','Disegnare la rete')}${help('foto').replace('Come si fa','Foto e punti')}</div></div><div class="row">${S.tav.length?`<label style="max-width:340px">Tavola<select id="selTav">${S.tav.map(t=>`<option value="${esc(t.id)}"${t.id===curTav?' selected':''}>${esc(t.nome)}${ok(num(t.quota))?' ('+zTxt(t.quota)+')':''}</option>`).join('')}</select></label>`:''}<button class="sm" data-act="impTav">Carica tavola (PDF o immagine)</button><button class="sm ghost" data-act="tavVuota">Tavola vuota</button></div><p id="tavMsg" class="note">Una tavola per piano: ogni pagina di un PDF diventa una tavola. Meglio caricarle in ufficio.</p></div>`;
 if(T){const i=S.tav.indexOf(T),pins=S.pin.filter(p=>p.tav===T.id),dis=tavMode==='draw',R=S.reti.find(r=>r.id===drawRete),att=inAttesa(T),ma=tavMode.startsWith('montArr:')?tavMode.slice(8).split('|'):null;
  const msg=tavMsg();
  h+=`<div class="card"><div class="grid">${fld('Nome tavola',inp(`tav.${i}.nome`))}${fld('Quota del piano rispetto al riferimento (m)',inp(`tav.${i}.quota`,{n:1,ph:'es. 0,00 / +3,50'}))}</div>
<div class="row"><b>Rete</b>${S.reti.length?`<select id="selDrawRete" style="max-width:240px" aria-label="Rete da disegnare">${S.reti.map(r=>`<option value="${esc(r.id)}"${r.id===drawRete?' selected':''}>${esc(r.nome)}</option>`).join('')}</select>`:''}<button class="sm ghost" data-act="addReteDis">Nuova rete</button></div>
${att.length?`<div class="row">${att.map(([R2,t])=>`<span class="wa">${esc(t.nome)} (${esc(R2.nome)}) da ${esc(tavNome(t.geo.tav))} attende l'arrivo</span><button class="sm" data-act="montQui" data-r="${esc(R2.id)}" data-n="${esc(t.nome)}">Arriva su questa tavola</button>`).join('')}</div>`:''}
<div class="row"><button class="sm${dis?'':' ghost'}" data-act="modo" data-m="draw"${R?'':' disabled'}>${dis?'Disegno attivo':'Disegna canali'}</button><button class="sm${tavMode==='sel'?'':' ghost'}" data-act="modo" data-m="sel">Inserisci elementi</button><button class="sm${tavMode==='add'?'':' ghost'}" data-act="modo" data-m="add">Punto foto</button>${tavMode!=='vedi'?'<button class="sm ghost" data-act="modo" data-m="vedi">Fine</button>':''}</div>
${dis?`<div class="row"><button class="sm ghost" data-act="fineLinea">Fine linea</button><button class="sm ghost" data-act="annulla">Annulla ultimo</button><button class="sm ghost" data-act="ortho">${ortho?'Solo orizz./vert.: sì':'Solo orizz./vert.: no'}</button></div>`:''}
${ma?`<div class="row"><button class="sm" data-act="montConf">Va bene così, continua a disegnare</button></div>`:''}
<div class="row"><b>Base</b><button class="sm${tavMode==='base'?'':' ghost'}" data-act="modo" data-m="base">${tavMode==='base'?'Disegno base attivo':'Disegna la base'}</button>${tavMode==='base'?`<button class="sm ghost" data-act="baseChiudi">Chiudi contorno</button><button class="sm ghost" data-act="baseAnn">Annulla ultimo punto</button><button class="sm ghost" data-act="ortho">${ortho?'Solo orizz./vert.: sì':'Solo orizz./vert.: no'}</button>`:''}<button class="sm${tavMode==='scala'?'':' ghost'}" data-act="modo" data-m="scala">${ok(num(T.scala))?'Scala: 1 px = '+f(num(T.scala)*1000,1)+' mm':'Imposta la scala'}</button><button class="sm ghost" data-act="ruota" data-d="1">Ruota ↻</button><button class="sm ghost" data-act="ruota" data-d="-1">Ruota ↺</button></div>
<div class="row"><button class="sm ghost" data-act="zoom" data-z="1.5">Zoom +</button><button class="sm ghost" data-act="zoom" data-z="0.667">Zoom −</button>${R&&segTav(R,T.id).length?`<button class="sm ghost" data-act="vaiRete">Tabella dei tratti</button>`:''}<button class="sm ghost" data-act="tavDel">Elimina tavola</button></div>
<p class="wa" id="tavHint">${esc(msg)}</p>
<div class="tavwrap${tavMode!=='vedi'?' add':''}" id="tavW"><div class="tavin" style="width:${zoom*100}%"><img data-blob="${esc(T.id)}"${urls.has(T.id)?` src="${urls.get(T.id)}"`:''}${T.w?` width="${T.w}" height="${T.h}"`:''} alt="${esc(T.nome)}" id="tavImg"><div id="tavSvgBox" style="position:absolute;inset:0;pointer-events:none">${reteSvg(T)}</div>${pins.map((p,k)=>`<div class="pin ${pinClasse(p)}" style="left:${p.x*100}%;top:${p.y*100}%" data-pin="${esc(p.id)}">${k+1}${S.foto.some(x=>x.pin===p.id)?'•':''}</div>`).join('')}</div></div>
<p class="note">Blu mandata, arancio ripresa; pallino pieno: partenza dall'UTA. Sui canali, nome e portata del tratto (somma dei terminali a valle). Terminali: diffusore □ con croce, griglia a righe, bocchetta, valvola ○, in verde o rosso dopo la misura. Cerchio con croce: montante. Riquadri con lettere: componenti in linea (B batteria, S serranda, TF tagliafuoco, SL silenziatore, F filtro, R regolatore, RC recuperatore).</p>
${pins.length?`<div class="scroll"><table class="stack"><thead><tr><th>N.</th><th>Tipo</th><th>Elemento</th><th>Nota</th><th>Foto</th></tr></thead><tbody>${pins.map((p,k)=>`<tr><td data-l="N.">${k+1}</td><td data-l="Tipo">${esc(PINTIPI[p.tipo]||p.tipo)}</td><td data-l="Elemento">${esc(p.ref?refNome(p.tipo,p.ref):'')}</td><td data-l="Nota">${esc(p.nota||'')}</td><td><button class="sm ghost" data-act="pinApri" data-id="${esc(p.id)}">Apri (${S.foto.filter(x=>x.pin===p.id).length})</button></td></tr>`).join('')}</tbody></table></div>`:''}</div>`}
 h+=`<div class="card"><div class="hd"><h2>Tutte le foto (${S.foto.length})</h2><div class="row" style="margin:0"><button class="sm" data-act="scatta" data-k="libera" data-r="">Scatta foto libera</button><button class="sm ghost" data-act="galleria" data-k="libera" data-r="">Dalla galleria</button></div></div>${thumbs(S.foto.slice().reverse())}</div>`;
 $('t-tav').innerHTML=h;
 const W=$('tavW');if(W){W.addEventListener('click',tavClick);W.addEventListener('contextmenu',e=>{e.preventDefault();if(Date.now()-lp.fired<900)return;lp.fired=Date.now();menuAt(e.clientX,e.clientY)});
  W.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;clearTimeout(lp.t);const x0=e.clientX,y0=e.clientY;lp.x=x0;lp.y=y0;lp.t=setTimeout(()=>{if(Date.now()-lp.fired<900)return;lp.fired=Date.now();menuAt(x0,y0)},600)});
  W.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>10)clearTimeout(lp.t)});['pointerup','pointercancel'].forEach(k=>W.addEventListener(k,()=>clearTimeout(lp.t)));
  W.scrollLeft=sl;W.scrollTop=st;const im=$('tavImg');if(im&&!im.complete)im.addEventListener('load',()=>{W.scrollLeft=sl;W.scrollTop=st},{once:true})}}
const PINTIPI={foto:'Foto',term:'Terminale',trav:'Traversa',vent:'Ventilatore',nota:'Nota'};
function puntoDa(cx,cy){const im=$('tavImg');if(!im)return null;const r=im.getBoundingClientRect(),x=(cx-r.left)/r.width,y=(cy-r.top)/r.height;if(x<0||x>1||y<0||y>1)return null;return {x,y,r,d:(a,b)=>Math.hypot((a.x-b.x)*r.width,(a.y-b.y)*r.height)}}
function trova(R,P){const segs=segTav(R,curTav),d=P.d;let el=null,nodo=null,linea=null;
 for(const t of segs){if(isMont(t)){const E=t.geo.tav===curTav?{x:t.geo.x1,y:t.geo.y1}:fine(t),dd=d(E,P);if(dd<16&&(!el||dd<el.d))el={d:dd,t}}else if(lung0(t)){const dd=d({x:t.geo.x2,y:t.geo.y2},P);if(dd<14&&(!el||dd<el.d))el={d:dd,t}}}
 if(el)return {el:el.t};
 for(const t of segs){if(isMont(t)||lung0(t))continue;const E={x:t.geo.x2,y:t.geo.y2},dd=d(E,P);if(dd<22&&(!nodo||dd<nodo.d))nodo={d:dd,t,E}}
 if(nodo)return {nodo:nodo.t,E:nodo.E};
 for(const t of segs){if(isMont(t)||lung0(t)||t.geo.tav!==curTav)continue;const pr=proj(t.geo,P),dd=d(pr,P);if(dd<18&&(!linea||dd<linea.d))linea={d:dd,t,pr}}
 if(linea){if(linea.pr.k<.04)return {nodo:R.tratti.find(q=>q.nome===linea.t.padre)||null,E:{x:linea.t.geo.x1,y:linea.t.geo.y1},inizio:linea.t};if(linea.pr.k>.96)return {nodo:linea.t,E:{x:linea.t.geo.x2,y:linea.t.geo.y2}};return {linea:linea.t,pr:linea.pr}}
 return {}}
function tavClick(e){const pe=e.target.closest('.pin');if(pe&&(tavMode==='vedi'||tavMode==='sel')){dlgPin(pe.dataset.pin);return}
 if(Date.now()-lp.fired<900)return;
 if(tavMode==='vedi')return;const P=puntoDa(e.clientX,e.clientY);if(!P)return;const {x,y}=P;
 if(tavMode==='sel'){menuAt(e.clientX,e.clientY);return}
 if(tavMode==='scala'){const T=S.tav.find(t=>t.id===curTav);if(!scalaP){scalaP={x,y};render();return}const px=Math.hypot((x-scalaP.x)*T.w,(y-scalaP.y)*T.h);scalaP=null;if(px<5){render();return}
  dialogo(`<h2>Scala della tavola</h2><p class="note">Distanza tra i due punti sulla tavola: ${f(px)} px.</p><label>Distanza reale (m)<input id="scalaM" inputmode="decimal" placeholder="es. 5,40"></label><div class="row"><button data-act="scalaOk" data-px="${px}">Imposta</button><button class="ghost" data-act="chiudi">Annulla</button></div>`);return}
 if(tavMode==='base'){const T=S.tav.find(t=>t.id===curTav);if(!T)return;T.poli=T.poli||[];if(!baseCur||baseCur.tav!==curTav)baseCur={tav:curTav,pts:[]};const pts=baseCur.pts;let q=[x,y];
  if(pts.length>=3&&P.d({x:pts[0][0],y:pts[0][1]},P)<18){chiudiBase(T);return}
  let snap=null;for(const pl of T.poli)for(const v of pl.pts){const dd=P.d({x:v[0],y:v[1]},P);if(dd<14&&(!snap||dd<snap.d))snap={d:dd,v}}
  if(snap)q=[snap.v[0],snap.v[1]];else{let lx=false,ly=false;if(ortho&&pts.length){const l=pts[pts.length-1];if(Math.abs((x-l[0])*P.r.width)>=Math.abs((y-l[1])*P.r.height)){q[1]=l[1];ly=true}else{q[0]=l[0];lx=true}}
   const V=[].concat(...T.poli.map(pl=>pl.pts),pts);let bx=null,by=null;for(const v of V){const dx=Math.abs(v[0]-q[0])*P.r.width,dy=Math.abs(v[1]-q[1])*P.r.height;if(!lx&&dx<12&&(!bx||dx<bx.d))bx={d:dx,v:v[0]};if(!ly&&dy<12&&(!by||dy<by.d))by={d:dy,v:v[1]}}if(bx)q[0]=bx.v;if(by)q[1]=by.v}
  if(pts.length&&P.d({x:q[0],y:q[1]},{x:pts[pts.length-1][0],y:pts[pts.length-1][1]})<6)return;
  pts.push(q);aggiornaTav();return}
 const R=S.reti.find(q=>q.id===drawRete);
 if(tavMode.startsWith('montArr:')){const [rid,n]=tavMode.slice(8).split('|'),R2=S.reti.find(q=>q.id===rid),t=R2&&R2.tratti.find(q=>q.nome===n);if(t){t.geo.mont.x=x;t.geo.mont.y=y;save();render()}return}
 if(tavMode==='draw'&&R){
  if(!drawFrom){const tr=trova(R,P);
   if(tr.el&&isMont(tr.el)&&tr.el.geo.mont.tav===curTav){const E=fine(tr.el);drawFrom={tav:curTav,x:E.x,y:E.y,padre:tr.el.nome}}
   else if(tr.nodo&&!tr.inizio)drawFrom={tav:curTav,x:tr.E.x,y:tr.E.y,padre:tr.nodo.nome};
   else if(tr.linea){spezza(R,tr.linea,tr.pr);drawFrom={tav:curTav,x:tr.pr.x,y:tr.pr.y,padre:tr.linea.nome};save()}
   else drawFrom={tav:curTav,x,y,padre:null};
   aggiornaTav();return}
  const Q={x,y};if(ortho){if(Math.abs((x-drawFrom.x)*P.r.width)>=Math.abs((y-drawFrom.y)*P.r.height))Q.y=drawFrom.y;else Q.x=drawFrom.x}
  if(P.d(Q,drawFrom)<8)return;
  const pT=drawFrom.padre?R.tratti.find(t=>t.nome===drawFrom.padre):null;let inn='Derivazione';
  if(pT&&!R.tratti.some(t=>t.padre===pT.nome&&t.inn==='Diritto')){if(isMont(pT))inn='Diritto';else if(pT.geo&&!lung0(pT)){const W=P.r.width,H=P.r.height,ax=(pT.geo.x2-pT.geo.x1)*W,ay=(pT.geo.y2-pT.geo.y1)*H,bx=(Q.x-drawFrom.x)*W,by=(Q.y-drawFrom.y)*H,c=(ax*bx+ay*by)/(Math.hypot(ax,ay)*Math.hypot(bx,by)||1);if(c>.9)inn='Diritto'}}
  const t={nome:nuovoNome(R),padre:pT?pT.nome:'',inn,a:inn==='Diritto'&&pT?pT.a||'':'',b:inn==='Diritto'&&pT?pT.b||'':'',geo:{tav:curTav,x1:drawFrom.x,y1:drawFrom.y,x2:Q.x,y2:Q.y}};
  R.tratti.push(t);ultimi.push([R.id,t.nome]);drawFrom={tav:curTav,x:Q.x,y:Q.y,padre:t.nome};save();aggiornaTav();return}
 if(tavMode.startsWith('move:')){const p=S.pin.find(q=>q.id===tavMode.slice(5));if(p){p.x=x;p.y=y}tavMode='vedi';save();render();return}
 if(tavMode!=='add')return;
 const p={id:uid(),tav:curTav,x,y,tipo:'foto',ref:'',nota:''};S.pin.push(p);tavMode='vedi';save();render();dlgPin(p.id)}
/* menu contestuale */
function menuAt(cx,cy){const P=puntoDa(cx,cy),R=S.reti.find(q=>q.id===drawRete);if(!P)return;const tr=R?trova(R,P):{},az=[],fatto=()=>{save();render()};
 const nuovoTerm=(padre,pt)=>{const t={nome:nuovoNome(R,'D'),padre:padre.nome,inn:'Derivazione',tt:'diff',geo:{tav:curTav,x1:pt.x,y1:pt.y,x2:pt.x,y2:pt.y}};R.tratti.push(t);ultimi.push([R.id,t.nome]);fatto();dlgTratto(R,t.nome)};
 const puntoFoto=()=>{const p={id:uid(),tav:curTav,x:P.x,y:P.y,tipo:'foto',ref:'',nota:''};S.pin.push(p);fatto();dlgPin(p.id)};
 let tit='';
 if(tr.el){const t=tr.el;tit=(isMont(t)?'Montante ':'Terminale ')+t.nome;
  az.push(['Dati e misure',()=>dlgTratto(R,t.nome)]);
  if(isMont(t)&&t.geo.mont.tav===curTav){az.push(['Continua a disegnare da qui',()=>{const E=fine(t);drawFrom={...E,padre:t.nome};tavMode='draw';render()}]);az.push(['Sposta il punto di arrivo',()=>{tavMode='montArr:'+R.id+'|'+t.nome;render()}])}
  if(!isMont(t))az.push(['Collega un segnaposto con foto',()=>{const p={id:uid(),tav:curTav,x:t.geo.x2,y:t.geo.y2,tipo:'term',ref:R.id+'|'+t.nome,nota:''};S.pin.push(p);fatto();dlgPin(p.id)}])}
 else if(tr.nodo&&!tr.inizio){const t=tr.nodo,leaf=!R.tratti.some(c=>c.padre===t.nome),dir=R.tratti.find(c=>c.padre===t.nome&&c.inn==='Diritto'&&!isMont(c));tit='Fine del tratto '+t.nome;
  if(leaf)az.push(['Terminale in fondo al canale',()=>{t.tt=t.tt||'diff';fatto();dlgTratto(R,t.nome)}]);
  az.push(['Terminale su questo punto (stacco)',()=>nuovoTerm(t,tr.E)]);
  az.push(['Montante verso un altro piano',()=>dlgMontante(R,t,tr.E)]);
  if(dir)az.push(['Componente in linea (batteria, serranda…)',()=>dlgComp(R,dir.nome)]);
  az.push(['Continua a disegnare da qui',()=>{drawFrom={tav:curTav,x:tr.E.x,y:tr.E.y,padre:t.nome};tavMode='draw';render()}]);
  az.push(['Dati del tratto '+t.nome,()=>dlgTratto(R,t.nome)])}
 else if(tr.linea){const t=tr.linea;tit='Canale '+t.nome;
  az.push(['Diffusore o bocchetta sul canale',()=>{spezza(R,t,tr.pr);nuovoTerm(t,tr.pr)}]);
  az.push(['Montante da qui (stacco)',()=>{spezza(R,t,tr.pr);dlgMontante(R,t,tr.pr)}]);
  az.push(['Componente in linea (batteria, serranda…)',()=>{const t2=spezza(R,t,tr.pr);fatto();dlgComp(R,t2.nome)}]);
  az.push(['Stacco: disegna un ramo da qui',()=>{spezza(R,t,tr.pr);drawFrom={tav:curTav,x:tr.pr.x,y:tr.pr.y,padre:t.nome};tavMode='draw';fatto()}]);
  az.push(['Dati del tratto '+t.nome,()=>dlgTratto(R,t.nome)])}
 else{tit='Punto libero';const T=S.tav.find(t=>t.id===curTav);let pb=null;(T&&T.poli||[]).forEach(pl=>{const n=pl.pts.length;for(let k=0;k<(pl.chiuso?n:n-1);k++){const a=pl.pts[k],c=pl.pts[(k+1)%n],pr=proj({x1:a[0],y1:a[1],x2:c[0],y2:c[1]},P),dd=P.d(pr,P);if(dd<14&&(!pb||dd<pb.d))pb={d:dd,pl}}});
  if(pb){const pl=pb.pl,ti=S.tav.indexOf(T),pi=T.poli.indexOf(pl);tit='Contorno'+(pl.nome?' '+pl.nome:'');az.push(['Nome del locale',()=>dialogo(`<h2>Contorno</h2>${fld('Nome del locale',inp(`tav.${ti}.poli.${pi}.nome`))}<div class="row"><button data-act="chiudi">Fatto</button></div>`)]);az.push(['Elimina contorno',()=>conferma('Eliminare il contorno?','Il contorno viene tolto dalla base della tavola.',()=>{T.poli.splice(T.poli.indexOf(pl),1);save();render()})])}
  if(R)az.push(['Inizia a disegnare da qui (partenza dall\'UTA)',()=>{drawFrom={tav:curTav,x:P.x,y:P.y,padre:null};tavMode='draw';render()}])}
 az.push(['Punto foto qui',puntoFoto]);
 menuAz={};az.forEach(([l,fn],k)=>menuAz['m'+k]=fn);
 dialogo(`<div class="hd"><h2>${esc(tit)}</h2><button class="sm ghost" data-act="chiudi">Chiudi</button></div>${R?`<p class="note">Rete: ${esc(R.nome)}</p>`:''}<div style="display:grid;gap:8px">${az.map(([l],k)=>`<button class="ghost" data-act="menu" data-k="m${k}">${esc(l)}</button>`).join('')}</div>`)}
function chiudiBase(T){if(!baseCur||baseCur.pts.length<3){mostra('Servono almeno tre vertici per chiudere il contorno.');return}
 if(ortho){const a=baseCur.pts[baseCur.pts.length-1],b=baseCur.pts[0];if(a[0]!==b[0]&&a[1]!==b[1])baseCur.pts.push([b[0],a[1]])}
 const pl={id:uid(),pts:baseCur.pts,chiuso:true,nome:''};T.poli=T.poli||[];T.poli.push(pl);baseCur=null;save();render();
 const ti=S.tav.indexOf(T),pi=T.poli.length-1;dialogo(`<h2>Contorno chiuso</h2>${fld('Nome del locale (facoltativo)',inp(`tav.${ti}.poli.${pi}.nome`,{ph:'es. Ufficio 1'}))}<div class="row"><button data-act="chiudi">Fatto</button></div>`)}
async function ruotaTav(T,dir){const b=await DB.getBlob(T.id);if(!b)return;const bmp=await createImageBitmap(b),c=document.createElement('canvas');c.width=bmp.height;c.height=bmp.width;const x=c.getContext('2d');
 x.translate(c.width/2,c.height/2);x.rotate(dir*Math.PI/2);x.drawImage(bmp,-bmp.width/2,-bmp.height/2);
 const nb=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));await DB.putBlob(T.id,nb);if(urls.has(T.id)){URL.revokeObjectURL(urls.get(T.id));urls.delete(T.id)}
 const tr=dir>0?(p,q)=>[1-q,p]:(p,q)=>[q,1-p];T.w=c.width;T.h=c.height;
 S.pin.forEach(p=>{if(p.tav===T.id)[p.x,p.y]=tr(p.x,p.y)});
 S.reti.forEach(R=>R.tratti.forEach(t=>{if(!t.geo)return;if(t.geo.tav===T.id){[t.geo.x1,t.geo.y1]=tr(t.geo.x1,t.geo.y1);[t.geo.x2,t.geo.y2]=tr(t.geo.x2,t.geo.y2)}if(t.geo.mont&&t.geo.mont.tav===T.id)[t.geo.mont.x,t.geo.mont.y]=tr(t.geo.mont.x,t.geo.mont.y)}));
 (T.poli||[]).forEach(pl=>{pl.pts=pl.pts.map(q=>tr(q[0],q[1]))});drawFrom=null;baseCur=null;save();render()}
async function tavolaVuota(){const c=document.createElement('canvas');c.width=3000;c.height=2000;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.strokeStyle='#e5e7eb';x.lineWidth=2;for(let i=0;i<=3000;i+=100){x.beginPath();x.moveTo(i,0);x.lineTo(i,2000);x.stroke()}for(let j=0;j<=2000;j+=100){x.beginPath();x.moveTo(0,j);x.lineTo(3000,j);x.stroke()}
 const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),id=uid();await DB.putBlob(id,b);S.tav.push({id,nome:'Piano '+(S.tav.length+1),w:3000,h:2000,poli:[]});curTav=id;tavMode='base';baseCur=null;save();render()}
function dlgComp(R,nome){const t=R.tratti.find(q=>q.nome===nome);if(!t)return;t.comp=t.comp||{tipo:'ser'};const ri=S.reti.indexOf(R),i=R.tratti.indexOf(t),q=`reti.${ri}.tratti.${i}.comp.`;
 const draw=()=>dialogo(`<div class="hd"><h2>Componente all'inizio di ${esc(t.nome)}</h2><button class="sm ghost" data-act="chiudi">Chiudi</button></div><div class="grid">${fld('Tipo',sel(q+'tipo',Object.entries(CTIPI).map(([k,v])=>[k,v[0]])))}${t.comp.tipo==='ser'?fld(num(t.b)>0?'Serranda: lato a mm (vuoto = come il canale)':'Serranda: Ø mm (vuoto = come il canale)',inp(q+'sa',{n:1,ph:String(t.a||'')}))+(num(t.b)>0?fld('Serranda: lato b mm',inp(q+'sb',{n:1,ph:String(t.b||'')})):''):''}${t.comp.tipo==='ser'?fld('Modello serranda',sel(q+'mod',[['','Automatico: '+(serrModello({a:t.a,b:t.b,comp:{sa:t.comp.sa,sb:t.comp.sb}})||'nessuno')]].concat(Object.keys(SERR).map(k=>[k,k+' (ζ '+String(SERR[k]).replace('.',',')+')'])))):''}${fld('Sigla',inp(q+'sigla',{ph:'es. BF1'}))}${t.comp.tipo==='ser'?'':fld('Δp di progetto Pa',inp(q+'dp',{n:1}))}${fld('Note',inp(q+'nota'))}</div><div class="row"><button class="sm ghost" data-act="compDel" data-r="${esc(R.id)}" data-n="${esc(t.nome)}">Togli componente</button></div>`,draw);save();draw()}
function dlgMontante(R,padre,E){const altre=S.tav.filter(t=>t.id!==curTav),T=S.tav.find(t=>t.id===curTav);
 dialogo(`<div class="hd"><h2>Montante da ${esc(padre.nome)}</h2><button class="sm ghost" data-act="chiudi">Annulla</button></div>
<p class="note">Il montante porta l'aria a un altro piano. Se la tavola di quel piano non è ancora caricata, scegli «da collocare»: quando la carichi, il montante ti aspetta lì.</p>
<div class="grid"><label>Piano di arrivo<select id="montArr">${altre.map(t=>`<option value="${esc(t.id)}">${esc(t.nome)}${ok(num(t.quota))?' · '+zTxt(t.quota):''}</option>`).join('')}<option value="">Da collocare (tavola non ancora caricata)</option></select></label>
<label>Quota di partenza (m)<input id="montZ1" inputmode="decimal" value="${esc(T&&T.quota||'')}"></label><label>Quota di arrivo (m)<input id="montZ2" inputmode="decimal" value="${esc(altre[0]&&altre[0].quota||'')}"></label><label>Lato a / Ø mm<input id="montA" inputmode="decimal"></label><label>Lato b mm<input id="montB" inputmode="decimal" placeholder="vuoto se Ø"></label></div>
<div class="row"><button data-act="montOk" data-r="${esc(R.id)}" data-n="${esc(padre.nome)}" data-x="${E.x}" data-y="${E.y}">Crea montante</button></div>`)}
function dlgTratto(R,nome){const t0=R.tratti.find(q=>q.nome===nome);const draw=()=>{const t=t0;if(!t||!R.tratti.includes(t)){chiudi();return}const ri=S.reti.indexOf(R),i=R.tratti.indexOf(t),q=`reti.${ri}.tratti.${i}.`,figli=R.tratti.filter(c=>c.padre===t.nome),qt=qTratti(R).get(t.nome)||0,mt=isMont(t);
 dialogo(`<div class="hd"><h2>${mt?'Montante':figli.length?'Tratto':'Terminale'} ${esc(t.nome)}</h2><button class="sm ghost" data-act="chiudi">Chiudi</button></div><p class="note">${t.padre?'Arriva da '+esc(t.padre):'Partenza della rete'}${figli.length?' · alimenta '+figli.map(c=>esc(c.nome)).join(', '):''} · portata del tratto ${f(qt)} m³/h${mt?' · da '+esc(tavNome(t.geo.tav))+' a '+(t.geo.mont.tav?esc(tavNome(t.geo.mont.tav)):'(da collocare)')+(ok(num(t.z1))&&ok(num(t.z2))?' · dislivello '+f(Math.abs(num(t.z2)-num(t.z1)),2)+' m':''):''}</p>
<div class="grid">${fld('Nome',inp(q+'nome'))}${t.padre&&!lung0(t)&&!mt?fld('Tipo di tratto',sel(q+'inn',[['Derivazione','Nuovo ramo'],['Diritto','Prosegue il padre']])):''}${mt?fld('Quota partenza m',inp(q+'z1',{n:1}))+fld('Quota arrivo m',inp(q+'z2',{n:1})):''}${lung0(t)?'':fld('Lato a / Ø mm',inp(q+'a',{n:1}))+fld('Lato b mm',inp(q+'b',{n:1,ph:'vuoto se Ø'}))}${figli.length||mt?'':fld('Tipo di terminale',sel(q+'tt',[['','–']].concat(Object.entries(TTIPI))))+fld('Portata m³/h',inp(q+'q',{n:1}))+fld('Locale',inp(q+'loc'))+fld('Modello',inp(q+'mod',{list:'dlA2'}))}${fld('Descrizione',inp(q+'des'))}</div><datalist id="dlA2">${S.archivio.map(a=>`<option value="${esc(a.cod)}">`).join('')}</datalist>
${t.comp&&t.comp.tipo?`<p class="note">Componente all'inizio del tratto: ${esc((CTIPI[t.comp.tipo]||CTIPI.alt)[0])} ${esc(t.comp.sigla||'')}${t.comp.dp?' · Δp '+esc(t.comp.dp)+' Pa':''} <button class="sm ghost" data-act="compApri" data-r="${esc(R.id)}" data-n="${esc(t.nome)}">Modifica</button></p>`:''}
<div class="row">${lung0(t)?'':`<button class="sm" data-act="contDa" data-n="${esc(t.nome)}">Continua da qui</button>`}${figli.length||mt?'':fotoBtn('term',R.id+'|'+t.nome,'Foto')}<button class="sm ghost" data-act="delTratto" data-n="${esc(t.nome)}">Elimina${figli.length?' con quelli a valle':''}</button></div>`,draw)};draw()}
function refOpts(tipo){if(tipo==='term'){const o=[['','–']];S.reti.forEach(R=>R.tratti.filter(t=>num(t.q)>0).forEach(t=>o.push([R.id+'|'+t.nome,t.nome+(t.loc?' · '+t.loc:'')+' ('+R.nome+')'])));return o}
 if(tipo==='trav')return [['','–']].concat(S.trav.map(t=>[t.id,t.sig]));if(tipo==='vent')return [['','–']].concat(S.vent.map(v=>[v.id,v.sig]));return null}
function dlgPin(id){const draw=()=>{const p=S.pin.find(q=>q.id===id);if(!p){chiudi();return}const i=S.pin.indexOf(p),ro=refOpts(p.tipo);
 dialogo(`<div class="hd"><h2>Punto ${pinNum(p)}</h2><button class="sm ghost" data-act="chiudi">Chiudi</button></div><div class="grid">${fld('Tipo',sel(`pin.${i}.tipo`,Object.entries(PINTIPI)))}${ro?fld('Elemento',sel(`pin.${i}.ref`,ro)):''}</div>${fld('Nota',`<textarea data-b="pin.${i}.nota" rows="2">${esc(p.nota||'')}</textarea>`)}
<div class="row"><button data-act="scatta" data-pin="${esc(p.id)}" data-k="${esc(p.tipo)}" data-r="${esc(p.ref||'')}">Scatta foto</button><button class="ghost" data-act="galleria" data-pin="${esc(p.id)}" data-k="${esc(p.tipo)}" data-r="${esc(p.ref||'')}">Dalla galleria</button></div>${thumbs(S.foto.filter(x=>x.pin===p.id))}
<div class="row"><button class="sm ghost" data-act="pinMove" data-id="${esc(p.id)}">Sposta</button><button class="sm ghost" data-act="pinDel" data-id="${esc(p.id)}">Elimina punto</button></div>`,draw)};draw()}
async function importaTavola(file){const msg=t=>{const m=$('tavMsg');if(m)m.textContent=t};
 try{if(/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name)){pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
   for(let pg=1;pg<=doc.numPages;pg++){msg(`Pagina ${pg} di ${doc.numPages}…`);const page=await doc.getPage(pg),v0=page.getViewport({scale:1}),k=Math.min(3000/Math.max(v0.width,v0.height),Math.sqrt(9e6/(v0.width*v0.height))),vp=page.getViewport({scale:k}),c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);const cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);await page.render({canvasContext:cx,viewport:vp}).promise;
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.85)),id=uid();await DB.putBlob(id,b);S.tav.push({id,nome:file.name.replace(/\.pdf$/i,'')+(doc.numPages>1?' p.'+pg:''),w:c.width,h:c.height});curTav=curTav||id}}
  else{const r=await riduci(file,3000,.88),id=uid();await DB.putBlob(id,r.blob);S.tav.push({id,nome:file.name.replace(/\.[^.]+$/,''),w:r.w,h:r.h});curTav=id}
  save();render()}catch(e){msg('Tavola non caricata: '+e.message)}}

/* ============ calcoli rapidi e guida ============ */
function rRap(){const p='rapide.',r=S.rapide||{};
 const Va=num(r.Vn)*Math.sqrt(num(r.dPa)/num(r.dPn)),ae=(num(r.Tr)-num(r.Tm))/(num(r.Tr)-num(r.To))*100,Tmt=num(r.AEt)/100*num(r.To)+(1-num(r.AEt)/100)*num(r.Tr),k=num(r.q2)/num(r.q1),z=num(r.z)||0,rho=(101325*Math.pow(1-2.25577e-5*z,5.25588))/(287.05*(num(r.T)+273.15));
 $('t-rapide').innerHTML=`<div class="card"><h2>Portata da Δp di un componente</h2><p class="note">Va = Vn · √(ΔPa / ΔPn), per esempio con la batteria fredda di cui si conosce il Δp di progetto.</p><div class="grid">${fld('Portata progetto Vn m³/h',inp(p+'Vn',{n:1}))}${fld('Δp progetto Pa',inp(p+'dPn',{n:1}))}${fld('Δp misurato Pa',inp(p+'dPa',{n:1}))}</div><p>Portata effettiva: <b class="big">${f(Va)}</b> m³/h</p></div>
<div class="card"><h2>Aria esterna con le temperature (6.13)</h2><p class="note">Con almeno 7–10 °C fra esterna e ricircolo, batterie escluse. %AE = (Tr − Tm)/(Tr − To) · 100.</p><div class="grid">${fld('Esterna To °C',inp(p+'To',{n:1}))}${fld('Ricircolo Tr °C',inp(p+'Tr',{n:1}))}${fld('Miscela Tm °C',inp(p+'Tm',{n:1}))}${fld('%AE voluta',inp(p+'AEt',{n:1}))}</div><p>Aria esterna <b class="big">${f(ae,1)}</b> % · miscela per la %AE voluta: <b>${f(Tmt,1)} °C</b></p></div>
<div class="card"><h2>Leggi dei ventilatori</h2><div class="grid">${fld('Portata attuale m³/h',inp(p+'q1',{n:1}))}${fld('Portata voluta m³/h',inp(p+'q2',{n:1}))}${fld('Giri attuali',inp(p+'n1',{n:1}))}${fld('Δp attuale Pa',inp(p+'p1',{n:1}))}${fld('Potenza attuale kW',inp(p+'P1',{n:1}))}</div><p>Giri <b>${f(num(r.n1)*k)}</b> · Δp <b>${f(num(r.p1)*k*k)} Pa</b> · potenza <b>${f(num(r.P1)*k**3,2)} kW</b></p></div>
<div class="card"><h2>Densità dell'aria</h2><div class="grid">${fld('Temperatura °C',inp(p+'T',{n:1}))}${fld('Altitudine m',inp(p+'z',{n:1,ph:'0'}))}</div><p>ρ = <b>${f(rho,3)}</b> kg/m³, da usare nelle traverse.</p></div>`}
function rGuida(){$('t-guida').innerHTML=`<div class="card"><h2>Guida alle misure</h2><p class="note">Riassunto delle indicazioni del volume AiCARR, capp. 1, 6 e 7, con schemi disegnati per questa app.</p><div class="gidx">${GUIDA.map(g=>`<button class="sm ghost" data-act="gvai" data-g="${g.id}">${esc(g.tit)}</button>`).join('')}</div></div>`+
 GUIDA.map(g=>`<div class="card" id="g-${g.id}"><h2>${esc(g.tit)}</h2>${g.fig}${g.txt}</div>`).join('')}

/* ============ collaudo ============ */
const COLL={
 uta:{nome:'Unità di trattamento aria',campi:[['mod','Fabbricante e modello','t'],['qm_p','Portata mandata progetto m³/h'],['qm','Portata mandata misurata m³/h'],['qr_p','Portata ripresa progetto m³/h'],['qr','Portata ripresa misurata m³/h'],['qe_p','Aria esterna progetto m³/h'],['qe','Aria esterna misurata m³/h'],['pm','Pressione statica mandata Pa'],['pr','Pressione statica ripresa Pa'],['te','T aria esterna °C'],['tm','T aria di mandata °C']],
  calc:c=>[['Mandata',sc(c.qm,c.qm_p),TOLL_VENT],['Ripresa',sc(c.qr,c.qr_p),TOLL_VENT],['Aria esterna',sc(c.qe,c.qe_p),TOLL_VENT]]},
 rec:{nome:'Recuperatore di calore',campi:[['mod','Fabbricante e modello','t'],['tiporec','Tipo (piastre, rotativo, batterie)','t'],['eff_p','Efficienza di progetto %'],['t1','T aria esterna (ingresso lato rinnovo) °C'],['t2','T aria di rinnovo dopo il recuperatore °C'],['t3','T aria di ripresa (ingresso lato espulsione) °C'],['t4','T aria espulsa dopo il recuperatore °C'],['qm','Portata lato rinnovo m³/h'],['qr','Portata lato ripresa m³/h'],['dpm','Δp lato rinnovo Pa'],['dpr','Δp lato espulsione Pa']],
  calc:c=>{const e=(num(c.t2)-num(c.t1))/(num(c.t3)-num(c.t1))*100;return [['Efficienza sensibile misurata',e,null,'%'],['Scarto dall\'efficienza di progetto',e-num(c.eff_p),null,'punti'],['Rapporto portate rinnovo/ripresa',num(c.qm)/num(c.qr),null,'']]}},
 bat:{nome:'Batteria ad acqua',campi:[['mod','Fabbricante e modello','t'],['uso','Calda o fredda','t'],['P_p','Potenza di progetto kW'],['qa','Portata aria m³/h'],['ta1','T aria ingresso °C'],['ta2','T aria uscita °C'],['qw','Portata acqua l/h'],['tw1','T acqua ingresso °C'],['tw2','T acqua uscita °C'],['dpa','Δp lato aria Pa'],['dpw','Δp lato acqua kPa']],
  calc:c=>{const Pa=1.2*1.005*num(c.qa)/3600*Math.abs(num(c.ta2)-num(c.ta1)),Pw=num(c.qw)/3600*4.186*Math.abs(num(c.tw1)-num(c.tw2));return [['Potenza lato aria (sensibile)',Pa,null,'kW'],['Potenza lato acqua',Pw,null,'kW'],['Scarto lato acqua dal progetto',sc(Pw,c.P_p)*100,null,'%']]}},
 vav:{nome:'Regolatore VAV / CAV',campi:[['mod','Fabbricante e modello','t'],['qmin_p','Portata minima progetto m³/h'],['qmin','Portata minima misurata m³/h'],['qmax_p','Portata massima progetto m³/h'],['qmax','Portata massima misurata m³/h'],['dpmin','Δp minimo di funzionamento Pa'],['dpmis','Δp disponibile misurato Pa'],['segn','Segnale di comando (es. 0-10 V)','t']],
  calc:c=>[['Portata minima',sc(c.qmin,c.qmin_p),TOLL_CONDOTTI],['Portata massima',sc(c.qmax,c.qmax_p),TOLL_CONDOTTI],['Margine di pressione',num(c.dpmis)-num(c.dpmin),null,'Pa']]},
 fil:{nome:'Filtri',campi:[['classe','Classe (ISO 16890 / EN 1822)','t'],['dp0','Δp iniziale di progetto Pa'],['dpf','Δp finale (sostituzione) Pa'],['dp','Δp misurato Pa'],['data','Data ultima sostituzione','t']],
  calc:c=>{const k=(num(c.dp)-num(c.dp0))/(num(c.dpf)-num(c.dp0))*100;return [['Intasamento (fra iniziale e finale)',k,null,'%']]}},
 stf:{nome:'Serranda tagliafuoco',campi:[['mod','Fabbricante e modello','t'],['rei','Classe di resistenza al fuoco','t'],['chiude','Prova di chiusura riuscita (sì/no)','t'],['riarmo','Riarmo verificato (sì/no)','t'],['segn','Segnalazione al quadro (sì/no)','t'],['acc','Accessibile per la manutenzione (sì/no)','t']],calc:c=>[]}};
function sc(m,p){return num(m)/num(p)-1}
const COMP2COLL={bat:'bat',rec:'rec',cav:'vav',fil:'fil',stf:'stf'};
function collRighe(c){const D=COLL[c.tipo];if(!D)return [];return D.calc(c).map(([n,v,tol,u])=>{if(tol){const okk=ok(v)?(v*100>=tol[0]&&v*100<=tol[1]):null;return {n,txt:pc(v),es:okk,tol:tol[0]+' / +'+tol[1]+'%'}}return {n,txt:ok(v)?f(v,u==='kW'?2:u===''?2:1)+(u?' '+u:''):'–',es:null,tol:''}})}
function rColl(){let h=`<div class="card"><div class="hd"><h2>Schede di collaudo</h2></div><p class="note">Per UTA, recuperatori, batterie ad acqua, regolatori VAV/CAV, filtri e serrande tagliafuoco: dati di progetto, misure e calcoli. I componenti disegnati sulle tavole (batterie, recuperatori, regolatori, filtri, tagliafuoco) possono diventare schede in un colpo solo.</p>
<div class="row"><select id="collTipo" style="max-width:260px" aria-label="Tipo di scheda">${Object.entries(COLL).map(([k,v])=>`<option value="${k}">${esc(v.nome)}</option>`).join('')}</select><button class="sm" data-act="collAdd">Nuova scheda</button><button class="sm ghost" data-act="collComp">Crea dai componenti disegnati</button></div></div>`;
 S.coll.forEach((c,i)=>{const D=COLL[c.tipo];if(!D)return;const p=`coll.${i}.`,rr=collRighe(c);
  h+=`<div class="card"><div class="hd"><h2>${esc(D.nome)} ${esc(c.sigla||'')}</h2>${fotoBtn('coll',c.id)}</div>${c.rif?`<p class="note">Componente ${esc(c.rif)} sulla rete</p>`:''}<div class="grid">${fld('Sigla',inp(p+'sigla'))}${D.campi.map(([k,l,t])=>fld(l,inp(p+k,t?{}:{n:1}))).join('')}</div>
${rr.length?`<div class="kpis" style="margin-top:10px">${rr.map(r=>`<div class="kpi"><span>${esc(r.n)}${r.tol?' (tolleranza '+r.tol+')':''}</span><b class="big ${r.es===null?'':r.es?'ok':'ko'}">${esc(r.txt)}</b></div>`).join('')}</div>`:''}
<label style="margin-top:8px">Note ed esito<textarea data-b="${p}note" rows="2">${esc(c.note||'')}</textarea></label><div class="row"><button class="sm ghost" data-act="collDel" data-i="${i}">Elimina scheda</button></div></div>`});
 if(!S.coll.length)h+='<div class="card"><p class="note">Nessuna scheda ancora.</p></div>';
 $('t-coll').innerHTML=h}

/* ============ relazione Word (bozza, senza cartiglio) ============ */
function xe(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function docxBuild(){const body=[],media=[];let nfig=0,ntab=0;
 const P=(t,o={})=>`<w:p><w:pPr>${o.st?`<w:pStyle w:val="${o.st}"/>`:''}${o.al?`<w:jc w:val="${o.al}"/>`:''}${o.keep?'<w:keepNext/>':''}</w:pPr>${[].concat(t).map(r=>typeof r==='string'?`<w:r>${o.b?'<w:rPr><w:b/></w:rPr>':''}<w:t xml:space="preserve">${xe(r)}</w:t></w:r>`:r).join('')}</w:p>`;
 const H1=t=>P(t,{st:'Titolo1',keep:1}),H2=t=>P(t,{st:'Titolo2',keep:1}),cap=t=>P(t,{st:'Didascalia'});
 const tab=(head,rows,w)=>{ntab++;const cw=w||head.map(()=>Math.floor(9638/head.length));const cell=(v,hd)=>`<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/>${hd?'<w:shd w:val="clear" w:color="auto" w:fill="E7ECEF"/>':''}</w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20"/></w:pPr><w:r><w:rPr>${hd?'<w:b/>':''}<w:sz w:val="17"/></w:rPr><w:t xml:space="preserve">${xe(v)}</w:t></w:r></w:p></w:tc>`;
  return `<w:tbl><w:tblPr><w:tblStyle w:val="Tabella"/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(b=>`<w:${b} w:val="single" w:sz="4" w:color="B9C2C9"/>`).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${cw.map(x=>`<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:tblHeader/></w:trPr>${head.map(h=>cell(h,1)).join('')}</w:tr>${rows.map(r=>`<w:tr>${r.map(v=>cell(v)).join('')}</w:tr>`).join('')}</w:tbl>`};
 const img=(blob,wpx,hpx,cmW)=>{const id='rIdImg'+(media.length+1),name='image'+(media.length+1)+'.jpg';media.push({id,name,blob});const cx=Math.round(cmW*360000),cy=Math.round(cx*hpx/wpx);nfig++;
  return `<w:p><w:pPr><w:jc w:val="center"/><w:keepNext/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${nfig}" name="Fig${nfig}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${nfig}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`};
 return {body,media,P,H1,H2,cap,tab,img,num:()=>({ntab,nfig})}}
async function wordBuild(msg){const c=S.commessa,X=docxBuild(),B=X.body;let cap=0,sec=0;const nx=()=>++cap,H=t=>X.H1((++sec)+'. '+t);
 B.push(X.P('RELAZIONE DI BILANCIAMENTO DEGLI IMPIANTI AERAULICI',{st:'Titolo',al:'center'}),X.P(c.nome,{al:'center',b:1}),X.P([c.impianto,c.indirizzo].filter(Boolean).join(' – '),{al:'center'}),X.P('Bozza generata dall\'app TAB aria il '+new Date().toLocaleDateString('it-IT')+': da rivedere e completare prima dell\'emissione.',{st:'Didascalia',al:'center'}));
 B.push(H('Premessa'),X.P(`La presente relazione riporta le operazioni di misura, bilanciamento e collaudo (TAB) ${c.impianto?'dell\'impianto '+c.impianto:'degli impianti aeraulici'}${c.cliente?' per '+c.cliente:''}${c.indirizzo?', in '+c.indirizzo:''}. Le misure e i criteri di accettazione seguono il volume AiCARR «Misure, bilanciamento e collaudo dei circuiti aria e acqua» (capitoli 1, 6 e 7); le tolleranze sulle portate sono quelle della Tab. 6.1.`));
 if(c.tecnico||c.squadra)B.push(X.P(`Direttore delle operazioni: ${c.tecnico||'[da completare]'}. Squadra: ${c.squadra||'[da completare]'}.`));
 B.push(H('Strumenti di misura'));if(c.strumenti.length){B.push(X.tab(['Strumento','Marca e modello','Matricola','Taratura'],c.strumenti.map(s=>[s.tipo||'',s.mod||'',s.mat||'',s.tar||'[da completare]'])),X.cap('Tab. '+nx()+' – Strumenti utilizzati'))}else B.push(X.P('[da completare: elenco degli strumenti con data di taratura]'));
 const ck=[];CHECK.forEach(([t,v],gi)=>v.forEach((x,vi)=>{const e=S.check[gi+'_'+vi];if(e&&e.s)ck.push([t,x,e.s==='SI'?'Sì':e.s==='NO'?'No':'n.a.',e.n||''])}));
 B.push(H('Verifiche preliminari'),ck.length?X.tab(['Sezione','Voce','Esito','Note'],ck,[2400,4400,900,1938]):X.P('[check list non compilata]'));if(ck.length)B.push(X.cap('Tab. '+nx()+' – Esito della check list'));
 if(S.vent.length){B.push(H('Ventilatori e unità di trattamento'),X.tab(['Sigla','Portata progetto m³/h','Portata misurata m³/h','Scarto','Δps Pa','P assorbita kW','Giri'],S.vent.map(v=>{const k=ventCalc(v);return [v.sig||'',f(num(v.qp)),f(k.qm),pc(k.sc),f(k.dps),f(k.P,2),f(num(v.n))]})),X.cap('Tab. '+nx()+' – Misure ai ventilatori (P = 1,73·V·I·cos φ)'))}
 B.push(H('Reti aerauliche'));
 S.reti.forEach(R=>{const M=modello(R),D=pdc(R),T=R.tratti.filter(t=>num(t.q)>0),fuori=T.filter(t=>esitoTerm(R,t)===false),mis=T.filter(t=>ok(lastQ(t).q));
  B.push(X.H2(R.nome+' ('+R.tipo.toLowerCase()+')'),X.P(`Portata di progetto ${f(M.radici[0]?.qp)} m³/h su ${T.length} terminali; classe dei locali «${TOLL[R.cl||'G'].nome}». Metodo di bilanciamento: ${R.met==='trav'?'misura traversa':'proporzionale (del rapporto)'}. Terminali misurati: ${mis.length} di ${T.length}; fuori tolleranza: ${fuori.length}${fuori.length?' ('+fuori.map(t=>t.nome).join(', ')+')':''}.`));
  if(D.crit)B.push(X.P(`Perdite di carico di verifica: percorso critico fino al terminale ${D.crit.t.nome}${D.crit.t.loc?' ('+D.crit.t.loc+')':''}, Δp ${f(D.crit.cum)} Pa; prevalenza richiesta con margine del ${f(D.P.marg*100)}% pari a ${f(D.prev)} Pa${D.incompleti?' (calcolo incompleto: '+D.incompleti+' tratti senza sezione o lunghezza)':''}.`));
  if(T.length){B.push(X.tab(['Terminale','Locale','Progetto m³/h','Misurata m³/h','Scarto','Tolleranza','Esito'],T.map(t=>{const L=lastQ(t),[lo,hi]=tollTerm(R,t),e=esitoTerm(R,t);return [t.nome,t.loc||'',f(num(t.q)),f(L.q),pc(L.q/num(t.q)-1),lo+' / +'+hi+'%',e===null?'–':e?'OK':'Fuori']}),[1300,2000,1300,1300,1100,1500,1138]),X.cap('Tab. '+nx()+' – '+R.nome+': portate ai terminali'))}});
 if(S.trav.length){B.push(H('Misure con traversa'),X.tab(['Sigla','Ramo','Giro','Sezione mm','Punti','v media m/s','Portata m³/h'],S.trav.map(t=>{const k=travCalc(t);return [t.sig||'',t.ramo||'',t.giro||'',t.forma==='C'?'Ø'+(t.D||''):(t.a||'')+'×'+(t.b||''),String(k.tot||''),f(k.v,2),f(k.q)]})),X.cap('Tab. '+nx()+' – Traverse con tubo di Pitot'))}
 if(S.coll.length){B.push(H('Schede di collaudo'));S.coll.forEach(cl=>{const Dd=COLL[cl.tipo];if(!Dd)return;B.push(X.H2(Dd.nome+(cl.sigla?' '+cl.sigla:'')));const rows=Dd.campi.filter(([k])=>cl[k]).map(([k,l])=>[l,String(cl[k])]).concat(collRighe(cl).map(r=>[r.n,r.txt+(r.es===null?'':r.es?' (OK)':' (fuori tolleranza)')]));if(rows.length)B.push(X.tab(['Grandezza','Valore'],rows,[6000,3638]));if(cl.note)B.push(X.P('Note: '+cl.note))})}
 if(S.tav.length){B.push(H('Tavole'));let k=0;for(const T of S.tav){k++;msg&&msg('Relazione: tavola '+k+'…');const b=await tavolaConPunti(T);if(b){B.push(X.img(b,T.w,T.h,16.5),X.cap('Fig. '+k+' – '+T.nome+(ok(num(T.quota))?' (quota '+zTxt(T.quota)+')':'')))}}}
 if(S.foto.length){B.push(H('Documentazione fotografica'));const fe=fotoElenco();for(const x of fe){const b=await DB.getBlob(x.f.id);if(!b)continue;const bm=await createImageBitmap(b);B.push(X.img(b,bm.width,bm.height,bm.width>bm.height?11:7.5),X.cap('Foto F'+String(x.n).padStart(3,'0')+' – '+linkNome(x.f)+(x.f.nota?': '+x.f.nota:'')))}}
 B.push(H('Conclusioni'),X.P('[da completare]'),X.P(''),X.P((c.indirizzo?'':'')+'Luogo e data: [da completare]',{al:'right'}),X.P('Il tecnico',{al:'right'}),X.P(c.tecnico||'[da completare]',{al:'right'}));
 const W='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
 const z=new JSZip();
 z.file('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`);
 z.file('_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
 z.file('word/_rels/document.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdH" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdF" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${X.media.map(m=>`<Relationship Id="${m.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join('')}</Relationships>`);
 const run=(t,sz,b,col)=>`<w:r><w:rPr>${b?'<w:b/>':''}${col?`<w:color w:val="${col}"/>`:''}<w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`;
 z.file('word/header1.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W}><w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:color="1D4ED8"/></w:pBdr><w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs></w:pPr>${run('GREENHAUS S.T.P. A R.L.',18,1)}<w:r><w:tab/></w:r>${run(c.nome+' – bilanciamento aria',16,0,'555555')}</w:p></w:hdr>`);
 z.file('word/footer1.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${W}><w:p><w:pPr><w:jc w:val="right"/></w:pPr>${run('Pag. ',16)}<w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r>${run('1',16)}<w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`);
 z.file('word/styles.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="it-IT"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normale"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Titolo"><w:name w:val="Title"/><w:pPr><w:spacing w:before="1200" w:after="240"/><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Titolo1"><w:name w:val="heading 1"/><w:pPr><w:keepNext/><w:spacing w:before="320" w:after="120"/><w:jc w:val="left"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Titolo2"><w:name w:val="heading 2"/><w:pPr><w:keepNext/><w:spacing w:before="220" w:after="80"/><w:jc w:val="left"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Didascalia"><w:name w:val="caption"/><w:pPr><w:spacing w:before="60" w:after="200"/><w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:sz w:val="17"/></w:rPr></w:style>
<w:style w:type="table" w:styleId="Tabella"><w:name w:val="Tabella Greenhaus"/><w:tblPr><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`);
 z.file('word/document.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${B.join('')}<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/><w:footerReference w:type="default" r:id="rIdF"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1134" w:bottom="1300" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`);
 X.media.forEach(m=>z.file('word/media/'+m.name,m.blob));
 return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}

/* ============ export / import ============ */
function stats(){let nT=0,nM=0,nF=0;S.reti.forEach(R=>R.tratti.forEach(t=>{if(num(t.q)>0){nT++;if(ok(lastQ(t).q)){nM++;if(esitoTerm(R,t)===false)nF++}}}));let ck=0,cn=0;Object.values(S.check).forEach(v=>{if(v&&v.s){ck++;if(v.s==='NO')cn++}});return {nT,nM,nF,ck,cn,tot:CHECK.reduce((s,g)=>s+g[1].length,0)}}
async function rExp(){const s=stats();let sp='';try{const e=await navigator.storage.estimate();sp=`Spazio usato dall'app sul telefono: ${f(e.usage/1048576,1)} MB.`}catch(_){}
 $('t-export').innerHTML=`<div class="card"><h2>Stato della commessa</h2><div class="kpis"><div class="kpi"><span>Terminali misurati</span><b class="big">${s.nM}/${s.nT}</b></div><div class="kpi"><span>Fuori tolleranza</span><b class="big ${s.nF?'ko':'ok'}">${s.nF}</b></div><div class="kpi"><span>Check list</span><b class="big">${s.ck}/${s.tot}</b>${s.cn?` <span class="ko">${s.cn} «No»</span>`:''}</div><div class="kpi"><span>Foto · tavole</span><b class="big">${S.foto.length} · ${S.tav.length}</b></div></div><p class="note">Ultimo export: ${esc(dataOra(S.exp))}. ${sp}</p></div>
<div class="card"><h2>Esporta</h2><p>La <b>bozza di relazione Word</b> raccoglie strumenti, check list, ventilatori, reti con perdite di carico e terminali, traverse, schede di collaudo, tavole e foto; il cartiglio Greenhaus con timbro lo aggiunge Claude dal pacchetto. Il <b>pacchetto .zip</b> contiene tutto: dati della commessa, tabelle Excel, foto numerate e tavole con i punti disegnati. Serve come archivio, per passare la commessa a un altro telefono e per la relazione: caricalo in chat a Claude e chiedi la relazione di bilanciamento.</p>
<div class="row"><button data-act="zip">Pacchetto completo (.zip)</button><button class="ghost" data-act="word">Bozza relazione Word</button><button class="ghost" data-act="xls">Solo tabelle Excel</button><button class="ghost" data-act="impZip">Importa pacchetto o JSON</button></div><p id="expMsg" class="note"></p></div>
<div class="card"><h2>Informazioni</h2><p class="note">TAB aria Greenhaus, versione ${VERSIONE}. Funziona senza rete: i dati restano su questo telefono finché non esporti. Calcoli secondo il volume AiCARR «Misure, bilanciamento e collaudo dei circuiti aria e acqua», capp. 1, 6 e 7.</p></div>`}
function wbBuild(){const X=XLSX,wb=X.utils.book_new(),add=(n,aoa,w)=>{const ws=X.utils.aoa_to_sheet(aoa);if(w)ws['!cols']=w.map(x=>({wch:x}));X.utils.book_append_sheet(wb,ws,n)},r1=x=>ok(x)?Math.round(x*10)/10:'',r3=x=>ok(x)?Math.round(x*1000)/1000:'',ls=x=>ok(x)?Math.round(x/3.6*10)/10:'';
 const c=S.commessa;add('Commessa',[['Commessa',c.nome],['Cliente',c.cliente],['Impianto',c.impianto],['Indirizzo',c.indirizzo],['Data',c.data],['Direttore operazioni TAB',c.tecnico],['Squadra',c.squadra],['Note',c.note],[],['Strumento','Marca e modello','Matricola','Taratura'],...c.strumenti.map(s=>[s.tipo,s.mod,s.mat,s.tar])],[26,40,18,14]);
 const ck=[['Sezione','Voce','Pronto','Note']];CHECK.forEach(([t,v],gi)=>v.forEach((x,vi)=>{const e=S.check[gi+'_'+vi]||{};ck.push([t,x,e.s||'',e.n||''])}));add('Check list',ck,[34,60,8,40]);
 const ve=[['Sigla','Servizio','Modello','q progetto m³/h','q misurata m³/h','Fonte','Scarto %','Esito (−5/+10)','Δps progetto Pa','Δps misurata Pa','Giri progetto','Giri misurati','V medio','I media A','I targa A','cos φ','P assorbita kW','P targa kW','Giri corretti','P corretta kW','Note']];
 S.vent.forEach(v=>{const k=ventCalc(v);ve.push([v.sig,v.serv,v.mod,r1(num(v.qp)),r1(k.qm),k.fonte,r1(k.sc*100),k.esito===null?'':k.esito?'OK':'Fuori',r1(num(v.psp)),r1(k.dps),r1(num(v.np)),r1(num(v.n)),r1(k.Vm),r1(k.Im),r1(num(v.In)),num(v.cos)||'',r3(k.P),r3(num(v.Pt)),k.esito===false?r1(k.n2):'',k.esito===false?r3(k.P2):'',v.note||''])});add('Ventilatori',ve,[10,16,22,12,12,16,9,12,12,12,10,10,8,8,8,6,10,9,10,10,30]);
 const tv=[['Sigla','Rete','Ramo','Giro','Forma','Dimensioni mm','Area m²','ρ','Punti','Letture','v media m/s','Portata m³/h','Portata L/s','Letture pv Pa']];
 S.trav.forEach(t=>{const k=travCalc(t),R=S.reti.find(r=>r.id===t.rete);tv.push([t.sig,R?R.nome:'',t.ramo||'',t.giro||'',t.forma==='C'?'Circolare':'Rettangolare',t.forma==='C'?'Ø'+(t.D||''):(t.a||'')+'×'+(t.b||''),k.P?r3(k.P.A):'',num(t.rho)||1.2,k.tot||'',k.n||'',r3(k.v),r1(k.q),ls(k.q),(t.let||[]).join(' ')])});add('Traverse',tv,[10,14,10,6,12,12,8,6,6,7,10,12,10,60]);
 const ra=[['Rete','Ramo','Livello','Padre','q progetto m³/h','q progetto L/s','Obiettivo con perdite m³/h','q misurata m³/h','Fonte','Scarto su obiettivo %','Esito ±5%']],te=[['Rete','Terminale','Gruppo','Locale','Classe','N. nel locale','Modello','Metodo','Ak / St m²','q progetto m³/h','q progetto L/s']];
 const ng=Math.max(1,...S.reti.map(r=>r.ngiri||3));for(let g=0;g<ng;g++)te[0].push('Giro '+(g+1)+' m³/h');te[0].push('Finale m³/h','Finale L/s','Scarto %','Tolleranza %','Esito','Avvisi','Foto');
 S.reti.forEach(R=>{const M=modello(R),pr=(num(R.perd)||0)/100;[...M.rami.values()].filter(r=>!r.leaf).sort((a,b)=>a.liv-b.liv||b.qp-a.qp).forEach(r=>{const u=M.unitaDi(r),tg=r.qp*(1+pr),sc=u.qm/tg-1;ra.push([R.nome,r.id,livNome(r),r.padre?r.padre.id:'',r1(r.qp),ls(r.qp),r1(tg),r1(u.qm),u.fonte,r1(sc*100),ok(sc)?(Math.abs(sc)<=.05?'OK':'Fuori'):''])});
  R.tratti.filter(t=>num(t.q)>0).forEach(t=>{const m=t.mis||{},L=lastQ(t),[lo,hi,nl]=tollTerm(R,t),sc=(L.q/num(t.q)-1)*100,rr=M.rOf.get(t.nome),row=[R.nome,t.nome,rr&&rr.padre&&rr.leaf?rr.padre.id:rr?rr.id:'',t.loc||'',TOLL[R.cl||'G'].nome,nl,t.mod||'',METODI[m.met||'bal'],m.met==='ak'?(num(m.Ak)||num(arch(t.mod)?.Ak)||''):m.St||'',r1(num(t.q)),ls(num(t.q))],w=new Set();
   for(let g=0;g<ng;g++){const k=qTerm(t,g);row.push(r1(k.q));if(k.w)w.add(k.w)}
   row.push(r1(L.q),ls(L.q),r1(sc),lo+' / +'+hi,ok(sc)?(sc>=lo&&sc<=hi?'OK':'Fuori'):'',[...w].join('; '),fotoNumeri('term',R.id+'|'+t.nome));te.push(row)})});
 const tr=[['Rete','Tratto','Padre','Tipo','Lato a / Ø mm','Lato b mm','Portata tratto m³/h','Portata terminale m³/h','Terminale','Locale','Quota da m','Quota a m','Tavola','Componente','Descrizione']];
 S.reti.forEach(R=>{const Q=qTratti(R);R.tratti.forEach(t=>{const T=t.geo?S.tav.find(x=>x.id===t.geo.tav):null;tr.push([R.nome,t.nome,t.padre||'',isMont(t)?'Montante':t.inn==='Diritto'?'Prosegue il padre':'Nuovo ramo',t.a||'',t.b||'',r1(Q.get(t.nome)),num(t.q)>0?num(t.q):'',TTIPI[t.tt]||'',t.loc||'',t.z1||'',t.z2||'',T?T.nome:'',t.comp&&t.comp.tipo?(CTIPI[t.comp.tipo]||CTIPI.alt)[0]+(t.comp.sigla?' '+t.comp.sigla:'')+(t.comp.dp?' Δp '+t.comp.dp+' Pa':''):'',t.des||''])})});add('Tratti',tr,[14,10,10,16,10,9,12,12,14,14,8,8,16,22,24]);
 const pd=[['Rete','Tratto','Percorso critico','Portata m³/h','Sezione','L m','Fonte L','v m/s','R Pa/m','Δp distribuita Pa','ζ','Δp concentrate Pa','Δp componenti Pa','Δp terminale Pa','Δp tratto Pa','Δp da UTA Pa','Avvisi']];
 S.reti.forEach(R=>{const D=pdc(R);R.tratti.forEach(t=>{const o=D.out.get(t.nome);pd.push([R.nome,t.nome,D.path.has(t.nome)?'sì':'',r1(o.q),o.sz?o.sz.txt:'',r3(o.L),o.Lf,r3(o.v),r3(o.R1),r1(o.dpd),r3(o.z),r1(o.dpc),r1(o.dpComp),r1(o.dpT),r1(o.tot),r1(o.cum),o.w.join('; ')])});if(D.crit)pd.push([R.nome,'PERCORSO CRITICO fino a '+D.crit.t.nome,'','','','','','','','','','','','','',r1(D.crit.cum),'Prevalenza con margine '+r1(D.prev)+' Pa']);pd.push([])});add('Perdite di carico',pd,[14,10,8,10,10,7,12,7,7,10,6,10,10,10,10,10,30]);
 const co=[['Tipo','Sigla','Riferimento','Grandezza','Valore','Esito']];S.coll.forEach(c=>{const Dd=COLL[c.tipo];if(!Dd)return;Dd.campi.forEach(([k,l])=>{if(c[k])co.push([Dd.nome,c.sigla||'',c.rif||'',l,c[k],''])});collRighe(c).forEach(r=>co.push([Dd.nome,c.sigla||'',c.rif||'',r.n,r.txt,r.es===null?'':r.es?'OK':'Fuori']));if(c.note)co.push([Dd.nome,c.sigla||'',c.rif||'','Note',c.note,''])});add('Collaudo',co,[24,10,18,40,14,8]);
 add('Rami',ra,[14,12,16,12,12,10,14,12,18,12,8]);add('Terminali',te,[14,12,12,14,22,8,18,22,10,10,9].concat(Array(ng).fill(10),[10,9,8,11,7,30,14]));
 const fo=[['N.','File','Collegata a','Tavola','Punto','Nota','Data']];fotoElenco().forEach(x=>{const p=x.f.pin&&S.pin.find(q=>q.id===x.f.pin),t=p&&S.tav.find(q=>q.id===p.tav);fo.push([x.n,x.file,linkNome(x.f),t?t.nome:'',p?pinNum(p):'',x.f.nota||'',dataOra(x.f.ts)])});add('Foto',fo,[5,34,40,20,6,40,14]);
 return X.write(wb,{bookType:'xlsx',type:'array'})}
function fotoElenco(){return S.foto.map((x,i)=>({f:x,n:i+1,file:'foto/F'+String(i+1).padStart(3,'0')+'_'+pulisci(linkNome(x)).slice(0,40)+'.jpg'}))}
function fotoNumeri(k,r){return fotoElenco().filter(x=>x.f.k===k&&x.f.r===r).map(x=>'F'+String(x.n).padStart(3,'0')).join(', ')}
const pulisci=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 ._-]+/g,' ').trim().replace(/\s+/g,'_');
const nomeFile=e=>pulisci(S.commessa.nome||'commessa')+'_TAB_aria_'+today()+'.'+e;
async function tavolaConPunti(T){const b=await DB.getBlob(T.id);if(!b)return null;const bmp=await createImageBitmap(b),c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const x=c.getContext('2d');x.drawImage(bmp,0,0);
 const r=Math.max(14,Math.round(Math.max(c.width,c.height)/110)),col={ok:'#15803d',ko:'#e8251a',na:'#6b7280',nota:'#b45309','':'#1f5fbf'};
 if(S.reti.some(R=>segTav(R,T.id).length)){try{const sv=reteSvg(T,true).replace(/style="[^"]*"/,`width="${c.width}" height="${c.height}"`),u=URL.createObjectURL(new Blob([sv],{type:'image/svg+xml'})),im=new Image();im.src=u;await im.decode();x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u)}catch(_){}}
 S.pin.filter(p=>p.tav===T.id).forEach((p,k)=>{const px=p.x*c.width,py=p.y*c.height;x.fillStyle=col[pinClasse(p)]||col[''];x.strokeStyle='#fff';x.lineWidth=r/5;x.beginPath();x.arc(px,py-r,r,0,7);x.fill();x.stroke();x.fillStyle='#fff';x.font=`bold ${r}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(String(k+1),px,py-r)});
 return new Promise(res=>c.toBlob(res,'image/jpeg',.85))}
async function zipBuild(msg){const z=new JSZip(),man={foto:{},tav:{}};msg('Preparo le tabelle…');z.file(nomeFile('xlsx').replace(/\.xlsx$/,'')+'_tabelle.xlsx',wbBuild());
 const fe=fotoElenco();for(const x of fe){const b=await DB.getBlob(x.f.id);if(b){z.file(x.file,b);man.foto[x.f.id]=x.file}}
 let k=0;for(const T of S.tav){k++;msg(`Tavola ${k} di ${S.tav.length}…`);const b=await DB.getBlob(T.id),base='tavole/T'+String(k).padStart(2,'0')+'_'+pulisci(T.nome).slice(0,40);if(b){z.file(base+'.jpg',b);man.tav[T.id]=base+'.jpg'}const a=await tavolaConPunti(T);if(a)z.file(base+'_punti.jpg',a)}
 msg('Relazione…');try{z.file(nomeFile('docx').replace('.docx','_relazione_bozza.docx'),await wordBuild(msg))}catch(_){}
 S.reti.forEach(R=>{if(R.tratti.length)z.file('calcolatore/'+pulisci(R.nome)+'_rete.json',JSON.stringify(reteJson(R),null,1))});
 z.file('commessa.json',JSON.stringify({...S,_file:man,_app:'TAB aria Greenhaus '+VERSIONE},null,1));
 z.file('LEGGIMI.txt','Pacchetto TAB aria Greenhaus\r\ncommessa.json: dati completi (si reimporta nell\'app)\r\n*_tabelle.xlsx: tabelle di bilanciamento\r\nfoto/: foto numerate (Fxxx), elencate nel foglio Foto\r\ntavole/: tavole originali e con i punti numerati\r\n');
 msg('Comprimo…');return z.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:5}})}
async function consegna(blob,name){const fl=new File([blob],name,{type:blob.type||'application/octet-stream'});
 if(navigator.canShare&&navigator.canShare({files:[fl]})){try{await navigator.share({files:[fl],title:name});return 'condiviso'}catch(e){if(e.name==='AbortError')return 'annullato'}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return 'scaricato'}
async function importa(file){const m=t=>{const e=$('expMsg');if(e)e.textContent=t};try{
 if(/\.zip$/i.test(file.name)){const z=await JSZip.loadAsync(file),j=JSON.parse(await z.file('commessa.json').async('string')),man=j._file||{foto:{},tav:{}};delete j._file;delete j._app;
  for(const [id,path] of Object.entries({...man.foto,...man.tav})){const e=z.file(path);if(e)await DB.putBlob(id,await e.async('blob'))}
  await caricaCommessa(j);m('Pacchetto importato.')}
 else{const j=JSON.parse(await file.text());if(Array.isArray(j.tratti)){importaRete(j);return}if(!j.commessa)throw new Error('file non riconosciuto');await caricaCommessa(j)}}catch(e){m('Import non riuscito: '+e.message)}}
async function caricaCommessa(j){j.id=j.id||uid();const esiste=index.some(x=>x.id===j.id);const fai=async()=>{S=fix(j);storiaReset();await DB.put(JSON.parse(JSON.stringify(S)));upIndex();curRete=0;curTav=null;render()};
 if(esiste)conferma('Commessa già presente','Sul telefono c\'è già «'+j.commessa.nome+'». Sostituirla con quella del file?',fai);else await fai()}
function importaRete(j){S.reti.push({id:uid(),nome:(j.rete||'Rete')+(j.titolo?' – '+j.titolo:''),tipo:j.rete==='Ripresa'?'Ripresa':'Mandata',perd:'',cl:'G',ngiri:3,ref:{},met:'prop',
 tratti:j.tratti.map(t=>({nome:t.tratto,padre:t.padre||'',inn:t.innesto==='Diritto'?'Diritto':'Derivazione',des:t.descrizione||'',a:t.a??'',b:t.b??'',q:t.q_term??'',mod:t.terminale||''}))});curRete=S.reti.length-1;tab='rete';save();render()}

/* ============ azioni ============ */
let fileUso='';
const ACT={
 chiudi:()=>{chiudi();return 'no'},okConf:()=>{const fn=conferma.fn;chiudi();fn&&fn();return 'no'},
 guida:(i,b)=>{vai('guida',b.dataset.g);return 'no'},gvai:(i,b)=>{$('g-'+b.dataset.g)?.scrollIntoView();return 'no'},vaiExport:()=>{vai('export');return 'no'},
 addStr:()=>S.commessa.strumenti.push({}),delStr:i=>S.commessa.strumenti.splice(i,1),
 addRete:()=>{S.reti.push({id:uid(),nome:'Rete '+(S.reti.length+1),tipo:'Mandata',perd:'',cl:'G',tratti:[],ngiri:3,ref:{},met:'prop'});curRete=S.reti.length-1},
 delRete:()=>{conferma('Eliminare la rete?','Si perdono tratti e misure ai terminali di «'+S.reti[curRete].nome+'».',()=>{S.reti.splice(curRete,1);curRete=0;save();render()});return 'no'},
 impRete:()=>{fileUso='json';$('fileIn').accept='.json,application/json';$('fileIn').click();return 'no'},
 impZip:()=>{fileUso='zip';$('fileIn').accept='.zip,.json,application/zip,application/json';$('fileIn').click();return 'no'},
 impTav:()=>{fileUso='tav';$('fileIn').accept='application/pdf,image/*';$('fileIn').click();return 'no'},
 addTr:()=>{const R=S.reti[curRete],last=R.tratti[R.tratti.length-1];R.tratti.push({nome:'',padre:last?last.nome:'',inn:'Derivazione'})},delTr:i=>S.reti[curRete].tratti.splice(i,1),
 addVent:()=>S.vent.push({id:uid(),sig:'UTA '+(S.vent.length+1),V:[],I:[]}),
 delVent:i=>{conferma('Eliminare il ventilatore?','Le misure inserite andranno perse.',()=>{S.vent.splice(i,1);save();render()});return 'no'},
 addTrav:()=>S.trav.push({id:uid(),sig:'T'+(S.trav.length+1),rete:S.reti[curRete]?.id||'',forma:'R',giro:'1',let:[]}),
 dupTrav:i=>{const o=S.trav[i],g=(num(o.giro)||1)+1;S.trav.splice(i+1,0,{...o,id:uid(),sig:o.sig+'·'+g,giro:String(g),let:[]})},
 delTrav:i=>{conferma('Eliminare la traversa?','Le letture inserite andranno perse.',()=>{S.trav.splice(i,1);save();render()});return 'no'},
 addGiro:()=>{const R=S.reti[curRete];R.ngiri=(R.ngiri||3)+1},delGiro:()=>{const R=S.reti[curRete];R.ngiri=Math.max(1,(R.ngiri||3)-1)},
 addArc:()=>S.archivio.push({prod:'Officine Volta'}),delArc:i=>S.archivio.splice(i,1),
 setRef:(i,b)=>{S.reti[curRete].ref[b.dataset.g]=b.dataset.m},
 fotoEl:(i,b)=>{dlgFotoElemento(b.dataset.k,b.dataset.r,'Foto · '+(b.dataset.k==='check'?'Check list':refNome(b.dataset.k,b.dataset.r)));return 'no'},
 scatta:(i,b)=>{prendiFoto({k:b.dataset.k,r:b.dataset.r,pin:b.dataset.pin||null},false);return 'no'},
 galleria:(i,b)=>{prendiFoto({k:b.dataset.k,r:b.dataset.r,pin:b.dataset.pin||null},true);return 'no'},
 fotoApri:(i,b)=>{dlgFoto(b.dataset.id);return 'no'},
 fotoDel:(i,b)=>{const id=b.dataset.id;conferma('Eliminare la foto?','La foto viene cancellata dal telefono.',async()=>{S.foto=S.foto.filter(x=>x.id!==id);save();render()});return 'no'},
 tavAdd:()=>{tavMode=tavMode==='add'?'vedi':'add'},
 modo:(i,b)=>{const m=b.dataset.m;tavMode=tavMode===m?'vedi':m;scalaP=null;if(tavMode!=='draw')drawFrom=null;if(tavMode!=='base')baseCur=null;return 'r'},
 fineLinea:()=>{drawFrom=null;aggiornaTav();return 'no'},
 reteJson:()=>{const R=S.reti[curRete],j=reteJson(R),m=j.tratti.length>140?' Attenzione: '+j.tratti.length+' tratti, il calcolatore ne gestisce 140 per file: la rete va divisa.':'';consegna(new Blob([JSON.stringify(j,null,1)],{type:'application/json'}),pulisci(S.commessa.nome+'_'+R.nome)+'_rete.json').then(r=>{if(m)mostra('File '+r+'.'+m)});return 'no'},
 scalaOk:(i,b)=>{const m=num($('scalaM').value),T=S.tav.find(t=>t.id===curTav);if(T&&m>0){T.scala=String(m/num(b.dataset.px));tavMode='vedi'}chiudi();save();return 'no'},
 critTog:(i,b)=>{const R=S.reti[curRete];R.mostraCrit=b.checked;save();return 'no'},
 collAdd:()=>{S.coll.push({id:uid(),tipo:$('collTipo').value,sigla:''})},
 collDel:i=>{conferma('Eliminare la scheda?','I dati della scheda andranno persi.',()=>{S.coll.splice(i,1);save();render()});return 'no'},
 collComp:()=>{let n=0;S.reti.forEach(R=>R.tratti.forEach(t=>{const k=t.comp&&COMP2COLL[t.comp.tipo];if(!k)return;const rif=R.nome+' / '+t.nome;if(S.coll.some(c=>c.rif===rif))return;S.coll.push({id:uid(),tipo:k,sigla:t.comp.sigla||'',rif,dpa:k==='bat'?t.comp.dp||'':undefined,dp:k==='fil'?t.comp.dp||'':undefined});n++}));if(!n)mostra('Nessun componente nuovo da trasformare in scheda: disegna batterie, recuperatori, regolatori, filtri o tagliafuoco sulle tavole.')},
 word:()=>{const m=t=>{const e=$('expMsg');if(e)e.textContent=t};wordBuild(m).then(b=>consegna(b,nomeFile('docx').replace('.docx','_relazione.docx'))).then(r=>m('Relazione '+r+'.')).catch(e=>m('Relazione non riuscita: '+e.message));return 'no'},
 baseChiudi:()=>{const T=S.tav.find(t=>t.id===curTav);if(T)chiudiBase(T);return 'no'},
 baseAnn:()=>{if(baseCur&&baseCur.pts.length)baseCur.pts.pop();return 'r'},
 ruota:(i,b)=>{const T=S.tav.find(t=>t.id===curTav);if(T)ruotaTav(T,+b.dataset.d);return 'no'},
 tavVuota:()=>{tavolaVuota();return 'no'},
 poliDel:(i,b)=>{const T=S.tav.find(t=>t.id===curTav);if(T)T.poli=(T.poli||[]).filter(p=>p.id!==b.dataset.id);chiudi();save();return 'no'},
 menu:(i,b)=>{const fn=menuAz[b.dataset.k];lp.fired=0;$('dlg').classList.remove('on');dlgRefresh=null;fn&&fn();return 'no'},
 montOk:(i,b)=>{const R=S.reti.find(r=>r.id===b.dataset.r);if(!R)return 'no';const arr=$('montArr').value,x=+b.dataset.x,y=+b.dataset.y;
  const t={nome:nuovoNome(R,'MT'),padre:b.dataset.n,inn:'Derivazione',a:$('montA').value,b:$('montB').value,z1:$('montZ1').value,z2:$('montZ2').value,geo:{tav:curTav,x1:x,y1:y,x2:x,y2:y,mont:{tav:arr||null,x,y}}};
  if(!t.z2&&arr){const T=S.tav.find(q=>q.id===arr);if(T&&T.quota!=null)t.z2=T.quota}
  R.tratti.push(t);ultimi.push([R.id,t.nome]);drawFrom=null;$('dlg').classList.remove('on');dlgRefresh=null;
  if(arr){curTav=arr;tavMode='montArr:'+R.id+'|'+t.nome}else tavMode='vedi';save();render();return 'no'},
 montQui:(i,b)=>{const R=S.reti.find(r=>r.id===b.dataset.r),t=R&&R.tratti.find(q=>q.nome===b.dataset.n);if(!t)return 'no';t.geo.mont.tav=curTav;const T=S.tav.find(q=>q.id===curTav);if(!t.z2&&T&&T.quota!=null)t.z2=T.quota;drawRete=R.id;tavMode='montArr:'+R.id+'|'+t.nome},
 montConf:()=>{const [rid,n]=tavMode.slice(8).split('|'),R=S.reti.find(q=>q.id===rid),t=R&&R.tratti.find(q=>q.nome===n);if(t){drawRete=R.id;const E=fine(t);drawFrom={...E,padre:t.nome}}tavMode='draw';return 'r'},
 compApri:(i,b)=>{const R=S.reti.find(r=>r.id===b.dataset.r);dlgComp(R,b.dataset.n);return 'no'},
 serrSugg:(i,b)=>{const R=S.reti.find(r=>r.id===b.dataset.r),t=R&&R.tratti.find(q=>q.nome===b.dataset.n);if(t&&t.comp){t.comp.sa=b.dataset.sa;if(b.dataset.sb)t.comp.sb=b.dataset.sb}},
 compDel:(i,b)=>{const R=S.reti.find(r=>r.id===b.dataset.r),t=R&&R.tratti.find(q=>q.nome===b.dataset.n);if(t)delete t.comp;chiudi();save();return 'no'},
 addReteDis:()=>{S.reti.push({id:uid(),nome:'Rete '+(S.reti.length+1),tipo:'Mandata',perd:'',cl:'G',tratti:[],ngiri:3,ref:{},met:'prop'});curRete=S.reti.length-1;drawRete=S.reti[curRete].id;tavMode='draw';drawFrom=null},
 annulla:()=>{const u=ultimi.pop();if(!u)return 'r';const R=S.reti.find(r=>r.id===u[0]);if(!R)return 'r';const t=R.tratti.find(q=>q.nome===u[1]);if(t&&!R.tratti.some(c=>c.padre===t.nome)){R.tratti.splice(R.tratti.indexOf(t),1);const p=t.padre?R.tratti.find(q=>q.nome===t.padre):null;drawFrom=p&&p.geo?{...fine(p),padre:p.nome}:null}},
 vaiRete:()=>{const k=S.reti.findIndex(r=>r.id===drawRete);if(k>=0)curRete=k;vai('rete');return 'no'},
 contDa:(i,b)=>{const R=S.reti.find(r=>r.id===drawRete),t=R&&R.tratti.find(q=>q.nome===b.dataset.n);if(t&&t.geo){const E=fine(t);curTav=E.tav;drawFrom={...E,padre:t.nome};tavMode='draw'}chiudi();return 'no'},
 delTratto:(i,b)=>{const R=S.reti.find(r=>r.id===drawRete),n=b.dataset.n,via=new Set([n]);let ch=true;while(ch){ch=false;R.tratti.forEach(t=>{if(!via.has(t.nome)&&via.has(t.padre)){via.add(t.nome);ch=true}})}
  conferma('Eliminare il tratto?',via.size>1?`Vengono eliminati ${via.size} tratti (${[...via].join(', ')}) con le loro misure.`:'Il tratto '+n+' viene eliminato con le sue misure.',()=>{R.tratti=R.tratti.filter(t=>!via.has(t.nome));drawFrom=null;save();render()});return 'no'},zoom:(i,b)=>{zoom=Math.min(6,Math.max(1,zoom*num(b.dataset.z)));return 'r'},
 tavDel:()=>{const T=S.tav.find(t=>t.id===curTav);conferma('Eliminare la tavola?','«'+T.nome+'» e i suoi punti vengono eliminati; le foto restano.',async()=>{const ids=S.pin.filter(p=>p.tav===T.id).map(p=>p.id);S.pin=S.pin.filter(p=>p.tav!==T.id);S.foto.forEach(x=>{if(ids.includes(x.pin))x.pin=null});S.tav=S.tav.filter(t=>t.id!==T.id);await DB.delBlob(T.id);curTav=null;save();render()});return 'no'},
 pinApri:(i,b)=>{dlgPin(b.dataset.id);return 'no'},pinMove:(i,b)=>{tavMode='move:'+b.dataset.id;chiudi();return 'no'},
 pinDel:(i,b)=>{const id=b.dataset.id;S.pin=S.pin.filter(p=>p.id!==id);S.foto.forEach(x=>{if(x.pin===id)x.pin=null});chiudi();save();return 'no'},
 esempio:()=>{S=esempio();storiaReset();upIndex()},
 delCom:()=>{conferma('Eliminare la commessa?','«'+S.commessa.nome+'» viene cancellata da questo telefono, con foto e tavole. Esporta prima il pacchetto se ti serve.',async()=>{const id=S.id;for(const x of S.foto)await DB.delBlob(x.id);for(const t of S.tav)await DB.delBlob(t.id);await DB.del(id);index=index.filter(x=>x.id!==id);if(index.length)await apri(index[0].id);else{S=blank();upIndex();render()}});return 'no'},
 xls:()=>{consegna(new Blob([wbBuild()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),nomeFile('xlsx')).then(r=>{$('expMsg').textContent='Excel '+r+'.'});return 'no'},
 zip:()=>{const m=t=>{const e=$('expMsg');if(e)e.textContent=t};zipBuild(m).then(b=>consegna(b,nomeFile('zip'))).then(r=>{if(r!=='annullato'){S.exp=Date.now();save()}m('Pacchetto '+r+'.');banner()}).catch(e=>m('Export non riuscito: '+e.message));return 'no'}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const r=ACT[b.dataset.act](+b.dataset.i,b);if(r!=='no'){if(r!=='r')save();render()}});
$('fileIn').addEventListener('change',async e=>{const fl=[...e.target.files];e.target.value='';for(const file of fl){if(fileUso==='tav')await importaTavola(file);else await importa(file)}});
$('selCom').addEventListener('change',e=>apri(e.target.value));
$('btnNew').onclick=()=>{S=blank();storiaReset();S.creato=Date.now();upIndex();vai('commessa');save()};

function esempio(){const s=blank();s.creato=Date.now();s.commessa={...s.commessa,nome:'Esempio – Uffici piano primo',cliente:'Esempio',impianto:'UTA 1 mandata',note:'Dati di esempio: M2 già tarato al secondo giro, M3 solo primo giro.',strumenti:[{tipo:'Balometro',mod:'(esempio)'},{tipo:'Micromanometro con Pitot',mod:'(esempio)'}]};
 const T=[{nome:'M1',padre:'',inn:'Derivazione',a:'630',b:'400',des:'Principale da UTA 1'},{nome:'M2',padre:'M1',inn:'Derivazione',a:'400',b:'300',des:'Secondario'},{nome:'M3',padre:'M1',inn:'Derivazione',a:'400',b:'300',des:'Secondario'}];
 [['M2',[['D1','Ufficio 101',400,[352,398]],['D2','Ufficio 101',400,[371,401]],['D3','Ufficio 102',450,[455,441]],['D4','Ufficio 103',550,[612,560]]]],['M3',[['D5','Sala riunioni',600,[648]],['D6','Sala riunioni',600,[590]],['D7','Corridoio',300,[351]],['D8','Ufficio 104',300,[318]]]]].forEach(([p,ts])=>ts.forEach(([n,loc,q,l])=>T.push({nome:n,padre:p,inn:'Derivazione',q:String(q),loc,mod:'DF 600',mis:{met:'bal',let:l.map(String)}})));
 s.vent=[{id:uid(),sig:'UTA 1',serv:'Mandata uffici',qp:'3600',psp:'450',np:'1450',Pt:'1.5',In:'3.4',V:['398','401','399'],I:['2.6','2.7','2.6'],cos:'0.82',n:'1450',pa:'-120',pm:'330',qm:'3695'}];
 s.reti=[{id:uid(),nome:'Mandata UTA 1',tipo:'Mandata',perd:'2',cl:'G',uta:'UTA 1',tratti:T,ngiri:3,ref:{},met:'prop'}];return s}

/* ============ avvio ============ */
let instEv=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;$('btnInst').hidden=false});
$('btnInst').onclick=async()=>{if(!instEv)return;instEv.prompt();await instEv.userChoice;instEv=null;$('btnInst').hidden=true};
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.some(t=>t[0]===h)&&h!==tab)vai(h)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){clearTimeout(save.t);scrivi()}});
(async function boot(){
 try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(_){}
 try{const all=await DB.all();index=all.map(x=>({id:x.id,nome:x.commessa?.nome,upd:x.upd||0}));const cur=localStorage.getItem('tab-cur'),c=all.find(x=>x.id===cur)||all.sort((a,b)=>(b.upd||0)-(a.upd||0))[0];if(c)S=fix(c);tab=localStorage.getItem('tab-tab')||tab}catch(e){mostra('Archivio del telefono non disponibile: '+e.message)}
 const h=location.hash.slice(1);if(TABS.some(t=>t[0]===h))tab=h;
 drawSel();storiaReset();render();banner();
 $('btnUndo').onclick=()=>annullaRipeti(-1);$('btnRedo').onclick=()=>annullaRipeti(1);
 addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){e.preventDefault();annullaRipeti(e.shiftKey?1:-1)}});
 if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){const prima=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').catch(()=>{});let ric=!prima;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(ric)return;ric=true;const b=$('banner');b.hidden=false;b.innerHTML='App aggiornata. <button class="sm" onclick="location.reload()">Ricarica</button>'})}
})();
