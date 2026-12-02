# Verification log

Verifier: Sovereign Library source verifier. Scope: `research/sources.md` against the sources named below. Nothing else was edited.

## Summary (current as of Dec 2, 2026, after Pass 2 and the QC-driven fixes; history is in the appendix)

Status of earlier follow-ups: the Petreius caption, the "ZB Zürich" credit and the Houghton citation/US-only wording are all fixed in `research/sources.md`, `data/rights-allowlist.json`, `data/tablet.json` and the app (see `test/source-wording.test.mjs`, `test/khunrath-rights.test.mjs`). Only the open limits listed under "Not verified" remain.

**Verified**

- **Newton layers** (Pass 1, Indiana transcription of Keynes MS 28). Latin f. 6r: 15 of 15 MATCH. English f. 2r–v: 11 MATCH, 4 MINOR (passages 2, 4, 5, 14; punctuation and capitalisation only). No MISMATCH.
- **1541 Latin layer** (Pass 2, my own reading of the local image of p. 363). Passages: 11 MATCH, 4 MINOR (passages 3, 8, 9, 10), 0 MISMATCH, 0 UNREADABLE. The preface quoted in `sources.md` is MINOR (capital "S" in "Secretorum" on the page). The MINOR items are punctuation, capitalisation or a dropped accent mark, never a different word.
- **Documented differences 1 to 6, 8 and 9** are confirmed on both sides (Newton by Pass 1, the 1541 page by Pass 2). Difference 7 ("(or process)") is a Newton-only claim: the words are confirmed, the "above the line" detail is not.
- **(a)** Passage 3 on the 1541 page reads **meditatione** (printed "meditatiōe"). It does not read "mediatione".
- **(b)** The phrase "as above, so below" and any equivalent ("sicut supra, sic infra" or similar) are absent from p. 363 and from the Newton text read in Pass 1.
- **Commons rights statements** as seen in Pass 1 (see the section at the end of Pass 1 material).

**Not verified**

- (Resolved Dec 2, 2026, after Pass 2.) `sources.md` and the app now say only that the foot of the page carries a signature "Z" and the catchword "Hortula=", and that this build does not use the following text. See Pass 2, "Other statements".
- That the local file is byte-identical to the Commons file. I compared content only, not hashes.
- "ZB Zürich" as the holding library (inferred from the viewer host name in Pass 1; the app no longer states it, and credits Wikimedia Commons, source e-rara, instead). The page number 363 is now confirmed from the image itself.
- Newton items still open from Pass 1: "inserted above the line" for "(or process)", the spelling "ffrench", "Zetzner", "Charles Angot", "1672", and the transcription credit line.
- All original-2026 text (modern rendering, plain sense, interpretation). It has no external source.
- The Pass 2 readings come from one reader (me) looking at a 1412 x 1924 JPEG, with no zoomed crops and no second reader. The least certain readings are listed in Pass 2, "Readings I am least sure of".
- The "no as above, so below" check covers p. 363 only, not the rest of *De Alchemia*.

## Sources opened

| Source | URL | Result |
|---|---|---|
| Chymistry of Isaac Newton, Keynes MS 28, normalized text | https://newton.dlib.indiana.edu/text/ALCH00017/normalized | Reached. Read f. 2r, 2v, 6r, 6v, 7r. |
| Commons file page, Petreius 1541 | https://commons.wikimedia.org/wiki/File:Emerald_Tablet_Johannes_Petreius.jpg | Reached. |
| Commons file page, Khunrath 1609 | https://commons.wikimedia.org/wiki/File:Houghton_Typ_620.09.482_Heinrich_Khunrath,_Amphitheatrvm_sapientiae_aeternae.jpg | Reached. |

## Method and verdicts

- MATCH: words, spelling, punctuation and capitalisation equal the source. Line breaks and double spaces in the web transcription were ignored.
- MINOR: spelling or punctuation differs only.
- MISMATCH: a word differs.
- For MATCH rows the source text is identical to the `sources.md` line. For MINOR rows the source text is quoted.
- Latin layer: Keynes MS 28 f. 6r. English layer: Keynes MS 28 f. 2r–2v. Both from the normalized transcription.

## Passages

