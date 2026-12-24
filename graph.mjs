import {chromium} from "playwright";
import fs from "fs";
const sane=v=>{v=parseFloat(v);if(v>100)v/=100;return v>2&&v<15?+v.toFixed(2):null};
export function parse(rows,now,old){
  const day=now.getUTCDate(), month=now.toISOString().slice(0,8);
  const head=rows.find(r=>r.includes("1")&&r.includes("15"));
  if(!head)throw new Error("NECC table not found");
  const hist=Object.fromEntries((old.history||[]).map(h=>[h.d,h.v])), centres={};
  for(const r of rows){
    const name=(r[0]||"").trim(); if(r===head||!name)continue;
    for(let d=1;d<=day;d++){
      const v=sane(r[head.indexOf(String(d))]); if(!v)continue;
      const date=month+String(d).padStart(2,"0");
      centres[name]={name,v,date};
      if(/^namakkal/i.test(name))hist[date]=v;
    }
  }
  const history=Object.keys(hist).sort().slice(-90).map(d=>({d,v:hist[d]}));
  if(!history.length)throw new Error("Namakkal row not found");
  return {history,centres:Object.values(centres).sort((a,b)=>b.v-a.v)};
}
if(!process.env.TEST){
  const b=await chromium.launch(), p=await b.newPage();
  await p.goto("https://www.e2necc.com/home/eggprice",{waitUntil:"networkidle",timeout:90000});
  const rows=await p.$$eval("tr",t=>t.map(r=>[...r.cells].map(c=>c.innerText.trim())));
  await b.close();
  let old={};try{old=JSON.parse(fs.readFileSync("market.json"))}catch(e){}
  const out=parse(rows,new Date(Date.now()+5.5*36e5),old);
  fs.writeFileSync("market.json",JSON.stringify(out));
  console.log("Graph days:",out.history.length,"Centres:",out.centres.length);
}
