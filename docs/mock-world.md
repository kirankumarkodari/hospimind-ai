# Mock world spec (Phase 0)

One seeded dataset in `packages/mock`. Every screen number is **derived** from it. All people are fictional.

## Time
The apps run on the real date and time. The story below is written for **Tue 8 Dec 2026, 9:12 AM IST**, the moment in the designs, and the tests run at that moment. At any other time the dates move and the numbers stay:
- Story times count from when the app was opened (`packages/mock/src/story.ts`). "Wed 2 PM" is tomorrow 2 PM, "Thursday" is the day after tomorrow, "by noon" is about 3 hours from now, and past dates such as "complained on 2 Nov" are a number of days back. Refreshing the page starts the story again from now.
- The 7-day bed forecast starts today and peaks tomorrow. The ICU chart shows Nizampet full from tomorrow 2 PM, once that is inside its 24 hours.
- Revenue covers the 1st of this month up to today. Past days use the usual billing for that weekday, so the month total, projection and shortfall change with the date. The target is ₹20.5 Cr for a 31-day month, less for shorter ones.
- Referral numbers cover the **last 8 days**, not "this month", so 186 referrals and 29% of billing hold on any date.
- Not tied to the clock: today's totals (such as ₹62.5 L revenue today) and the "Morning shift" label.

Values below are taken from the designs in `docs/screens/` and checked for consistency. Where the designs disagree, the resolution is noted.

- **Different from the designs on every screen:** text on orange buttons and Critical beds is dark, not white (Kiran, 16 Dec). White on that orange is too faint to read easily.

## Tenant & user
- Tenant: `sshh` · "SSHH Group" · 6 branches
- User: Mohan Rao, Group CEO, initials MR, greeting "Mohan garu", branchScope `["*"]`

## Branches (Command dashboard table, screen 04)
| id | Name | Beds | Occupied | Occ % | ICU cap / free | Critical | ER waiting | Revenue today | AI risk | Main reason |
|---|---|---|---|---|---|---|---|---|---|---|
| nizampet | Nizampet | 160 | 135 | 84 | 12 / 1 | 2 | 6 | ₹14.2 L | High | ICU fills by Wed 2 PM |
| kukatpally | Kukatpally (PILOT) | 150 | 123 | 82 | 12 / 2 | 3 | 9 | ₹18.4 L | Medium | Night shift 3 nurses short |
| kondapur | Kondapur | 120 | 95 | 79 | 10 / 4 | 1 | 4 | ₹11.6 L | Low | Can take 4 ICU transfers |
| sri-sri-prema | Sri Sri Prema | 110 | 78 | 71 | — (no ICU) | 0 | — | ₹4.9 L | Low | Rehab beds 9 free |
| kadapa | Kadapa | 100 | 88 | 88 | 8 / 1 | 2 | 7 | ₹8.3 L | High | Cath lab backlog 35 min |
| proddutur | Proddutur | 80 | 64 | 80 | 8 / 2 | 1 | 3 | ₹5.1 L | Low | Normal |

Derived checks: beds 720, occupied 583 (81%), critical 9 across 5 branches, revenue today ₹62.5 L (target ₹68.7 L → 91%).
- **Design inconsistency:** ER waiting tile says 31 but the table sums to 29. Tile = sum of table (29), and the tick simulator moves it. Flag for the deck.
- **ICU free** means "not occupied", so it includes beds being cleaned (Kukatpally: 1 free + 1 being cleaned = 2).
- Network health ring (screen 04) uses the same occupancy %.
- Kukatpally critical 3 = ICU-1 (2) + 3B-07 (1). ✔

