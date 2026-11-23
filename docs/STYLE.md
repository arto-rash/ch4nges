# Design rules: Cinematic

- **Type.** Jost, light. Headlines 300, big numbers 200 (`.numeral`), body 400. Labels are small spaced capitals (`.eyebrow`, 11 px, 0.22em) and only name a thing. JetBrains Mono only for coordinates.
- **Film first.** Home and sign-in open on Alexandre Michon's 1898 film of Baku's oil wells, one of the first shot in Azerbaijan (`public/media/hero-1897.*`, poster for reduced motion). Archive pictures are credited on the page.
- **Rhythm.** One container (`.wrap`, 1280 px, 20–64 px gutter). Sections alternate night and fog, 96–152 px apart. Pages start with a kicker over a light title (`PageHeader`).
- **Colour.** Night `#0e0f10`, slate `#17181a`, fog `#e9ebea`, paper `#f5f5f3`, one amber `#e8a23a`. Amber marks candidates and risk, never "click me". Red is only for gas alarms and destructive actions.
- **Status colours** are fixed: candidate amber, confirmed coral, monitored cyan, plugged sage, verified green, dismissed and registry grey. A colour always comes with its word.
- **Surfaces.** Square corners, 1 px hairlines, spec-sheet tables instead of cards where possible. Meters are a hairline with a 3 px fill. No gradients except legibility scrims over film and photos, no glow, glass or emoji.
- **Buttons.** Hairline frame that fills on hover, spaced capitals. One solid plate per screen at most.
- **Numbers** are tabular. Leak rates show 2 to 3 significant digits.
- **Honesty.** Anything synthetic carries the "Simulated" tag. Measured and modelled impact are never added together.
- **Themes.** Dark is the default; light is a user choice. Check both. Respect reduced motion.
