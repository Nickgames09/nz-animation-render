---
name: reel-skills-liquid-motion
description: Liquid motion look for vertical (9:16) video. Iridescent blobs and a ribbon with glossy reflections and slow gradients. Good for: Abstract openers, transitions, brand moments. Not for: Anything literal.
---

# Liquid motion

Iridescent blobs and a ribbon with glossy reflections and slow gradients.

- **Use it when:** Abstract openers, transitions, brand moments.
- **Skip it when:** Anything literal.

## Files in this folder
- `storyboard.jpg` and `preview.png`: the finished look, six scenes of one example story. Look at both before you plan.
- `story.js`: the code of that example. It is the recipe: palette, textures, drawing functions, staging, caption style, sound.
- `pack.json`: the same facts as this file, as data.

## Art direction
| Colour | Use |
|---|---|
| `#090514` | background low |
| `#1a0b33` | background high |
| `#ff5aa0` | reflected pink |
| `#26bfff` | reflected cyan |
| `#ffa040` | reflected amber |

- **Type:** Segoe UI Variable Light for words, bold 48 px captions with a soft shadow.
- **Light:** An invented studio: pink left, cyan right, amber from below, one bent white strip. The surface shows nothing but this reflection.
- **Material:** Mirror with a thin-film colour shift that depends on the viewing angle, and a bright rim.
- **Camera:** Almost orthographic, fixed; the liquid moves.
- **Transition:** Fade, 0.5 s.
- **Sound:** Lo-fi bed at 84 bpm, wet pops and one boing for the pinch-off.

## The look (keep these in every scene, not only the first)
- High metalness, low roughness, iridescence.
- A colourful environment is the whole look: without it the shape is grey.
- Dark background.
- Blend all parts with a smooth minimum, so contact makes a neck and separation makes drops.
- Volume is meaning: the body swells as it fills.

## How it moves
Blobs inflate and merge; the ribbon twists. Everything is slow and eased.

## How the example tells a story in this look
Idea: One liquid that keeps its volume in mind. Filling makes it fat, burning makes it thin, staging is a drop that lets go.

| # | Beat | Shot | Action | Camera |
|---|---|---|---|---|
| 1 | **On the pad**<br>"How does a rocket reach orbit?" | Puddle and twelve drops | Drops circle inward, merge and grow upward into a rocket, orbit? | Fixed |
| 2 | **Inside the tanks**<br>"About 90% of its weight is fuel and oxygen." | Slim rocket | Nine drops fly in from both sides, the body swells with each one, 90% | Fixed |
| 3 | **Lift-off**<br>"Gas blasts down, so the rocket goes up." | Rocket over a puddle | Drops run down and spread into a wide pool, the body rises out of it | Fixed |
| 4 | **The gravity turn**<br>"Then it tips over, to race sideways." | Blue field | The rocket pulls a twisted ribbon behind it round the bend, sideways | Fixed |
| 5 | **Staging**<br>"Tank empty? Drop it. Lighter is faster." | Violet field | A neck forms, thins and snaps, small drops fly, the lower part sinks | Fixed |
| 6 | **Orbit**<br>"At 7.8 km/s, it falls around the Earth." | Cyan field, large sphere with slow waves | A drop-shaped rocket circles with a tail of drops | Fixed |

Take the method from it, not the subject: one idea per scene, one thing that changes on screen while the line is read, and a picture that could only exist in this look. Do not put a rocket in a video that is not about rockets.

## Build it
1. Write the script and time it on a real voice or a word list. One sentence per scene.
2. Write a storyboard with shot, action and camera for each scene, like the table above. Show it to the user.
3. Copy `reel-skills-kit/` into the project (it holds the runtime, the renderer and a working template) and follow `reel-skills-kit/template/README.md`. Reuse the drawing functions from `story.js`. The example runs on: Canvas 2D (kit/story-kit.js); one fragment shader that ray-marches a distance field (three.js as the WebGL host); FFmpeg. Other ways that work: Blender metaballs with a glossy material; TouchDesigner or any tool that runs a fragment shader.
4. Render one still per scene and look at each one at full size. Compare with `storyboard.jpg`. Fix before you render the video.
5. Run the QA gate (skill `reel-skills-qa-gate`) and the house rules (skill `reel-skills-house-rules`) before you call it done.

## Pitfalls
- A plain environment map makes it grey.
- Keep the blob count low.

## Status
showcase: The rocket story is rendered in this repo, with sound. Nobody has reported a published video in this look yet.
