/* ENK-hjelpen – konto og synkronisering.
   Uten innlogging lagres alt bare i nettleseren. Når du er logget inn, lagres de samme dataene
   (alle localStorage-nøkler som begynner med «enkh») også på kontoen, så du har dem på alle enheter. */
const SB_URL='https://dtlcszqejctknpqdremq.supabase.co';
const SB_KEY='sb_publishable_C4o357AiSe0WYLGXTzFGcA_NE0E5uom';
const META='enkh~sync';           // egen nøkkel som ikke synkroniseres
const erData=k=>!!k&&k.startsWith('enkh')&&!k.includes('~'); // nøkler med ~ (innlogging, synk) blir værende lokalt

let sb=null, bruker=null, profil=null, pushTimer=null, klar;
const lyttere=new Set();
const varsle=()=>lyttere.forEach(f=>{try{f({bruker,profil})}catch(e){}});

function lokalData(){
  const d={};
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(erData(k))d[k]=localStorage.getItem(k)}
  return d;
}
const lesMeta=()=>{try{return JSON.parse(localStorage.getItem(META)||'{}')}catch(e){return{}}};
const skrivMeta=m=>{try{localStorage.setItem(META,JSON.stringify(m))}catch(e){}};

/* Fang opp alle lagringer, så endringer sendes til kontoen litt etterpå. */
const ekteSet=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){ekteSet.call(this,k,v);if(this===localStorage&&erData(k)&&bruker)planleggPush()};
function planleggPush(){clearTimeout(pushTimer);pushTimer=setTimeout(push,1500)}
async function push(){
  if(!sb||!bruker)return;
  const data=lokalData();
  const {data:rad,error}=await sb.from('profiler').update({data,oppdatert:new Date().toISOString()}).eq('id',bruker.id).select('oppdatert').single();
  if(!error&&rad){profil&&(profil.data=data,profil.oppdatert=rad.oppdatert);skrivMeta({uid:bruker.id,t:rad.oppdatert})}
}
addEventListener('pagehide',()=>{if(pushTimer){clearTimeout(pushTimer);push()}});

async function hentProfil(){
  let {data,error}=await sb.from('profiler').select('*').eq('id',bruker.id).maybeSingle();
  if(!error&&!data){
    ({data,error}=await sb.from('profiler').insert({id:bruker.id}).select('*').single());
  }
  if(error)throw error;
  return data;
}

/* Slå sammen lokale og lagrede data. Første gang på en enhet beholdes lokale nøkler som kontoen ikke har. */
async function synk(){
  profil=await hentProfil();
  const meta=lesMeta(), lokal=lokalData(), fjern=profil.data||{};
  const nyEnhet=meta.uid!==bruker.id;
  const fjernNyere=!meta.t||new Date(profil.oppdatert)>new Date(meta.t);
  let endret=false;
  if(nyEnhet||fjernNyere){
    for(const [k,v] of Object.entries(fjern)){if(lokal[k]!==v){ekteSet.call(localStorage,k,v);endret=true}}
  }
  const etter=lokalData();
  const ulik=Object.keys(etter).length!==Object.keys(fjern).length||Object.entries(etter).some(([k,v])=>fjern[k]!==v);
  if(ulik)await push();else skrivMeta({uid:bruker.id,t:profil.oppdatert});
  // Last siden på nytt én gang hvis lagrede data endret feltene, så skjemaene viser riktige tall.
  if(endret&&!document.body.hasAttribute('data-konto')&&!sessionStorage.getItem('enkh~lastet')){
    sessionStorage.setItem('enkh~lastet','1');location.reload();
  }
}

function oppdaterMeny(){
  const a=document.querySelector('header .konto-lenke');
  if(a)a.textContent=bruker?'Min side':'Logg inn';
}

async function start(){
  try{
    const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm');
    sb=createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit',storageKey:'enkh~auth'}});
  }catch(e){sb=null;varsle();return}
  const {data:{session}}=await sb.auth.getSession();
  bruker=session?.user||null;
  if(bruker){try{await synk()}catch(e){console.warn('Synk feilet',e)}}
  oppdaterMeny();varsle();
  sb.auth.onAuthStateChange(async(ev,s)=>{
    const ny=s?.user||null;
    if(ev==='PASSWORD_RECOVERY'){bruker=ny;lyttere.forEach(f=>f({bruker,profil,gjenoppretting:true}));return}
    if((ny?.id)===(bruker?.id))return;
    bruker=ny;profil=null;
    if(bruker){try{await synk()}catch(e){console.warn('Synk feilet',e)}}
    oppdaterMeny();varsle();
  });
}
klar=start();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',oppdaterMeny);else oppdaterMeny();
setTimeout(oppdaterMeny,0);

window.ENKKonto={
  klar:()=>klar,
  get sb(){return sb},get bruker(){return bruker},get profil(){return profil},
  tilgjengelig:()=>!!sb,
  lytt(f){lyttere.add(f);klar.then(()=>f({bruker,profil}))},
  push,
  async lagreInnstillinger(inn){
    const {data,error}=await sb.from('profiler').update({innstillinger:inn}).eq('id',bruker.id).select('*').single();
    if(error)throw error;profil=data;return data;
  },
  async nyKalenderlenke(){
    const {data,error}=await sb.rpc('ny_kalenderlenke');if(error)throw error;profil.kalender_token=data;return data;
  },
  kalenderUrl:t=>`${SB_URL}/functions/v1/kalender?t=${t}`,
  async loggUt(){
    await push();await sb.auth.signOut();
    // Fjern data fra denne nettleseren, så neste person på maskinen ikke ser dem.
    Object.keys(lokalData()).forEach(k=>localStorage.removeItem(k));localStorage.removeItem(META);
  },
  async slettKonto(){
    const {error}=await sb.rpc('slett_min_konto');if(error)throw error;
    await sb.auth.signOut().catch(()=>{});
    Object.keys(lokalData()).forEach(k=>localStorage.removeItem(k));localStorage.removeItem(META);
  }
};
