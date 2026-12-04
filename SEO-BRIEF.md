# Lulus CPNS Web — Technical & SEO Brief (for external AI optimization)

## Product
Indonesian CPNS (civil-service exam) prep SaaS. Telegram bot @Lulus_cpns_bot
(pre-existing, main product) + web platform launched 2026-12-04. Same account/DB
across bot, web, and Telegram Mini App. Audience: Indonesian CPNS exam takers
(SKD = TWK + TIU + TKP sections). UI language: Indonesian. Pricing: Free 10
questions/day; Pro Rp 30.000/month (QRIS manual approval).

## Architecture (constraints an optimizer must respect)
- **Frontend**: SINGLE static file `index.html` on **Vercel** (Hobby plan),
  URL `https://luluscpnsweb.vercel.app/`. Vanilla JS, no framework, no build step.
  Other static files: robots.txt, sitemap.xml, README.md.
- **Backend API**: FastAPI on our own VM (NOT on Vercel). The frontend calls it
  cross-origin at `https://<trycloudflare-tunnel-host>/api/...` — the tunnel host
  CHANGES when the VM restarts (currently hardcoded in a `const API = '...'`
  line in index.html). Plan: custom domain + Cloudflare to make the API origin
  permanent (e.g. api.luluscpns.com).
- **Login**: Telegram Login Widget (OAuth popup) + Telegram Mini App SDK
  (auto-auth when opened inside Telegram). Auth requires the domain to be
  registered with @BotFather — a constraint on adding new domains.
- **Bot-side twin**: Telegram Mini App is attached to @Lulus_cpns_bot pointing
  to the same Vercel URL.
- Vercel Hobby serves static only (no SSR/edge functions used). Could enable
  Vercel rewrites to proxy /api later (would also make the API origin stable
  under the same domain — good for SEO AND cookies).

## Current SEO state (already implemented)
- <title>, meta description (Indonesian, keyword-targeted), robots
  (index,follow,max-snippet:-1), canonical to https://luluscpnsweb.vercel.app/
- GEO: geo.region=ID, geo.country, content-language id-ID, all content Indonesian
- OG tags (title/description/type). No og:image yet (needs hosted 1200x630 PNG)
- **JSON-LD @graph**: WebApplication (with Offer Rp30k IDR) + FAQPage
  (5 Q&As: jumlah soal 110/TWK30-TIU35-TKP45, harga, passing grade 65/80/166,
  cara login, kisi-kisi alignment) — mirrored by VISIBLE FAQ markup
  (itemscope microdata, same answers) on the page
- robots.txt + sitemap.xml (single URL) with sitemap reference
- theme-color, viewport, mobile-first single-column layout (fast LCP expected;
  zero JS frameworks, one external script: telegram-widget.js)

## Known gaps / requests to the optimizing AI
1. Content depth: page is functional (drill/leaderboard/FAQ) but thin for
   ranking. Need landing copy, how-it-works, testimonials space, blog/kisi-kisi
   content plan. Suggest IA + page structure (extra pages OK — static).
2. og:image + twitter:card assets (need a 1200x630 PNG we can host).
3. Multi-page plan vs SPA single-file (currently one index.html; can split into
   /, /upgrade, /affiliate, /faq — all static).
4. Keyword targets (Indonesian, our suggestions): "tryout CPNS", "latihan soal
   SKD CPNS", "simulasi CAT CPNS gratis", "soal TWK TIU TKP", "passing grade
   CPNS 2026", "kisi-kisi SKD CPNS 2026". Validate/expand.
5. AEO: we have FAQPage schema; suggest additional entity/schema coverage
   (Organization, BreadcrumbList) and any GEO/AEO tactics for Indonesian
   answer engines (and ChatGPT/Perplexity citations).
6. Performance: single 6KB HTML + inline CSS; only external scripts are
   Telegram's two widget SDKs (async). Image only via API. Should score well —
   confirm and note anything that would block CWV.
7. Constraint reminder: anything requiring server-side rendering or dynamic
   pages must stay compatible with (a) static Vercel hosting, or (b) a rewrite
   proxy to our FastAPI backend.
8. Do NOT suggest: putting the API/DB on Vercel, removing Telegram auth,
   translating UI to English (audience is Indonesian-only).

## What the product actually does (for accurate landing copy)
- Daily drill (TWK/TIU/TKP) with instant answer explanation, difficulty tiers
  (Easy/Medium/HOTS/Extra-HOTS, 30/45/20/5 mix matching real exam prep)
- Full CAT simulation: 110 questions (TWK 30, TIU 35, TKP 45), 100 minutes,
  max score 550, passing 65/80/166 — mirrors official KepmenPANRB 321/2024
- Leaderboard, streaks, Pro unlimited drills, 2 tryouts/day, review mode
- Referral: 1 invited friend = 1 day Pro (self-claim). Affiliate: 10%
  commission, DANA/ShopeePay payout, min 1K followers, manual approval
- Question bank: 7,900+ judged items and growing; figural/visual TIU questions
  with rendered images

## Links
- Site: https://luluscpnsweb.vercel.app/
- Public repo (frontend): https://github.com/Chenruiheng-labs/Lulus-cpns-web
- Telegram bot: https://t.me/Lulus_cpns_bot
