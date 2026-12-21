/* Guida alle misure: testi riscritti dal volume AiCARR (capp. 1, 6, 7) e schemi originali */
'use strict';
const SV=(vb,body)=>`<svg viewBox="${vb}" class="fig" role="img" xmlns="http://www.w3.org/2000/svg"><defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e8251a"/></marker></defs>${body}</svg>`;
const T=(x,y,s,o='')=>`<text x="${x}" y="${y}" ${o}>${s}</text>`;

const GUIDA=[
{id:'tronchi',tit:'Come si chiamano i tratti della rete',fig:SV('0 0 360 230',`
<g fill="none" stroke="currentColor" stroke-width="2">
<rect x="150" y="8" width="60" height="28" rx="4"/><path d="M180 36V70M60 70H300M60 70V110M300 70V110M30 110H100M30 110V140M100 110V140M260 110H330M260 110V140M330 110V140M200 70V100M200 100V150M200 150H240M240 150V175M200 150V175"/></g>
<g fill="#e8251a"><circle cx="30" cy="146" r="6"/><circle cx="100" cy="146" r="6"/><circle cx="260" cy="146" r="6"/><circle cx="330" cy="146" r="6"/><circle cx="200" cy="181" r="6"/><circle cx="240" cy="181" r="6"/></g>
<g font-size="11" fill="currentColor">${T(158,27,'UTA / vent.')}${T(186,58,'principale')}${T(18,64,'secondario')}${T(305,64,'secondario')}${T(30,104,'diramazione')}${T(262,104,'diramazione')}${T(205,128,'sottodiram.')}${T(140,200,'stacchi = terminali (in rosso)')}</g>`),
 txt:`<p><b>Principale</b>: porta tutta la portata del ventilatore. <b>Secondario</b>: parte dal principale e alimenta due o più diramazioni. <b>Diramazione</b>: parte da un secondario e alimenta due o più sottodiramazioni. <b>Sottodiramazione</b>: alimenta due o più stacchi. <b>Stacco</b>: il condotto che serve un solo terminale.</p><p>L'app ricava questi livelli da sola dalla scheda Rete: un tratto «Diritto» prosegue il condotto del padre, un tratto «Derivazione» apre un ramo nuovo.</p>`},

{id:'innesti',tit:'«Nuovo ramo» o «Prosegue il padre»?',fig:SV('0 0 360 175',`
<rect x="4" y="22" width="40" height="34" rx="4" fill="none" stroke="currentColor" stroke-width="2"/>${T(10,43,'UTA','font-size="11" fill="currentColor"')}
<g fill="none" stroke-linecap="round"><path d="M44 39H150" stroke="currentColor" stroke-width="14"/><path d="M150 39H270" stroke="#1f5fbf" stroke-width="10"/><path d="M270 39H340" stroke="#1f5fbf" stroke-width="6"/>
<path d="M150 46V110M270 42V110M340 42V110" stroke="#e8251a" stroke-width="5"/></g>
<g fill="currentColor"><rect x="136" y="110" width="28" height="8"/><rect x="256" y="110" width="28" height="8"/><rect x="326" y="110" width="28" height="8"/></g>
<g font-size="11" fill="currentColor">${T(70,20,'M1')}${T(190,20,'M2')}${T(292,20,'M3')}${T(158,90,'D1')}${T(278,90,'D2')}${T(312,90,'D3')}</g>
<g font-size="10" fill="currentColor">${T(4,140,'nero: M1 nuovo ramo (radice)')}${T(4,154,'blu: M2 e M3 proseguono il padre (Diritto)')}${T(4,168,'rosso: D1, D2, D3 nuovi rami (Derivazione)')}</g>`),
 txt:`<p>Ogni riga della scheda Rete è un tratto di canale <b>da un nodo al successivo</b>, cioè fino al prossimo stacco. Per ogni tratto indichi il padre, cioè il tratto da cui arriva l'aria, e come ne esce:</p>
<ul><li><b>Nuovo ramo (Derivazione)</b>: il tratto si stacca di lato dal padre, con un raccordo a T o a stacco. Ha la sua serranda di taratura e va bilanciato rispetto agli altri rami.</li><li><b>Prosegue il padre (Diritto)</b>: è <b>lo stesso condotto</b> che continua dopo uno stacco, spesso con una sezione più piccola. Non è un ramo nuovo: per il bilanciamento M1, M2 e M3 sono un'unica dorsale.</li></ul>
<table class="mini"><tr><th>Tratto</th><th>Padre</th><th>Tipo</th><th>Portata</th></tr><tr><td>M1</td><td>–</td><td>Nuovo ramo</td><td>–</td></tr><tr><td>D1</td><td>M1</td><td>Nuovo ramo</td><td>q del diffusore</td></tr><tr><td>M2</td><td>M1</td><td>Prosegue il padre</td><td>–</td></tr><tr><td>D2</td><td>M2</td><td>Nuovo ramo</td><td>q del diffusore</td></tr><tr><td>M3</td><td>M2</td><td>Prosegue il padre</td><td>–</td></tr><tr><td>D3</td><td>M3</td><td>Nuovo ramo</td><td>q del diffusore</td></tr></table>
<p>Se in dubbio: c'è un raccordo laterale con la sua serranda? Allora è un nuovo ramo. Il canale va avanti dritto dopo lo stacco? Allora prosegue il padre. Se disegni il terminale in fondo alla dorsale, anche quello può essere scritto come nuovo ramo dell'ultimo tratto.</p>`},

{id:'disegno',tit:'Disegnare la rete sulla tavola',fig:SV('0 0 360 150',`
<g fill="none" stroke-linecap="round"><path d="M30 40H170" stroke="#1f5fbf" stroke-width="7"/><path d="M170 40H300" stroke="#1f5fbf" stroke-width="7"/><path d="M110 40V110M240 40V110" stroke="#1f5fbf" stroke-width="4"/></g>
<circle cx="30" cy="40" r="9" fill="#1f5fbf"/><g fill="#6b7280"><rect x="102" y="104" width="16" height="16"/><rect x="232" y="104" width="16" height="16"/><rect x="292" y="32" width="16" height="16"/></g>
<g font-size="11" fill="currentColor">${T(14,22,'1. tocca l\'UTA')}${T(150,22,'2. tocca la fine')}${T(120,80,'3. tocca la dorsale')}${T(120,94,'e poi il terminale')}${T(250,80,'stacco')}${T(30,140,'«Fine linea» stacca la penna; «Seleziona tratto» apre i dati')}</g>`),
 txt:`<p>La rete si disegna <b>da monte verso valle</b>: si parte dall'UTA e si segue l'aria. Su ogni canale compaiono il nome e la portata del tratto, cioè la somma dei terminali a valle, che cala allontanandosi dall'UTA. Blu la mandata, arancio la ripresa.</p><ol><li>Carica le tavole, una per piano, e scrivi per ognuna la <b>quota del piano</b> rispetto al riferimento (per esempio −3,00, 0,00, +3,50). Con «Ruota ↻ / ↺» giri la tavola di 90°: rete, punti e contorni ruotano con lei.</li><li>Senza pianta: «Tavola vuota» crea un foglio quadrettato e <b>Disegna la base</b> traccia perimetro e locali come poligonali rettilinee. Tocca i vertici uno dopo l'altro; tocca di nuovo il primo (cerchio rosso) o «Chiudi contorno» per chiudere, poi dai il nome del locale. I vertici si agganciano a quelli già disegnati e si allineano a quelli vicini. Funziona anche sopra una pianta caricata.</li><li>Scegli la rete e tocca <b>Disegna canali</b>: tocca l'UTA, poi ogni punto in cui il canale gira o finisce. «Fine linea» stacca la penna. Ingrandisci con «Zoom +».</li><li>Poi <b>tieni premuto</b> (o tasto destro) su un punto della rete, oppure usa «Inserisci elementi» e tocca: si apre il menu con quello che si può mettere lì:<ul><li>su un canale: diffusore o bocchetta <b>sul canale</b>, montante (stacco), componente in linea (batteria, serranda, silenziatore, filtro, regolatore…), stacco per disegnare un ramo;</li><li>alla fine di un canale: terminale in fondo, terminale a stacco, montante, continua a disegnare;</li><li>su un terminale o un montante: dati e misure, foto, spostamento dell'arrivo.</li></ul></li><li><b>Montante</b>: scegli il piano di arrivo, che deve essere un'altra tavola, e le quote. Se quella tavola non è ancora caricata, scegli «Da collocare»: quando la carichi, in alto compare «Arriva su questa tavola». L'arrivo viene messo nello stesso punto della pianta di partenza; se serve lo sposti, poi «Va bene così» e prosegui il disegno di quel piano.</li><li>Completa lati e portate nella <b>Tabella dei tratti</b> (scheda Rete) o toccando i singoli elementi.</li></ol><p>L'app decide se un tratto «prosegue il padre» o è un «nuovo ramo»; si corregge nella tabella. Nel pacchetto esportato ogni tavola ha la rete disegnata con nomi e portate, e l'Excel ha il foglio Tratti con montanti, quote e componenti.</p>`},

{id:'sezione',tit:'Dove fare la sezione di misura nel canale',fig:SV('0 0 360 150',`
<g fill="none" stroke="currentColor" stroke-width="2"><path d="M10 40H250Q290 40 290 80V140M10 100H230Q240 100 240 110V140"/></g>
<path d="M20 70H70" stroke="currentColor" stroke-width="1.5" marker-end="url(#ar)"/>
<g stroke="#e8251a" stroke-width="3"><path d="M120 34V106"/></g>${T(108,26,'misura','font-size="11" fill="#e8251a"')}
<g stroke="currentColor" stroke-width="1" marker-start="url(#ar)" marker-end="url(#ar)"><path d="M14 122H118"/><path d="M124 122H228"/></g>
<g font-size="11" fill="currentColor">${T(30,138,'≥ 10 De a monte')}${T(140,138,'≥ 5 De a valle')}${T(262,16,'curva, stacco,')}${T(262,30,'serranda…')}</g>`),
 txt:`<p>Scegli un tratto <b>diritto e di sezione costante</b>, lontano da curve, stacchi, serrande e cambi di sezione: circa <b>10 diametri equivalenti a monte e 5 a valle</b>. Se non c'è spazio, serve un raddrizzatore di filetti. La presa va dove c'è posto per il tubo di Pitot <b>e per chi misura</b>.</p><p>Le prese andrebbero previste già in progetto: dopo, spesso non si trova più un punto adatto. Misura le dimensioni <b>interne</b> del canale e attento all'isolamento interno, che può intasare le prese del Pitot.</p>`},

{id:'pitot',tit:'Tubo di Pitot e manometro differenziale',fig:SV('0 0 360 175',`
<g fill="none" stroke="currentColor" stroke-width="2"><path d="M10 80H350M10 160H350"/></g>
<path d="M24 120H84" stroke="currentColor" stroke-width="1.5" marker-end="url(#ar)"/>${T(24,112,'flusso','font-size="11" fill="currentColor"')}
<g fill="none" stroke="#e8251a" stroke-width="4" stroke-linecap="round"><path d="M140 120H200V40"/></g>
<g fill="none" stroke="currentColor" stroke-width="1.5"><path d="M197 40V28H240M203 40V34H240"/><rect x="240" y="8" width="112" height="52" rx="6"/></g>
<g font-size="11" fill="currentColor">${T(112,146,'punta verso il flusso')}${T(208,70,'+ totale')}${T(208,98,'− statica')}${T(248,30,'pv = pt − ps')}${T(248,48,'v = √(2·pv/ρ)')}</g>`),
 txt:`<p>La punta va <b>allineata al flusso</b>: la pressione totale tollera circa 8° di errore di allineamento, la statica è molto più sensibile. Collega la presa totale al «+» e la statica al «−» del manometro: leggi così la pressione dinamica pv.</p><p>Velocità: v = √(2·pv/ρ), circa 1,29·√pv con ρ = 1,2 kg/m³. Nel canale la velocità cala dal centro verso le pareti, per questo si fa una <b>traversa</b> di più punti e se ne fa la media. Le letture negative contano come zero, ma restano nella media. Precisione realistica ±10% sopra 3 m/s; con velocità basse serve un micromanometro a scala adatta.</p>`},

{id:'trav-rett',tit:'Traversa in un canale rettangolare',fig:SV('0 0 360 200',`
<rect x="60" y="20" width="240" height="140" fill="none" stroke="currentColor" stroke-width="2"/>
<g stroke="currentColor" stroke-dasharray="3 3" stroke-width=".8">${[1,2,3,4,5,6].map(i=>`<path d="M${60+i*240/7} 20V160"/>`).join('')}${[1,2,3].map(i=>`<path d="M60 ${20+i*35}H300"/>`).join('')}</g>
<g fill="#e8251a">${[0,1,2,3,4,5,6].map(i=>[0,1,2,3].map(j=>`<circle cx="${60+(i+.5)*240/7}" cy="${20+(j+.5)*35}" r="4"/>`).join('')).join('')}</g>
<g fill="currentColor">${[0,1,2,3,4,5,6].map(i=>`<rect x="${60+(i+.5)*240/7-4}" y="12" width="8" height="8"/>`).join('')}</g>
<g font-size="11" fill="currentColor">${T(70,8,'fori per il Pitot sul lato a (uno per colonna)')}${T(60,178,'passo ≤ 150 mm, metà passo dai bordi')}${T(60,194,'esempio 1000 × 500: 7 × 4 = 28 letture')}${T(306,94,'b')}${T(176,172,'a')}</g>`),
 txt:`<p>Dividi la sezione in <b>aree uguali</b> e misura al centro di ciascuna: almeno <b>16 letture</b>, con distanza fra i punti non oltre <b>150 mm</b>. I fori vanno sul lato maggiore; in ogni foro il Pitot scende alle profondità indicate dalle righe della griglia.</p><p>L'app calcola da sola numero e posizione dei punti (in mm dal bordo) quando inserisci i lati interni. Finita la misura, chiudi i fori con tappi o con una piastrina con guarnizione.</p>`},

{id:'trav-circ',tit:'Traversa in un canale circolare',fig:SV('0 0 360 220',`
<circle cx="120" cy="110" r="90" fill="none" stroke="currentColor" stroke-width="2"/>
<g stroke="currentColor" stroke-dasharray="3 3" stroke-width=".8"><path d="M30 110H210M120 20V200"/></g>
<g fill="#e8251a">${[.032,.105,.194,.323,.677,.806,.895,.968].map(k=>`<circle cx="${30+k*180}" cy="110" r="4"/><circle cx="120" cy="${20+k*180}" r="4"/>`).join('')}</g>
<g fill="currentColor"><rect x="22" y="106" width="8" height="8"/><rect x="116" y="200" width="8" height="8"/></g>
<g font-size="11" fill="currentColor">${T(230,40,'due diametri a 90°')}${T(230,60,'Ø ≤ 225: 6 punti')}${T(230,76,'Ø ≤ 300: 8 punti')}${T(230,92,'Ø ≤ 900: 10 punti')}${T(230,112,'(per diametro)')}${T(230,140,'distanza dal bordo')}${T(230,156,'= fattore × Ø')}${T(230,172,'(Tab. 1.1)')}</g>`),
 txt:`<p>Si misura su <b>due diametri perpendicolari</b>, nei centri di corone circolari di area uguale. I punti per diametro dipendono dal diametro: 6 fino a 225 mm, 8 fino a 300 mm, 10 fino a 900 mm. L'app mostra le distanze dal bordo in mm.</p>
<table class="mini"><tr><th>Punti</th><th>Fattori × Ø</th></tr><tr><td>6</td><td>0,043 · 0,146 · 0,296 · 0,704 · 0,854 · 0,957</td></tr><tr><td>8</td><td>0,032 · 0,105 · 0,194 · 0,323 · 0,677 · 0,806 · 0,895 · 0,968</td></tr><tr><td>10</td><td>0,026 · 0,082 · 0,146 · 0,226 · 0,342 · 0,658 · 0,774 · 0,854 · 0,918 · 0,974</td></tr></table>`},

{id:'anemometro',tit:'Anemometro a ventolina su griglie e bocche',fig:SV('0 0 360 190',`
<rect x="40" y="30" width="150" height="120" fill="none" stroke="currentColor" stroke-width="2"/>
<g stroke="currentColor" stroke-width="1">${[1,2,3,4,5,6,7].map(i=>`<path d="M40 ${30+i*15}H190"/>`).join('')}</g>
<circle cx="115" cy="90" r="26" fill="none" stroke="#e8251a" stroke-width="3"/><path d="M141 90H250" stroke="#e8251a" stroke-width="3"/>
<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="300" cy="60" r="12"/><path d="M300 72V130M300 130L285 175M300 130L315 175M300 90L250 90"/></g>
<g font-size="11" fill="currentColor">${T(40,20,'appoggiato alle alette, perpendicolare al flusso')}${T(200,120,'prolunga:')}${T(200,134,'il corpo resta')}${T(200,148,'fuori dal getto')}${T(40,170,'letture di almeno 10 s, più posizioni')}</g>`),
 txt:`<p>Appoggia l'anemometro alle alette, <b>perpendicolare al flusso</b>; sulle bocche senza alette usa una guida (anche un filo di ferro) per tenerlo in posizione. Il corpo non deve ostacolare l'aria: con griglie grandi usa un'impugnatura con prolunga. Fai <b>più letture di almeno 10 secondi</b> su tutta la superficie e usa la velocità media.</p>
<p><b>Ripresa</b> (6.15): V = 0,85 · Kvr · Ksr · v · St. Vale con lato minore ≥ 100 mm, superficie totale fino a 0,37 m² (oltre si usa Ksr), area netta ≥ 60% della totale, tronchetto ≥ 50 mm, v fra 2 e 7,6 m/s (sotto si usa Kvr: 1,07 a 1 m/s, 1,03 a 1,5 m/s).</p>
<p><b>Mandata</b> (6.16): V = 1,03 · Kvm · v · (St + Sn)/2. Vale con lato minore ≥ 100 mm, St ≤ 0,15 m², area netta ≥ 70%, tronchetto lungo almeno due volte il lato minore, v fra 2 e 7,6 m/s (sotto Kvm: 1,1 a 1 m/s, 1,06 a 1,5 m/s).</p>
<p>Se il costruttore indica un'area effettiva <b>Ak</b> per uno strumento preciso, usa quella con lo strumento indicato (metodo «Anemometro × Ak»).</p>`},

{id:'balometro',tit:'Cappa di misura (balometro) sui diffusori',fig:SV('0 0 360 190',`
<path d="M10 30H350" stroke="currentColor" stroke-width="3"/>
<rect x="150" y="30" width="60" height="8" fill="currentColor"/>
<path d="M90 32L150 150H210L270 32" fill="none" stroke="#e8251a" stroke-width="2.5"/>
<rect x="160" y="150" width="40" height="22" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>
<g fill="currentColor"><rect x="84" y="30" width="12" height="6"/><rect x="264" y="30" width="12" height="6"/></g>
<g font-size="11" fill="currentColor">${T(14,22,'controsoffitto')}${T(278,50,'guarnizione')}${T(278,64,'a tenuta')}${T(214,166,'strumento: legge')}${T(214,180,'la portata diretta')}</g>`),
 txt:`<p>La cappa si appoggia al controsoffitto <b>a tenuta</b> attorno al diffusore; lo strumento alla base dà direttamente la portata. Le cappe in commercio tengono conto della piccola resistenza che aggiungono; quelle fatte in casa no. Non usarla con velocità di uscita oltre <b>10 m/s</b>.</p><p>È il metodo più pratico per i diffusori circolari e quadri. Per i <b>diffusori lineari</b> la misura sul terminale è spesso inaffidabile: misura la portata totale con una traversa sul canale a monte e verifica con i fumogeni che si divida bene fra le feritoie.</p>`},

{id:'ventilatore',tit:'Misure al ventilatore',fig:SV('0 0 360 200',`
<g fill="none" stroke="currentColor" stroke-width="2"><path d="M10 60H110M10 100H110M200 60H350M200 100H350"/><circle cx="155" cy="80" r="40"/><circle cx="155" cy="80" r="6"/></g>
<g stroke="#e8251a" stroke-width="2" fill="none"><path d="M60 60V30M260 60V30"/><circle cx="60" cy="24" r="6"/><circle cx="260" cy="24" r="6"/></g>
<path d="M155 40V12" stroke="currentColor" stroke-width="1.5"/><rect x="138" y="0" width="34" height="12" fill="none" stroke="currentColor"/>
<g fill="none" stroke="currentColor" stroke-width="1.5"><path d="M130 130V180M155 130V180M180 130V180"/></g><g fill="none" stroke="#e8251a" stroke-width="2.5"><circle cx="130" cy="155" r="8"/><circle cx="155" cy="155" r="8"/><circle cx="180" cy="155" r="8"/></g>
<g font-size="11" fill="currentColor">${T(30,16,'ps aspirazione')}${T(230,16,'ps mandata')}${T(176,10,'contagiri')}${T(196,160,'pinza sulle 3 fasi (A)')}${T(196,176,'V fra R-S, S-T, T-R')}${T(126,195,'R   S   T')}</g>`),
 txt:`<p>Servono i dati di fabbrica (portata, pressione statica, giri, potenza all'asse, motore). In opera misura: pressione statica in aspirazione e in mandata, giri con il contagiri, tensione fra le fasi, corrente su ciascuna fase e la portata (meglio con traversa sul canale di mandata).</p><p>Potenza assorbita: <b>P = 1,73 · V · I · cos φ / 1000</b> (kW). Prima di tutto confronta la corrente massima con targa e protezione: se è oltre, ferma il ventilatore e cerca la causa.</p><p>Se la portata è fuori −5 / +10% e non ci sono ostruzioni, si agisce sui giri: portata ∝ n, pressione ∝ n², potenza ∝ n³. Per esempio +20% di pressione richiede circa +31% di potenza. Con l'economizzatore misura con aria esterna al minimo e al 100% e tara nella condizione più sfavorita.</p>`},

{id:'proporzionale',tit:'Metodo proporzionale (del rapporto)',fig:SV('0 0 360 215',`
<path d="M64 190H350" stroke="currentColor" stroke-width="1.5"/>
<g>${[[.82,1,'T1'],[1.21,0,'T2'],[.96,0,'T3'],[1.08,0,'T4']].map(([r,ref,t],i)=>`<rect x="${80+i*70}" y="${190-r*110}" width="34" height="${r*110}" fill="${ref?'#e8251a':'currentColor'}" opacity="${ref?1:.35}"/><text x="${80+i*70+(ref?2:0)}" y="${ref?190-r*110+18:184-r*110}" font-size="11" fill="${ref?'#fff':'currentColor'}">${String(r).replace('.',',')}</text><text x="${88+i*70}" y="207" font-size="11" fill="currentColor">${t}</text>`).join('')}</g>
<path d="M64 90.8H350M64 104.3H350" stroke="#e8251a" stroke-dasharray="4 3"/>
<g font-size="10" fill="#e8251a">${T(0,94,'1,1·R1')}${T(0,112,'0,95·R1')}</g>
<g font-size="11" fill="currentColor">${T(64,14,'R = portata misurata / di progetto')}${T(64,30,'T1 (rosso) = riferimento, serranda tutta aperta')}</g>`),
 txt:`<ol><li>Tara la portata totale e il punto di lavoro del ventilatore.</li><li>Nella diramazione più sfavorita misura tutti i terminali e calcola R = portata misurata / di progetto. Quello con R più basso è il <b>riferimento</b>: la sua serranda resta tutta aperta.</li><li>Tara il secondo terminale finché 0,95·R1 ≤ R2 ≤ 1,1·R1, toccando solo la sua serranda; il terzo rispetto al secondo, e così via.</li><li>Ripeti per tutte le diramazioni, poi bilancia diramazioni e secondari fra loro con le serrande dei condotti.</li><li>Rimisura la portata totale e riportala al progetto con i giri del ventilatore: siccome tutto è in proporzione, i terminali seguono.</li></ol><p>È il metodo comodo per gli impianti piccoli, con un plenum principale e pochi terminali per diramazione. Alla fine, in ogni rete almeno uno stacco e un terminale devono avere la serranda tutta aperta.</p>`},

{id:'traversa',tit:'Metodo della misura traversa',fig:SV('0 0 360 170',`
<g fill="none" stroke="currentColor" stroke-width="2"><path d="M20 30H340M90 30V80M250 30V80M60 80H120M220 80H280M60 80V110M120 80V110M220 80V110M280 80V110"/></g>
<g fill="#e8251a" font-size="12" font-weight="700">${[[86,22,'1'],[246,22,'2'],[48,76,'3'],[128,76,'4'],[208,76,'5'],[288,76,'6']].map(([x,y,t])=>`<circle cx="${x+4}" cy="${y-4}" r="10"/><text x="${x}" y="${y}" fill="#fff">${t}</text>`).join('')}</g>
<g fill="currentColor">${[60,120,220,280].map(x=>`<circle cx="${x}" cy="116" r="5"/>`).join('')}</g>
<g font-size="11" fill="currentColor">${T(20,140,'1–2 secondari, dal più carico · 3–6 diramazioni')}${T(20,156,'poi sottodiramazioni, infine i terminali')}</g>`),
 txt:`<ol><li>Misura subito i terminali più sfavoriti e più favoriti, per capire quanto è sbilanciato l'impianto.</li><li>Con traverse al Pitot misura i <b>secondari</b>; partendo dal più carico, tara la serranda fino alla portata di progetto <b>aumentata delle perdite d'aria</b> dei condotti a valle. Blocca la serranda e segnane la posizione con un pennarello.</li><li>Poi le <b>diramazioni</b> e le <b>sottodiramazioni</b>, sempre in ordine di portata decrescente.</li><li>Infine i <b>terminali</b>, con il balometro dove possibile, agendo sulle loro serrande.</li><li>Ricontrolla la portata totale e il punto di lavoro del ventilatore; ripeti le misure dubbie.</li></ol><p>Tolleranza sulle misure nei condotti: ±5%.</p>`},

{id:'tolleranze',tit:'Tolleranze sulle portate (Tab. 6.1)',fig:'',
 txt:`<table class="mini"><tr><th>Locale</th><th>1 terminale</th><th>2</th><th>3 o più</th></tr><tr><td>Generico</td><td>−5 / +10%</td><td>±10%</td><td>±15%</td></tr><tr><td>Industriale / commerciale</td><td>−5 / +10%</td><td>±15%</td><td>±15%</td></tr><tr><td>Sale operatorie, locali speciali</td><td>±5%</td><td>±5%</td><td>±10%</td></tr><tr><td>Misure nei condotti</td><td colspan="3">±5%</td></tr></table><p>Il numero è quello dei terminali <b>nello stesso locale</b>: per questo nella scheda Rete conviene scrivere il locale di ogni terminale. Ventilatore: −5 / +10% sulla portata di progetto.</p>`},

{id:'foto',tit:'Foto e tavole',fig:'',
 txt:`<p>Carica le tavole in ufficio, con la rete (PDF o immagini; ogni pagina del PDF diventa una tavola). In cantiere apri la tavola, tocca «Aggiungi punto» e poi il punto sulla pianta: scegli se è un terminale, una traversa, il ventilatore o una nota, e scatta le foto. I punti dei terminali si colorano con l'esito della misura.</p><p>Foto utili per la relazione: targa del ventilatore e del motore, posizione delle prese di misura, serrande dopo il blocco con il segno di pennarello, difetti trovati (ostruzioni, serrande chiuse, tenuta). Tutto resta sul telefono finché non esporti: <b>esporta a fine giornata</b>.</p>`}
];
