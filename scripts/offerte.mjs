// Scarica ogni giorno le offerte gas del Portale Offerte ARERA (open data) e salva
// in offerte-gas.json solo quelle per clienti domestici disponibili in zona.
import { writeFileSync } from "node:fs";
const FONTE="https://www.ilportaleofferte.it/portaleOfferte/resources/opendata/csv/offerteML/";
const ZONA={r:"15",p:"063",c:"063026"}; // Campania, provincia di Napoli, Cimitile (ISTAT)
function oTag(s,k){var m=s.match(new RegExp("<"+k+">([^<]*)</"+k+">"));return m?m[1]:""}
function oTags(s,k){var r=[],re=new RegExp("<"+k+">([^<]*)</"+k+">","g"),m;while((m=re.exec(s)))r.push(m[1]);return r}
function oData(s){var m=String(s).match(/(\d\d)\/(\d\d)\/(\d{4})/);return m?m[3]+m[2]+m[1]:""}
/* Legge il file XML del Portale Offerte e tiene le offerte gas per clienti domestici
   disponibili in Campania (regione 15, provincia 063 Napoli, comune 063026 Cimitile). */
function analizzaXml(x,oggi,zona){var out=[],parti=x.split("<offerta>");
 for(var i=1;i<parti.length;i++){var o=parti[i];
  if(oTag(o,"TIPO_CLIENTE")!=="01"||oTag(o,"TIPO_MERCATO")!=="02"||oTag(o,"OFFERTA_SINGOLA")!=="SI")continue;
  var fine=oData(oTag(o,"DATA_FINE")),ini=oData(oTag(o,"DATA_INIZIO"));if(fine&&fine<oggi)continue;if(ini&&ini>oggi)continue;
  if(/<LIMITANTE>01<\/LIMITANTE>/.test(o))continue;
  var z=o.match(/<ZoneOfferta>[\s\S]*?<\/ZoneOfferta>/);
  if(z){var zz=z[0];if(oTags(zz,"REGIONE").indexOf(zona.r)<0&&oTags(zz,"PROVINCIA").indexOf(zona.p)<0&&oTags(zz,"COMUNE").indexOf(zona.c)<0)continue}
  var fisso=oTag(o,"TIPO_OFFERTA")==="01",ix=oTag(o,"IDX_PREZZO_ENERGIA");
  if(!fisso&&ix!=="14"&&ix!=="15")continue;
  var comps=o.match(/<ComponenteImpresa>[\s\S]*?<\/ComponenteImpresa>/g)||[],tip={},ok=true,q=0,p=0;
  comps.forEach(function(c){tip[oTag(c,"TIPOLOGIA")]=1});if(Object.keys(tip).length!==1)continue;
  comps.forEach(function(c){var iv=c.match(/<IntervalloPrezzi>[\s\S]*?<\/IntervalloPrezzi>/g)||[];if(!iv.length){ok=false;return}
   var sum=0,n=0,u="";iv.forEach(function(v){var uu=oTag(v,"UNITA_MISURA");if(u&&uu!==u)ok=false;u=uu;if(oTag(v,"CONSUMO_DA")&&n)return;sum+=parseFloat(oTag(v,"PREZZO"));n++});
   var pr=sum/n;if(!(pr===pr)){ok=false;return}
   if(u==="01")q+=pr;else if(u==="04")p+=pr;else ok=false});
  if(!ok||!comps.length)continue;
  var sito=oTag(o,"URL_SITO_VENDITORE").replace(/^https?:\/\//i,"").replace(/^www\./i,"").split("/")[0];
  var d=parseInt(oTag(o,"DURATA"),10);
  out.push({n:oTag(o,"NOME_OFFERTA").trim(),v:sito,u:oTag(o,"URL_OFFERTA").trim(),f:fisso?1:0,p:Math.round(p*1e6)/1e6,q:Math.round(q*100)/100,d:d>0?d:0,c:oTag(o,"COD_OFFERTA")})}
 return out}
function ymd(d){return d.toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}).replace(/-/g,"")}
let x=null,ds="",esiti=[];
for(let g=0;g<8&&!x;g++){ds=ymd(new Date(Date.now()-g*864e5));
 const url=FONTE+ds.slice(0,4)+"_"+Number(ds.slice(4,6))+"/PO_Offerte_G_MLIBERO_"+ds+".xml";
 try{const r=await fetch(url);esiti.push(ds+" "+r.status);if(r.ok)x=await r.text()}catch(e){esiti.push(ds+" "+e.message)}}
console.log(esiti.join("\n"));
if(!x){console.error("File ARERA non disponibile");process.exit(1)}
const lista=analizzaXml(x,ymd(new Date()),ZONA);
console.log("Offerte gas in zona:",lista.length);
if(lista.length<50){console.error("Troppo poche offerte, non aggiorno");process.exit(1)}
writeFileSync("offerte-gas.json",JSON.stringify({data:ds.slice(6,8)+"/"+ds.slice(4,6)+"/"+ds.slice(0,4),lista}));