## Command dashboard (04)
- KPIs: Occupancy 81% (583 of 720), Critical now 9 (2 new), ER waiting (sum, avg 16 min to triage), Staff present 94% (1,243 of 1,326), Revenue today ₹62.5 L (91% of ₹68.7 L), Claims at risk ₹1.9 Cr (pending over 30 days).
- Briefing (7:00 AM): "Good morning, Mohan garu. The group is steady at 81%, but **Nizampet ICU will be full by Wednesday 2 PM**. Three things need you today." Items: 01 Beds (move 2 stable ICU patients Nizampet → Kondapur, 4 free; Review transfer → /beds?branch=nizampet), 02 Money (11 claims, ₹38 L, likely to be rejected, mostly missing documents; Fix before submit → /revenue), 03 Approvals (8 waiting, 3 pass policy; Open approvals → /approvals). Buttons: Listen in Telugu (0:48), Sent on WhatsApp ✓. The headline is the 7:00 AM text; the three items follow live counts.
- **Design inconsistency:** the briefing blames all 11 claims on Aarogyasri discharge summaries, but screen 06 shows several payers and reasons. Wording changed as above.
- Bed demand forecast 7 days (group beds occupied): Tue 583, Wed 605 (peak, ±12), Thu 598, Fri 590, Sat 596, Sun 600, Mon 594; safe limit 648 (90%). Note: "Built from 3 years of admissions, today's OP bookings, planned surgeries and the dengue season trend."
- Smart alerts (2 urgent): Nizampet ICU 92% full (11/12; 2 ER admissions expected by noon, 1 discharge; confidence 91%; Alert desk), Kadapa cath lab delay 35 min (confidence 87%; Call doctor), Kukatpally night roster short (3 nurses on leave, Kondapur float pool has 2 free; confidence High).
- Sidebar footer: "Hospimind is watching · 35 AI models live … Last sync 2 min ago" → show with "Illustrative" label.

## Beds & patient flow (05) — Kukatpally detail
- KPIs: Occupied 123/150 (82%), Free now 21 (6 more being cleaned), AI discharges today 16 (11 very likely before 2 PM), AI ICU demand 24h +3 (caption "1 free, 1 being cleaned"), Bed turnaround 38 min (target 45).
- Units shown in design (76 beds): ICU-1 (12), Ward 2A Medical (24), Ward 3B Surgical (24), Private rooms (16). Add unshown units to reach 150: Ward 4A General (24), Ward 4B Ortho (24), Maternity (16), Day care (10). Keep branch totals: 123 occupied, 21 free, 6 cleaning.
- Statuses from design: Critical IC-03, IC-05, 3B-07. Discharge due IC-08 (88%), 2A-05 (92%), 2A-17 (74%), 3B-11 (81%), 3B-23, PR-05. Occupied with an AI discharge chance: 3B-03 (69%), PR-07 (77%). Free IC-11, 2A-09, 2A-22, 3B-13, PR-03, PR-10. Cleaning 2A-12, 3B-18, PR-15.
- **Design inconsistency:** ICU header says 10/12 but only IC-11 is free. Resolution: make IC-12 "being cleaned" so 10 occupied / 2 not occupied.
- **Design inconsistency:** unit headers say Ward 3B 21/24 and Private 12/16, but their tiles add up to 22 and 13. Tile counts win; the unshown units hold the other 57 occupied, 15 free and 2 cleaning.
- Discharges today (16) = beds marked discharge due or with a chance of 60% or more. Very likely (11) = discharge due or 75% or more. 8 of the 16 are in the unshown units.
- AI bed plan: "ER chest-pain patient needs ICU. Free IC-11 now and step one stable patient down." Steps: 1 ER patient (waiting 42 min) → IC-11; 2 IC-07, stable 48 h → step-down 3B-13; 3 Knee replacement at 11:00 → 2A-09. Why: vitals stable 2 days, doctor note "shift to ward", keeps 1 ICU bed spare. Confidence 88%. **Accept plan** mutation: IC-11 → critical/occupied, IC-07 → cleaning, 3B-13 → occupied, 2A-09 → reserved; ER waiting drops by 1; KPIs recompute (124 occupied).
- Nizampet also has a plan, because the briefing's "Review transfer" opens it: move 2 stable ICU patients to Kondapur (confidence 91%, as in the ICU alert). Accepting it makes Nizampet ICU 9/12 (2 cleaning) and Kondapur ICU 8/10; the group total stays 583.
- ICU next 24h: Now 10/12, +4h 10/12, +8h 10/12, +12h 11/12, +16h 11/12, +20h 11/12, +24h 11/12. Note: "ICU tight from about 8 PM. Kondapur has 4 ICU beds free."
- **Design inconsistency:** the design shows Kukatpally's ICU full this evening, which contradicts "Nizampet runs out first, Wed 2 PM" on screens 01, 02 and 04. Kukatpally now peaks at 11/12. The design turns a bar orange only when the ICU is full; the app does so from 90% (the safe limit, as in the alerts), so 11/12 is orange.
- Likely discharges: 2A-05 Dengue, platelets back to normal 92% (bill ready); IC-08 Post-angioplasty day 3 88% (insurer approval); 3B-11 Appendix surgery day 2 81% (doctor round 11 AM); PR-07 Diabetes control 77% (pharmacy return). Main blocker: insurer approvals (3 patients). Billing alerted.
- Other branches: generate boards procedurally (seeded) matching the branch table counts.

