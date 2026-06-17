# ScoutSaaS v2 — Redesign & Growth Roadmap

**Branch:** `v2-redesign` (frontend `elite-b2b` + backend `veloraa`).
**Rule:** never merge to `main` until DNS + Razorpay live keys + full QA sign-off. `main` stays the live product the whole time.

---

## Design direction (studied from noteworthy.studio)
Move from the current **dark glassmorphism** to a **light, editorial, content-first** system:
- **Palette:** warm off-white background (~`#FAFAF7`), near-black text (~`#141414`), neutral grays; **one** restrained accent reserved for CTAs/links.
- **Type:** modern geometric sans (Inter / Geist), oversized editorial headlines, generous line-height + whitespace.
- **Layout:** text-forward (lists over heavy cards), a horizontal "trusted by" logo strip, prose service sections, subtle motion only.
- **Voice:** confident, lightly playful.
- **Nuance:** the **landing page** goes full noteworthy-style; the **in-app dashboard** uses the same tokens but adapted for data density (tables/leads).

---

## Phases (UI first, by explicit priority)

### Phase 1 — UI & public landing  ⟵ START HERE
- 1.1 Design system: color/type/spacing tokens, Tailwind theme, base components.
- 1.2 Public marketing landing page (no account needed): hero, value props, how-it-works, "trusted by" agency strip + social proof, pricing teaser, FAQ, CTA, footer.
- 1.3 Re-skin the in-app shell (sidebar/topbar) + key screens in the new system.
- 1.4 Redesign the niche selector (visual, inspired by the reference).

### Phase 2 — Lead lifecycle: Wishlist + auto-cleanup
- 2.1 **Saved / Wishlist** flag on `org_leads` (pin/unpin a business).
- 2.2 **Lifecycle ("the bucket"):** untouched + unsaved leads auto-expire after N days (soft-delete + grace window), with an "expiring soon" indicator and manual remove. **Never** delete saved or worked leads (analyzed / contacted / past NEW stage).
- 2.3 Bulk auto-send targets **only wishlist/saved** leads.

### Phase 3 — Credit system redesign (psychology + beta discount)
- 3.1 Rebalance free credits + action costs so free tastes value but doesn't replace buying.
- 3.2 Beta-discount framing: anchored "regular" price struck through, "X% off — beta", gentle urgency.
- 3.3 Upgrade nudges, expiring-credit prompts, light social proof.
- 3.4 Razorpay live integration.

### Phase 4 — Launch: DNS, email domain, Razorpay live, QA, merge
- 4.1 Custom domain + Resend domain verification + real `APP_BASE_URL`.
- 4.2 Razorpay live keys + webhook.
- 4.3 Token-refresh hardening + keep-alive (kills the cold-start relogin).
- 4.4 Full QA on staging → merge `v2-redesign` → `main`.

---

## Testing setup (how you preview without touching live)
- **Frontend:** every push to `v2-redesign` gets an automatic **Vercel Preview URL** (unique, shareable). `main` production stays live.
- **Backend:** a separate **staging Render service** deploying from `v2-redesign` + a **Neon branch database** (Neon clones the DB instantly) so v2 schema changes never touch prod data. The preview frontend points at staging via the `VITE_API_URL` env var.

---

## Housekeeping
- Mark resolved items / update `PRODUCT_REPORT.md` as each phase lands.