| # | Newton Latin (f. 6r) | Newton English (f. 2r–v) | Source quotation and notes |
|---|---|---|---|
| 1 | MATCH | MATCH | |
| 2 | MATCH | MINOR | English source ends without a full stop: "…to do the miracles of one only thing". `sources.md` adds ".". |
| 3 | MATCH | MATCH | Latin has "meditatione et consilio unius" and "adaptione". English has "by the mediation of one". |
| 4 | MATCH | MINOR | English source is one sentence: "The Sun is its father, the moon its mother, the wind hath carried it in its belly, the earth is its nourse." `sources.md` cuts it after "mother" and ends with ".". Words are identical. The split is the project's own division (stated in `sources.md`). |
| 5 | MATCH | MINOR | English source continues in lower case after a comma: "…mother, the wind hath carried it in its belly, the earth is its nourse." `sources.md` starts with capital "The" and ends with ".". Words are identical. Latin source: "Pater ejus est sol. Mater ejus est Luna / Portavit illum Ventus in ventre suo, Nutrix ejus est Terra." The Latin has no stop after "Luna" and none is needed for a match. |
| 6 | MATCH | MATCH | Latin "Pater omnis perfectionis totius mundi est hic." English "The father of all perfection in the whole world is here." |
| 7 | MATCH | MATCH | Latin "Vis ejus est integra…". English "Its force or power is entire…". |
| 8 | MATCH | MATCH | English spelling "subtile", "indoustry" confirmed. |
| 9 | MATCH | MATCH | Latin uses "&" and "caelum", as in `sources.md`. |
| 10 | MATCH | MATCH | |
| 11 | MATCH | MATCH | Latin "Haec est enim … Nam vincet…". English "Its force is above all force. For it vanquishes…". |
| 12 | MATCH | MATCH | |
| 13 | MATCH | MATCH | English "…whereof the means (or process) is here in this." |
| 14 | MATCH | MINOR | English source ends without a full stop: "…the philosophy of the whole world". `sources.md` adds ".". |
| 15 | MATCH | MATCH | Latin "de opere solari". English "…the operation of the Sun is accomplished & ended." |

Totals for the Newton layers: Latin 15 MATCH. English 11 MATCH, 4 MINOR (passages 2, 4, 5, 14). No MISMATCH.

## Newton wording in the documented differences

| Claim in `sources.md` | Newton side | Result |
|---|---|---|
| 1. Newton Latin "Verum est sine mendacio" | Source f. 6r: "Verum est sine mendacio, certum et verissimum." | Confirmed. 1541 side unchecked. |
| 2. Newton Latin "meditatione", Newton English "mediation", Latin adds "et consilio" | f. 6r: "res omnes fuerunt ab uno meditatione et consilio unius". f. 2r: "by the mediation of one". | Confirmed for Newton. 1541 "meditatione" unchecked. |
| 3. Newton Latin "ita omnes res nascuntur … adaptione" | f. 6r: "ita omnes res nascuntur ab hac una re adaptione". | Confirmed. |
| 4. Newton Latin "perfectionis", English "perfection" | f. 6r: "Pater omnis perfectionis totius mundi est hic." f. 2r: "The father of all perfection in the whole world is here." | Confirmed. |
| 5. Newton English "Its force or power" | f. 2r: "Its force or power is entire if it be converted into earth." Latin "Vis ejus est integra". | Confirmed. |
| 6. Newton Latin "Haec est enim … Nam vincet", English "Its force is above all force." | f. 6r and f. 2r as quoted in row 11. | Confirmed. |
| 7. Newton English "(or process)", "inserted above the line" | f. 2v: "whereof the means (or process) is here in this." | Words confirmed. The "inserted above the line" detail cannot be seen in the normalized text. It would need the diplomatic transcription or the manuscript. |
| 8. Newton Latin "de opere solari" | f. 6r: "Completum est quod dixi de opere solari." | Confirmed. 1541 side unchecked. |

## Requested word checks in the Newton transcription

