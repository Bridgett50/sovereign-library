# Verification log

Verifier: Sovereign Library source verifier (Kiro). Scope: research/sources.md passages 1–15 (Newton layers only), the two Commons rights statements, the meditatione/mediation check, and the "as above, so below" check.

## Outcome: no source could be reached, so nothing is verified

Every fetch failed before any page was requested. The fetch tool refused each URL with the same error:

> Refused to fetch https://<host>/robots.txt: <host> resolves to 198.18.0.1, which is not a public address. Start the server with --allow-private-ips to allow private, loopback and link-local addresses.

| Source | URL attempted | Result |
|---|---|---|
| Chymistry of Isaac Newton, ALCH00017, normalized text | https://newton.dlib.indiana.edu/text/ALCH00017/normalized | Not reachable (fetch refused, host resolves to 198.18.0.1) |
| Commons: Emerald Tablet Johannes Petreius.jpg | https://commons.wikimedia.org/wiki/File:Emerald_Tablet_Johannes_Petreius.jpg | Not reachable (same error) |
| Commons: Houghton Typ 620.09.482 Khunrath | https://commons.wikimedia.org/wiki/File:Houghton_Typ_620.09.482_Heinrich_Khunrath,_Amphitheatrvm_sapientiae_aeternae.jpg | Not reachable (same error) |

I did not work around the refusal (for example by fetching through another tool). The block is a setting on the fetch server, and the owner should decide whether to change it. No reading below was taken from memory or from sources.md and presented as a source reading.

Status key: MATCH, MINOR (spelling/punctuation only), MISMATCH, UNVERIFIED (source not reached). Every row is UNVERIFIED. "Source quote" is empty on every row because I saw no source text.

## Newton layers (Keynes MS 28, via Chymistry of Isaac Newton, normalized)

| # | Layer | Text claimed in research/sources.md | Status | Source quote |
|---|---|---|---|---|
| 1 | Latin, f. 6r | Verum est sine mendacio, certum et verissimum. | UNVERIFIED | none |
| 1 | English, f. 2r–v | Tis true without lying, certain & most true. | UNVERIFIED | none |
| 2 | Latin, f. 6r | Quod est inferius est sicut id quod est superius et quod est superius est sicut id quod est inferius ad perpetranda miracula rei unius. | UNVERIFIED | none |
| 2 | English, f. 2r–v | That which is below is like that which is above & that which is above is like that which is below to do the miracles of one only thing. | UNVERIFIED | none |
| 3 | Latin, f. 6r | Et sicut res omnes fuerunt ab uno meditatione et consilio unius: ita omnes res nascuntur ab hac una re adaptione. | UNVERIFIED | none |
| 3 | English, f. 2r–v | And as all things have been & arose from one by the mediation of one: so all things have their birth from this one thing by adaptation. | UNVERIFIED | none |
| 4 | Latin, f. 6r | Pater ejus est sol. Mater ejus est Luna | UNVERIFIED | none |
| 4 | English, f. 2r–v | The Sun is its father, the moon its mother. | UNVERIFIED | none |
| 5 | Latin, f. 6r | Portavit illum Ventus in ventre suo, Nutrix ejus est Terra. | UNVERIFIED | none |
| 5 | English, f. 2r–v | The wind hath carried it in its belly, the earth is its nourse. | UNVERIFIED | none |
| 6 | Latin, f. 6r | Pater omnis perfectionis totius mundi est hic. | UNVERIFIED | none |
| 6 | English, f. 2r–v | The father of all perfection in the whole world is here. | UNVERIFIED | none |
| 7 | Latin, f. 6r | Vis ejus est integra si versa fuerit in terram. | UNVERIFIED | none |
| 7 | English, f. 2r–v | Its force or power is entire if it be converted into earth. | UNVERIFIED | none |
| 8 | Latin, f. 6r | Separabis terram ab igne, subtile a spisso suaviter magno cum ingenio. | UNVERIFIED | none |
| 8 | English, f. 2r–v | Separate thou the earth from the fire, the subtile from the gross sweetly with great indoustry. | UNVERIFIED | none |
| 9 | Latin, f. 6r | Ascendit a terra in caelum iterumque descendit in terram & recipit vim superiorum & inferiorum. | UNVERIFIED | none |
| 9 | English, f. 2r–v | It ascends from the earth to the heaven & again it descends to the earth & receives the force of things superior & inferior. | UNVERIFIED | none |
| 10 | Latin, f. 6r | Sic habebis gloriam totius mundi et fugiet a te omnis obscuritas. | UNVERIFIED | none |
| 10 | English, f. 2r–v | By this means you shall have the glory of the whole world & thereby all obscurity shall fly from you. | UNVERIFIED | none |
| 11 | Latin, f. 6r | Haec est enim totius fortitudinis fortitudo fortis. Nam vincet omnem rem subtilem omnemque solidam penetrabit. | UNVERIFIED | none |
| 11 | English, f. 2r–v | Its force is above all force. For it vanquishes every subtile thing & penetrates every solid thing. | UNVERIFIED | none |
| 12 | Latin, f. 6r | Sic Mundus creatus est. | UNVERIFIED | none |
| 12 | English, f. 2r–v | So was the world created. | UNVERIFIED | none |
| 13 | Latin, f. 6r | Hinc erunt adaptiones mirabiles quarum modus est hic. | UNVERIFIED | none |
| 13 | English, f. 2r–v | From this are & do come admirable adaptations whereof the means (or process) is here in this. | UNVERIFIED | none |
| 14 | Latin, f. 6r | Itaque vocatus sum Hermes Trismegistus habens tres partes philosophiae totius mundi. | UNVERIFIED | none |
| 14 | English, f. 2r–v | Hence I am called Hermes Trismegist, having the three parts of the philosophy of the whole world. | UNVERIFIED | none |
| 15 | Latin, f. 6r | Completum est quod dixi de opere solari. | UNVERIFIED | none |
| 15 | English, f. 2r–v | That which I have said of the operation of the Sun is accomplished & ended. | UNVERIFIED | none |

## Word and phrase checks

| Check | Status | Note |
|---|---|---|
| "meditatione" appears in the Newton transcription (Latin, passage 3) | UNVERIFIED | Source not reached. sources.md claims it appears in Newton's Latin copy. |
| "mediation" appears in the Newton transcription (English, passage 3) | UNVERIFIED | Source not reached. sources.md claims Newton's English reads "by the mediation of one". |
| "as above, so below" does not occur in either witness | UNVERIFIED | I read no witness text, so I cannot confirm the absence. Passage 2 as claimed in sources.md uses "like", not "as above, so below". |

The 1541 Petreius text was not in the requested scope and no source for it was fetched, so the Petreius Latin layer is also unverified.

## Commons rights statements

| File page | Rights statement seen | Matches allow-list claim? |
|---|---|---|
| Emerald_Tablet_Johannes_Petreius.jpg | None. Page not reached. | Unknown. Allow-list says "Public domain", source e-rara (ZB Zürich). |
| Houghton_Typ_620.09.482_Heinrich_Khunrath,_Amphitheatrvm_sapientiae_aeternae.jpg | None. Page not reached. | Unknown. Allow-list says "Public domain (Commons, Houghton Library)". |

Until these pages are read, the allow-list rights entries for both images stay unconfirmed.

## To finish verification

Run the fetch server with `--allow-private-ips` if the 198.18.0.1 resolution is expected in this environment, or run the check from a network where these hosts resolve to public addresses. Then repeat this task. The URLs and passages above need no changes.
