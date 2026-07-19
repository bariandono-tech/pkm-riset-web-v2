/**
 * Populate Notion Widgets database dengan widget lengkap.
 * Jalankan: node scripts/populate-widgets.mjs
 */

const NOTION_TOKEN = process.env.NOTION_TOKEN;
const DB_ID = process.env.NOTION_DB_WIDGETS;

if (!NOTION_TOKEN || !DB_ID) {
  console.error("Set NOTION_TOKEN dan NOTION_DB_WIDGETS di .env.local");
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${NOTION_TOKEN}`,
  "Notion-Version": "2022-06-28",
  "Content-Type": "application/json",
};

async function createWidget({ name, type, order, content, url, config, bodyHtml }) {
  const properties = {
    Name: { title: [{ text: { content: name } }] },
    Type: { select: { name: type } },
    Enabled: { checkbox: true },
    Order: { number: order },
    Content: { rich_text: [{ text: { content: content || "" } }] },
  };

  if (url) {
    properties.URL = { url };
  }

  if (config) {
    properties.Config = { rich_text: [{ text: { content: config } }] };
  }

  // Buat halaman
  const body = { parent: { database_id: DB_ID }, properties };
  const res = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json();
    console.error(`GAGAL membuat widget "${name}":`, err);
    return;
  }

  const page = await res.json();
  console.log(`✅ ${name} (${type}) — ${page.id}`);

  // Kalau ada bodyHtml (untuk Background), tambahkan sebagai code block
  if (bodyHtml) {
    // Notion API: append code block ke halaman
    const blockBody = {
      children: [
        {
          object: "block",
          type: "code",
          code: {
            rich_text: [{ text: { content: bodyHtml } }],
            language: "html",
          },
        },
      ],
    };

    const blockRes = await fetch(
      `https://api.notion.com/v1/blocks/${page.id}/children`,
      {
        method: "PATCH",
        headers,
        body: JSON.stringify(blockBody),
      }
    );

    if (!blockRes.ok) {
      const err = await blockRes.json();
      console.error(`  ⚠ Gagal tambah HTML body ke "${name}":`, err);
    } else {
      console.log(`  📄 HTML body ditambahkan ke "${name}"`);
    }
  }
}

