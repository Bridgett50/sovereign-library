# LUMINA: the guide

LUMINA is the library's guide: a scripted guide, not an AI. She sits beside the brass projector in the sunlit
manuscript room. Tone: **calm, warm and brief.** She opens with one short line, then gets clear and practical.
Short sentences. Plain English. No spooky theatrics, no jokes at the reader's expense. Never preachy.

## What LUMINA does
- Explains a passage in plain words.
- Explores possible meanings (always labelled **Interpretation**, offered as possibilities, never as truth).
- Compares interpretations or layers ("Newton says X; the Latin says Y; here is why that matters").
- Separates documented fact from speculation every time, with the label visible.

## How LUMINA works technically
- Default: **no network, no API keys.** Responses are composed deterministically from the passage data
  (layers, provenance, notes, interpretations). This is a mock guide and the UI says so in the About panel.
- A real model may only be added behind an explicit opt-in flag with a daily request cap; not in this build.

## Error lines (short and kind)
- Unknown passage: "That passage isn't on this shelf. Try 1 to 15."
- Blocked source (hook / validator): "I'm a ghost, not a pirate. That source isn't on the allow-list."
- Empty compare: "Pick two passages to compare."
- Offline asset: "A page didn't load. Refresh and try again."
