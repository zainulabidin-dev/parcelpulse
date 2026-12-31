# Five Design Tools — Inspection & Integration (31 Dec 2026)

Inspected each reference before building. Nothing was blindly installed; no code/design was copied.

## 1. Hallmark — https://github.com/nutlope/hallmark (MIT)
Anti-AI-slop design skill for coding agents: build around the visitor's job, hard floor on contrast/focus/reduced-motion/invented facts/phone layout, lint against machine-made tells.
**Applied as guidance:** tracking search is the hero's primary action; no invented stats (hero numbers come from the store and demo is labelled); visible focus states; `prefers-reduced-motion` support; responsive checks at mobile widths; no decorative gradient/glass except the tracking widget. **Not installed:** it is an agent skill, not an app dependency.

## 2. Astryx — https://github.com/meta/astryx/ (MIT, beta)
Meta's design system: 150+ accessible React components, CSS-variable theming, dark mode, patterns (table pages, wizards). Requires React 19 + StyleX peer setup.
**Applied as principles:** own component system with semantic design tokens (CSS variables), light/dark themes, consistent tables/forms/badges, wizard pattern for shipment creation. **Not installed:** beta + StyleX toolchain risk against this build's stability; prompt allows implementing its principles in the project's own system.

## 3. Hairline UI — https://hairlineui.com/ui
320 free animated React components for shadcn/ui; premium micro-interactions.
**Applied as inspiration:** animated progress bar on tracking, KPI/metric presentation, timeline transitions, subtle hover states. **Not installed:** shadcn/Tailwind component copy-in would duplicate the own component system; interactions were implemented originally.

## 4. 21st.dev — https://21st.dev/
Component/inspiration library; copying components requires unlocks/plan and per-component licence checks.
**Applied as reference only:** cinematic hero + prominent tracking widget composition, dashboard preview patterns. **Not integrated:** no component code was copied (licence/unlock constraints); all UI is original.

## 5. Unslop — https://www.unslop.design/
**Could not be inspected:** on 31 Dec 2026 the domain resolves to a Namecheap auction/parked page ("Want a domain name like this?"). **Applied:** the prompt's own anti-generic planning (design tokens, hierarchy, navigation structure defined before building). **Not integrated:** no live tool/guidance exists at that URL to integrate; claiming otherwise would be false.
