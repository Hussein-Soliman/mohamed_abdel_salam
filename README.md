# Mohamed Abdel Salam Jewellery — website

Static website built from the Stitch design. Four pages, plain HTML, CSS and
JavaScript: no build step, no framework, no external services. Every image and
font is inside this folder and every path is relative, so the site runs from
any folder, any static host.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home: hero, gold collections, jewelry types, about, showroom contact |
| `collections.html` | Full catalog with the collection and jewelry-type filters |
| `product.html` | One piece. Addressed as `product.html?product=<slug>` |
| `bag.html` | Reservation bag, name and phone form, continue to WhatsApp |

Supporting files:

- `css/site.css` — all styling, including the fonts, in one file
- `js/catalog.js` — the 14 pieces (name, code, collection, purity, weight, description, photo)
- `js/glue.js` — reservation bag, side panel, header count, WhatsApp message
- `js/app.js` — whole-card click areas, the BOOKING buttons, filters applied on arrival
- `js/config.js` — the WhatsApp number and the site address (see below)
- `assets/` — the photographs

## Run it locally

```bash
cd mas-jewellery-site
python3 -m http.server 8000
```

Then open http://localhost:8000/

Any static server works (`npx serve`, VS Code Live Server, MAMP). Use a server
rather than double-clicking the HTML files: relative links and the reservation
bag behave properly over http.

## Put it online

**GitHub Pages**

1. Create a repository and upload the whole folder, keeping the `css`, `js` and
   `assets` folders as they are.
2. Repository Settings → Pages → Source: *Deploy from a branch*, branch `main`,
   folder `/ (root)`, Save.
3. The site appears at `https://<username>.github.io/<repository>/` in a minute
   or two.

**Netlify**

1. Go to https://app.netlify.com/drop
2. Drag this folder onto the page. You get a live address immediately, and you
   can attach a custom domain later in Site settings.

## Where the settings live

**WhatsApp number** — `js/config.js`:

```js
whatsapp: '201280234198'
```

Digits only: country code first, no plus sign, no spaces. This is the number
that receives every reservation message.

**Piece links inside the WhatsApp message** — same file:

```js
siteUrl: ''
```

Left empty, the site uses the address it is being served from, which is correct
on GitHub Pages and Netlify. Fill it in (for example
`'https://username.github.io/mas-jewellery'`) if the site will live at a
subpath or on a custom domain and you want the links written out explicitly.

**Pieces** — `js/catalog.js`. Each entry has the slug used in the page address,
the name, collection, purity, type, weight, product code, description and photo
file. Add a piece by copying an entry; the grids, filters and piece pages pick
it up automatically.

**The "Sample build for review" strip** — the `<div class="mas-sample">` line at
the top of each of the four HTML files. Delete those four lines when the weights,
descriptions and photos are real.

**Colours, type and spacing** — `css/site.css`, at the top in the design tokens.

## How the reservation works

There is no checkout and no price anywhere on the site. A visitor adds pieces to
the bag, fills in name and phone, and the Continue to Reservation button opens
WhatsApp with a message listing the pieces (name, code, collection, weight and a
link to each piece page) plus their name and phone. Nothing is sent by the site
itself, and no data leaves the browser: the bag is stored in the visitor's own
browser under `mas_reservation_bag`.