| Check | Result |
|---|---|
| "meditatione" | Appears once, f. 6r: "Et sicut res omnes fuerunt ab uno meditatione / et consilio unius". |
| "mediation" | Appears once, f. 2r: "And as all things have been & arose from one by the / mediation of one". |
| "meditation" (English) | Does not appear in the transcription. |
| "as above, so below" | Does not occur. English f. 2r reads "That which is below is like that which is above & that which is above is like that which is below". Latin f. 6r reads "Quod est inferius est sicut id quod est superius et quod est superius est sicut id quod est inferius". The Commentarium (f. 6r–7r) has "Inferius et superius, fixum et volatile…", also without the phrase. |

Documented difference 9 (the phrase is in neither witness) is confirmed for the Newton witness only. The 1541 witness was not read.

## Other `sources.md` statements checked against the transcription

| Statement | Result |
|---|---|
| f. 2r heading "Tabula Smaragdina Hermetis Trismegistri Philosophorum patris" | Confirmed. |
| f. 6r heading "Hermetis Trismegisti Opera Chemica. Tabula Smaragdina", followed by "Commentarium" | Confirmed. |
| Commentarium treats the one thing via sulphur, quicksilver, fixed and volatile (f. 6r–7r) | Confirmed. f. 6r: "fixum et volatile, sulphur et argentum vivum … sunt una res". |
| Newton's English is followed by references to the "ffrench Bibliotheque" and Zetzner's Theatrum Chemicum | Partly confirmed. f. 2v reads "See the French Bibliotheque. Theatrum Chemicum vol. 6. p.715. …". The normalized text spells "French", not "ffrench". "Zetzner", "Charles Angot" and "1672" do not appear on the page I read. |
| Credit line (ed. William R. Newman, transcriber John A. Johnson, June 2010) | Not visible in the page text returned. Unchecked. |

## Commons rights statements

### Emerald_Tablet_Johannes_Petreius.jpg

- Rights tag shown: **"Public domain"**, with the generic Commons explanation that public domain works must be out of copyright in the US and the source country, and that non-US works need an additional copyright tag. No additional tag appears in the page text I received.
- Caption: "Text of the Emerald Tablet, from Johannes Petreius's 1541 De Alchemia published in Nuremberg."
- Source: the upload comment, by user Bari' bin Farangi on 11 May 2025, says "Uploaded a work by Johannes Petreius from https://viewer.zb.uzh.ch/uv/index.html#?manifest=https%3A%2F%2Fwww.e-rara.ch%2Fi3f%2Fv20%2F1719033%2Fmanifest…". The page names the e-rara manifest and the `zb.uzh.ch` viewer. It does not write out "ZB Zürich". That reading is an inference from the host name.
- Page number: the page does not state "p. 363".
- Exif: the file was edited in Adobe Photoshop 25.11 (Macintosh) on 11 May 2025. The page does not describe the edit.
- Match to allowlist row `petreius-1541` ("marked Public domain, source e-rara (ZB Zürich)"): **matches** on the Public domain mark and the e-rara source. ZB Zürich is inferred. Page 363 is not shown.

### Houghton_Typ_620.09.482_Heinrich_Khunrath,_Amphitheatrvm_sapientiae_aeternae.jpg

- Rights text shown (Permission field): "This is a media file that Houghton Library believes to be in the public domain of the United States. This applies to a work published before January 1, 1923, or the unpublished work of an author who died more than 70 years ago. Houghton Library and Harvard University claim no rights in this photographic reproduction of the work, and the image is free to download and reproduce for any use, commercial or non-commercial, without any further permission required. We request that where these media files are used, the Houghton Library is credited as the source of the materials. **Please include this citation:** "Typ 620.09.482, Houghton Library, Harvard University" as its source."
- No separate Commons license template (such as a "Public domain" box) appears in the page text I received. The only rights statement is the Houghton Permission field above.
- Description: "Engraved image of the "emerald tablet" from *Amphitheatrvm sapientiae aeternae, solivs verae*, 1609, by Heinrich Khunrath (1560-1605)." Date 1609. Current version uploaded 20 April 2020 by Catablogger (higher resolution).
- Match to allowlist row `khunrath-1609` ("Public domain (Commons, Houghton Library)"): **partly matches**. The wording is "believes to be in the public domain of the United States", which is a US-only statement made by the holding library and is weaker than a plain "Public domain". The page also requests a credit. The app's image credit should carry the exact citation "Typ 620.09.482, Houghton Library, Harvard University". `sources.md` and the allowlist do not mention this credit request.

