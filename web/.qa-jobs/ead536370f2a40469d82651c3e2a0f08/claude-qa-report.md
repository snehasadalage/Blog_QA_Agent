# QA Report — Excitel Blog: Does Weather Affect Fiber Internet?

---

## Title
**Web Content QA Report**
Page: Does Rain, Heat, or Power Cuts Affect Fiber Internet? The Truth About Broadband Connection in Indian Weather

---

## Scope
This QA review evaluates the live page at **https://www.excitel.com/blogs/does-weather-affect-fiber-internet-india/** against the uploaded reference document (`Does_Rain_Heat_or_Power_Cuts_Affect_Fiber_Internet_The_Truth_About_Broadband_Connection_in_Indian_Weather_1_.docx`).

**Categories evaluated:** Meta, Paragraph, Link, Extra, Heading, Image, Duplicate

**Review date:** 2026-05-03

---

## Executive Summary

The live page is broadly compliant with the reference document. All critical content elements — meta title, meta description, URL slug, H1 heading, all five H2 section headings, all body paragraphs, and both in-content hyperlinks — match the specification exactly and are rendered correctly.

**4 issues** were identified:
- **1 Medium** – heading structure deviation (FAQ questions as H3 vs. specified bold paragraphs)
- **1 Medium** – visible garbled text in the sidebar Recent Articles widget ("3Your")
- **1 Low** – inconsistent trailing slash on a CTA link URL
- **1 Low** – empty alt attributes on functional/UI images

No issues were found in the duplicate or meta categories.

---

## Findings Overview

| # | Category | Severity | Title |
|---|----------|----------|-------|
| 1 | Heading  | 🟡 Medium | FAQ Questions Rendered as H3 Instead of Bold Paragraphs |
| 2 | Extra    | 🟡 Medium | Garbled "3Your" Token in Recent Articles Sidebar |
| 3 | Link     | 🟢 Low   | Inconsistent Trailing Slash on "Get Excitel Connection" CTA URL |
| 4 | Image    | 🟢 Low   | Multiple UI Images Have Empty Alt Attributes |

---

## Detailed Findings

---

### Issue 1 — Heading Structure Deviation in FAQ Section
**Category:** Heading | **Severity:** Medium

**Description:**
The reference document specifies the three FAQ questions as styled bold paragraphs (`<p><strong>…</strong></p>`), not as semantic heading elements. The live page renders all three as `<h3>` elements, deviating from the approved document structure and altering the page's semantic heading outline.

| | Detail |
|---|---|
| **Expected** | `<p><strong>Does rain affect fibre internet?</strong></p>` (bold paragraph) |
| **Actual** | `<h3>Does rain affect fibre internet?</h3>` (and similarly for the other two FAQ questions) |

**Evidence:** Reference document HTML (`<p><strong>…</strong></p>`); live page heading list includes `h3: Does rain affect fibre internet?`, `h3: Why does Wi-Fi stop during power cuts?`, `h3: Is fibre better than wireless in bad weather?`

**Screenshot reference:** live-page.png (FAQs section, lower portion of article)

---

### Issue 2 — Garbled Text "3Your" in Recent Articles Sidebar
**Category:** Extra | **Severity:** Medium

**Description:**
The "Recent Articles" sidebar widget contains a link whose display title is corrupted: *"What is a VPN, and Should You Use One **3Your** Home Internet in India?"*. The token "3Your" is clearly a character-encoding or copy-paste artefact and is nonsensical to readers. The correct phrasing is likely "for Your" or a similar preposition.

| | Detail |
|---|---|
| **Expected** | A correctly rendered article title, e.g. *"What is a VPN, and Should You Use One for Your Home Internet in India?"* |
| **Actual** | *"What is a VPN, and Should You Use One **3Your** Home Internet in India?"* |

**Evidence:** Live page links data — `{"text": "What is a VPN, and Should You Use One 3Your Home Internet in India?", "href": "https://www.excitel.com/blogs/what-is-vpn-home-internet-india/"}`

