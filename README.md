# DESH Group — Website redesign concept

A responsive academic research website for the Devices and System Heterointegration Group at IIT Bombay. Static HTML, CSS and JavaScript; no build step, analytics, account service or backend.

## Preview

Run `python3 -m http.server 8000` in this directory, then visit http://localhost:8000. The site works on any static host, including GitHub Pages.

## Hosting on GitHub Pages

In this repository, open **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, select **main / (root)**, and save. Once GitHub deploys, the site URL appears in Pages settings.

## Content and design provenance

- Existing official group pages: https://homepages.iitb.ac.in/~veeresh/ — research, news, team, teaching, publications and group photos. Public images are linked at their original locations rather than republished in the repository; replace with approved, optimized local copies before an official rollout.
- IIT Bombay EE faculty profile: https://www.ee.iitb.ac.in/people/faculty/veeresh-deshpande/ — group leader and contact details.
- MIT Microsystems Technology Laboratories: https://www.mtl.mit.edu/ — inspiration for research-oriented information architecture and news visibility.
- Jayesh's portfolio: https://aboutjayesh.github.io/ — inspiration for animated typography, subtle scrolling and navigation transitions.
- The custom DESH mark and interactive conceptual stack drawing are original to this redesign, not official branding or a measured device model. The site is a redesign concept, not an official replacement for the IIT Bombay webpage. Team roles, course listings, publication metadata and the availability of openings should be reviewed by the group prior to adoption.

## Editing

* `index.html` — content, section navigation, and source links.
* `style.css` — visual identity, layout, responsive styles, motion and accessibility.
* `script.js` — menu, reveal effects, roster filtering, and interactive chip-stack canvas.

Supports reduced-motion preferences and includes keyboard navigation, semantic content, and responsive layouts.
