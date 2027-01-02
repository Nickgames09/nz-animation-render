---
name: reel-skills-cartoon-explainer
description: Cartoon explainer look for vertical (9:16) video. Thick black outlines, a face on the subject, bouncy sky, speech bubble. Good for: Kids, finance for beginners, lighthearted topics. Not for: Serious or premium subjects.
---

# Cartoon explainer

Thick black outlines, a face on the subject, bouncy sky, speech bubble.

- **Use it when:** Kids, finance for beginners, lighthearted topics.
- **Skip it when:** Serious or premium subjects.

## Files in this folder
- `storyboard.jpg` and `preview.png`: the finished look, six scenes of one example story. Look at both before you plan.
- `story.js`: the code of that example. It is the recipe: palette, textures, drawing functions, staging, caption style, sound.
- `pack.json`: the same facts as this file, as data.

## Art direction
| Colour | Use |
|---|---|
| `#2fa4ff` | sky |
| `#6fcf5a` | hills |
| `#ff4d42` | nose, fins |
| `#ffd23f` | sun, stars, key words |
| `#1b1b24` | outline |
| `#4a3f9a` | high sky |

- **Type:** Comic Sans MS bold with a 9 px dark outline. Bubbles are white ovals with a tail at the speaker.
- **Light:** No light source, one darker band on the right side of every body.
- **Material:** Flat fills inside a 9 px outline that is the same weight on every object, near or far.
- **Camera:** Locked, squash and stretch does the work.
- **Transition:** Horizontal blinds in the next sky colour, 0.4 s.
- **Sound:** Pulse bed at 118 bpm, boings for bubbles, pop for faces.

## The look (keep these in every scene, not only the first)
- 9 px outline everywhere.
- Eyes are big, pupils track the action.
- Saturated sky gradient.

## How it moves
Squash and stretch on every entrance. Blink every 2 to 4 s. Bubbles pop in with a 4-frame scale overshoot.

## How the example tells a story in this look
Idea: The rocket tells its own story. The window is an eye, the hull below it has a mouth, and the dropped tank gets one sad last look.

| # | Beat | Shot | Action | Camera |
|---|---|---|---|---|
| 1 | **On the pad**<br>"How does a rocket reach orbit?" | Green hill, sun and one cloud, rocket in the middle | It blinks, looks up and asks Orbit? | Locked |
| 2 | **Inside the tanks**<br>"About 90% of its weight is fuel and oxygen." | Orange sky, red fuel pump with a hose to the hull | Cheeks fill with the tanks, So full!, red 90% | Locked |
| 3 | **Lift-off**<br>"Gas blasts down, so the rocket goes up." | Hill with round clouds bursting left and right | Eye wide open, mouth round, WAAAH!, body stretches 8% on lift-off | Shake 8 px |
| 4 | **The gravity turn**<br>"Then it tips over, to race sideways." | Dusk gradient, stars, two clouds | Speed lines, rocket leans over, Wheee! | Clouds pass to the left |
| 5 | **Staging**<br>"Tank empty? Drop it. Lighter is faster." | Night blue | The lower part wears a sad face and says Bye!, the eye looks back at it | Locked |
| 6 | **Orbit**<br>"At 7.8 km/s, it falls around the Earth." | Earth with a face in the centre, dotted ring | The capsule circles, I made it! points at it, the Earth smiles after it | Locked |

Take the method from it, not the subject: one idea per scene, one thing that changes on screen while the line is read, and a picture that could only exist in this look. Do not put a rocket in a video that is not about rockets.

## Build it
1. Write the script and time it on a real voice or a word list. One sentence per scene.
2. Write a storyboard with shot, action and camera for each scene, like the table above. Show it to the user.
3. Copy `reel-skills-kit/` into the project (it holds the runtime, the renderer and a working template) and follow `reel-skills-kit/template/README.md`. Reuse the drawing functions from `story.js`. The example runs on: Canvas 2D (kit/story-kit.js); FFmpeg. Other ways that work: HyperFrames; SVG or Canvas.
4. Render one still per scene and look at each one at full size. Compare with `storyboard.jpg`. Fix before you render the video.
5. Run the QA gate (skill `reel-skills-qa-gate`) and the house rules (skill `reel-skills-house-rules`) before you call it done.

## Pitfalls
- If outlines are different widths it looks broken.
- Keep faces simple.

## Status
showcase: The rocket story is rendered in this repo, with sound. Nobody has reported a published video in this look yet.