**Screenshot reference:** live-page.png (Recent Articles sidebar panel)

---

### Issue 3 — Inconsistent Trailing Slash on "Get Excitel Connection" CTA URL
**Category:** Link | **Severity:** Low

**Description:**
The "Get Excitel Connection" call-to-action appears multiple times on the page. Most instances link to `https://promo.excitel.com/all/` (with trailing slash), but at least one instance uses `https://promo.excitel.com/all` (without trailing slash). While both URLs likely resolve to the same destination via redirect, the inconsistency can cause unnecessary HTTP redirects and may affect campaign analytics.

| | Detail |
|---|---|
| **Expected** | All instances consistently use the canonical form: `https://promo.excitel.com/all/` |
| **Actual** | One instance uses `https://promo.excitel.com/all` (no trailing slash) |

**Evidence:** Live page links data contains both `{"href": "https://promo.excitel.com/all"}` and `{"href": "https://promo.excitel.com/all/"}`

---

### Issue 4 — Empty Alt Attributes on UI/Template Images
**Category:** Image | **Severity:** Low

**Description:**
Four images on the page carry empty `alt=""` attributes: the menu icon (`menu-icon-logo.png`), the WhatsApp floating widget icon (`logos_whatsapp-icon_new.png`), the "Get Excitel" side CTA button (`get-excitel-side-button.png`), and a map/target pin icon (`target.png`). The CTA button in particular is a functional interactive element and should carry descriptive alternative text for accessibility compliance (WCAG 2.1 Success Criterion 1.1.1).

| | Detail |
|---|---|
| **Expected** | Functional/interactive images carry descriptive alt text (e.g. `alt="Get Excitel Connection"`); purely decorative images carry `alt=""` by deliberate intent |
| **Actual** | All four images have `alt=""` — at least the CTA button should be descriptive |

**Evidence:** Live page images data: `{"src": "...menu-icon-logo.png", "alt": ""}`, `{"src": "...logos_whatsapp-icon_new.png", "alt": ""}`, `{"src": "...get-excitel-side-button.png", "alt": ""}`, `{"src": "...target.png", "alt": ""}`

**Screenshot reference:** live-page.png (floating right-side CTA button)

---

## Recommended Next Steps

1. **[Medium — Heading]** Review the FAQ section markup with the developer/CMS editor. If the reference document's specification is authoritative, change the FAQ question elements from `<h3>` back to `<p><strong>…</strong></p>`. If the editorial team prefers `<h3>` for SEO/accessibility reasons, update the reference document to reflect this decision.

2. **[Medium — Extra]** Locate and fix the corrupted article title in the Recent Articles widget. The title of the linked VPN article should be corrected at the source (WordPress post title field) to eliminate the "3Your" artefact from all pages where the widget appears.

3. **[Low — Link]** Standardise the "Get Excitel Connection" CTA URL to the canonical trailing-slash form (`https://promo.excitel.com/all/`) across all occurrences in the page template.

4. **[Low — Image]** Add meaningful `alt` text to the functional CTA side button image (`get-excitel-side-button.png`). Confirm the remaining three images (`menu-icon-logo.png`, `logos_whatsapp-icon_new.png`, `target.png`) are intentionally decorative; if so, retain `alt=""` but add `role="presentation"` or equivalent to make the intent explicit.

---

## Artifacts Reviewed

| Artifact | Details |
|---|---|
| **Reference Document** | `Does_Rain_Heat_or_Power_Cuts_Affect_Fiber_Internet_The_Truth_About_Broadband_Connection_in_Indian_Weather_1_.docx` |
| **Live Page URL** | https://www.excitel.com/blogs/does-weather-affect-fiber-internet-india/ |
| **Live Page Screenshot** | `live-page.png` |
| **Structured Page Data** | `live-page.json` |
| **Review Date** | 2026-05-03 |
