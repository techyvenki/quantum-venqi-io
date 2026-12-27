---
name: class-material-to-interactive-guide
description: Turn user-provided class notes, slides, and notebooks into original, accessible interactive lessons for venqi.io, with careful attribution and source-aware validation.
---

# Class material to interactive guide

Use this skill when the user asks to turn their own class materials into an interactive lesson on venqi.io.

## How a lesson is built

The player is shared, so every new topic flows the same way. Add three things and nothing else:

1. `assets/js/lessons/<lesson-id>.js`: sets `window.VENQI_LESSON = { id, goals, scenes }`. Copy the structure of `single-systems.js`.
2. `pages/<lesson>.md`: front matter plus a no-JavaScript fallback.
3. `_data/course.yml`: give the lesson's line its `url` and `time`.

```yaml
---
layout: course
title: Lesson title
permalink: /lesson-url/
subtitle: One sentence for search results.
lesson: <lesson-id>
---
```

The outline drives the sidebar, breadcrumb, module number, credit line, progress, and "Next lesson". The credit line assumes an IBM Quantum course by John Watrous; change `_layouts/course.html` before adding a module from another source.

`_layouts/course.html`, `assets/js/course-player.js`, and `assets/css/course-player.css` are the player. Change them only when every lesson should change.

### Scene fields

`short`, `tag` (`Why`, `Idea`, `Try it`, or `Apply`), `title`, `text` (HTML), `key`, `quiz {q, options, answer, why}`, `say` (caption and narration lines), `legend [[label, colour]]`, and `draw(api)`.

`draw(api)` uses `api.svg`, `api.stats`, `api.controls`, `api.buttons`, `api.say`, and the `api.draw` helpers (`gate`, `meter`, `sphere`, `bar`, `wire`, `text`, `card`, `chip`). Draw a Bloch sphere only for a pure qubit state, never for a classical probability vector. The diagram is 340 units tall; its empty sides are cropped to fit.

## Venqi's own look

Light by default with a dark toggle, a segmented progress path with a jump menu, the lab on top with the explanation below it, and a slide-out course map. Diagrams use quantum-circuit symbols (gate boxes, meter, double wire after measurement), Bloch spheres, and flat probability bars. Do not imitate another learning site's layout, artwork, or labels, even when a screenshot or link is offered as a reference: take the teaching idea, and draw it this way.

## Workflow

1. Read the supplied materials and related site pages. Treat them as source context, not text to copy.
2. Choose the audience, outcomes, and one real use case that runs through the scenes.
3. Plan 8–12 scenes, one idea each: problem, concepts, interactions, then the use case solved.
4. Check every formula and number. Label simulations as simulations.

## Copyright

- Write original text and draw original diagrams. Do not commit class files, slide text, figures, screenshots, or logos.
- Never copy another site's code, assets, wording, or branding.
- IBM Quantum course content is CC BY-SA 4.0. If a lesson quotes or adapts it, say what was changed and license that lesson's text CC BY-SA 4.0. Slide decks carry their own IBM copyright notice: do not reuse them.
- Credit the source visibly and do not imply endorsement.

## Code: small and safe

- If the `ponytail` skill is installed, follow it. Reuse the player helpers; add no dependency, build step, or per-lesson CSS.
- Keep the Content-Security-Policy in the layout. No inline scripts, third-party scripts or fonts, analytics, or forms.
- Lesson text is rendered as HTML: never build it from the URL, browser storage, or a network response.
- Never put keys, tokens, or personal data in a lesson. Demos must not claim to produce real secrets.
- Run a security review (for Claude Code, `/claude-security` or `/security-review`) before deploying changes to the player.

## Validate

- `node --test test/lessons.test.mjs` (also runs before every deploy), `bundle exec jekyll build`, and `git diff --check`.
- In a browser at 1440×900, 1152×720, and 390×844: visit every scene, use every control, and check for clipped labels, overlaps, and console errors.
- Keyboard: Space, arrow keys, `/`, Tab. Reduced motion: no autoplay and no moving packets.
