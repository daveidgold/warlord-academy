# The tutor

Wren the tutor helps Gio while he plays. Right now Wren is a **pretend tutor**:
rules and short templates, with no AI calls and no tokens. A real AI tutor can
replace it later without changing any game code.

## What Wren does

| When | What Wren says |
| --- | --- |
| Before a question | Usually nothing. Speaks up for a skill seen for the first time, or one that tricked the child before. |
| Hint button | A strategy tip for the skill (the question's own hint if it has one). Never the answer. |
| After an answer | Specific and honest: "So close: you were off by 2", "Subtraction gave you trouble before, and you got it this time", "That was very fast. Slow down and read every choice." No empty praise. |
| After a battle | A recap: score, the strongest skill, one skill to practice with a tip, a "did you know" fact from the land, and a days-in-a-row streak. |

## How it fits together

```
src/tutor/types.ts    Tutor interface, LearnerProfile, Recap
src/tutor/profile.ts  Learner profile per player: skill memory, play days
src/tutor/pretend.ts  PretendTutor: the rule-based tutor (in use)
src/tutor/ai.ts       AiTutor: switched-off placeholder for the real tutor
src/tutor/index.ts    Picks the tutor, gives the question screen its hooks, runs sessions
```

- The game only calls `tutorHooks(save, question, context)` and `recapFor(save, context)`.
- Every `Tutor` method is async, so a network-backed tutor fits without changes.
- If a tutor call fails, the game carries on without it.
- The Parent corner shows which tutor is on. The AI option is disabled until it is built.

## Learner profiles (ready for family play)

Each player has a `LearnerProfile` in `save.profiles`, chosen by `save.activeProfile`.
It holds the player's name, grade, interests (lands visited), per-skill memory
(answers seen, right, the last 8 results, hints used, the last missed question)
and the days played. Family play only has to add a profile picker that switches
`activeProfile`; the tutor already keeps everything per player.

## Plugging in a real AI tutor later

1. Implement `AiTutor` in `src/tutor/ai.ts`: send the profile summary, the question,
   the child's answer and the context to a model, and return its short reply.
2. Set `available = true` once it works, and enable the AI button in the Parent corner.
3. Keep the PretendTutor as the fallback when offline or when calls fail.

Rules the AI tutor must keep (the same ones the PretendTutor follows):

- Short: one or two sentences a 2nd or 3rd grader can read.
- Honest: say when an answer is wrong; praise effort and strategy, not just being right.
- Never give away the answer in a hint.
- Safe: no personal questions, no links, no topics outside learning and the game world.

## Cost and safety plan for the AI tutor

- Call the model only for the after-answer line and the recap; keep hints and
  "before" lines rule-based. That is roughly one short call per question.
- Use a small, fast model with a tight output limit (about 60 tokens per line).
- Cache recaps per battle and cap calls per day; fall back to the PretendTutor past the cap.
- A parent turns the AI tutor on in the Parent corner; it stays off by default.
