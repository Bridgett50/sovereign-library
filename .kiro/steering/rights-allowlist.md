# Rights allow-list

Only these sources may appear in the app's data or assets. Public-domain material is quoted or shown; anything that is not public domain is only described in our own words or linked, never reproduced. Anything else must be rejected by the validator
and the hook with LUMINA's "I'm a ghost, not a pirate" error.

| id | What | Rights | Where verified |
|---|---|---|---|
| petreius-1541 | Latin text of the Tabula Smaragdina as printed in *De Alchemia* (Nuremberg: Johannes Petreius, 1541), p. 363 — text and page image | Public domain (printed 1541). Image: Wikimedia Commons "Emerald Tablet Johannes Petreius.jpg", marked Public domain, source e-rara (the Commons page does not name the holding library). | https://commons.wikimedia.org/wiki/File:Emerald_Tablet_Johannes_Petreius.jpg |
| newton-keynes-28 | Isaac Newton's English translation and Latin copy of the Tabula Smaragdina, Keynes MS 28, King's College Library, Cambridge (late 17th c.): described in our own words and linked, never reproduced | Newton's own words are public domain (Newton d. 1727), but the Indiana University edition (The Chymistry of Isaac Newton) is offered for non-commercial, personal or research use only and needs written permission to republish. This project stores none of that transcription: it summarises the manuscript in its own words and links to the Indiana page. | https://newton.dlib.indiana.edu/text/ALCH00017/normalized |
| khunrath-1609 | Engraving of the Emerald Tablet, Heinrich Khunrath, *Amphitheatrum sapientiae aeternae* (1609), Houghton Library | Public domain in the United States (per Houghton Library, via Wikimedia Commons). Required citation: Typ 620.09.482, Houghton Library, Harvard University. Decorative/context image only. | https://commons.wikimedia.org/wiki/File:Houghton_Typ_620.09.482_Heinrich_Khunrath,_Amphitheatrvm_sapientiae_aeternae.jpg |
| original-2026 | Modern rendering, plain-sense lines, notes, interpretations, the summaries of Newton's manuscript and the code, written for this project | Ours (MIT for code; notes and rendering included under the repo license) | this repo |
| concept-art-chatgpt-2026 | Concept art generated with ChatGPT for Loving Grace Technologies | Owner-created concept art for this project, used as decorative background and projector imagery only; not historical evidence and not a manuscript | owner's ChatGPT library, Dec 2026 |

The row `concept-art-chatgpt-2026` is owner-created concept art (five images in `assets/art/`), not public domain and not a source of facts. It is decorative only: it is never evidence, never a manuscript, and cannot back text, a note, a plain sense or a source region.

Not allowed (examples): modern copyrighted translations (e.g. Steele & Singer 1928, Holmyard, Hortulanus
English editions after 1931), museum images without a stated open license, any text from AI or the web that
is not in research/sources.md. Hortulanus commentary is not used in this build.

Indiana University's *Chymistry of Isaac Newton* transcription of Keynes MS 28 (non-commercial research use only, written permission needed to republish) is **not** stored anywhere in this repo going forward: the app summarises the manuscript in its own words and links to the Indiana page. `scripts/checks/indiana-text.mjs` fails the validator and the tests if a line of that transcription reappears.
