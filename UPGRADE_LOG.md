# LULUSCPNS UPGRADE LOG — full version history with timestamps
Owner-facing audit trail: every shipped version, who built it, what changed, and
where corners were cut. Newest first. Builder keys: **ASTRA** = xingchi gpt-6.3-astra
via opencode, **MUSE** = owner's external agent, **SUP** = supervisor agent (direct
fixes, disclosed), **He** = Gemini helium verify, **Qw** = inferway qwen review.

## WEB (github.com/Chenruiheng-labs/Lulus-cpns-web)

| When | Commit | Builder | What changed | Status |
|---|---|---|---|---|
| 27-Dec 15:12 | `603a614` | SUP | **RESTORE Paket Lulus (max)** — public pricing card reinstated + full pre-upgrade gradient/gold styling from `e30a7a6`. Muse revisi patch had deleted the public max card and stripped its CSS to stubs. | ✅ VERIFIED_PROD (screenshot 390px) |
| 27-Dec 14:57 | `1c922d2` | MUSE+SUP | Revisi-final frontend (59 files): server-authoritative resume, deadline_ms epoch contract, doubt flags + mobile doubt nav, idempotent finish, saved_choice, rejected-payment banner, typography/contrast pass, mobile price cards. SUP: re-unified cache-bust `r20261227` (patch missed 3 pages). | ✅ TESTED_LOCAL→live, smoke partial |
| 27-Dec 12:54 | `a21c09a` | MUSE+SUP | Desktop/UX v2: site-wide footer, dialog system, offline-resilient tryout, question-list dialog, admin rework, self-hosted fonts. SUP 3-way merge: **Muse built on stale base — guest 401 guard + navigator lost, re-integrated.** | ✅ live, browser-verified |
| 27-Dec 08:57 | `168078c` | ASTRA | Guest tryout silent-failure fix (visible login notice) + 110-chip question navigator. | ✅ VERIFIED_PROD (owner phone) |
| 27-Dec 08:26 | `67988ef` | ASTRA | result-preview showcase rewritten to v2 components. | ✅ live, screenshot |
| 26-Dec 23:26 | `543cc6b` | ASTRA+Qw | Results v2: score hero, accuracy ring, stat tiles, jarak-ke-PG pill, dual-tone strips, pass-logic fix. | ✅ live |
| 26-Dec 14:45 | `32bcbd6` | SUP | Registration extension 21→27 Dec (BKN letter 9002), source-cited, TG post #95. | ✅ live |
| 26-Dec 11:43 | `5398997` | ASTRA | Desktop layer ≥768px (hero band, grids) — mobile untouched. | ✅ live |
| 26-Dec 10:39-48 | `e91fd39`,`f972547`,`903c963` | ASTRA+He | Results design kit v1 (result.css 8 components) + a11y fixes. | ✅ live |
| 26-Dec 00:22-47 | `b72ab56`,`7023d73`,`e30a7a6` | SUP | CSP overhaul: inline scripts → external files; nav null-guards. | ✅ live |
| 25-Dec 22:17-36 | `267f909`,`e81b1f2` | ASTRA+He | SKB pages BMKG/BNN/KKP + security headers (CSP, robots, security.txt). | ✅ live |
| 25-Dec 18:48-21:11 | `4d7dc11`,`47f184c`,`0542b35` | He+ASTRA | /cek-pendaftar, leaderboard, kalkulator, gratis, TIU wave pages; cross-AI audit fixes. | ✅ live |
| 24-Dec 20:15 | `3949175` | ASTRA | /analisis page. | ✅ live (the referenced `assets/inline/analisis.js` was missing before V4; its dangling HTML reference was removed in batch 1. The analysis data renderer remains unavailable.) |

**Pre-upgrade reference point (before all Muse UI work):** `e30a7a6` (26-Dec 00:47).
Rollback target if owner wants full revert: `git checkout e30a7a6` — loses P0 security
fixes, offline tryout, guest fix, idempotent finish. NOT recommended.

## BACKEND (github.com/Chenruiheng-labs/SaaS-project-3)

