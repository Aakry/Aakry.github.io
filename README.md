# Aakry.github.io

Personal website of İ. Kayra Orman, served with GitHub Pages at https://aakry.github.io.

The site looks like a small retro desktop: icons open draggable windows (about, pages, links, FAQ and contact). It supports light and dark themes and English and Turkish.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Main desktop page with all windows |
| `technical.html` | Engineering projects and repositories |
| `events.html` | Events and organizations, with posters and further reading links |
| `foodiko.html` | Food collection with filters and a grid/list view |
| `pictures.html` | Photo gallery with filters |
| `404.html` | Page shown for addresses that do not exist |
| `data/pictures.json` | Every photo on the Pictures page |
| `data/foods.json` | Every food on the FOODIKO page |
| `content.js` | Builds the Pictures and FOODIKO cards, windows and filters from the JSON files |
| `style.css` | All styles; theme colors are at the top |
| `script.js` | Theme, language, windows, keyboard support and the contact form, shared by every page |
| `scripts/add-photo.py` | Converts a photo for the site and strips its metadata |
| `images/` | Pictures used by the pages (WebP); `images/og/` holds the link preview images |
| `sitemap.xml`, `robots.txt` | For search engines |

## Editing

- Plain HTML, CSS and JavaScript. There is no build step: push to `main` and GitHub Pages publishes it.
- Every translatable element carries both languages, for example `data-en="Notes" data-tr="Notlar"`.
- A link with `?lang=tr` opens a page in Turkish, for example https://aakry.github.io/pictures.html?lang=tr.
- To preview locally, run `python3 -m http.server` in this folder and open http://localhost:8000. Opening the files directly does not load the JSON data.
- The contact form sends to Formspree in the background and shows a thank-you message on the page.
- Keyboard: Escape closes the front window; on Pictures, the left and right arrow keys move between photos.

## Adding a photo or a food

1. Install the tools once: `pip install pillow pillow-heif`.
2. Run `python3 scripts/add-photo.py IMG_1234.HEIC oberalpsee` (add `--food` for FOODIKO).
   It writes `images/pictures/oberalpsee.webp` and `oberalpsee-thumb.webp` without any location or camera data,
   and prints the date and GPS position so you can name the place, plus a JSON entry to fill in.
3. Paste the entry into `data/pictures.json` (or `data/foods.json`), fill in both languages, and push.
   New countries, cities, places and themes appear in the filters by themselves.
4. If you add a new page, also add it to `sitemap.xml`.
