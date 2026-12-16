---
# All available tags are listed in _template.md. Lines starting with # are ignored.
title: Chassis
category: design
year: 2023 – 2025
role: Chassis Engineer, then Chassis Lead
tools: [SolidWorks, ANSYS]
summary: The team's first chassis, designed around driver ergonomics and suspension, with an 18% lower ride height.
outcome: 18% lower ride height and more fuel capacity, with no loss of driver-size compatibility
image: /images/fsae-chassis-drawing.jpg
order: 1
# photo: / note: lines are used by the catalog and drawing-set pages (see README).
photo: /images/fsae-chassis-drawing.jpg | Chassis drawing, UMass Amherst FSAE | SolidWorks drawing of the UMass FSAE chassis with a tube cut list
note: 16, 50, Cut list: every tube by part number, OD × wall and length
note: 62, 45, Balloon callouts key each tube to the cut list
note: 87, 89, Title block: Chromoly 4130, dimensions in inches, scale 1:4
---

<!-- Started from the résumé. Expand each section, add photos (renders, FEA plots, the frame
     on the jig), then delete these comments. -->

## Problem

<!-- Rules, packaging targets, driver size range, stiffness goals. -->

## Approach

- Co-designed the chassis with a focus on driver ergonomics and suspension geometry.
- Ran static finite element analysis on the chassis to find critical weak points and increase rigidity.
- Applied design-for-manufacturing principles to sheet metal and structural tubing, accounting for bend allowances, weld access and machine limits.
- Redesigned the driver cockpit and seat-belt geometry for rules compliance, with fewer, simpler parts that are easier to maintain.

![Static FEA of a chassis section in ANSYS (von Mises stress)](/images/fsae-chassis-fea.jpg)

![Cockpit layout: stand-in driver sizing and the legal seat-belt envelope](/images/fsae-cockpit-seatbelt-envelope.jpg)

![Floor pan in the chassis](/images/fsae-floor-pan.jpg)

![Lightened floor plate](/images/fsae-floor-plate.jpg)

![Electronics tray with tube clamps](/images/fsae-electronics-tray.jpg)

![Bent sheet-metal suspension tab](/images/fsae-suspension-tab.jpg)

![Bent sheet-metal mounting tab](/images/fsae-mounting-tab.jpg)

## Result

- Ride height lowered by 18% and fuel tank capacity increased, without compromising compatibility with different driver sizes.