| When | Commit | Builder | What changed | Status |
|---|---|---|---|---|
| 27-Dec 14:58 | `b04361e` | MUSE+SUP | Revisi-final backend (27 files): /api/tryout/active+flag+POST finish idempotent, saved_choice anti-overwrite, deadline_ms, 409 BANK_CHANGED, **affiliate commission now credited in settle_payment** (web approve path), QRIS magic bytes, payout hardening, factory fixes (9 classes), audit_bank script. 75/75 tests green. | ✅ live, smoke partial |
| 27-Dec 13:42 | `ef27617` | SUP | P0 IDOR: tryout-answer had NO session ownership check (any authed user could post into another user's session) + facts.yaml amnesty fact corrected. | ✅ live |
| 27-Dec 10:31 | `a26666c` | SUP | **Answer-letter rebalance** — 8,087 TWK/TIU items; TWK had 41% keys on A (owner's A/B exploit, 29% > 20% baseline). Now ~20% each. | ✅ live |
| 27-Dec 10:03 | `99b6f45` | SUP | random-import NameError broke every tryout start (owner's "Koneksi terputus" screenshot). | ✅ live |
| 27-Dec 08:57 | `cb3863e` | ASTRA | TKP length-bias: generator constraint + judge rejection rule (Fadhil finding: 77.7% best option = longest). | ✅ live (generation side; 4,336 old items rewrite pass still pending) |
| 27-Dec 06:43 | `3e60d47` | SUP | Official-10 TIU materials per Kepmen 674/2026 (deep-search: analogi kata/kecukupan data NOT official); 827 phantom-tagged items quarantined. | ✅ live |
| 27-Dec 00:45 | `36afbe4` | SUP | Legacy-TIU tags excluded from tryout sampling (Fadhil finding). | ✅ live |
| 26-Dec 22:47 | `2386cb3` | ASTRA+Qw | sec-mon v2 (path pings, credential-stuffing guard). | ✅ live |
| 26-Dec 20:09 | `4f88d91` | ASTRA | Guided manual-add menu (Pro/Ultra/Paket Lulus), 5/5 flow tests. | ✅ live |
| 26-Dec 18:02 | `1706e6e` | ASTRA+Qw | /secmon owner-only security monitor. | ✅ live |
| 23-Dec | `b5cc772` | SUP | A2 forensic watermark: per-uid option permutation on drills. | ✅ live |

## Where corners were cut (owner's call-out, confirmed)
1. **MUSE v2 (`a21c09a`)** built on a stale snapshot — silently dropped the guest 401
   guard and navigator that ASTRA shipped 3 hours earlier. Caught by supervisor 3-way
   merge; re-integrated.
2. **MUSE revisi (`1c922d2`)** removed the Paket Lulus public card + stripped its
   styling (owner caught it). Restored in `603a614` from pre-upgrade `e30a7a6`.
3. **MUSE's "no tryout shuffle needed"** claim was true for their design but ignored
   that tryouts served canonical order (drills didn't) — the data-level letter
   rebalance (`a26666c`) fixed the actual exploit.
4. Supervisor's own miss, on record: `99b6f45` — shipped a sampling filter using
   `random` without importing it; every tryout start 500'd until the owner's
   screenshot exposed it. Every API-touching deploy now gets a logged-in smoke test.

## Still owed (not done by anyone yet)
- TKP rewrite pass over 4,336 existing items (generation side fixed; bank not yet rewritten)
- Riwayat audit sebelumnya mencatat angka bank usang. Batch v4 memakai angka dari brief terbaru, 12.765 soal SKD dan 54.497 soal total.
- /analisis data renderer remains unavailable because `assets/inline/analisis.js` was absent from the supplied base. Batch 1 removed its dangling reference to clear the missing-asset audit without inventing analysis logic.
- Full logged-in smoke: resume+flag+finish-twice+QRIS reject/approve cycle (owner's phone)

## 2026-12-30 — Muse V4 closing merge [MERGED BY SUP]
- Builder key: MUSE (V4 closing patch, md5 9a021ee1) + SUP merge
- Base claim `1cf2f42` not in our repo — applied via `git apply --3way` vs `1c9801d`: 65 files clean, 6 conflicts resolved by hand
- Kept from SUP (12-29 fixes): SEO titles (latihan tes cpns), 79k promo, showPlans logged-in retarget, pickPlan dead-click guard, cara-lulus-skd links
- Adopted from MUSE: app-like mobile (bottom nav 5, mobile-exam-nav), warm-paper CAT theme, logo-seal.svg, intent CTAs (selectUpgradePlan), payment attempt tracking, 0-based resume, plan-null boot fix, no-autoscroll errors, contrast pass (self-reported)
- Bank counts refreshed: 11.766 SKD / 54.946 total (static pages)
- Consults: qwen + helium adversarial — orphan refs none, 1 h1/page clean, no debug remnants, CSP untouched (vercel.json), rollback tag `pre-v4-merge`
- UNVERIFIED at merge: logged-in payment flow end-to-end, Telegram/Google widgets in prod, QRIS render, leaderboard mobile table (known cut-off, unfixed), dev-jargon hint in analisis (unfixed)
- Commit: 203ff5a
