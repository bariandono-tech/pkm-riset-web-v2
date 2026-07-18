require('dotenv').config({ path: '.env.local' });

const TOKEN = process.env.NOTION_TOKEN;
const DB_PROJECTS = process.env.NOTION_DB_PROJECTS;

const HEADERS = {
  'Authorization': `Bearer ${TOKEN}`,
  'Notion-Version': '2022-06-28',
  'Content-Type': 'application/json'
};

const stages = [
  { name: 'Studi Literatur', order: 1, x: 360, y: 50 },
  { name: 'Metodologi', order: 2, x: 180, y: 160 },
  { name: 'Pengumpulan Data', order: 3, x: 520, y: 220 },
  { name: 'Analisis', order: 4, x: 360, y: 330 },
  { name: 'Penulisan', order: 5, x: 180, y: 420 },
];

async function getDatabaseSchema() {
  const res = await fetch(`https://api.notion.com/v1/databases/${DB_PROJECTS}`, { headers: HEADERS });
  return await res.json();
}

async function createPage(payload) {
  const response = await fetch(`https://api.notion.com/v1/pages`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText);
  }
}

async function main() {
  console.log('Menganalisis schema database Projects...');
  let isStatusType = true;
  
  try {
    const schema = await getDatabaseSchema();
    const statusProp = schema.properties['Status'];
    if (statusProp && statusProp.type === 'select') {
      isStatusType = false;
    }
  } catch (err) {
    console.log('Gagal baca schema, lanjut dengan asums default Status');
  }

  console.log('\nMulai membuat 5 tahap riset...');
  for (const stage of stages) {
    try {
      const properties = {
        'Name': {
          title: [
            { text: { content: stage.name } }
          ]
        },
        'StudiOS': { checkbox: true },
        'Order Index': { number: stage.order },
        'Pos X': { number: stage.x },
        'Pos Y': { number: stage.y }
      };

      // Tambahkan Status secara cerdas (tergantung dia tipe status atau select)
      if (isStatusType) {
        properties['Status'] = { status: { name: 'Planned' } };
      } else {
        properties['Status'] = { select: { name: 'Planned' } };
      }

      const payload = {
        parent: { database_id: DB_PROJECTS },
        properties: properties
      };

      await createPage(payload);
      console.log(`✅ Berhasil membuat item: "${stage.name}"`);
    } catch (err) {
      // Jika error karena masalah kolom Status, coba create tanpa kolom Status
      console.error(`⚠️ Gagal saat menyertakan Status di "${stage.name}". Mencoba lagi tanpa kolom Status...`);
      try {
        const payloadRetry = {
          parent: { database_id: DB_PROJECTS },
          properties: {
            'Name': { title: [{ text: { content: stage.name } }] },
            'StudiOS': { checkbox: true },
            'Order Index': { number: stage.order },
            'Pos X': { number: stage.x },
            'Pos Y': { number: stage.y }
          }
        };
        await createPage(payloadRetry);
        console.log(`✅ Berhasil membuat item: "${stage.name}" (Tanpa kolom Status)`);
      } catch (retryErr) {
         console.error(`❌ Tetap gagal membuat item "${stage.name}":`, retryErr.message);
      }
    }
  }

  console.log('\n🎉 Selesai menambahkan 5 tahap riset ke Notion!');
}

main();