## Revenue & claims (06) — this month so far (1–8 Dec in the designs), all branches
- KPIs: Billed this month ₹4.96 Cr (90% of pace, where pace = days so far × ₹68.7 L daily target; Nov ₹18.4 Cr), Collected today ₹48.6 L (cash, UPI, card, insurer), ARPOB ₹10,520 (+3.1% vs Nov), Claims pending ₹6.2 Cr (412 open), AI rejection risk ₹38 L (11 claims flagged today).
- Projection: actual to 8 Dec (₹4.96 Cr), forecast to 31 Dec ≈ ₹19.6 Cr ± 0.8; target ₹20.5 Cr. The likely range starts at nothing today and widens evenly to ± 0.8 on the last day. Note: "Likely ₹0.9 Cr short of target. Biggest lever: clear the 11 high-risk claims and the ₹2.3 L unbilled ICU items this week."
- Leakage today: Services given not billed ₹2.3 L (17 items, ICU consumables, Nizampet); Discharged bill not closed ₹3.4 L (6 patients > 48 h); Discounts above pattern ₹41,000 (2 bills, same cashier, same shift; confidence 82%, not in the design); Package overruns ₹68,400 (4 patients).
- Claims at risk: CL-88412 Knee replacement · Kukatpally · Aarogyasri · ₹1,45,000 · 91% · discharge summary not attached · Attach summary; CL-88407 Angioplasty · Nizampet · Star Health · ₹2,10,000 · 84% · stent invoice missing barcode · Request invoice; CL-88398 Dengue · Kondapur · CGHS · ₹62,000 · 73% · platelet reports not in file · Pull from LIS; CL-88391 C-section · Kadapa · Aarogyasri · ₹48,000 · 66% · package code mismatch · Fix code; CL-88385 Fracture fixation · Proddutur · Care Health · ₹96,000 · 41% · pre-auth lower than bill · Send enhancement; CL-88380 Pneumonia · Kukatpally · Corporate · ₹54,000 · 12% · all documents present · Submit. The 11 flagged claims are the open ones at 40% risk or more: 5 of these rows (₹5.61 L) plus 6 generated ones (₹32.39 L). Listed newest first, so the designed rows come first. Fix mutation → status fixed, risk drops to ~10%, flagged total recomputes.
- Payer tiles: Aarogyasri pending ₹2.65 Cr (164 claims, ₹41 L over 60 days); Star Health ₹1.27 Cr (86 claims, avg 19 days to pay); CGHS ₹93 L (58 claims, ₹22 L over 60 days); Denial rate 7.4% → 4.9% (expected after AI checks, 90 days — label illustrative). Other payers hold the remaining ₹1.35 Cr (104 claims).
- Daily billing 1–8 Dec (₹ L): 62.1, 63.4, 64.0, 63.2, 61.8, 55.6, 63.4, 62.5 = 496. Occupied beds per day add up to 4,715 bed-days, which gives ARPOB ₹10,520.

