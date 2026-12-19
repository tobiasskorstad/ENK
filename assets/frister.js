/* ENK-hjelpen – fristene. Brukes av forsiden, Min side og kalenderabonnementet.
   Kalenderabonnementet (supabase/functions/kalender) har en kopi av denne fila. Endrer du her, endre der også. */
(function(root){
const pad=n=>String(n).padStart(2,'0');
const dagKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
function paaske(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1;return new Date(y,mo-1,da)}
function helligdager(y){const p=paaske(y),o=n=>dagKey(new Date(y,p.getMonth(),p.getDate()+n));return new Set([`${y}-01-01`,`${y}-05-01`,`${y}-05-17`,`${y}-12-25`,`${y}-12-26`,o(-3),o(-2),o(1),o(39),o(50)])}
function virkedag(y,m,d){const dt=new Date(y,m-1,d);let h=helligdager(dt.getFullYear());while(dt.getDay()===0||dt.getDay()===6||h.has(dagKey(dt))){dt.setDate(dt.getDate()+1);h=helligdager(dt.getFullYear())}return dt}
const L={
  skatt:'https://www.skatteetaten.no/bedrift-og-organisasjon/',
  mva:'https://www.skatteetaten.no/bedrift-og-organisasjon/avgifter/mva/',
  brreg:'https://www.brreg.no/bedrift/regnskap/',
  amelding:'https://www.skatteetaten.no/bedrift-og-organisasjon/arbeidsgiver/a-meldingen/'
};
/* o = {form:'ENK'|'AS', mva:'ingen'|'2mnd'|'aar', ansatte:bool}. Gir fristene fra og med `fra` og `mnd` måneder fram. */
function frister(o,fra,mnd){
  const out=[], now=new Date(fra||Date.now()); now.setHours(0,0,0,0);
  const slutt=new Date(now); slutt.setMonth(slutt.getMonth()+(mnd||12));
  const add=(y,m,d,tag,tittel,tekst,lenke)=>{const dt=virkedag(y,m,d);if(dt>=now&&dt<=slutt)out.push({dt,tag,tittel,tekst,lenke})};
  for(let y=now.getFullYear();y<=slutt.getFullYear()+1;y++){
    if(o.form!=='AS'){
      [[3,1],[6,2],[9,3],[12,4]].forEach(([m,n])=>add(y,m,15,'Forskuddsskatt',`Forskuddsskatt, termin ${n} av 4`,`Betal forskuddsskatt for ${y}. Beløpet står i skattekortet ditt, og du kan endre det hvis inntekten blir en annen enn du trodde.`,L.skatt));
      add(y,5,31,'Skattemelding',`Skattemelding for ${y-1}`,`Lever skattemelding med næringsspesifikasjon for enkeltpersonforetaket. Betal også eventuelt tilleggsforskudd for å unngå renter på restskatt.`,L.skatt);
    } else {
      add(y,1,31,'Aksjonærer',`Aksjonærregisteroppgave for ${y-1}`,'Rapporter eierne av aksjene per 1. januar og eventuelle utbytter.',L.skatt);
      [[2,1],[4,2]].forEach(([m,n])=>add(y,m,15,'Forskuddsskatt',`Forskuddsskatt for AS, termin ${n} av 2`,`Betal forskuddsskatt for inntektsåret ${y-1}.`,L.skatt));
      add(y,5,31,'Skattemelding',`Skattemelding for AS for ${y-1}`,'Lever skattemelding med næringsspesifikasjon for aksjeselskapet.',L.skatt);
      add(y,6,30,'Årsregnskap',`Fastsett årsregnskapet for ${y-1}`,'Generalforsamlingen godkjenner årsregnskapet og eventuelt utbytte.',L.brreg);
      add(y,7,31,'Årsregnskap',`Send årsregnskapet for ${y-1}`,'Send årsregnskapet til Regnskapsregisteret i Brønnøysund. For sen innsending gir forsinkelsesgebyr.',L.brreg);
    }
    if(o.mva==='2mnd'){
      [[4,10,'januar og februar',0],[6,10,'mars og april',0],[8,31,'mai og juni',0],[10,10,'juli og august',0],[12,10,'september og oktober',0],[2,10,'november og desember',1]]
        .forEach(([m,d,per,fjor])=>add(y,m,d,'MVA',`MVA-melding for ${per}`,`Send MVA-meldingen og betal MVA for ${per} ${y-fjor}.`,L.mva));
    }
    if(o.mva==='aar') add(y,3,10,'MVA',`MVA-melding for hele ${y-1}`,`Send årsmeldingen for MVA og betal for ${y-1}.`,L.mva);
    if(o.ansatte){
      for(let m=1;m<=12;m++)add(y,m,5,'A-melding','A-melding','Rapporter lønn, forskuddstrekk og arbeidsgiveravgift for forrige måned.',L.amelding);
      [1,3,5,7,9,11].forEach(m=>add(y,m,15,'Arbeidsgiver','Betal forskuddstrekk og arbeidsgiveravgift','Betal for de to foregående månedene.',L.amelding));
    }
  }
  return out.sort((a,b)=>a.dt-b.dt);
}
/* Kalenderfil (ICS) med varsel `varsel` dager før og dagen før. */
function ics(liste,varsel,navn){
  const st=d=>`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`;
  const e=t=>t.replace(/[\\,;]/g,m=>'\\'+m).replace(/\n/g,'\\n');
  const nx=d=>{const n=new Date(d);n.setDate(n.getDate()+1);return n};
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const alarm=(dager,tekst)=>['BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${e(tekst)}`,`TRIGGER:-P${dager}D`,'END:VALARM'];
  const v=Math.max(1,Math.min(30,Math.round(varsel||3)));
  const paaDagen=f=>f.tag==='Sett av'||f.tag==='Varsel';
  const ev=liste.map(f=>{
    const uid=`enk-${st(f.dt)}-${f.tag.toLowerCase().replace(/[^a-z]/g,'')}-${f.tittel.length}@enk-hjelpen`;
    return ['BEGIN:VEVENT',`UID:${uid}`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${st(f.dt)}`,`DTEND;VALUE=DATE:${st(nx(f.dt))}`,`SUMMARY:${e((paaDagen(f)?'':'Frist: ')+f.tittel)}`,`DESCRIPTION:${e(f.tekst+' '+f.lenke)}`,'TRANSP:TRANSPARENT',
      ...(paaDagen(f)?['BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${e(f.tittel)}`,'TRIGGER;RELATED=START:PT9H','END:VALARM']:[...alarm(v,`${f.tittel} om ${v} dager`),...(v>1?alarm(1,`${f.tittel} i morgen`):[])]),'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ENK-hjelpen//NO','CALSCALE:GREGORIAN','METHOD:PUBLISH',`X-WR-CALNAME:${e(navn||'Skattefrister')}`,'X-WR-TIMEZONE:Europe/Oslo','REFRESH-INTERVAL;VALUE=DURATION:P1D','X-PUBLISHED-TTL:P1D',...ev,'END:VCALENDAR'].join('\r\n');
}
root.ENKFrister={frister,ics,virkedag,helligdager,dagKey};
})(typeof window!=='undefined'?window:globalThis);