## Follow-ups for the owner (still open)

1. ~~Houghton citation and US-only wording~~ Done: the app prints "Typ 620.09.482, Houghton Library, Harvard University" and the US-only wording.
2. Optionally open the diplomatic transcription (`/text/ALCH00017/diplomatic`) to confirm "ffrench" and the above-the-line insertion of "(or process)".

---

## Pass 2: the 1541 page

Date: not recorded. This session has no clock, and I did not want to invent one. `sources.md` is dated Dec 2, 2026.

Source opened: `assets/sources/tabula-smaragdina-petreius-1541.jpg` (JPEG, 1412 x 1924 px), viewed with the read tool. The image displayed and is legible. No network source was used in this pass. Only this file was edited.

### Method

- I read the whole page, line by line, and wrote down what is printed, keeping the printer's marks as I saw them (tilde or bar over a vowel, "q̄", "&").
- I then compared each Latin (petreius-1541) line in `sources.md` with that reading.
- Allowed without penalty: expansion of abbreviation marks, "&" to "et", long s to s, u to v where consonantal, and the ligatures œ and æ written out as "oe" and "ae". `sources.md` lists the first four; it does not list ligatures (see follow-ups).
- MATCH: same words, same spelling after those expansions, same punctuation and capitalisation.
- MINOR: same words, but punctuation, capitalisation or an accent mark differs.
- MISMATCH: a word differs.
- UNREADABLE: I cannot read the printed words well enough to judge.
- Expanded forms are my inference from the standard meaning of the mark and from the Latin sense. The image shows the mark, not the expansion.

### What is printed on the page (my reading)

Page number at top right: "363" (old-style figures). Heading in capitals over three lines, with the hyphens at line ends as printed:

- `TABVLA SMA-` / `RAGDINA HERMETIS TRIS-` / `megisti` [a Greek phrase of two words] `. Incerto interprete.`

I did not transcribe the Greek phrase because I am not confident of its letters. `sources.md` elides it with "...", and the app does not use it.

Body, 22 lines, then the foot. A decorated woodcut initial V (an engraved figure scene) opens line 1 and the first word reads "Verba". "↵" marks printed line ends; "-" or "=" is the printed hyphen.

| Line | Reading |
|---|---|
| 1 | [V] Erba Secretorū Hermetis, q̄ scripta erāt |
| 2 | in tabula Smaragdi, inter manus eius in- |
| 3 | uenta, in obscuro antro, in q̄ humatum |
| 4 | corpus eius repertū est. Verū sine men- |
| 5 | dacio, certū, & uerissimū. Quod est infe- |
| 6 | rius, est sicut qd̄ est superius. Et qd̄ est |
| 7 | supius, est sicut qd̄ est inferius, ad ppetrāda miracula rei |
| 8 | unius. Et sicut oēs res fuerūt ab uno, meditatiōe unius. |
| 9 | Sic oēs res natae fuerūt ab hac una re, adaptatiōe. Pater |
| 10 | eius est Sol, mater eius Luna. Portauit illud uentus in |
| 11 | uētre suo. Nutrix eius terra est. Pater omnis telesmi to- |
| 12 | tius mūdi est hic. Vis eius integra est, si uersa fuerit in |
| 13 | terrā. Separabis terrā ab igne, subtile à spisso, suauit' cū |
| 14 | magno ingenio. Ascendit à terra in cœlū, iterumq̄ de- |
| 15 | scēdit in terrā, & recipit uim superiorū & inferiorū. Sic |
| 16 | habebis gloriā totius mundi. Ideo fugiet à te omnis ob- |
| 17 | scuritas. Hic est totius fortitudinis fortitudo fortis, qa |
| 18 | uincet omnem rem subtilem, omnemq̄ solidam pene- |
| 19 | trabit. Sic mundus creatus est. Hinc erunt adaptationes |
| 20 | mirabiles, quarū modus hic est. Itaq̄ uocatus sum Her- |
| 21 | mes Trismegistus, habens tres partes philosophiae toti- |
| 22 | us mundi. Completū est, qd̄ dixi de operatiōe Solis. |
| foot | `Z` (centre-left) and `Hortula=` (right) |

