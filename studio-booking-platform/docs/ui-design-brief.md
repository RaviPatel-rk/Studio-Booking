# Studio Booking: UI/UX design brief

**For:** the designer picking up this product
**Product stage:** working full stack, functional UI, needs a designer's pass
**Market:** Mumbai and the surrounding shoot belt, India
**Last updated:** 6 December 2026

---

## 1. What we are building

Studio Booking is a marketplace for **shoot locations and studios, booked by the hour**.

A producer has a date, a brief and a budget. Today they ring four contacts, wait a day for each to answer, and still do not know the rate until someone quotes it. We want them to open the site, see what is actually free on their date, see the hourly rate on screen, and book it themselves.

Two sides to the market:

- **Demand:** production people who need a room or a location for a specific day.
- **Supply:** people who own a studio, a bungalow, a cafe, a warehouse or a farmhouse and want it earning on the days it sits empty.

Phase one covers Mumbai City, Thane, Navi Mumbai, Panvel, Lonavala, Karjat and Alibaug. These seven areas are where most Mumbai productions actually shoot.

---

## 2. Who uses it

This is **B2B**. The person booking is doing their job, usually under time pressure, often on a phone between other calls. They are not browsing for pleasure.

**Demand side, roughly in order of volume:**

| Who | What they need |
|---|---|
| Ad film and commercial producers | Controlled studio space, cycloramas, rigging, parking for trucks |
| Film and web series line producers | Multi day holds, real locations they can dress |
| Podcasters | Treated rooms, multiple mics, quiet, predictable |
| Music producers | Live rooms, vocal booths, late night access |
| Photographers | Daylight studios, lookbook space, tabletop sets |
| Creators and agencies | Short vertical video shoots, often same week |

**Supply side:** owners who range from a professional studio with a manager to a family that owns a bungalow in Alibaug. The listing flow has to work for both, which means it cannot assume technical confidence.

What they all share: they care about **date, price, size, access and whether the owner will actually answer**. They do not care about our brand story.

---

## 3. The promise

Three things, in priority order. If a design decision trades one away, it should be the third.

1. **The rate is on screen before you talk to anyone.** No "enquire for pricing".
2. **What you see as free is actually free.** Availability is real, and the slot is held while you pay.
3. **Booking takes three or four clicks.** From a listing to a confirmed booking. This is a hard number, not an aspiration. Count the clicks in your flow.

---

## 4. Non-negotiables

These came from the founder and from testing. Treat them as constraints, not preferences.

**It must not look AI generated.** This is the one we have been corrected on most. Concretely, that has meant:

- No decorative checkmark trust rows, no invented review scores, no fake client logos, no "trusted by 500+ studios" when we have nine.
- Every number on the page comes from the live API. If we have nine spaces, the page says nine.
- No em dashes or en dashes anywhere in the copy. Use commas, colons, or a new sentence.
- Layouts that look considered rather than generated: no ragged final grid rows, no orphaned cards, nothing centred by accident.

**Indian audience, Indian context.** Rupees with the correct symbol and formatting, IST, Indian locality names, Indian faces and spaces in photography, phone number as a first class identifier (not an afterthought under email).

**Green.** Deep evergreen is the brand. It should read established rather than startup neon.

**Trustworthy typography.** The founder's reference for tone is Airbnb: calm, legible, confident, not flashy. Type should be comfortable to read for someone scanning twenty listings.

---

## 5. What already exists

Do not start from a blank canvas. There is a working product with 38 routes across four surfaces. Your job is to raise it, and to redesign specific areas where the current solution is merely functional.

**Public (highest priority for you):**

| Route | State |
|---|---|
| `/` landing | Built. Hero search, category grid, locality tiles, listings rail, how it works, owner CTA |
| `/studios` search and results | Built. Filter bar, chips, drawer, card grid, pagination |
| `/studios/:slug` listing detail | Built. Gallery, specs, amenities, sticky booking rail, slot picker |
| `/checkout/:bookingId` | Built, functional only. **Needs your attention most.** |
| `/booking/success/:id` | Built, plain |
| `/list-your-studio` | Built, thin. This is our supply funnel and it shows |
| `/login`, `/register`, `/forgot-password` | Built, generic |

