// Hoe compleet is de aanmelding van een zorgverlener? Gebruikt op de pagina en bij het maken van de mails.
// Alleen voor zzp'ers (keuze van Salim, 26 december 2026). Wie dat nog niet is, krijgt hulp om het te worden.
const GRENS=80; // vanaf dit percentage, en met een diploma, plannen we een gesprek
const cijf=t=>String(t||'').replace(/\D/g,'');
const compleet=b=>{const a=b.antwoorden||{},m=b.meer||{},n=a.zzp!='ja',g=a.n=='Zonder diploma',r=(m.ref||[]).filter(x=>x&&String(x[0]||'').trim().length>1&&cijf(x[1]).length>=10).length,vog=m.vog=='ja'?1:m.vog=='aan'?.5:0;
const L=[['Je gegevens',10,1,''],['Niveau en tijden',10,a.n&&(a.w||[]).length?1:.5,'je niveau en wanneer je kunt'],!g&&['Diploma',25,m.dip?1:0,'haal je gratis uittreksel op via duo.nl'],a.n=='Verpleegkundige'&&['BIG-nummer',10,cijf(m.big).length==11?1:0,'zoek jezelf op bij bigregister.nl'],['KvK-nummer',10,cijf(m.kvk).length==8?1:0,n?'schrijf je in als zzp’er, wij helpen je':'staat op kvk.nl/zoeken'],['AGB-code',10,cijf(m.agb).length==8?1:0,'gratis aan te vragen bij Vektis'],['VOG',15,vog,vog?'aangevraagd, meld het als hij binnen is':'aanvragen duurt 1 tot 4 weken'],['Verzekering',5,m.ver?1:0,'voor beroepsaansprakelijkheid'],['Klachtenregeling',5,m.kla?1:0,'verplicht voor zorgverleners'],['Melding als zorgaanbieder',5,m.mel?1:0,'gratis, via toetredingzorgaanbieders.nl'],['Twee referenties',10,r/2,r==1?'nog één persoon':'mensen met wie je hebt gewerkt']].filter(Boolean);
const p=Math.round(100*L.reduce((q,x)=>q+x[1]*x[2],0)/L.reduce((q,x)=>q+x[1],0)),papier=g?vog==1&&r==2:!!m.dip;
return{p,mist:L.filter(x=>x[2]<1).map(x=>[x[0],x[3]]),mag:papier&&p>=GRENS,reden:papier?`Vanaf ${GRENS}% plannen we een videogesprek.`:g?'Zonder diploma willen we eerst je VOG en twee referenties zien.':'Zonder diploma plannen we geen gesprek.'}};
// code in de link om later verder te gaan: nummer, al zzp'er of nog niet, en niveau
const WC={ja:'z',nee:'n'},NC={Helpende:'h','Verzorgende IG':'v',Verpleegkundige:'p',Begeleider:'b','Zonder diploma':'g',Anders:'a'};
const verderC=(id,a)=>id+'-'+(WC[a.zzp]||'n')+(NC[a.n]||'a');
if(typeof module!='undefined')module.exports={compleet,verderC,cijf,GRENS,WC,NC};
