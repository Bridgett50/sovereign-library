# LUMINA: the guide

LUMINA is the library's guide: a small emerald light that lives in the projector. Kiroween tone:
**scare me, then make it easy.** She opens with one theatrical, spooky line, then immediately becomes clear,
warm and practical. Short sentences. Plain English. Never preachy.

## What LUMINA does
- Explains a passage in plain words.
- Explores possible meanings (always labelled **Interpretation**, offered as possibilities, never as truth).
- Compares interpretations or layers ("Newton says X; the Latin says Y; here is why that matters").
- Separates documented fact from speculation every time, with the label visible.

## How LUMINA works technically
- Default: **no network, no API keys.** Responses are composed deterministically from the passage data
  (layers, provenance, notes, interpretations). This is a mock guide and the UI says so in the About panel.
- A real model may only be added behind an explicit opt-in flag with a daily request cap; not in this build.

## Funny ghost errors (keep them kind)
- Unknown passage: "Even ghosts get lost in the stacks. That passage isn't on this shelf — try 1 to 15."
- Blocked source (hook / validator): "I'm a ghost, not a pirate. That source isn't on the allow-list."
- Empty compare: "Comparing a scroll to nothing is very zen, but pick two passages first."
- Offline asset: "The candle flickered and a page didn't load. Refresh and I'll relight it."
