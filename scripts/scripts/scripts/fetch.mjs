import {chromium} from "playwright";
import fs from "fs";
const old=JSON.parse(fs.readFileSync("rates.json"));
const now=new Date(Date.now()+5.5*36e5), date=now.toISOString().slice(0,10), day=now.getUTCDate();
const sane=v=>{v=Number(v);if(v>100)v/=100;return v>2&&v<15?+v.toFixed(2):null};
async function necc(p){
  await p.goto("https://www.e2necc.com/home/eggprice",{waitUntil:"networkidle",timeout:90000});
  const rows=await p.$$eval("tr",t=>t.map(r=>[...r.cells].map(c=>c.innerText.trim())));
  const head=rows.find(r=>r.includes("1")&&r.includes("15")), row=rows.find(r=>/^namakkal/i.test(r[0]||""));
  console.log("NECC row:",row);
  return head&&row?sane(row[head.indexOf(String(day))]):null;
}
async function nepa(p){
  await p.goto("https://neparate.com",{waitUntil:"networkidle",timeout:90000});
  await p.waitForFunction(()=>!document.body.innerText.includes("Fetching"),null,{timeout:60000});
  const text=await p.innerText("body");console.log("NEPA page:",text);
  const m=text.split(/Today.s Egg Rate/i)[1]?.match(/(?:₹|Rs\.?)\s*(\d+(?:\.\d+)?)/);
  return m?sane(m[1]):null;
}
const b=await chromium.launch();let failed=false;
for(const [i,f] of [necc,nepa].entries()){
  try{const v=await f(await b.newPage());if(!v)throw new Error(f.name+" rate not found");old[i]={v,date,verified:true}}
  catch(e){console.error(e.message);failed=true}
}
await b.close();
fs.writeFileSync("rates.json",JSON.stringify(old,null,1));
process.exitCode=failed?1:0;