Printer's conventions seen: long s throughout; "u" for consonantal v ("uerissimū", "uentus", "uim", "uincet", "uocatus", "uersa"); capital "V" at word start in "Verū" and "Vis"; "&" for "et"; tilde or bar over vowels for omitted m or n; "q̄" and "qd̄" for "quae/quo" and "quod"; a stroke on "p" in "supius" and "ppetrāda" (the usual mark for "per"); the word "suauit'" with a raised mark after the t.

### Preface and heading (quoted in the Witnesses section of `sources.md`)

| Item in `sources.md` | Page | Verdict |
|---|---|---|
| Heading "Tabula Smaragdina Hermetis Trismegisti ... Incerto interprete" | Same words in capitals and lower case, with a Greek phrase in the "..." position | MATCH |
| Preface "Verba secretorum Hermetis, quae scripta erant in tabula Smaragdi, inter manus eius inventa, in obscuro antro, in quo humatum corpus eius repertum est." | Lines 1 to 4: "[V]Erba **S**ecretorū Hermetis, q̄ scripta erāt in tabula Smaragdi, inter manus eius inuenta, in obscuro antro, in q̄ humatum corpus eius repertū est." | **MINOR.** The page has a capital S in "Secretorum"; `sources.md` has lower case. Both "q̄" marks expand to "quae" and "quo" only from the grammar, since the mark is the same. `sources.md` lists "quae/quod" for "q̄" and does not list "quo". |
| Page number p. 363 | "363" at top right | MATCH (confirmed from the image) |

### Passage by passage

| # | What the page shows | Verdict | Notes |
|---|---|---|---|
| 1 | L4–5: "Verū sine mendacio, certū, & uerissimū." | MATCH | "&" expands to "et" by the stated convention. The page has no "est" after "Verū". |
| 2 | L5–8: "Quod est inferius, est sicut qd̄ est superius. Et qd̄ est supius, est sicut qd̄ est inferius, ad ppetrāda miracula rei unius." | MATCH | Punctuation and capitals agree. "supius" and "ppetrāda" carry a stroke on the p that I read as "per". See the readings I am least sure of. |
| 3 | L8–9: "Et sicut oēs res fuerūt ab uno, meditatiōe unius. Sic oēs res natae fuerūt ab hac una re, adaptatiōe." | **MINOR** | The words agree. `sources.md` has a colon after "unius" and lower-case "sic". The page has a full stop and capital "Sic". "natae" appears to have an æ ligature. "meditatiōe" has the letters m-e-d-i-t-a-t-i-ō-e. There is no "et consilio". |
| 4 | L10: "Pater eius est Sol, mater eius Luna." | MATCH | "Pater" starts at the end of L9. |
| 5 | L10–11: "Portauit illud uentus in uētre suo. Nutrix eius terra est." | MATCH | "illud" (not "illum"), as in `sources.md`. |
| 6 | L11–12: "Pater omnis telesmi totius mūdi est hic." | MATCH | "telesmi" is clear: t-e-l-e-s-m-i with a long s. Word order and wording differ from Newton's "perfectionis" as stated in difference 4. |
| 7 | L12–13: "Vis eius integra est, si uersa fuerit in terrā." | MATCH | |
| 8 | L13–14: "Separabis terrā ab igne, subtile à spisso, suauit' cū magno ingenio." | **MINOR** | The page prints "à" with an accent where `sources.md` has "a". "suauit'" expands to "suaviter" from the raised mark; this is an inference. Word order "cum magno ingenio" agrees with `sources.md` (Newton has "magno cum"). |
| 9 | L14–15: "Ascendit à terra in cœlū, iterumq̄ descēdit in terrā, & recipit uim superiorū & inferiorū." | **MINOR** | Accent on "à" again. "cœlū" has an œ ligature and expands to "coelum", which agrees with `sources.md`. |
| 10 | L15–17: "Sic habebis gloriā totius mundi. Ideo fugiet à te omnis obscuritas." | **MINOR** | Accent on "à te". Otherwise identical. |
| 11 | L17–18: "Hic est totius fortitudinis fortitudo fortis, qa uincet omnem rem subtilem, omnemq̄ solidam penetrabit." | MATCH | The one inferred expansion: the page shows "qa" at the end of L17, and `sources.md` has "quia". I could not make out a clear abbreviation mark on it at this size. I take "qa" as the contracted "quia". `sources.md` does not list this expansion. |
| 12 | L19: "Sic mundus creatus est." | MATCH | |
| 13 | L19–20: "Hinc erunt adaptationes mirabiles, quarū modus hic est." | MATCH | "mirabiles" has a small ink flaw in the middle (one letter slightly blotted). The word is still readable. |
| 14 | L20–22: "Itaq̄ uocatus sum Hermes Trismegistus, habens tres partes philosophiae totius mundi." | MATCH | "philosophiae" appears to have an æ ligature. "Trismegistus" has an ink blot on the long s. |
| 15 | L22: "Completū est, qd̄ dixi de operatiōe Solis." | MATCH | The "t" in "Completū" is smudged. Read as "Completū". |

