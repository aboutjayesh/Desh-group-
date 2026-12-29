# DESH Group, IIT Bombay

[View the website](https://aboutjayesh.github.io/Desh-group-/)

A static redesign for the Devices and System Heterointegration Group. The [group’s IIT Bombay site](https://homepages.iitb.ac.in/~veeresh/) is the official source for membership, research, courses and opportunities.

## Maintaining the site

GitHub Pages serves the root of the main branch. No build step is required. For a local preview, run `python3 -m http.server 8000` from the repository root and open http://localhost:8000/. Use HTTP for previewing so that site search can read the other pages.

- Edit `index.html` to change the four highlights, the three featured stories or the group introduction.
- Keep the shared navigation in sync across the homepage and seven main pages. About us and the DESH logo both link to the homepage. The legacy file `about.html` redirects old bookmarks.
- Update the laboratory and lecture courses in `teaching.html`. The group leader’s profile links to Teaching. Old `#courses` bookmarks on People and Join us also lead there.
- Keep photos, captions and links together in `gallery.html` (Social life). Each photo section has a unique ID for site search and direct links. The slideshow in `join.html` uses the same images with matching IDs on the figures.
- Edit privacy and credit information in `site-info.html`. The footer reads those same paragraphs and links on every page. Keep the section IDs `privacy` and `credits` intact so direct links keep working.
- Search in `script.js` reads the homepage introduction and the sections under `.story` on first use. Each searchable section needs a unique ID and an h2 heading. Search indexes photos on Social life once, including photos also shown on Join us.
- `style.css` controls typography, spacing, colours and responsive layouts. `script.js` also handles the menu, highlight controls, touch gestures and legacy section links.

## Motion and accessibility

[Jayesh’s portfolio](https://aboutjayesh.github.io/) inspired the brief page transitions. The directional slide change draws on [Codrops’ motion reveal slideshow](https://tympanus.net/codrops/2018/07/26/motion-reveal-slideshow/). The animations use native browser features with no animation library.

- Compact Android phones get a swipe-to-close menu, full-screen search and larger tap targets. The EE Department link moves into the menu. On long articles the section links move into “On this page” above the article. Edit the original links in each page to update both layouts.
- To check the phone layout, emulate a touch-enabled Android phone in Chrome DevTools and reload. Both the Android mobile browser signal and a compact viewport are required. Resizing a desktop window alone keeps the standard layout.
- The sky-blue underline follows the active desktop tab. When adding a page, keep the `nav-marker` span next to the link marked `aria-current="page"`. The side menus on Research, Publications, Teaching, News and Social life follow the section in view using the existing fragment links.
- Move the mouse over a figure on the Research page for a 1.8× magnified view. Escape or scrolling dismisses the lens. Touch devices and visitors who prefer reduced motion retain the usual image links and viewer.
- Homepage highlights advance manually. Group photos on Join us advance every 5.5 seconds while visible. Use the arrows, left and right arrow keys, or swipe horizontally. Manual browsing pauses the slideshow until you press play.
- The full-width photo strip fits one to three images. On Join us, the photos slide under the header until the menu and text settle below it. The header then scrolls with the page. Scrolling again interrupts the snap.
- Privacy and Image credits open in the sky-blue footer. Use Close or Escape to bring the contact details back. The links open the same information in `site-info.html` when scripting is unavailable.
- Select a photo on Social life or Join us, or a figure on Research to open the viewer. Use Escape to close it. The original file link remains available.
- The device’s reduced motion preference disables the animated transitions. Browsers without cross-document view transitions use ordinary page navigation.
- When replacing an image, update its HTML width and height in the same proportions to reserve space before loading. Update the stylesheet and script version query in the HTML when releasing changes to those files.

## Design and credits

The layout draws on [MIT Microsystems Technology Laboratories](https://www.mtl.mit.edu/). The DESH wordmark is a design proposal. The stylesheet prefers an installed copy of Brandon Grotesque and includes [Jost](https://github.com/google/fonts/tree/main/ofl/jost) under the [SIL Open Font License](assets/fonts/OFL.txt). A DESH web font licence would be needed to serve Brandon Grotesque to every visitor.

The [faculty profile](https://www.ee.iitb.ac.in/people/faculty/veeresh-deshpande/) provides contact details. Selected papers link directly to their DOI records. Local images include DESH figures, portraits, photographs and the IIT Bombay emblem. See [image credits](site-info.html#credits) for their sources and the CC BY 2.0 credits for the two illustrative wafer photographs. Retain these credits when using the images.
