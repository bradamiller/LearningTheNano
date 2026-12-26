# XRP Nano Intro to Robotics: website

Context for anyone (human or AI) working on this site. Read this before making
changes.

## What this is

The course site for the XRP Nano intro to robotics curriculum, released with the
Nano launch (curriculum handover to SparkFun planned for Jan 15, 2027). It is a
lighter copy of the LearningPython site (repo `bradamiller/LearningPython`), so it
can grow into the same shape. That repo's `CLAUDE.md` documents the components,
design system, Blockly block images and teacher mode in full; the same rules
apply here.

Course design (from Brad's course concept doc): about 10 lessons of about 45
minutes, grade-agnostic, Blockly first with Python available, one student or a
pair per robot, each lesson a ladder of deeper rungs, building to a game with an
autonomous period and an optional teleop period.

## Layout

```
docs/
  index.mdx                     # landing page (slug: /)
  how-this-course-works.mdx     # lesson rhythm, ladders, teams
  module-01-getting-started/    # each module starts with lesson-00-overview.mdx
  module-02-driving/
  module-03-measuring-distance/
  module-04-line-following/
  module-05-manipulation/
  module-06-teleop/
  module-07-game-strategy/
  teacher-guide/index.mdx
  outline/index.mdx             # temporary lesson outline (navbar tab 'Outline'); to remove,
                                # delete this folder and the 'Outline' navbar item
  _templates/                   # not published (underscore folders are skipped)
src/components/                 # LessonHeader, TeacherNote, KnowledgeCheck, Figure, Video,
                                # Block/BlockProgram/BlockShot, Callout, Reveal, ...
src/theme/Root.js               # floating Teacher mode switch (plain on/off, no password)
src/theme/MDXComponents.js      # registers components globally, no imports in .mdx
src/css/custom.css              # XRP brand tokens and all styling
static/img/blocks/              # real XRP Blockly block images (+ c/ slices)
scripts/                        # Blockly block image helpers (slice_c_blocks, make_call_block)
.github/workflows/deploy.yml    # build + publish to GitHub Pages on push to main
```

Modules follow the Curriculum tab of the NanoXRP Project Plan. The overview pages
list each module's lessons; each lesson page is a placeholder holding its plan from the concept doc (big idea, hands-on ladder, game mission).

## Adding a lesson

1. Copy the structure of LearningPython's template lesson
   (`docs/module-01-driving/lesson-01-meet-the-xrp.mdx` there).
2. Save it as `docs/<module>/lesson-NN-short-name.mdx`.
3. Add its id under that module in `sidebars.js`.

Use `<Callout>` for boxes: Docusaurus `:::` admonitions do not render on these sites.

### Real block programs and sensor animations

- `<BlocklyView program="name" />` draws a real XRPCode block program with its
  numbers filled in, using Blockly 12 vendored in `static/vendor/blockly/` (no
  npm dependency) and XRPCode's block definitions copied into
  `src/components/xrpBlocks.js`. Programs are Blockly XML in
  `src/components/blockPrograms.js`; add a new one there by name. Prefer it to
  `<BlockProgram>` when a program needs its numbers shown.
- `src/components/SensorSims.js`: `<RangefinderDashboardSim />`,
  `<LineSensorDashboardSim />` and `<SensorRoamSim sensor="range|line" />`,
  interactive SVG animations for Lessons 3-1 and 4-1. Readings in them are
  examples; tune the constants at the top of each sim once a Nano is measured.
- `src/components/ShapeSims.js`: `<ShapeSim variant="free|triangle|polygon" />`,
  the Lesson 1-4 animation: the Nano drives a shape from a tape start mark,
  with a running total of degrees turned and whether the shape closed. Turns
  are drawn to the left (positive = counterclockwise); flip if a Nano differs.
- `src/components/EncoderSim.js`: `<EncoderSim />`, the Lesson 2-2 animation: a
  wheel with a 12-slot disk, a light sensor, pulses running down a wire to a
  counter, and a side-view inset of the light and sensor. 12 slots is for
  counting along; the real Nano has 816 counts per wheel turn (XRPLib).
  `<WheelRollSim />` (same file): a wheel with a painted tire rolls one or two
  turns and lays the paint on the floor: one turn = one circumference.
  `<StraightSim />` (same file): a top-view Nano drives along a ruler to a flag
  while one box per pulse lights up; distance and effort buttons show that
  effort changes the time, not where it stops. `<SpeedSim />` (same file): a
  side-view Nano drives over hills with Set effort 0.5 or Set speed 20 cm/s,
  with an effort bar, pulses a second and a speed graph. Speeds are made up. It is
  in 2-2 under "How Set speed works"; 2-1 owns effort vs speed.
- `src/components/DriveSims.js`: `<DriveSim />`, Lesson 2-1's wheel sliders with
  a trail and a list of six moves to find; `<DriveSim arcade />`, the same with
  Straight and Turn; `<CircleSim />`, the same wheel sliders with three target
  circles, a view that fits the whole circle and a list of the circles made so
  far (targets are `CIRCLES` in `driveCore.js`); `<StopAtWallSim />`, Lesson 3-1's stop program from the side
  at three efforts, marking how far past the 28 cm line each run stops. The
  model is in `src/components/driveCore.js` and is an estimate; tune it once a
  Nano is measured.
- `src/components/FilesSim.js`: `<FilesSim />`, Lesson 1-3's switches for signed
  in or out and which robot, showing which files XRPCode lists.
- `src/components/TurnSims.js`: Lesson 2-3's four drawings. `<TurnToSim />` turns
  the Nano on a ring of degrees, `<TurnMissSim />` shows a small miss growing with
  distance, `<RouteSim />` runs a route of three legs and two turns around a box,
  and `<MazeMap />` is the maze (`route` adds the teacher's route). The geometry is
  in `turnCore.js`. The course teaches turning without the gyro.
- `src/components/KeysSim.js`: `<KeysSim />`, Lesson 6-1's driving with W, A, S and
  D or a stick, showing the numbers the program reads and each wheel's effort.
  `keysCore.js` has the keyboard rule from XRPCode and the arcade rule from XRPLib.
- `src/components/GyroSims.js`: `<GyroHeadingSim />`, a robot turning by a gyro's
  heading. No lesson uses it now that 2-3 teaches turning by degrees.
- `src/components/LineFollowSims.js`: `<LineErrorSim sensors={1|2} />`, a
  zoomed slide-the-robot view of the line sensor readings, the error (reading −
  0.5, or Left − Right) and a steering arrow; and `<LineFollowSim sensors={1|2}
  compare />`, the robot driving a closed tape loop with a gain slider, a
  Straight slider, an error graph and a verdict (lost, wiggling, smooth), for
  Lessons 4-2 and 4-3. The robot model (`step` in
  `src/components/lineFollowCore.js`: 50 Hz program, motor lag, top speed 40
  cm/s, XRPLib arcade) is an estimate; tune it once a Nano is measured.
  `lineFollowCore.js` also holds the shared sensor constants `LS` and
  `lineValue`, which `SensorSims.js` imports. The left sensor rides the line's
  left edge so that error = Left − 0.5 goes straight into Arcade Turn (plus
  Turn curves left) with no minus sign.
- `src/components/StopSims.js`: `<ProportionalStopSim />`, Lesson 3-2's robot
  driving at a wall with effort = (Distance − 28) × gain, a shrinking error
  arrow and effort arrow, distance, error and effort bars, a distance graph, a
  gain slider and presets (0.01 stops short, 0.05 stops smoothly, 0.5 rocks).
  Its model (top speed 40 cm/s, motor lag 0.15 s, reading 0.1 s old, efforts
  under 0.12 don't move the robot) is an estimate; tune it once a Nano is
  measured. `<DeadBandSim />` (same file): one wheel and an effort slider, to show
  why a small gain stops short.
- `src/components/XrpNano.js`: `<XrpNanoTop size={px} />`, the detailed top view
  of the Nano (teal frame, caster pods, wheels, cover, wire loops, rangefinder),
  drawn about the axle. ShapeSim, GyroSims, EncoderSim, StopSims and the 4-1 line
  sensor sims use it. The line sensors sit `LS.aheadOfAxle` (0.18 of the width) ahead of
  the axle, `LS.gapCm` apart, from the 1-1 bottom-plate photo. The
  dashboard sims still use the simpler `NanoTop` in `SensorSims.js`, which
  places sensors from the body centre.
- `<BlocklyView>` programs can hold a function definition and a main program
  (`programs(vars, ...stacks)` in `blockPrograms.js`); BlocklyView stacks them
  in a column in the order given.
- `<BlocklyView>` waits until it is on screen before drawing, so it works inside a
  `<TeacherNote>`. Put finished answer programs there (teacher mode only), not on
  the student page: Brad wants students to work programs out. Students get hints
  in `<Reveal>` and "program options" on the animations, not the final program.

## Pictures waiting for Nano versions

Some lessons use full-size XRP pictures until Nano versions are shot. Replace
each file in place, keeping its name, so the lesson needs no edits:

- Lesson 2-1, `static/img/lesson-2-1/`: `motors-straight-drive.svg`,
  `motors-curve-drive.svg`, `motors-pivot-drive.svg`, `motors-spin-drive.svg`
  (wheel directions for turning) and `effort-vs-speed-on-a-hill.svg`. These are
  animated SVGs from LearningPython lesson 1-6 (`static/img/lesson-06/`) played by
  `<PlayFigure>`. If a Nano version is a still photo or a different format, change
  the `src` in `docs/module-02-driving/lesson-01-motors-and-effort.mdx` and use
  `<Figure>` instead.
- Lesson 1-1, `static/img/lesson-1-1/`: build photos of the beta Nano from Jacob
  Williams's build guide (credited on the page; at his request, the page does
  not link to or name his prototype app). `parts-plastic.jpg` and `parts-electronics.jpg` have numbered
  badges added that match the lists under them; keep the numbers if replaced.
- Lesson 1-3, `static/img/lesson-1-3/`: XRPCode screenshots from the XRP User Guide.
- Lesson 1-4, `static/img/lesson-1-4/`: two XRPCode screenshots from LearningPython
  lesson 1-4 (the function gear bubble shows a function named square; the lesson's
  function is triangle). Replace with triangle versions when convenient.
- Lesson 3-1, `static/img/lesson-3-1/open-the-dashboard.svg` and Lesson 4-1,
  `static/img/lesson-4-1/how-the-line-sensor-sees.svg`: drawings, not
  screenshots. Replace with real XRPCode dashboard screenshots or Nano photos.

## Hosting

GitHub Pages project site at https://bradamiller.github.io/LearningTheNano/, so
`docusaurus.config.js` has `baseUrl: '/LearningTheNano/'`. To move to a custom
subdomain later: add a CNAME record for it at the DNS host (bradhouse.com DNS is
on Hostinger), set `url` to the subdomain and `baseUrl` to `'/'`, and add
`static/CNAME` holding the domain, the way LearningPython does.

## Growing into the full LearningPython shape

Left out for now and easy to bring over from LearningPython when needed:

- Printable knowledge checks (`Quiz.js`, `scripts/extract_checks.js`,
  `scripts/generate_quiz_pages.js`, `/checks` page)
- Pacing guide (`Pacing.js`, `scripts/extract_pacing.js`, `/pacing` page)
- Authoring TODO notes (`Todo.js`, `TodoIndex.js`, `scripts/extract_todos.js`,
  `/todos` page, remark plugins). The Show TODOs switch is still in `Root.js`.
- Slide decks (`scripts/slides/`, writes `src/data/slides.json`, which the lesson
  header already reads; it is `{}` here)
- Teacher guide pages beyond the index, sample programs, templates, printables
- Lint scripts (`check_code_ascii.js` and friends) and the `prebuild` hook

Each of those scripts lists LearningPython's module folders by name, so update
those lists to this site's modules when copying.

## License

GNU GPL v3.0, matching LearningPython and the Open-STEM XRP repos.
