# venqi.io - Quantum Computing Blog

A clean Jekyll + GitHub Pages starter for your personal quantum computing site at `venqi.io`.

## What is included

- Jekyll blog structure (`_posts`, pages, config)
- GitHub Pages deployment workflow (GitHub Actions)
- Custom domain support via `CNAME`
- Minimal custom styling in `assets/css/style.scss`
- Custom interactive `index.html` with a pre-landing profile intro

## Pre-landing profile intro

- The homepage now opens with a profile-style intro panel before the main venqi.io experience.
- Latest post links are loaded from `https://techievenki.ai/search.json`.
- If that request fails, a small built-in fallback list is shown.
- Users can select **“Don’t show this intro next time”**; this preference is stored in browser `localStorage` under `venqi-profile-skip-v1`.
- Styles live in `assets/gateway/gateway.css` (scoped under `.gw`) and icons in the `assets/gateway/icons.svg` sprite (Lucide UI icons + brand marks). The profile photo is `assets/gateway/venki.jpg` (square crop).
- Navigation: sidebar **Build log** and **Meet Venki** open techievenki.ai pages, **How I help** and **Learning kits** scroll in-page, and **venqi.io** enters the site. The venqi.io header has **PROFILE** (reopens this intro) and **TECHIEVENKI.AI** links.

## Local development

1. Install dependencies:

```bash
bundle install
```

2. Run locally:

```bash
bundle exec jekyll serve
```

3. Open:

```text
http://127.0.0.1:4000
```

## Deploy to GitHub Pages

1. Create a new GitHub repository (recommended: `venqi.github.io` for a user site).
2. Push this folder content to the repository.
3. In GitHub repo settings, enable Pages with source `GitHub Actions`.
4. Confirm `venqi.io` DNS points to GitHub Pages:
   - `A` records for apex domain to GitHub Pages IPs.
   - Optional `www` CNAME to `<your-github-username>.github.io`.
5. Keep `CNAME` file in repo root as `venqi.io`.

## Recommended next edits

- Update author metadata in `_config.yml`
- Add new posts under `_posts/`
- Replace placeholder pages with your own roadmap, notes, and tutorials
