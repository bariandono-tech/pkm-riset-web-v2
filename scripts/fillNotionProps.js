require('dotenv').config({ path: '.env.local' });

const TOKEN = process.env.NOTION_TOKEN;
const DB_PROJECTS = process.env.NOTION_DB_PROJECTS;
const DB_NOTES = process.env.NOTION_DB_NOTES;

const HEADERS = {
  'Authorization': `Bearer ${TOKEN}`,
  'Notion-Version': '2022-06-28',
  'Content-Type': 'application/json'
};

async function getDatabaseSchema(dbId) {
  const res = await fetch(`https://api.notion.com/v1/databases/${dbId}`, { headers: HEADERS });
  return await res.json();
}

async function queryDatabase(dbId) {
  const response = await fetch(`https://api.notion.com/v1/databases/${dbId}/query`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({ filter: { property: 'StudiOS', checkbox: { equals: true } } })
  });
  if (!response.ok) throw new Error(await response.text());
  const data = await response.json();
  return data.results;
}

async function updatePage(pageId, properties) {
  const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
    method: 'PATCH',
    headers: HEADERS,
    body: JSON.stringify({ properties })
  });
  if (!response.ok) throw new Error(await response.text());
}

async function updateNotes() {
  console.log('\nMemeriksa schema Notes [PARA] agar tidak error lagi...');
  const schema = await getDatabaseSchema(DB_NOTES);
  const readStatusProp = schema.properties['Read Status'];
  
  let validStatusName = 'Completed';
  let isStatusType = false;

  if (readStatusProp) {
    if (readStatusProp.type === 'status') {
      isStatusType = true;
      // Ambil opsi terakhir (biasanya Done / Selesai / Completed)
      const options = readStatusProp.status.options;
      if (options.length > 0) validStatusName = options[options.length - 1].name;
    } else if (readStatusProp.type === 'select') {
      isStatusType = false;
      const options = readStatusProp.select.options;
      if (options.length > 0) validStatusName = options[options.length - 1].name;
    }
  }

  console.log('Mencari data di Notes [PARA] yang StudiOS = ✅ ...');
  const pages = await queryDatabase(DB_NOTES);
  
  for (const page of pages) {
    try {
      const payload = { 'Read Progress': { number: 100 } };
      
      // Auto-detect payload based on schema
      if (isStatusType) {
        payload['Read Status'] = { status: { name: validStatusName } };
      } else {
        payload['Read Status'] = { select: { name: validStatusName || 'Completed' } };
      }

      await updatePage(page.id, payload);
      console.log(`✅ Berhasil mengupdate Note ID: ${page.id} (Status: ${validStatusName})`);
    } catch (error) {
      console.error(`❌ Gagal mengupdate Note ID: ${page.id} - ${error.message}`);
    }
  }
}

async function main() {
  try {
    await updateNotes();
    console.log('\n🎉 Selesai mengeksekusi script otomatisasi Notion!');
  } catch (err) {
    console.error('Terjadi kesalahan fatal:', err);
  }
}

main();
