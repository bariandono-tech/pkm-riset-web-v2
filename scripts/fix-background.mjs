const NOTION_TOKEN = process.env.NOTION_TOKEN;
const PAGE_ID = "3a2e5c0c-d3d5-819a-92f7-deaeccca58f0";
const headers = {Authorization:`Bearer ${NOTION_TOKEN}`,"Notion-Version":"2022-06-28","Content-Type":"application/json"};

const html = `<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#0a0e1a}.s{position:absolute;inset:0;background:linear-gradient(180deg,#0a0e1a,#111833 40%,#222e55)}.t{position:absolute;border-radius:50%;background:#fff;animation:t var(--d,3s) infinite alternate}@keyframes t{0%{opacity:.2}100%{opacity:1}}.m{position:absolute;top:8%;right:15%;width:50px;height:50px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffeebb,#ffd866);box-shadow:0 0 40px rgba(255,220,100,.3)}.c{position:absolute;bottom:0;width:100%;height:55%}.b{position:absolute;bottom:0;background:#111828}.w{position:absolute;width:7px;height:9px;animation:f var(--d,4s) infinite alternate}@keyframes f{0%{opacity:var(--o,1)}85%{opacity:.2}100%{opacity:var(--o,1)}}.r{position:absolute;bottom:0;width:100%;height:12%;background:linear-gradient(180deg,rgba(15,20,40,.9),#0a0e1a)}</style><div class=s><div id=S></div><div class=m></div><div class=c id=C></div><div class=r></div></div><script>!function(){var s=document.getElementById("S");for(var i=0;i<50;i++){var d=document.createElement("div");d.className="t";d.style.cssText="position:absolute;left:"+Math.random()*100+"%;top:"+Math.random()*50+"%;width:"+(1+Math.random()*2)+"px;height:"+(1+Math.random()*2)+"px;--d:"+(2+Math.random()*4)+"s";s.appendChild(d)}var c=document.getElementById("C"),k=["rgba(255,200,80,","rgba(100,180,255,","rgba(255,140,60,"],p=[[3,40],[10,30],[18,50],[28,25],[36,55],[46,32],[54,45],[63,58],[72,28],[80,42],[88,52],[95,22],[42,60],[60,38],[77,55]];p.forEach(function(a){var b=document.createElement("div");b.className="b";b.style.cssText="left:"+a[0]+"%;width:4%;height:"+a[1]+"%";for(var r=0;r<a[1]/7;r++)for(var j=0;j<2;j++)if(Math.random()>.35){var w=document.createElement("div");w.className="w";var o=.4+Math.random()*.6;w.style.cssText="bottom:"+(8+r*14)+"px;left:"+(18+j*30)+"%;background:"+k[r%3]+o+");--d:"+(3+Math.random()*5)+"s;--o:"+o;b.appendChild(w)}c.appendChild(b)})}()<\/script>`;

async function main() {
  console.log("HTML length:", html.length);
  const res = await fetch(`https://api.notion.com/v1/blocks/${PAGE_ID}/children`, {
    method: "PATCH", headers,
    body: JSON.stringify({children:[{object:"block",type:"code",code:{rich_text:[{text:{content:html}}],language:"html"}}]}),
  });
  if (!res.ok) console.error("GAGAL:", await res.json());
  else console.log("✅ Berhasil!");
}
main();
