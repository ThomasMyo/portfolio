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
title: Solenoid Response Time Sweep 
category: code            # design | personal | code  (drives the filter buttons)
year: 2026
summary: Perform automated comprehensive data analysis of all sweep conditions 

# id: custom-id             # override the ID taken from the file/folder name
image: /images/SolenoidSweep2.png   # cover photo (card + page header)
# link: https://github.com/you/repo   # external link (repo, video, paper…)
# role: Design engineer
# tools: [SolidWorks, ANSYS, Python]
outcome: Time from testing to presentation was cut down by half
# order: 1                  # lower numbers appear first (default: alphabetical by title)
# draft: true               # hide this project (and anything inside it) from the site
# photo: / note: lines are used by the catalog and drawing-set pages (see README).
photo: /images/SolenoidSweep2.png | Solenoid response sweep, turn-off overlay | Overlay plot comparing solenoid turn-off events across spring variants
note: 50, 7, Turn-off event overlay: baseline against spring variants at 20 V, 4 bar
note: 86, 20, One trace per spring variant, plus current production
note: 40, 58, Stacked channels from the automated sweep analysis
---


## Problem
A continutation of improvement efforts made to TS-20. During testing for a future customer platform, emphasis was placed on the reponse time of the solenoid and its ability to open and close within a designated time. Manually checking for every turn on and turn off events at differing pressure and voltage conditions was forcasted to take weeks through manual methods.

## Approach
Expanding on the DataQ Automatic Tester, all recorded files can be saved as generalized CSV files with a fixed naming scheme. A classification structure was created to collate and compare all solenoid data imported. The code is then able to check for response time, generating an overlay, along with a boxplot for all response time. 

## Result
In comparison to current methods employed, my approach significantly cut down on solenoid sweeping time while also allowing for automatic creation of data presentation materials  


![DataQ interface, second view](</images/SolenoidSweep1.png>)