Totals for the 1541 layer: 11 MATCH (passages 1, 2, 4, 5, 6, 7, 11, 12, 13, 14, 15), 4 MINOR (passages 3, 8, 9, 10), 0 MISMATCH, 0 UNREADABLE. Preface: MINOR.

### The two specific checks

**(a) Passage 3: "meditatione", not "mediatione". Confirmed.**

- Page, L8: "Et sicut oēs res fuerūt ab uno, **meditatiōe** unius."
- I read the letters m-e-d-i-t-a-t-i, then a tilde over the "o", then e. The "t" after "di" is present, so the word is not "mediatione". Expanded, it is "meditatione".
- The same page, L9, has "adaptatiōe" ("adaptatione"), with the tilde mark over the o.
- The page has no "et consilio" after "meditatione unius". That confirms the second half of difference 2 on the 1541 side.

**(b) "As above, so below". Refuted for the page. The phrase does not occur.**

- The only passage that pairs upper and lower is passage 2 (L5–8): "Quod est inferius, est sicut qd̄ est superius. Et qd̄ est supius, est sicut qd̄ est inferius". It says "sicut" ("like"), with no "sic" and no "supra" or "infra".
- "Sic" appears three times on the page, at L9 ("Sic oēs res natae…"), L15 ("Sic habebis gloriā…") and L19 ("Sic mundus creatus est."). None is joined to "superius", "inferius", "supra" or "infra".
- "superiorū & inferiorū" (L15) is passage 9 ("the force of things superior and inferior"). It is not the phrase.
- Newton: Pass 1 found no such phrase either. See "Requested word checks in the Newton transcription".
- Scope: this covers p. 363 and the Newton pages I read. I did not read the rest of *De Alchemia* or any other witness.

### Documented differences, checked against the page

| # | Claim in `sources.md` | 1541 side on the page | Result |
|---|---|---|---|
| 1 | 1541 "Verum sine mendacio" | L4–5 "Verū sine mendacio" | Confirmed. |
| 2 | Both Latin witnesses read "meditatione"; Newton's Latin adds "et consilio" | L8 "meditatiōe unius", no "et consilio" | Confirmed on both sides. |
| 3 | 1541 "sic omnes res natae fuerunt ... adaptatione" | L9 "Sic oēs res natae fuerūt ab hac una re, adaptatiōe" | Confirmed. The page has a capital "Sic" after a full stop; `sources.md` has "sic" after a colon (see passage 3). |
| 4 | 1541 "Pater omnis telesmi" | L11 "Pater omnis telesmi" | Confirmed. |
| 5 | Both read "Vis" | L12 "Vis eius integra est" | Confirmed for the 1541 side. |
| 6 | 1541 "Hic est ... quia vincet" | L17–18 "Hic est … qa uincet" | Confirmed, with the "qa" to "quia" expansion inferred. |
| 7 | Newton only ("(or process)") | Not on the 1541 page | No 1541 component. Unchanged from Pass 1. |
| 8 | 1541 "de operatione Solis" | L22 "de operatiōe Solis" | Confirmed. |
| 9 | "As above, so below" in neither witness | See check (b) | Confirmed for p. 363 and for Newton. |

