/* Da eseguire in Chrome sulla pagina del file XML gas del Portale Offerte ARERA: estrae le offerte della zona e scarica offerte-gas-AAAAMMGG.json */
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
  var nome=oTag(o,"NOME_OFFERTA");if(/convenzion|\bsoci\b|socio|collaborator|dipendent|riservat|iscritt|associat|\bcral\b|\bgdf\b|aziendal|seconda casa|holiday/i.test(nome))continue;
  var sito=oTag(o,"URL_SITO_VENDITORE").replace(/^https?:\/\//i,"").replace(/^www\./i,"").split("/")[0];
  var d=parseInt(oTag(o,"DURATA"),10);
  out.push({n:oTag(o,"NOME_OFFERTA").trim(),v:sito,u:oTag(o,"URL_OFFERTA").trim().split("#")[0],f:fisso?1:0,p:Math.round(p*1e6)/1e6,q:Math.round(q*100)/100,d:d>0?d:0})}
 return out}

var __m=location.pathname.match(/(\d{4})(\d{2})(\d{2})\.xml$/);
var __x=await (await fetch(location.href)).text();
var __L=analizzaXml(__x,new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}).replace(/-/g,""),{r:"15",p:"063",c:"063026"});
if(__L.length<50)throw new Error("Troppo poche offerte: "+__L.length);
var __j=JSON.stringify({data:__m[3]+"/"+__m[2]+"/"+__m[1],agg:Date.now(),lista:__L});
var __a=document.createElementNS("http://www.w3.org/1999/xhtml","a");__a.href=URL.createObjectURL(new Blob([__j],{type:"application/json"}));__a.download="offerte-gas-"+__m[1]+__m[2]+__m[3]+".json";document.documentElement.appendChild(__a);__a.click();
"scaricato "+__a.download+" con "+__L.length+" offerte, "+__j.length+" caratteri"