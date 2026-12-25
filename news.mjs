import fs from "fs";
const clean=s=>(s||"").replace(/<!\[CDATA\[|\]\]>/g,"").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&").trim();
export function parse(xml,now){
  const out=[],seen=new Set();
  for(const [,it] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)){
    const tag=n=>clean(it.match(new RegExp("<"+n+"[^>]*>([\\s\\S]*?)</"+n+">"))?.[1]);
    const source=tag("source"), title=tag("title").replace(" - "+source,""), link=tag("link"), t=Date.parse(tag("pubDate"));
    if(!title||!link.startsWith("https://")||!(now-t<14*864e5)||seen.has(title))continue;
    seen.add(title);out.push({title,link,source,date:new Date(t+5.5*36e5).toISOString().slice(0,10)});
  }
  return out.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);
}
if(!process.env.TEST){
  let old={};try{old=JSON.parse(fs.readFileSync("news.json"))}catch(e){}
  const feeds={en:["Namakkal egg OR poultry OR \"egg export\" India","en-IN","IN:en"],ta:["முட்டை விலை OR கோழிப்பண்ணை OR நாமக்கல் முட்டை","ta","IN:ta"]};
  for(const [k,[q,hl,ceid]] of Object.entries(feeds)){
    try{
      const r=await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=${hl}&gl=IN&ceid=${ceid}`);
      const items=parse(await r.text(),Date.now());
      if(items.length)old[k]=items;
      console.log("News",k,items.length);
    }catch(e){console.log("News failed",k,e.message)}
  }
  fs.writeFileSync("news.json",JSON.stringify(old));
}