**Customer account:** bookings list, booking detail, profile.

**Owner:** dashboard, studios, create and edit studio, schedule, calendar, bookings, earnings, payouts, settings. The create and edit studio flow is long and is the weakest part of the product.

**Admin:** dashboard, users, studios, pending approvals, bookings, payments, refunds, commission, categories, reports, settings.

If you only have time for a subset, the order of commercial value is: **listing detail, checkout, search results, list your studio, landing**.

---

## 6. The current visual system

You may change any of this, but please change it deliberately and tell us why. It is a coherent system, not a set of defaults.

**Colour**

| Token | Value | Use |
|---|---|---|
| `--brand-950` | `#04251a` | Deepest green, overlays |
| `--brand-900` | `#063525` | Hero, dark surfaces, footer |
| `--brand-600` | brand mid | Primary buttons, links, active states |
| `--brand-50` | palest green | Hover and selected field backgrounds |
| `--gold-500` | `#c79a2e` | One accent, used sparingly (the italic word in the headline, "most booked" flags) |
| `--ink-900` | `#12211b` | Primary text |
| `--ink-600` | mid | Secondary text, field labels |
| `--ink-400` | light | Muted text |
| `--paper` | `#ffffff` | Cards and surfaces |
| page background | warm off white | Not pure white, keeps it from feeling clinical |

**Type**

- Display: **Fraunces** (variable serif), for marketing headlines only.
- Interface and body: **Plus Jakarta Sans**.
- The split is deliberate: editorial voice in the hero, neutral and legible everywhere a person is doing work.

**Spacing scale:** 4, 8, 12, 16, 24, 32, 48px. Use it.

**Radii:** 8 / 12 / 16 / 22px, plus a pill. Cards use 16, the hero search bar uses 22.

**Container:** 1200px, widening to 1340px above 1600px viewport, with a side gutter that runs 24px up to 40px.

---

## 7. Hard-won interaction rules

Each of these cost us a round of rework. Please design within them or tell us what you want to change and why.

**The hero search bar**

- Four fields (what, where, when, how long) plus a Search button.
- An open panel must **fit between the bar and the end of the hero**. If a panel overruns, it lands on the content below and looks broken. The current floor is driven by the tallest panel, a six week month in the calendar at 232px. Design panels short, or tell us the hero needs to grow.
- A panel opens **centred on the field that was clicked**, clamped so it never leaves the bar, with a caret pointing back at that field.
- The panel must not change height after a click. We had a "clear date" row that appeared on selection and shoved the panel 36px into the section below.

**Grids**

- Twelve shoot categories, because twelve fills a four column grid exactly. If you propose a different number, make it divide cleanly.
- Seven localities. The tiles use a layout that does not strand an eighth empty cell.
- Curated rails are capped so they always fill complete rows. Search results are allowed ragged last rows, because the count follows real matches.

**Alignment**

- Everything on the page shares one left margin: hero copy, search bar, section headings, grids.
- The stat band under the hero is the one deliberate exception and is centred.

**Cards**

- The price block is pinned to the bottom and must occupy the same height whether a price exists or not, so the dividers line up across a row.

---

## 8. Technical reality you must design within

This matters. Some of what the UI currently implies is not yet backed by the API, and a design that leans on it will not ship.

**Not built yet:**

- **Payments.** There is a test payment path only. No Razorpay, no UPI, no cards. Design the checkout you want, and flag what it assumes.
- **Reviews and ratings.** No service exists. Do not design a five star system into cards without telling us it is net new work.
- **Shoot type as a real field.** The twelve categories map onto a handful of backend categories. Filtering by "Reels and UGC" is approximate today.
- **Studio versus live location.** Shown in the UI, not stored in the database, so the filter currently does nothing.
- **Distance and map search.** We can find the nearest of seven localities by centroid. We cannot sort by distance from a point, and there is no map view, because listings have no coordinates.
- **Reference image search** ("find me places that look like this"). Wanted by the founder, not built.
- **Google and phone OTP login.** Buttons would be lying today.

