# DESH Group, IIT Bombay

[View the website](https://aboutjayesh.github.io/Desh-group-/)

A static redesign for the Devices and System Heterointegration Group. The [group’s IIT Bombay site](https://homepages.iitb.ac.in/~veeresh/) is the official source for membership, research, courses and opportunities.

## Maintaining the site

GitHub Pages serves the root of the main branch. No build step is required. For a local preview, run `python3 -m http.server 8000` from the repository root and open http://localhost:8000/. Use HTTP for previewing so that site search can read the other pages.

- Edit `index.html` to change the four highlights, the three featured stories or the group introduction.
- Each navigation link opens a separate HTML file. Keep section IDs stable so direct links continue to work. If you add a page, update the shared navigation in all nine HTML files.
- Search in `script.js` reads the sections under `.story` from the main navigation links on first use. Each searchable section needs a unique ID and an h2 heading.
- `style.css` controls typography, spacing, colours and responsive layouts. `script.js` also handles the menu, highlight controls, touch gestures and legacy section links.

## Design and credits

The layout draws on [MIT Microsystems Technology Laboratories](https://www.mtl.mit.edu/). The DESH wordmark is a design proposal. The stylesheet prefers an installed copy of Brandon Grotesque and includes [Jost](https://github.com/google/fonts/tree/main/ofl/jost) under the [SIL Open Font License](assets/fonts/OFL.txt). A DESH web font licence would be needed to serve Brandon Grotesque to every visitor.

The [faculty profile](https://www.ee.iitb.ac.in/people/faculty/veeresh-deshpande/) provides contact details. Selected papers link directly to their DOI records. Local images include DESH figures, portraits, photographs and the IIT Bombay emblem. See [image credits](about.html#credits) for their sources and the CC BY 2.0 credits for the two illustrative wafer photographs. Retain these credits when using the images.
