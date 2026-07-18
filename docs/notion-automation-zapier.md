# Automasi Notion Clipper dengan Zapier

## Prerequisites (Yang Dibutuhkan)

1. **Notion Account** (free tier cukup)
2. **Notion Integration** (gratis)
3. **Zapier Account** (free tier: 100 runs/bulan)

---

## Langkah 1: Setup Notion Integration

### 1.1 Buat Notion Internal Integration

1. Buka https://www.notion.so/my-integrations
2. Klik **"+ New integration"**
3. Isi formulir:
   - **Name**: `Zapier Automation`
   - **Associated workspace**: Pilih workspace kamu
   - **Type**: Internal
4. Klik **Submit**
5. **Copy API Token** yang muncul (simpan di tempat aman)

### 1.2 Beri Akses Database ke Integration

1. Buka database **Readings** atau database clip kamu
2. Klik **"..."** (三点) di kanan atas database
3. Pilih **"Connections"**
4. Cari dan add integration `Zapier Automation`
5. Klik **Confirm**

> ⚠️ **Penting**: Integration harus punya akses read/write ke database tempat kamu mau auto-set visibility.

---

## Langkah 2: Setup Zapier Account

### 2.1 Daftar (Gratis)

1. Buka https://zapier.com
2. Klik **"Get Started Free"**
3. Daftar dengan email atau Google account
4. Verifikasi email

### 2.2 Free Tier Limits

| Feature | Free Tier |
|---------|-----------|
| Zaps | 5 |
| Runs/bulan | 100 |
| Interval check | 15 menit |

---

## Langkah 3: Buat Zap - Auto Set Visibility

### Trigger (Aktivator)

1. Klik **"+ Create Zap"**
2. Search & pilih **"Notion"** sebagai trigger app
3. Pilih **"New Page in Database"**
4. Connect Notion account:
   - Klik **"Sign in to Notion"**
   - Paste API Token dari Langkah 1.1
   - Beri nama connection, klik **"Yes, continue"**
5. **Select Database**: Pilih database Readings/clip kamu
6. Test trigger:
   - Buat page baru manual di Notion
   - Klik **"Test trigger"**
   - Kalau success, akan muncul preview data page baru

### Action (Aksi)

1. Klik **"+"** di bawah trigger
2. Search & pilih **"Notion"** sebagai action app
3. Pilih **"Update Database Page"**
4. Connect Notion account (kalau belum)
5. **Configure action**:

| Field | Isi |
|-------|-----|
| **Database** | Pilih database yang sama |
| **Page** | Pilih `Page ID` dari trigger |
| **Visibility** | Pilih nilai default (misal: `Unread`) |

6. Test action → Klik **"Test & Review"**
7. Kalau success, klik **"Publish Zap"**

---

## Contoh Complete Zap

```
┌─────────────────────────────────────────────────────┐
│  TRIGGER: Notion - New Page in Database            │
│  └── Database: Readings                             │
│      └── Page created via Web Clipper              │
├─────────────────────────────────────────────────────┤
│  ACTION: Notion - Update Database Page             │
│  └── Set: Visibility = "Unread"                    │
│  └── Set: Read Status = "Inbox"                   │
│  └── Set: Date Added = Now                        │
└─────────────────────────────────────────────────────┘
```

---

## Langkah 4: Buat Zap - Auto Categorize (Optional)

Kalau mau lebih advanced, bisa auto-set category berdasarkan URL:

### Trigger yang Sama

### Filter Action

Tambahkan **Filter by Zapier**:

```
Condition: URL Contains "medium.com"
    → Set Category: "Article"

Condition: URL Contains "youtube.com"
    → Set Category: "Video"

Condition: URL Contains "arxiv.org"
    → Set Category: "Research Paper"
```

### Atau Pakai Paths (Multiple Branches)

```
IF URL contains "medium.com"
    → Set Category = "Article"
    → Set Read Status = "Unread"

ELSE IF URL contains "youtube.com"
    → Set Category = "Video"
    → Set Read Status = "Watch Later"

ELSE IF URL contains "github.com"
    → Set Category = "Code"
    → Set Read Status = "To Review"

ELSE
    → Set Category = "Web Content"
    → Set Read Status = "Unread"
```

---

## Langkah 5: Buat Zap - Reminder (Optional)

Auto-set deadline/reminder:

```
IF Read Status = "Unread"
    AND Date Added is older than 7 days
    THEN Set Priority = "High"
    AND Add tag: "Backlog"
```

---

## Advanced: Multi-Step Zap Template

### Template 1: Full Reading Pipeline

```
Step 1: TRIGGER
    - Notion: New Page in Database

Step 2: FILTER
    - Only continue if: Source is "Web Clipper"

Step 3: ACTION
    - Notion: Update Page
    - Set Visibility = "Unread"
    - Set Read Status = "Inbox"
    - Set Date Added = {{today}}

Step 4: ACTION
    - Notion: Update Page
    - Set Category = extracted dari URL (pakai Formatter)

Step 5: ACTION (Optional)
    - Slack/Email: Send notification
    - "New article clipped: {{title}}"
```

### Template 2: Research Pipeline

```
Step 1: TRIGGER
    - Notion: New Page in Database
    - Filter: Title contains "Research" OR "Study"

Step 2: ACTION
    - Notion: Update Page
    - Set Type = "Research"
    - Set Priority = "High"
    - Add tag: "Needs Review"

Step 3: ACTION
    - Notion: Create Page in "Research Queue"
    - Copy: Title, URL, Date Added
```

---

## Troubleshooting

### Error: "Notion has not been connected"

```
Solution:
1. Buka Notion integration page
2. Pastikan database sudah di-share ke integration
3. Test connection di Zapier lagi
```

### Error: "Permission denied"

```
Solution:
1. Buka database → Settings → Connections
2. Pastikan "Zapier Automation" sudah di-add
3. Integration harus jadi "Editor" atau "Full access"
```

### Zap tidak jalan otomatis

```
Solution:
1. Cek Zap status (harus "ON")
2. Free tier: runs limitada 100x/bulan
3. Check Zap history untuk error log
4. Minimum interval: 15 menit (free tier)
```

---

## Alternative: Make.com (Lebih Murah)

Kalau Zapier free tier kurang:

| Feature | Zapier Free | Make Free |
|---------|-------------|-----------|
| Runs/bulan | 100 | 1000 |
| Multi-step | 3 steps | 6 steps |
| Interval | 15 min | 15 min |
| Price | Gratis | Gratis |

**Setup Make mirip banget**, bedanya:
- Interface drag-drop
- Visual workflow lebih jelas
- Free tier lebih generous

---

## Quick Checklist

```
□ 1. Buat Notion Integration
□ 2. Share database ke Integration  
□ 3. Daftar Zapier
□ 4. Connect Notion ke Zapier
□ 5. Buat Zap dengan trigger "New Page"
□ 6. Tambah action "Update Page"
□ 7. Set visibility property
□ 8. Test & Publish
□ 9. Test dengan clip article baru
□ 10. Verify visibility ter-set otomatis
```

---

## Reference Links

- Notion API: https://developers.notion.com/
- Zapier Notion Integration: https://zapier.com/apps/notion/integrations
- Make.com: https://www.make.com/

---

*Generated: 2026-07-10*