**Built and reliable:** search and filtering by city, category, capacity, price and amenities; real availability by date and duration; slot holding while a booking completes; role based access for customer, owner and admin; email and phone login with JWT.

**Rendering:** React single page app. Anything you design that needs to be found on Google needs a prerender step, which is not in place. Flag it if your design depends on search traffic.

---

## 9. Accessibility and responsive

Not optional, and we test these automatically.

- **Contrast:** body text at least 4.5:1, large text at least 3:1, measured against what actually renders. White text over a photograph is measured by sampling the pixels behind it, not by trusting the CSS colour.
- **Hover and focus:** every interactive element needs a visible focus state. We shipped a bug where link buttons turned their label the same green as their hovered background and the text disappeared, so please specify hover colour explicitly for every variant.
- **Touch targets:** at least 44px on phones. Desktop can be tighter, and the calendar deliberately is.
- **Widths we test:** 360, 390, 480, 600, 768, 834, 912, 1024, 1180, 1253, 1366, 1440, 1519, 1604, 1920.
- **Key breakpoints in the current build:** 620 (short field labels), 860 (nav collapses), 920 (dropdowns become bottom sheets), 1040, 1600 (wider container).
- **Mobile:** search panels become bottom sheets with a grab handle and an explicit dismiss, because there is nothing to click past.
- No horizontal scroll at any width.

---

## 10. Content and tone

- Plain English over trade jargon. We changed "shoot belts covered" to "localities covered" because only production people knew what a belt was.
- Short labels. "Where", "When", "How long".
- Say the real thing: "Price on request" rather than a blank, "No spaces listed yet" rather than an empty grid.
- Never imply volume we do not have.

---

## 11. Photography and licensing

Current imagery is placeholder, and some of it is Creative Commons requiring attribution. Two rules for anything you specify:

1. **A licence covers copyright, not likeness.** Do not put identifiable private people in marketing imagery without a model release. This rules out most free wedding and event photography.
2. **Every card needs a designed fallback.** Spaces will be listed without photos. A category or listing with no image must look deliberate, not broken. We use a textured panel with a line icon.

Art direction we need from you: one consistent treatment across a mixed set of sources. Aspect ratio, crop logic, grade, and a gradient that keeps white text readable on both bright and dark photographs.

---

## 12. What we would like back

1. **Audit of what exists**, with your view on what to keep. We are not looking for a rebrand.
2. **Redesigned flows** for listing detail, checkout, and list your studio, at desktop and mobile.
3. **A component spec** we can build against: buttons and every state, fields, cards, chips, dropdowns, sheets, tables, empty states, loading states, error states.
4. **Art direction guide** for photography.
5. **The click count** for your booking flow, from listing to confirmation.

Figma or similar. Please include the states, not just the happy path. Loading, empty, error and permission denied are where this product currently looks least finished.

---

## 13. Questions we expect you to push back on

- Is the hero search the right primary action, or should the landing page lead with inventory?
- Seven localities is correct today. What happens at seventy?
- Is a single hourly rate enough, or do we need half day and full day pricing before launch?
- Should the owner and admin surfaces share the customer design system, or is a denser internal system justified?
- What is the minimum a listing needs before it is allowed to go live?

---

## 14. References the founder likes

- **scouty.com** (primary reference for the hero and search pattern)
- **giggster.com**
- **alivekraft.com**
- **scoutandshoot.in**
- **airbnb.com** for type, tone and trust, not for visual style

---

## 15. Working with the build

The current UI is in React with a plain CSS design system (custom properties, no framework). Anything expressible as tokens, spacing and component states will translate quickly. Anything that needs a new backend field will not, so please mark those clearly.

There is an automated layout audit that checks alignment, overlap, grid completeness, contrast, dead space and horizontal scroll across fifteen widths. If you give us measurable rules, we can enforce them.
