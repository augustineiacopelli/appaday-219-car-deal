# Car Deal | AppADay 219

Paste a car listing and get the **out the door (OTD)** price to negotiate toward: an opening offer, a target and a walk-away number, all in total dollars with tax, title, tag and fees included. The number tightens as you shop, from the listing to the lot visit to the pre-purchase inspection, and a negotiation coach organizes what the dealer said and suggests your next counter.

**Live:** https://augustineiacopelli.github.io/appaday-219-car-deal/

Built for a Wichita, Kansas purchase, and it works for any ZIP.

## Quick start

1. **Add a listing.** Take 2 or 3 screenshots of the listing (price and miles, details, features), or copy the whole ad or the CarGurus or Autotrader alert email, and tap *Save and extract*. A link alone works only for sites that let readers in; CarGurus and Facebook Marketplace block every app and AI, so the app asks for screenshots or text right away instead of wasting a call. Claude reads out the year, make, model, trim, miles, VIN, seller and red flags. Fields Claude was unsure of are tinted amber.
2. **Research the market.** Claude searches the web for comparable listings near your ZIP (Cars.com, CarGurus, Autotrader, CarMax, Carvana and dealer sites). Comps are searched within a radius of the car's own ZIP (200 miles by default; change it per car on the Listing tab or the default in Settings). Every comp must be a direct link to that one car's page: a comp also needs a known location (ZIP or City, ST) so its distance to the car can be measured; search or results pages, comps with no link or no location, duplicates and anything outside the radius are left out and listed with the reason. Changing the radius re-filters the saved comps right away, with no new research. Confidence drops to Medium under 6 linked comps and Low under 3. It returns a fair low, middle and high price, the comps with links, any KBB or Edmunds figures it found in text, proposed adjustments, and a confidence level with the reason.
3. **Fill in Manual values if you want.** KBB and Edmunds valuation tools need a real browser, so Claude often can't read them. Look the car up yourself and type the range into *Manual values*. Each box you fill overrides the AI number.
4. **Visit the lot.** Tap *Add lot photos* (on the Overview or Lot tab) and shoot the tires, dash with the engine running, each side of the body, wheels, interior, under the hood and any damage. Claude inspects them right away with the asking price and fair range in view. Problems come back as deductions with Wichita repair costs, and better-than-typical condition (nearly new tires, a very clean interior) comes back as a conservative addition. A Condition vs price card grades the car and says which way the price should move. Accept the findings you agree with (or *Accept all*) and the Target moves. You also get a lot checklist and timestamped notes.
5. **Read the history report.** Open the History tab (or tap *Add CarFax or AutoCheck* on Overview) and add photos or screenshots of every page, the PDF, or the pasted text. Claude explains owners, accidents and damage, title brands, odometer, service gaps, use type (rental, fleet, lease), open recalls and where the car has lived (flood, rust or hail risk). It lists red flags, questions to ask the dealer, and checks for the pre-purchase inspection (also shown on the Inspection tab with *Copy for the shop*), and adds signed history adjustments to the ledger.
6. **Add the inspection.** Paste the pre-purchase inspection (PPI), type what the mechanic said, or attach the PDF or photos. Claude turns it into priced findings. Safety items carry a "fix before purchase or price in full" badge, and possible deal breakers are listed.
7. **Record or paste the talks.** Record on the lot, with a live transcript where the browser supports one, or paste texts, emails or a Voice Memos transcript. The coach pulls out every quoted number, fee, add-on, promise and pressure tactic, then suggests a counter OTD (always kept between your Opening and Walk-away) with scripts and questions to ask. A dealer quote it finds can be saved to the OTD sheet in one tap.
8. **Check the OTD sheet.** Every line is editable. Compare it line by line with the dealer's buyer's order, work back from an OTD you want to the most you can offer, and copy a ready-made "send me the written out the door buyer's order" message.
9. **Compare and finance.** Compare up to four cars side by side. The financing modal sets up to four loans side by side, with your pre-qual first, and shows the monthly payment, total interest, total paid and cost over cash.

## From Car Scout