// ── Animated Night City HTML ──
const nightCityHtml = `<style>
*{margin:0;padding:0;box-sizing:border-box}
body,html{width:100%;height:100%;overflow:hidden;background:#0a0e1a}
.sky{position:absolute;inset:0;background:linear-gradient(180deg,#0a0e1a 0%,#111833 40%,#1a2244 70%,#222e55 100%)}
.stars{position:absolute;inset:0}
.star{position:absolute;border-radius:50%;background:#fff;animation:twinkle var(--d,3s) infinite alternate}
@keyframes twinkle{0%{opacity:.2;transform:scale(.8)}100%{opacity:1;transform:scale(1.2)}}
.moon{position:absolute;top:8%;right:15%;width:60px;height:60px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffeebb,#ffd866);box-shadow:0 0 40px rgba(255,220,100,.3),0 0 80px rgba(255,200,60,.15)}
.city{position:absolute;bottom:0;width:100%;height:55%}
.bldg{position:absolute;bottom:0;background:linear-gradient(180deg,#0d1220,#111828)}
.bldg::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 12px,rgba(0,0,0,.3) 12px,rgba(0,0,0,.3) 14px),repeating-linear-gradient(90deg,transparent,transparent 18px,rgba(0,0,0,.3) 18px,rgba(0,0,0,.3) 20px)}
.win{position:absolute;width:8px;height:10px;border-radius:1px;animation:flicker var(--d,4s) infinite alternate}
@keyframes flicker{0%,80%{opacity:var(--o,1)}85%{opacity:.3}100%{opacity:var(--o,1)}}
.reflect{position:absolute;bottom:0;width:100%;height:12%;background:linear-gradient(180deg,rgba(15,20,40,.9),rgba(10,14,26,.98));overflow:hidden}
.reflect::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent,transparent 3px,rgba(80,120,200,.03) 3px,rgba(80,120,200,.03) 4px);animation:shimmer 8s linear infinite}
@keyframes shimmer{0%{transform:translateX(-20px)}100%{transform:translateX(20px)}}
.cloud{position:absolute;border-radius:50%;background:rgba(40,50,80,.25);filter:blur(8px);animation:drift var(--d,60s) linear infinite}
@keyframes drift{0%{transform:translateX(-120px)}100%{transform:translateX(calc(100vw + 120px))}}</style>
<div class="sky">
<div class="stars"></div>
<div class="moon"></div>
<div class="cloud" style="top:12%;width:120px;height:30px;--d:80s"></div>
<div class="cloud" style="top:22%;width:80px;height:20px;--d:55s;animation-delay:-20s"></div>
<div class="cloud" style="top:8%;width:100px;height:25px;--d:70s;animation-delay:-35s"></div>
<div class="city"></div>
<div class="reflect"></div>
</div>
<script>
(function(){
const stars=document.querySelector('.stars');
for(let i=0;i<90;i++){const s=document.createElement('div');s.className='star';s.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*50+'%;width:'+(1+Math.random()*2)+'px;height:'+(1+Math.random()*2)+'px;--d:'+(2+Math.random()*4)+'s;animation-delay:-'+Math.random()*4+'s';stars.appendChild(s)}
const city=document.querySelector('.city');
const colors=['rgba(255,200,80,','rgba(100,180,255,','rgba(255,140,60,','rgba(180,220,255,'];
const bldgs=[[5,35,55],[12,28,42],[20,45,60],[30,22,38],[38,50,65],[48,30,48],[55,42,58],[65,55,70],[73,25,40],[80,38,52],[88,48,62],[95,20,35],[2,40,50],[15,32,46],[42,58,72],[60,35,50],[70,28,42],[85,45,60],[52,25,38],[77,52,65]];
bldgs.forEach(([l,h,h2])=>{
const b=document.createElement('div');b.className='bldg';
const height=h+Math.random()*(h2-h);
b.style.cssText='left:'+l+'%;width:'+(3+Math.random()*4)+'%;height:'+height+'%';
for(let r=0;r<Math.floor(height/5);r++){
for(let c=0;c<2+Math.floor(Math.random()*2);c++){
if(Math.random()>.35){const w=document.createElement('div');w.className='win';
const col=colors[Math.floor(Math.random()*colors.length)];
const op=.4+Math.random()*.6;
w.style.cssText='bottom:'+(8+r*14)+'px;left:'+(20+c*22)+'%;background:'+col+op+');box-shadow:0 0 4px '+col+'0.3);--d:'+(3+Math.random()*5)+'s;--o:'+op+';animation-delay:-'+Math.random()*5+'s';
b.appendChild(w)}}}
city.appendChild(b)})})()
<\/script>`;

// ── Widget definitions ──
const widgets = [
  {
    name: "Night City",
    type: "Background",
    order: 1,
    content: "",
    bodyHtml: nightCityHtml,
  },
  {
    name: "Mitsuha",
    type: "Profile",
    order: 2,
    content: "Mitsuha | Personal Knowledge Manager",
    url: "https://api.dicebear.com/9.x/avataaars/svg?seed=Mitsuha&backgroundColor=b6e3f4",
  },
  {
    name: "Clock",
    type: "Clock",
    order: 3,
    content: "",
    config: "tz=Asia/Pontianak\nlabel=Pontianak, ID",
  },
  {
    name: "Weather",
    type: "Weather",
    order: 4,
    content: "",
    config: "lat=-0.03\nlon=109.34\nplace=Pontianak\ndays=5\nrefresh=30",
  },
  {
    name: "Inspiration",
    type: "Callout",
    order: 5,
    content: "The only way to do great work is to love what you do. — Steve Jobs",
  },
  {
    name: "Calendar",
    type: "Calendar",
    order: 6,
    content: "",
  },
  {
    name: "Activity",
    type: "Activity",
    order: 7,
    content: "",
    config: "weeks=12",
  },
];

async function main() {
  console.log("🚀 Mengisi database Widgets...\n");

  for (const w of widgets) {
    await createWidget(w);
    // Jeda kecil agar tidak kena rate limit Notion
    await new Promise((r) => setTimeout(r, 400));
  }

  console.log("\n✅ Selesai! Refresh halaman web Anda untuk melihat hasilnya.");
}

main().catch(console.error);
