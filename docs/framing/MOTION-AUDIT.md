# Framing · shots: picture audit and moving examples

Date: 9 Nov 2026. Each of the 46 cards was opened at full size and judged against the effect it names. The ten moves that only read in time are now short muted loops made with Grok Imagine. Each clip starts from a still of the shared reference scene, so every card stays consistent. Prompts, attempts and verdicts are in `motion-manifest.json`. That file is documentation only; the denylist test keeps it out of `src/`, `public/` and the built bundle.

## Summary

- **36 stills:** 35 show their effect and 1 is weak.
  - The weak one is `tilt-shift`. It has the sharp band and the blur, but the camera angle is too low for a convincing miniature. Three Grok Imagine retries (2 from the base image, 1 from the high-angle image) did not do better, so the current still stays and is flagged.
- **9 start/end pairs**, all replaced by loops:
  - 7 pairs had correct frames, but two frames cannot show speed, parallax or a focus pull.
  - 2 pairs were misleading. In `pan`, the start frame has the subject walking (a pose change). In `tilt`, the start frame is canted, so it reads as a Dutch angle.
- **2 cards had no picture at all:** `handheld` and `long-take`. Both are now loops.
- **Animated (10):** pan, tilt, push-in (the loop's return half is the pull-back), tracking, crane, arc, dolly-zoom, rack-focus, handheld, long-take.
- **Generations:** 12 videos (10 kept, 2 rejected: `pan` v1 and `handheld` v1) and 3 images (all rejected). Total: 15. No Comfy.

## How each clip was checked

For each clip, I looked at six frames from start to end (`captures/motion-strip-*.jpg`) and measured:

- the global shift from one frame to the next (pan, tilt, handheld);
- near and far objects moving at the same rate (a pan rotates; a truck shows parallax);
- the subject staying the same height while the background grows (dolly zoom);
- the sharpness of the foreground versus the subject (rack focus: wheel 35 → 8, subject 21 → 285, Laplacian variance).

| Card | Verdict | Why |
|---|---|---|
| pan | v1 ✗, v2 ✓ | v1: the arch stays centred while the near benches slide in. That is a truck, not a pan. v2: near and far objects slide out together and the window wall swings in, so the camera rotates in place. |
| tilt | ✓ | From the face down to the boots. The horizon climbs out of the frame, so this is rotation, not a pedestal. |
| push-in | ✓ | Wide to MCU. The near subject grows much faster than the far arch and the side benches leave the frame: real travel, not a zoom. |
| tracking | redone 9 Nov | JD's review: the man and the cart skated across the floor. 3 new Grok Imagine videos either had the man walking off or kept the pair in frame with slipping soles. It is now a deterministic sideways truck built from the base still and an Imagine clean plate: the subjects stand still, only the camera slides. Parallax comes from the hall's geometry. Soles and wheels stay locked to the planks (within 1 px over 120 px of travel). |
| crane | ✓ | Rises from eye level to high above, tilting down; the floor opens up below. |
| arc | ✓ | Orbits from three-quarter to profile; the background swings round while she stays centred. |
| dolly-zoom | ✓ | Head and boots stay at the same height in every frame while the arch, lake and second subject grow. |
| rack-focus | redone 9 Nov | JD's review: not clear enough. It is now a deterministic focus pull built from an all-sharp Imagine still and its clean plate. The frame is locked; the wheel goes from tack sharp to very soft (24 px bokeh) while the subject goes from soft (13 px) to sharp, over 2.6 s. Disk blur on separate layers gives no ghosting. |
| handheld | v1 ✗, v2 ✓ | v1 is almost static (about 0 px of shake). v2 has irregular jitter and small reframing, like an unstabilised shoulder camera. The shake is subtle. |
| long-take | ✓ | One 8 s move with no cut, through the space and around the second subject. A loop cannot show length, so the card shows continuity. |

## Stills

| Card | Verdict | Why |
|---|---|---|
| extreme-wide-shot | ✓ | The hall dominates; the people are about 1/7 of the frame height, a bit more than the 1/10 the prompt asks. |
| wide-shot | ✓ | Both people head to toe, about a third of the frame height. |
| full-shot | ✓ | Head to toe, with a small margin. |
| cowboy-shot | ✓ | The bottom edge cuts at mid-thigh. |
| medium-shot | ✓ | Cut at the belt. |
| medium-close-up | ✓ | Cut at mid-chest, alone in frame. |
| close-up | ✓ | The face fills the frame. |
| extreme-close-up | ✓ | The eyes and brows only. |
| insert | ✓ | A hand on the bag clasp, no face. |
| eye-level | ✓ | The base image itself. |
| high-angle | ✓ | Moderate, about 25–30°: the horizon sits well above the heads and the floor dominates. |
| low-angle | ✓ | Lens near the floor looking up, with the roof beams overhead. |
| overhead | ✓ | Straight down at 90°. |
| worms-eye | ✓ | Lens on the floor, boots in contact with it. |
| dutch-angle | ✓ | Rolled about 20°; the verticals lean. |
| frontal | ✓ | Shoulders square to the lens. |
| three-quarter | ✓ | Both eyes visible, the body turned. |
| profile | ✓ | A clean side view. |
| from-behind | ✓ | Her back and the back of her head in the foreground. |
| over-the-shoulder | ✓ | The second subject's shoulder and head in the foreground, the face beyond. |
| pov | ✓ (note) | Matches its definition: the subject looks into the lens and none of the viewer is visible. As a still, it is close to a frontal shot with a look to camera; the definition explains the difference. |
| two-shot | ✓ | 50/50 two-shot (the base image). |
| rule-of-thirds | ✓ | On the left third, with space in the direction of the gaze. |
| centered-symmetric | ✓ | Centred under the arch, one-point perspective. |
| frame-within-frame | ✓ | The arch frames the subject. |
| negative-space | ✓ | A small figure in a large empty floor. |
| leading-lines | ✓ | Boards, benches and beams converge on the subject. |
| foreground-frame | ✓ | A soft wheel and suitcase on the left, the subject sharp beyond. |
| wide-angle | ✓ | Stretched depth, a small far arch, bowed windows. |
| telephoto | ✓ | The mountain is compressed right behind the subject. |
| fisheye | ✓ | Circular vignette, curved lines. |
| anamorphic | ✓ | 2.39 letterbox, horizontal flare, oval bokeh. |
| shallow-dof | ✓ | The face is sharp and everything else is soft. |
| deep-focus | ✓ | Cart, people and mountains are all sharp. |
| split-diopter | ✓ | Near and far subjects are both sharp, with a soft band between them. |
| tilt-shift | weak, kept | It has the sharp band and the blur at top and bottom, but the camera angle is too low to read strongly as a miniature. Retries v2–v4 were no better. |

## Integration

- **Files:** `public/promptotheque/framing/{id}.mp4` (H.264, faststart), `{id}.webm` (VP9) and `{id}-poster.webp`. Each video is 768×432, muted, and plays as a ping-pong loop (forward, then reversed). Videos weigh 60 KB–1 MB each.
- **Loading:** `preload="none"`. A clip plays only when at least half of it is on screen and pauses when it leaves. Under `prefers-reduced-motion`, the poster stays until the viewer presses play. Every clip has a 44 px play/pause button.
- **Layout:** the 16:9 box is the same as for the stills, so nothing shifts when a clip loads.
- **Where:** the same component runs in the glossary, the card detail and the in-studio library sheet, in both skins.