### Other statements in `sources.md` checked against the image

| Statement | Result |
|---|---|
| Page is p. 363 of *De Alchemia* | "363" printed top right. The book title and the Nuremberg imprint are not on this page, so they are not checked here. |
| "The page heading says the translator is unknown ('Incerto interprete')" | Confirmed. |
| "The page ends with the start of a commentary headed 'Hortula-' (Hortulanus)" | **Not supported as worded.** The foot of the page shows a "Z" and the word "Hortula=" with a hyphen mark, and there is no commentary text on the page. By printing convention these are a signature letter and a catchword (the first syllable of the next page). The image does not show what the next page holds. Suggest rewording to what the page shows. |
| "Passage division into 15 is ours" | Consistent. The page is one continuous block of prose with no passage markers. |
| "Newton runs passages 4–5 together as one sentence" | Pass 1 confirmed this on the Newton side. The 1541 page puts a full stop between "Luna" and "Portauit", so it does not run them together. |
| Abbreviation list ("Verū", "q̄", "oēs", "&", long s, u/v) | All these marks and conventions are present on the page. Not on the list but present: the ligatures œ and æ, the accent in "à", the stroked p, "suauit'", "qa", and "q̄" read as "quo". |
| Image carries "Public domain" and an e-rara source | Not testable from the image file. See Pass 1 for the Commons page. |

### Readings I am least sure of

These depend on tiny marks that I read at the supplied resolution. A second reader, or a zoomed crop or the e-rara scan, would settle them.

1. Passage 11, L17: "qa" at line end and whether it carries an abbreviation mark. The expansion to "quia" is inferred.
2. Passage 8, L13: the raised mark after "suauit" read as "-er".
3. Passage 2, L7: the stroke on the p in "supius" and "ppetrāda" read as "per". Without that stroke the words would not be the Latin words in `sources.md`.
4. Passage 3, L9, and passage 14, L21: whether "natae" and "philosophiae" are printed with æ ligatures or plain "ae". It does not change the words.
5. Ink flaws in "mirabiles" (L20), "Trismegistus" (L21) and "Completū" (L22). I could read each word, but a sceptical reader should look at them.
6. The faint lines of text above the heading and in the margins are show-through from the other side of the leaf. I did not read them and they are not part of this page.

### Follow-ups for the owner (Pass 2; items 1 done, 2 to 5 optional and still open)

1. ~~Reword the `sources.md` sentence about "Hortula-"~~ Done Dec 2, 2026: `sources.md`, the data and the app now say only that the foot carries the signature "Z" and the catchword "Hortula=".
2. Add to the abbreviation list in `sources.md`: the ligatures œ and æ, the dropped accent in "à", "q̄" read as "quo", "qa" read as "quia", and "suauit'" read as "suaviter". Today the Latin layer silently relies on them.
3. Decide whether the 1541 Latin layer should keep the page's full stop and capital in passage 3 ("unius. Sic") or keep the project's colon. The words are the same. Either choice is fine if the choice is stated.
4. Settle the six least-certain readings above against the e-rara scan if an exact transcription is going to be cited as a source for scholars.
5. Compare the local JPEG with the Commons file (for example by hash) if the app is going to claim the two are the same image.

---

## Appendix: superseded pass-1 notes (kept for history)

These notes are kept as written in Pass 1. Pass 2 above superseded them. Do not quote them as current; the Summary at the top is current.

### Pass 1 "Not verified" section

_Pass 1 status. The first bullet is superseded by Pass 2 below; the Summary at the top is current._

- The **petreius-1541 Latin layer** (all 15 passages). The Commons page is an image page and carries no transcription. I did not open or read the page image, so every "Latin (petreius-1541)" line in `sources.md` is unchecked. This also leaves the 1541 side of documented differences 1, 2, 3, 4, 6 and 8 unchecked.
- The **modern rendering, plain sense and interpretation** lines. They are original-2026 and have no external source.

### Pass 1 follow-up completed by Pass 2

1. Read the 1541 page image (or e-rara) to verify the Petreius Latin layer. Until then, documented differences 1, 2, 3, 4, 6, 8 and 9 are half-verified. _(Done in Pass 2.)_