[Car Scout](https://augustineiacopelli.github.io/appaday-230-car-scout/) can send a car here with a link. Car Deal shows the car and asks before adding it, and offers to update the asking price if the VIN is already in the garage. If you saved Car Deal to an iPhone Home Screen, the link may open in the browser, which keeps separate storage: use *Copy for Car Deal* in Car Scout and paste it into the listing box in the saved app.

## How the numbers are computed

Claude supplies the inputs: market values, comps, findings, repair cost ranges and local fees. The browser does all the math, so every dollar on screen can be reproduced and is covered by tests.

* Fair low, middle and high come from Manual values first (per field), then the AI research.
* Only **accepted** adjustments count. Each uses the amount you chose, which defaults to the midpoint of its range. Deductions subtract and additions add.
* **Opening** = fair low minus net deductions.
* **Target** = the average of fair low and fair middle, minus net deductions.
* **Walk-away** = fair middle minus net deductions, and never below Target.
* Each price is floored at $0 and rounded to the nearest $50, then run through the OTD engine to get the out the door figure.

### The OTD engine (Kansas rules, verified December 2026 against KDOR Pub. KS-1526)

* Taxable amount = vehicle price + doc fee + taxable add-ons you keep + service contract + taxable other fees, minus the dealer discount, minus the trade-in allowance.
* Kansas taxes the net price after the trade-in on **dealer** sales. Private sales get no trade credit and no doc fee.
* Doc fees, dealer add-ons and service contracts are taxable. GAP is not taxed when it is listed separately.
* Dealer discounts lower the taxable price. Manufacturer rebates are applied after tax, because the 2018 to 2024 rebate exemption ended June 30, 2024. Confirm with the dealer how yours is applied.
* The sales tax rate follows the **dealer's** location. Wichita is 7.5 percent (state 6.5 plus Sedgwick County 1.0), and ZIP 67219 is 8.5 percent. For any other ZIP, tap *Look up fees for this ZIP*. If your home rate is higher, the county may collect the difference as local use tax when you register.
* Sedgwick County tag office defaults: title and tag $10.50, modernization $4, facility $5, and registration estimated at $45 (editable). Vehicle property tax is left blank, with a "not included yet" chip, until you fill it in. Estimate it with the [Sedgwick County estimator](https://www.sedgwick.gov/tag-office/fees-and-payment/vehicle-property-tax-estimator/) or the [Kansas lookup](https://mvs.dmv.kdor.ks.gov/VehiclePropertyTaxLookup).
* Kansas has no doc fee cap. The default is $499, editable.
* Tag office costs are included in the OTD by default. A toggle shows the dealer-only total.

## What Claude can and cannot reach

* Research uses the Claude API web search tool (up to 6 searches per run by default, set in Settings) and the web fetch tool (up to 4 page reads). Fetch can only open pages that showed up in search results or the listing link you pasted, and it can't render JavaScript pages. KBB, Edmunds and many listing sites therefore often return nothing, which is why Manual values always win.
* **Cost:** web search is $10 per 1,000 searches plus tokens, so about 6 cents in searches per research run plus tokens. Web fetch costs tokens only. Extraction, photo reads, the inspection and coaching cost tokens only.
* Listing links: the app strips tracking codes, then Claude tries to read the page and searches for it. Sites whose robots rules block readers (CarGurus, Facebook Marketplace) cannot be read by any AI service, so screenshots or pasted text are the reliable path.
* If your organization has web search turned off, research falls back to Claude's general knowledge and is marked Low confidence.
* Without an API key, every AI button explains how to add one. Manual entry, the OTD math, compare and financing all still work.

## Recording and privacy

* Kansas is a **one-party consent** state, so you may record a conversation you are part of. Other states may require everyone's consent, so check the law before recording elsewhere. The app shows this note before your first recording.
* Audio stays in this browser's storage (IndexedDB) on the device that recorded it. It never syncs, and you can delete it from the talk or with *Delete all recordings on this device* in Settings.
* Full photos stay on the device that took them. Small thumbnails (under 6 KB each) sync.
* Only text goes to Claude (plus photos or the PDF when you ask for an analysis), and it goes straight to api.anthropic.com with your own key.

## Sync across devices

Car Deal uses the shared **AppADay Sync** backend v2 (the Apps Script in the appaday-217-closeout repo). The backend needs no redeploy. To set it up:

1. Optional: in the Apps Script project, open *Project Settings*, then *Script Properties*, and add `SYNC_PASSPHRASE_219` with a passphrase that only unlocks Car Deal. The master passphrase also works.
2. In Car Deal, open Settings, then Sync. Paste the `/exec` URL and the passphrase, and tap *Save and sync now*.
3. On the second phone, tap *Show join QR* on the first phone, then *Scan QR* on the second.

What syncs: cars, listing details, market research, adjustments, the OTD sheet, quotes, notes, transcripts and coaching, photo thumbnails, your home ZIP, default fees and pre-qual. Merging works at the item level, so ledger items, notes, talks, photos and quotes each keep the newest edit. Deleting a car syncs too.

## Settings

API key (shared AppADay key ring), model for research, inspection and coaching (Sonnet by default, Opus optional), research limits, home ZIP, default fees with a Reset to Wichita button, pre-qualified loan, sync, storage use, JSON export and import (merge or replace), and deleting recordings.

## Tests

```
node test.js
```

`test.js` pulls the pure CORE block out of `index.html` and runs 40 checks in Node with no dependencies. They cover the OTD engine (including the Wichita example: $24,000 price, $499 doc fee, $6,000 trade, 7.5 percent tax gives $1,387.43 tax and a $25,950.93 OTD), the work-back solver, the pricing formula, loan math, the sync merge, AI response normalizers and the listing pre-parser.

## Disclaimer

These are estimates to help you negotiate, not an appraisal or tax advice. Confirm every tax and fee on the written buyer's order before you sign.

Part of [AppADay](https://augustineiacopelli.github.io/appaday/), a new app every day.
