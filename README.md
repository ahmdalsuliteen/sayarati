# HAKA Legal – Case & Contract Tracking System

Static site (HTML/CSS/vanilla JS modules). Sign-in with Microsoft work accounts (Entra ID);
data lives in the SharePoint site `HAKALegal` (lists + document library).

## Structure
```
haka-legal/
├── assets/          # logo
├── css/style.css
├── js/
│   ├── config.js    # Entra app + SharePoint + group IDs (public identifiers)
│   └── app.js       # application logic (Microsoft Graph)
├── index.html
├── vercel.json      # security headers (CSP etc.)
└── README.md
```

## SharePoint (site HAKALegal)
Lists: `Cases`, `Contracts`, `Agreements`, `Tasks`, `Audit`, `Notifs`; document library: `Files`.
Every data list (except Audit) needs a *Multiple lines of text* column named `Extra`.

## Roles (security groups -> SharePoint permissions)
| Group | App role | SharePoint level |
|---|---|---|
| HAKA-Board | Board (read only) | Read |
| HAKA-Legal-Leaders | Head of Legal | Contribute |
| HAKA-Legal-Team | Legal staff | Contribute - No Delete |
| HAKA-IT | IT (full) | Full Control |

Add or remove people in the Entra groups; their access changes the next time they sign in.

## Deploy (Vercel)
1. Push to the private GitHub repo; Vercel redeploys on every push.
2. Entra app registration > Authentication > Single-page application: add the Vercel URL (no trailing slash).
3. Never commit passwords, secrets or `.env` files.

## الإصدار الحالي (ديسمبر 2026)
- التصميم الجديد (Emerald & Graphite) + الوضع الداكن.
- زر «المساعد القانوني ✦» في الشريط (الرابط في js/config.js → agentUrl، مع login_hint تلقائي).
- زر «المحلل الذكي ✦» داخل كل قضية: ينسخ ملف القضية كاملاً (البيانات، الوضع الحالي، الحكم، السجل الزمني الكامل) ثم يفتح المساعد؛ الصق بـ Ctrl+V واكتب طلبك بعد «طلبي:».
- vercel.json يتضمن font-src 'self' لتحميل الخط.
- قبل التجربة على رابط معاينة: أضفه كـ SPA Redirect URI في Entra.

## إضافة شركة جديدة (v2.1)
- من نموذج القضية: آخر خيار في قائمة «الشركة» = «➕ إضافة شركة جديدة…».
- أو من قائمة القضايا: زر «+ شركة جديدة».
- تُحفظ الشركات في قائمة SharePoint باسم **Companies** (أنشئها مرة واحدة: عمود Extra نص متعدد الأسطر Plain text فقط)، وتظهر للجميع وفي الفلتر.
- الاستيراد من Excel يقبل اسم شركة غير موجود في القائمة.
