# roamulus.com (fresh, Nov 2026)

Static site for GitHub Pages. Started from a blank folder on 30 Nov 2026, inspired by igloo.inc, landonorris.com and persepolis.getty.edu.

- `index.html`: 3D opening (assets/world.js, three.js r171 vendored in assets/vendor), moving type, floating gallery, pricing, finale. `assets/site.js` drives it from the scroll; reduced motion or no WebGL gets a still version.
- `support/`, `privacy/`, `terms/`: same wording as before, new look (assets/page.css).
- `links/`: link-in-bio page.

Preview: `python3 -m http.server 8750`

Motion on every page: `assets/motion.js` + `assets/motion.css` (weighted scrolling with Lenis 1.3.27, vendored in `assets/vendor`, and things rising in as they arrive). Mark an element `data-rv` to fade and rise, `data-rv="fade"` to fade only, `data-rv="pop"` to scale in, `data-rise` for big type that slides up from its baseline. Reduced motion, no JavaScript or a failed script all show the page still.
