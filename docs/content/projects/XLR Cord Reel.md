---
# ─────────────────────────────────────────────────────────────────────
# PROJECT TEMPLATE: copy this file, rename it, and fill in the tags.
# Files starting with "_" are ignored, so this one never shows on the site.
#
# The file name becomes the project's ID (used in links), e.g.
#   gearbox-housing.md         →  id "gearbox-housing"
#   robot-arm/index.md         →  id "robot-arm"  (a folder project)
#
# NESTING: to give a project sub-projects, make a folder instead of a file:
#   robot-arm/
#     index.md                 ← the folder's own tags + write-up
#     gripper.md               ← a sub-project
#     cycloidal-drive/         ← a sub-project that has its own sub-projects
#       index.md
#       rev-a.md
#
# IMAGES: put them in docs/images/ and start the path with /images/ — this works from
# any file at any depth. Lowercase names with dashes are safest (my-photo.jpg).
# A name with spaces works in the image: tag; in the write-up wrap it in < >:
#   ![Road trip](</images/Road Trip.png>)
#
# Only title and category are really needed; everything else is optional.
# ─────────────────────────────────────────────────────────────────────
title: Spring-return XLR cord reel analysis
category: code            # design | personal | code  (drives the filter buttons)
year: 2026
summary: MATLAB model that sizes a cord reel and its spiral power spring from the cord length, then checks stress, fatigue and rotor dynamics

# id: custom-id             # override the ID taken from the file/folder name
image: /images/xlr-reel-poster.png   # cover photo (card + page header)
# link: https://github.com/you/repo   # external link (repo, video, paper…)
# role: Design engineer      # MIE 415 senior design: fill in your role
tools: [MATLAB]
outcome: Change one input (cord length) and the reel size, spring, stress and vibration checks all update
# order: 1                  # lower numbers appear first (default: alphabetical by title)
# draft: true               # hide this project (and anything inside it) from the site
# photo: / note: lines are used by the catalog and drawing-set pages (see README).
short: XLR Cord Reel
point: Turn-by-turn winding model of a 50 ft XLR cord: radius, inertia and hanging load at every turn, no interpolation.
point: Torque demand from hanging load, acceleration and cord pickup, at a 4 rad/s retraction speed (about 30 s, set by the HOQ).
point: Spiral power spring fitted to stay 10% above demand: 0.75 in × 0.95 mm × 14.1 m strip, 3.25 rev preload, 7.4 in case.
point: Static and Goodman fatigue checks, plus a Campbell diagram for torsional, lateral and tilt modes.
photo: /images/xlr-reel-poster.png | Poster summary: spring torque against required torque | Plot of spring torque and required torque over 17.4 reel revolutions, with reel size vs cord length and a spec card
note: 45, 62, Spring torque falls linearly as the cord winds in
note: 32, 55, Required torque: hanging cord + acceleration + pickup
note: 63, 81, 3.25 rev preload keeps 0.39 N·m when stowed
note: 81, 29, 50 ft of cord needs a 13.3 in reel
note: 73, 58, Spring spec card
photo: /images/xlr-reel-spring.png | Proposed spiral power spring | Six-panel figure of the spring design: torque fit, wind-up, stress, excess torque, coil layout and design variables
photo: /images/xlr-reel-rotor.png | Rotor dynamics and Campbell diagram | Campbell diagram, mode bands, unbalance response and summary for the reel rotor
---


## Problem
Our senior design team is building a spring-return reel for XLR audio cable. The reel's spiral power spring has to pull 50 ft of cord back in from fully out to fully stowed. If the spring is too weak, the cord stops partway. If it's too strong, the strip is overstressed, the case doesn't fit in the housing, and the cord whips in.

The torque the reel needs changes on every turn: the hanging cord gets shorter, the wound pack grows a layer at a time, and the reel's inertia rises as cord piles onto it. A single hand calculation at one point misses this. We also expected the cord length to change during design, so the model had to rebuild everything from that one input.

## Approach
I wrote a MATLAB script that models the reel one turn of cord at a time and works out the full design from it:

1. **Winding model:** each turn sits at radius rᵢ = r₀ + d/2 + (ℓᵢ − 1)d, where ℓᵢ is its layer (4 turns per layer). The last turn can be partial. Inertia adds up each turn at its own radius: I = Σmₖrₖ² + Σλsᵢrᵢ².
2. **Torque demand:** τ = Fₕr + (I + I_hang)α + ω²·dI/dθ. These are the hanging cord (with 30% friction), the acceleration ramp, and bringing new cord up to rim speed. The cruise speed is 4 rad/s, reached over 2 revolutions, so a full retraction takes about 30 s.
3. **Reel size:** layers, wound pack diameter and minimum flange diameter for the design length, plus a sweep from 10 to 150 ft.
4. **Spring fit:** a grid search over spring rate k finds the smallest average excess torque that still stays 10% above demand everywhere. Preload is rounded up to the nearest 0.25 rev.
5. **Strip sizing:** using flat-strip bending theory (M = Ebt³θ/12L, σ = 6M/bt²), the stress limit sets the thickness, rounded up to stock, and the rate sets the length. The arbor and case diameters follow from the strip area.
6. **Checks:** static safety, Goodman fatigue at the 6,000-cycle HOQ target, usable turns, stored energy against the work needed, and a rotor dynamics pass that treats the reel as an axisymmetric disk.

