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
| `style.css` | All styles; theme colors are at the top |
| `script.js` | Theme, language and window logic shared by every page |
| `images/` | Pictures used by the pages |

## Editing

- Plain HTML, CSS and JavaScript. There is no build step: push to `main` and GitHub Pages publishes it.
- Every translatable element carries both languages, for example `data-en="Notes" data-tr="Notlar"`.
- To preview locally, run `python3 -m http.server` in this folder and open http://localhost:8000.
- The contact form posts to Formspree.
