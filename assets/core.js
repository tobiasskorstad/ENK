/* ENK-hjelpen – felles kode for alle sider.
   Satsene under er de eneste stedene skattetall står. Oppdater her når nytt statsbudsjett er vedtatt. */
(function(){
const SATSER={
  // Kilde: regjeringen.no, skattesatser 2026 (vedtatt) og 2027 (budsjettenigheten)
  2027:{pf:121155,trinn:[[235150,.017],[331050,.04],[754050,.137],[1019300,.169],[1525900,.179]],tL:.075,tN:.107,mf:[.46,99550]},
  2026:{pf:114540,trinn:[[226100,.017],[318300,.04],[725050,.137],[980100,.168],[1467200,.178]],tL:.076,tN:.108,mf:[.46,95700]}
};
const K={
  NEDRE:99650,        // nedre grense for trygdeavgift
  ALM:.22,            // skatt på alminnelig inntekt, personer og selskap
  MVA_GRENSE:50000,   // registreringsgrense for MVA
  AGA:.141,           // arbeidsgiveravgift, sone 1
  UTBYTTE_FAKTOR:1.72,// oppjusteringsfaktor for utbytte 2026 (effektivt 37,84 %)
  AKSJEKAPITAL:30000
};

/* Personskatt for lønn og næringsinntekt. Gir hver del og summen. */
function skatt(lonn,naering,aar){
  const s=SATSER[aar]||SATSER[2027];
  naering=naering||0;lonn=Math.max(0,lonn||0);
  const mf=Math.min(lonn*s.mf[0],s.mf[1]);
  const alm=lonn-mf+naering;
  const almSkatt=Math.max(0,alm-s.pf)*K.ALM;
  const pi=lonn+Math.max(0,naering);
  let trinn=0;
  s.trinn.forEach(([g,r],i)=>{const top=s.trinn[i+1]?s.trinn[i+1][0]:Infinity;if(pi>g)trinn+=(Math.min(pi,top)-g)*r});
  let tryg=0;
  if(pi>K.NEDRE)tryg=Math.min(lonn*s.tL+Math.max(0,naering)*s.tN,(pi-K.NEDRE)*.25);
  return {almSkatt,trinn,tryg,sum:almSkatt+trinn+tryg};
}
/* Skatt som skyldes næringsinntekten alene, gitt lønn ved siden av. */
function enkSkatt(lonn,naering,aar){
  const a=skatt(lonn,naering,aar),b=skatt(lonn,0,aar);
  return {almSkatt:a.almSkatt-b.almSkatt,trinn:a.trinn-b.trinn,tryg:a.tryg-b.tryg,sum:Math.max(0,a.sum-b.sum)};
}
/* Finn overskuddet som gir ønsket beløp etter skatt (binærsøk). */
function overskuddFor(netto,lonn,aar){
  let lo=0,hi=Math.max(1e5,netto*3);
  for(let i=0;i<60;i++){const m=(lo+hi)/2;(m-enkSkatt(lonn,m,aar).sum<netto)?lo=m:hi=m}
  return hi;
}

const $=id=>document.getElementById(id);
const tall=(n,d=0)=>(Number.isFinite(n)?n:0).toLocaleString('nb-NO',{minimumFractionDigits:d,maximumFractionDigits:d}).replace(/\u00a0/g,' ').replace(/\u2212/g,'-');
const kr=(n,d=0)=>tall(n,d)+' kr';
const pct=n=>(n*100).toLocaleString('nb-NO',{maximumFractionDigits:1})+' %';
const parse=v=>{const x=parseFloat(String(v||'').replace(/\s/g,'').replace(/[^\d,.-]/g,'').replace(',','.'));return Number.isFinite(x)?x:0};
const num=id=>parse($(id).value);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dagKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const iDag=()=>{const d=new Date();d.setHours(0,0,0,0);return d};

/* Pengefelt: formaterer med mellomrom når feltet forlates, markerer alt ved fokus. */
function pengefelt(ids,onInput){
  ids.forEach(i=>{const e=$(i);if(!e)return;
    e.addEventListener('input',onInput);
    e.addEventListener('focus',()=>e.select());
    e.addEventListener('blur',()=>{const v=parse(e.value);e.value=v?tall(v,v%1?2:0):'0';onInput&&onInput()});
  });
}

/* Huske felter mellom besøk (bare i denne nettleseren). */
function husk(navn,ids,etter){
  const get=e=>/checkbox|radio/.test(e.type)?e.checked:e.value;
  const set=(e,v)=>{if(/checkbox|radio/.test(e.type))e.checked=v;else e.value=v};
  try{const d=JSON.parse(localStorage.getItem(navn)||'null');if(d)ids.forEach(i=>{const e=$(i);if(e&&i in d)set(e,d[i])})}catch(e){}
  const lagre=()=>{try{localStorage.setItem(navn,JSON.stringify(Object.fromEntries(ids.filter($).map(i=>[i,get($(i))]))))}catch(e){}};
  ids.forEach(i=>{const e=$(i);if(e){e.addEventListener('input',lagre);e.addEventListener('change',lagre)}});
  etter&&etter();
  return lagre;
}
const lagreJSON=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const lesJSON=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??f}catch(e){return f}};

