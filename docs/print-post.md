# Print & post (spec, owner 6 Dec 2026)

**Built 8 Dec (sandbox).** The owner's later word (docs/features.md, 8 Dec) wins over this spec where they differ: no payments by users (no Stripe); the owner approves each order on his Docket and pays through his own Lulu account; children never see prices.

How it runs now: any card of a Finder selection that holds papers has, under its Share tool, "Ask for a printed copy" and "… with mark schemes" (js/learn.js printPills_). The backend (backend/print-post.gs, the one action `item`, mode `print`) writes ONE PDF itself (A4, a cover sheet, "Page n of N", each question's words with answer lines, the mark schemes when asked; figures are not drawn yet), keeps it in the script owner's Drive, asks Lulu's /print-job-cost-calculations/ for the price, and makes two tasks: the owner's "Approve print: N papers, P pages, ~£X" and the requester's "Printed copy: N papers", whose notes say requested, approved, printing, posted (with tracking) — never a price. The owner's tick approves (Share › Decline declines): the PDF and a cover are shared by link, a Lulu print job is made (A4, B&W, coil up to `print.coilMaxPages` pages, perfect bound beyond, cap `print.capPages`: data/settings/settings.json), shipped to the requester's address from the people data (theirs, else a parent's), and Lulu bills the owner's account. "Check the printed copy" reads Lulu's status again; once Lulu has the files the links are unshared. Lulu's base is the Script Property `LULU_API` alone (with `LULU_CLIENT_KEY`, `LULU_CLIENT_SECRET`); unset, nothing runs. Proven with Lulu stubbed by tools/checks/print-post.js.

The original spec follows.

## What it is
A child (or parent) asks for paper copies of what they see in Learn, and a print company prints and posts them to the family's home. Fully automatic: the site makes the PDF and sends the order; nobody prints by hand.

## What can be ordered — the Finder is the order
- One question → that question (with answer space).
- One past paper → the whole paper.
- A Finder selection (e.g. "all Higher Maths papers") → everything in it, as one bundle.

The site builds one PDF from the selection: a cover sheet (who, what, date), page numbers, answer space where a question needs it.

## Who orders
1. The child taps **Print & post**. No price is shown (children never see prices).
2. It becomes a request on the parent's Docket: what, page count, options, price, **Approve / Decline**.
3. The parent approves and pays (Stripe).
4. The order goes to the print company; tracking shows on both Dockets, then "Did it arrive?".

## Options and price (per order, no subscriptions)
Price = pages × rate (B&W or colour) + binding + cover lamination + postage, with a minimum charge, plus our margin. Every number is a setting (existing keys: `print_rate_per_page`, `print_minimum`, `postage_flat`, `laminate_rate_per_page`; add colour rate, binding rates and margin the same way).

- Colour or black & white.
- Binding: stapled (saddle stitch) or coil/comb for thick packs.
- Laminated (gloss/matte) cover on bound packs. Loose-sheet lamination is not offered.
- Big selections show the page count and price before approval, and suggest narrowing down; cap per order (start at 300 pages).

## Print company: Lulu Print API (owner's choice)
- REST API, one copy per order, A4, B&W or colour, double-sided.
- Binding: saddle stitch 4–48 pages, coil about 2–470 pages, perfect bound for long packs.
- Laminated covers; sandbox (api.sandbox.lulu.com); webhooks; tracked UK shipping.
- Cost endpoint `/print-job-cost-calculations/` gives the real price before the parent approves.
- Limits to design around: very short items (one question) are padded up to the product's minimum page count; production plus post is about 3–7 working days.

## Before building
1. Lulu account; real prices from the cost endpoint; set our margin.
2. Exam boards' terms on printing and posting their past papers (we may charge only for the print-and-post service, use our own worksheets and generated questions, or get a licence).
3. Build and test against the Lulu sandbox only, no real prints or charges.
4. Family address and payment: reuse the existing account and Stripe paths; addresses never go in the repo.