## Workforce (07)
- KPIs: Total staff 1,326 (rostered this shift), Present 1,243 (93.7%, face scan + geo-fence), Late today 38 (auto-flagged > 10 min), On leave 52 (23 requests pending), AI gaps next 24h 7 (4 nurses, 2 GDA, 1 tech).
- Staffing forecast · Kukatpally (Today eve / Tonight / Tomorrow AM): ICU-1 −1/−3/0; Ward 2A 0/0/−2; Ward 3B 0/0/0; ER 0/−1/0; OT 0/0/+1; OP +2/0/0.
- Attendance (morning shift, all branches): Doctors 212/220, Nurses 418/436, Housekeeping 176/190, Ward boys/GDA 121/128, Security 84/88, Lab & radiology 61/64, Pharmacy 72/74, Admin/laundry/drivers 99/126 (79%, warning). Sums: 1,243 / 1,326 ✔.
- AI roster fix: "Cover tonight's ICU gap without agency nurses." Steps: 2 float nurses from Kondapur (ICU trained) → ICU-1; move 1 ICU-trained nurse from Ward 3B; ask agency for 1 GDA only. Why: saves ~₹9,600 tonight vs 3 agency nurses; ICU nurse-to-patient ratio stays 1:2. Confidence 90% (not in the design). Send to nursing head → status sent.
- People to talk to (**factual wording only**): S. Ramesh · GDA, Kukatpally — "3 absences in 5 weeks, all on Mondays." P. Anitha · Staff nurse, Nizampet — "Late 2 days after night shifts. Roster gives her only 9 h rest." Agency: CleanPro Services — "Sent 11 of 15 at Kadapa. Shortfall worth ₹40,500. Check it against their bill." (Do not use "burnout or second job risk".)
- **Design inconsistency:** "3rd absence this month, always Mondays" is impossible, as 1–8 Dec has one Monday. Wording changed as above.
- **Design inconsistency:** the design says "without agency cost", but the third step asks the agency for 1 GDA. Title changed to "without agency nurses" (Kiran, 16 Dec).
- The 7 gaps are the shortages in the Kukatpally forecast: 1 + 3 + 1 + 2. On leave (52) and the 23 pending leave requests are numbers read from the hospital's attendance system. The whole screen only shows attendance data: Hospimind cannot change it, so the design's "Open roster" and roster "Edit" buttons are left out, and the agency shortfall is no longer "auto-added" to the bill.

## Approvals (03 mobile, 08 web)
- **No leave or overtime requests** (Kiran, 16 Dec): they belong to the hospital's attendance system, which Hospimind reads but cannot update. The designs on 01, 03, 04 and 08 still show them, or counts that include them (52 pending, 37 pass, 14 for the owner, 9 of them pass). Use the numbers here.
- 18 pending: Discounts 6, Purchases 9, Refunds 3. 13 pass policy (₹4.6 L, approved together after a confirmation), 3 flagged, 8 need the owner. Avg decision time 3 h 20 m (was 2.5 days on paper).
- Owner queue (mobile): 8 items, 3 pass policy totalling ₹2.1 L ("Approve 3"). The phone shows exact amounts, not the rounded ones in the design.
- Designed rows: Knee package 8% on ₹40,000 · Ortho · Kukatpally · ₹3,200 · Approve 94%; Syringe pumps ×4 · Kadapa ICU · Biomedical, 3 quotes (Dr. Reddy) · ₹1,80,000 · Approve 91% (lowest quote, 4% under last order) · needs owner; Cardiac package 15% · Cardiology · Nizampet · ₹27,000 · Your call 55% (above 10% limit; patient is a staff parent; past 3 similar: you approved 2) · needs owner; Laundry chemicals quarterly · Housekeeping · all · ₹2,40,000 · Hold 18% (only 1 quote, price up 18%) · needs owner; Cancelled MRI · Kondapur · Radiology · Refund ₹6,500 · Approve 97% (scan not done, verified in RIS).
- Generate the remaining items to hit the counts above. Split used:

| | Pass policy | Needs a look | Flagged | Total | Of these, owner |
|---|---|---|---|---|---|
| Discounts | 4 | 2 | 0 | 6 | 2 |
| Purchases | 6 | 0 | 3 | 9 | 4 |
| Refunds | 3 | 0 | 0 | 3 | 2 |
| **Total** | **13** | **2** | **3** | **18** | **8** |

- "Needs a look" = fails a rule but has no price or quote problem. It can't be approved in one tap.
- What reaches the owner: discounts above 10%, purchases above ₹1 lakh, and refunds above ₹10,000.
- Rules in force: Discounts above 10% go to the owner; Purchases above ₹1 lakh need three quotes; AI suggests, people decide. Every action is in the audit log.
- Pattern spotted: "Laundry chemicals: 3 orders in 6 months, each from the same single vendor, prices up 18%." Suggest 3 quotes + rate contract, likely saving ₹1.1 L/year. Confidence 89% (not in the design). Actions: Ask for quotes, See orders.
- Decisions update counts on both web and mobile and the home tile.