/* Last ned en fil. På den ekte nettsiden går det direkte; i Claude-forhåndsvisning via downloads. */
async function lastNed(filnavn,data,type){
  if(window.claude&&window.claude.use){
    try{const dl=await window.claude.use('downloads');if(dl){await dl.save({filename:filnavn,data});return true}}catch(e){}
    try{await navigator.clipboard.writeText(data);return 'kopiert'}catch(e){return false}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:type||'text/plain'}));a.download=filnavn;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);return true;
}

/* Meny og bunntekst, felles for alle sider */
const SIDER=[
  ['index.html','Skatt og frister'],
  ['timepris.html','Timepris'],
  ['faktura.html','Faktura'],
  ['mva.html','MVA'],
  ['enk-eller-as.html','ENK eller AS'],
  ['tilskudd.html','Tilskudd']
];
const LOGO='<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#2f5cff"/><path d="M9 22V10h10M9 16h8M9 22h12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
function layout(){
  const her=(location.pathname.split('/').pop()||'index.html').replace(/^$/,'index.html');
  const erHer=f=>her===f||her===f.replace('.html','')||(f==='index.html'&&(her===''||her==='index'));
  const h=document.querySelector('header[data-felles]');
  if(h)h.innerHTML=`<div class="wrap"><a class="logo" href="index.html">${LOGO}ENK-hjelpen</a><nav aria-label="Verktøy">${SIDER.map(([f,t])=>`<a href="${f}"${erHer(f)?' aria-current="page"':''}>${t}</a>`).join('')}</nav><a class="konto-lenke" href="konto.html"${erHer('konto.html')?' aria-current="page"':''}>Logg inn</a></div>`;
  const f=document.querySelector('footer[data-felles]');
  if(f)f.innerHTML=`<div class="wrap"><div><a class="logo" href="index.html">${LOGO}ENK-hjelpen</a><p>Gratis verktøy for enkeltpersonforetak og små aksjeselskap. Dette er regneverktøy, ikke skatterådgivning. Sjekk alltid beløp og frister i Altinn, og spør en regnskapsfører hvis du er usikker.</p><p>Uten konto blir alt du skriver inn værende i nettleseren din. Logger du inn, lagres det også på kontoen din, så du har det på alle enhetene dine. <a href="personvern.html">Personvern</a></p></div><ul>${(f.dataset.kilder||'').split('|').filter(Boolean).map(k=>`<li>${k}</li>`).join('')}<li>Satser: <a href="https://www.regjeringen.no/no/tema/okonomi-og-budsjett/skatter-og-avgifter/skatte-og-avgiftssatser/skattesatser-2027/id3173438/">regjeringen.no, skattesatser 2026 og 2027</a></li></ul></div>`;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',layout);else layout();

/* Konto og synkronisering lastes på alle sider */
{const s=document.createElement('script');s.type='module';s.src=new URL('konto.js',document.currentScript?.src||location.href.replace(/[^/]*$/,'assets/')).href;document.head.appendChild(s)}

window.ENK={SATSER,K,skatt,enkSkatt,overskuddFor,$,tall,kr,pct,parse,num,esc,pad,dagKey,iDag,pengefelt,husk,lagreJSON,lesJSON,lastNed};
})();