![Reel model: inertia, hanging load, radii and wire progress](/images/xlr-reel-model.png)

![Torque demand breakdown, speed profile, power and energy](/images/xlr-reel-torque.png)

## Script architecture
The script runs top to bottom in nine numbered sections. Each section calls local functions defined at the end of the file, and data passes forward in a small set of named tables and structs:

```
reelConfig       ─► cfg  all inputs
  │
buildReelTable   ─► T    per turn  ─► reelSize ─► R, plotReel
  │
buildTorqueTable ─► Q    per turn  ─► plotTorque
  │                 sweepWireLength: T ─► Q ─► R per length ─► S
designSpring     ─► P    spring    ─► plotSpring, plotPoster
  │
rotorDynamics    ─► RD   modes     ─► plotRotor
```

| Stage | Function(s) | Output | What it holds |
|---|---|---|---|
| Inputs | `reelConfig`, `setWireLength` | `cfg` | Every assumption in one place: cord, drum, hardware lumps, spring material and limits, rotor, motion profile, unit conversions |
| Winding model | `buildReelTable`, `pointMassInertia` | `T` | One row per turn: revolution, layer, radius, wire wound/left, inertia, hanging weight |
| Torque | `buildTorqueTable` | `Q` | Speed, acceleration, the three torque terms, power and cumulative work on the same rows |
| Reel size | `reelSize`, `flangeCapacity` | `R` | Layers, pack OD, minimum flange OD, or the capacity of an existing flange |
| Length sweep | `sweepWireLength` | `S` | The whole chain rerun for each cord length (10–150 ft) |
| Spring | `designSpring` | `P` | Rate, preload, strip t × L, arbor/case, stress, turns, energy |
| Rotor dynamics | `rotorDynamics` | `RD` | Natural frequencies, critical speeds per excitation order, unbalance response |
| Output | `print*`, `plot*`, `plotPoster` | Figures | Console summaries and figures 1–6 |

A few design decisions that kept it maintainable:

- **One source of truth.** Every number comes from `cfg`. Changing the cord length is one line (`cfg = setWireLength(cfg, 75)`), and the weight, turns, layers, reel size, torque, spring and vibration results all follow.
- **No interpolation in the model.** The calculations use only the real per-turn samples. `densify` adds points between them only when plotting, so smooth curves never feed back into the numbers.
- **Reusable chain.** The sweep calls the same `buildReelTable → buildTorqueTable → reelSize` functions as the main case, so the sweep can't drift from the design point.
- **Separate compute and display.** Every `build*`/`design*` function returns data, and every `print*`/`plot*` function only reads it. The poster figure and presentation slides were built from the same outputs.

## Result
For the 50 ft design case:

| Result | Value |
|---|---|
| Reel | 17.4 rev, 5 layers, 13.3 in minimum flange OD on the 9.5 in drum |
| Peak required torque | 2.19 N·m with the cord fully out (99% of it from the hanging cord) |
| Spring torque | 2.50 → 0.39 N·m, at least 10% above demand throughout |
| Preload | 3.25 rev |
| Strip (AISI 1095) | 0.75 in × 0.95 mm × 14.1 m, in a 7.4 in case with a 1.1 in arbor |
| Max stress | 874 MPa, under the 935 MPa allowable (0.55 Sᵤ) |
| Static safety | 1.94 (Sᵤ / σ_max) |
| Fatigue | Goodman factor 1.49 at 6,000 cycles; estimated life about 3 × 10⁵ cycles |
| Turns / energy | 20.7 turns needed vs 21.9 usable; 163 J stored vs 132 J needed |

![Spring design: torque fit, wind-up, stress and coil layout](/images/xlr-reel-spring.png)

Because the strip volume is fixed by stress and energy, strip width is the main free variable. A wider strip makes a smaller case: going from 0.75 in to 1.0 in wide drops the case from 7.4 in to 6.0 in (0.80 mm × 11.2 m strip), at the cost of axial width.

![Reel size, turns, inertia and drive demand vs cord length](/images/xlr-reel-sizing.png)

The rotor dynamics check shows the design is far from resonance. The reel runs at 38 rpm, and the nearest lateral or tilt critical speed is about 91 times that. The torsional mode (spring against reel inertia, about 0.1 Hz) is crossed only during the first moments of spin-up, where there's very little energy to excite it.

![Campbell diagram, mode bands and unbalance response](/images/xlr-reel-rotor.png)