## Referral CRM (09) — last 8 days
- KPIs: Referrals 186, Became IP 64 (34% conversion), Referral revenue ₹1.42 Cr (29% of billing), Active referrers 312 (1+ in 90 days), AI likely to drift 21.
- Top referrers: Dr. K. Srinivas · GP clinic · Miyapur · 14 · 7 · ₹18.6 L · ▲22%; Lakshmi Diagnostics · Lab · KPHB · 19 · 5 · ₹12.1 L · ▲8%; Dr. P. Madhavi · Gynaecologist · Bachupally · 9 · 6 · ₹10.8 L · same; Sai Nursing Home · Jeedimetla · 7 · 5 · ₹9.4 L · ▼15%; Dr. A. Rahman · Physician · Kadapa town · 11 · 4 · ₹7.2 L · ▲5%; Village health camp · Camp · Proddutur rural · 23 · 3 · ₹4.5 L · new.
- Drift risk: Dr. V. Naresh · Chandanagar 86% (used to send 4 a month, none in 52 days); Sri Balaji Clinic · Nizampet 74% (complained about a bill delay on 2 Nov); Dr. S. Haritha · Kondapur 61% (new hospital opened 1 km from her clinic).
- Each branch also has 2 to 4 smaller referrers and most have a lower drift risk (52–59%), so no branch shows an empty list. They are already part of the totals above, and each brings in less than ₹4.5 L, so the group lists stay as in the design.
- Weekly referrals W1–W8: 93, 107, 90, 121, 133, 115, 146, 163 (W8 = 2–8 Dec, highlighted; with 23 on 1 Dec that makes 186).
- Visit plan · Ravi · Wednesday: 4 visits, 23 km. Confidence 84% (not in the design). 10:00 Dr. V. Naresh (take his 3 patients' discharge notes); 11:30 Sri Balaji Clinic (apologise, show new 3-hour discharge); 2:30 Dr. K. Srinivas (thank-you, share cardiac camp dates); 4:00 Lakshmi Diagnostics (new direct-admission line). The stops are referrers of Nizampet and Kukatpally, so the plan shows only for those two branches and for "All branches". Send to Ravi's phone → status sent.

## Owner mobile home (01)
- Header: Hospimind AI, bell with dot. "Good morning, Mohan garu" · "6 branches · live · Tue 8 Dec, 9:12 AM".
- AI briefing: "Group steady at 81%. **Nizampet ICU full by Wed 2 PM.** 3 things need you." Bullets: Approve ICU transfer to Kondapur · 11 claims (₹38 L) at rejection risk · 3 approvals pass policy, one tap. Telugu audio 0:48.
- Tiles: Beds 583/720 (81% · peak ~605 Wed), Critical 9 (across 5 branches, warning tone), Revenue today ₹62.5 L (91% of target), Approvals 8 (3 pass AI check).
- The tiles restate the Command dashboard's numbers (`getHomeSummary`), so phone and web always agree.
- Not in the design: the sheets behind the briefing lines and tiles. They show the Nizampet bed plan, the 11 flagged claims, each tile split by branch, and the notifications. All use the same data as the web screens.
- The sample alert on the Me tab repeats the Nizampet line from the notifications: "Nizampet ICU 92% full", "2 ER admissions expected by noon. Kondapur has ICU beds free." A tap opens the Nizampet bed plan.

## Ask AI scripted answers (02)
1. "Which branch will run out of ICU beds first this week?" → "**Nizampet**, around **Wed 2 PM**. Kadapa follows on Thursday." Bar list "ICU occupancy · forecast Wed 2 PM": Nizampet 100%, Kadapa 96%, Kukatpally 92%, Proddutur 75%, Kondapur 60%. (The design says 88% and 58%; changed to fit the 11/12 forecast and Kondapur's 6 of 10 beds.) Note: "Why: 2 ER admissions expected, only 1 likely discharge. Kondapur will still have 4 ICU beds free." Actions: Plan transfer to Kondapur (primary), Show patients. Confidence 91% (not in the design; the same as the ICU alert).
2. Telugu: "ఈ నెల ఆదాయం టార్గెట్ చేరుతుందా?" → "December likely ends at **₹19.6 Cr**, about ₹0.9 Cr short of target. Fixing 11 risky claims closes ₹38 L of it." (Telugu reply text can be added later.) Also shows, not in the design: "Why: billing so far plus the usual amount for the 23 days left. Likely between ₹18.8 Cr and ₹20.4 Cr." and Open revenue.
3. "Who is absent today?" → attendance summary from the Workforce data.
4. "Top 5 unpaid claims" → top 5 claims at risk by amount.
- Short answers also exist for beds, approvals and referrals, so the fallback text is true.
- Fallback: "I can answer questions about beds, staff, money, claims, approvals and referrals."
