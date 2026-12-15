# Wine to Three

Wine to Three is an English-language, static Astro site for a family-owned modern Chinese bistro in Brooklyn.

## Development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Build and verify the deployable site:

```sh
npm run build
npm test
npm run test:browser
```

Browser tests use installed Google Chrome. Run `npm run preview` to open the built site over HTTP.

## Editing

| What to edit | Where |
| --- | --- |
| Bistro copy, current menu highlights, family story, address, and media metadata | `src/data/site.json` |
| Homepage and individual routes | `src/pages/` |
| Section markup, shared navigation, and footer | `src/components/` and `src/layouts/` |
| Responsive layout, palette, and transitions | `src/styles/global.css` |
| Photo galleries, day/evening selection, cursor, and scroll reveals | `src/scripts/` |
| Reviewed photos and film | `public/assets/` |

The kitchen carousel lists `menu.featured` followed by `menu.additional` from `src/data/site.json`. Add food entries with a `name` and, when available, a `photo` containing `src`, `alt`, `width`, and `height`. Place the photo file in `public/assets/`. Entries without a photo render as text cards. The dishes scroll continuously in a loop while in view. Hover and keyboard focus hold the current position, and reduced motion leaves manual navigation available. Use the restaurant's approved dine-in menu when adding sections, prices, sizes, or availability.

Edit category photographs and dishes in `src/data/printed-menu.json`. Visit gallery thumbnails use the same filenames as their full-size images with a `thumb-` prefix (256 × 164 WebP).

The homepage opens in Evening on the first visit and remembers the visitor's Daylight or Evening selection on that browser. Edit the scene text and photos in `hero` in `src/data/site.json`.

The shared navigation links directly to `/menu/`, `/our-family/`, `/events/`, and `/visit/`. The menu page opens the supplied artwork in a zoomable reader with pinch, drag, double-tap, and keyboard (+, −, 0, Escape) controls. The original PDF remains available through links and as the fallback without JavaScript. Replace the PDF and the rendered preview together in `public/assets/` and update `menu.document` in `src/data/site.json` if the image dimensions or filenames change.

## Deployment

The checked-in Vercel configuration installs with `npm ci`, builds with `npm run build`, and serves `dist/`. For a deployment that accepts an already-built site, upload the contents of `dist/`. The HTML and Vercel config mark this review site `noindex, nofollow`.

### First-round preview, December 2026

The first Daylight room photo, table detail and Events poster are configured in `src/data/site.json` under `hero.daylight[0]`, `hero.daylight[1]` and `family.film.poster`. Daylight assets load when the visitor chooses or approaches Daylight. The first Daylight scene pairs the room with the table detail. Evening remains the default. The headline and pen strokes appear on arrival without an intermediate dialog.

For a replacement menu with a different layout, check `readColumn` in `src/scripts/reader.js`. The 325% zoom, margins and top offset correspond to the approved two-column artwork. Check the left and right buttons, the tap position on the image, full width, pinch zoom and the PDF fallback. Browser checks cover both menu entry points at 390px.

### Second-round preview, December 2026

- Our Family uses the original table photo in `family.table` and the handoff still from the film in `family.handoff`. The film shares the Events player. Its smaller inline player stays in place.
- Visit reads the visible and copied address and the map destination from `src/data/directions.js`. The first photo is the front entrance. The second photo loads on approach or activation. The decorative SVG in `Facade.astro` is based on the restaurant frontage.
- The Menu footer leads to Visit. Other footers offer the menu. The large restaurant name links home and Back to top stays on the current page.
- To recreate share images after a photo, name or address change, run `node scripts/share-cards.mjs` using the installed Chrome before building. The 1200 × 630 JPEGs live in `public/assets/`. Canonical URLs and social previews use the existing Vercel domain unless `SITE_URL` specifies a different public origin at build time.
- Review builds retain both robots directives. Confirm publication, public address, indexing and analytics separately before release. No analytics provider is bundled.

### Long-form typography

Use the shared `.prose` class for paragraph copy. Newsreader regular and italic are self-hosted Latin WOFF2 files from `@fontsource/newsreader` 5.3.1, with the SIL Open Font License in `public/fonts/newsreader/LICENSE`. Keep short captions, navigation and buttons in their existing styles.

### Release review · December 14, 2026

- Keep the approved PDF, its WebP preview and the English transcription in `src/data/printed-menu.json` in sync. Review dish variants and prices with the restaurant at every menu change. The category list in `MenuList.astro` works without JavaScript.
- Pending owner review, the digital menu groups tofu and vegetables together. The original artwork lists Mapo Tofu with ground beef in the vegetarian section. Reconcile the two original assets, the transcription and the ingredient detail before public launch. Do not infer dietary suitability from this grouping.
- Check the photo captions against the owner's preferred wording, particularly the lamb burger, dumplings, scallion pancake and beef noodles. Use the confirmed hours and phone in the December 15 update. Do not add unconfirmed booking or bar service.
- This is a review candidate for the existing `easy-j-o-y/wine-to-three-website` project. Check the source archive against this build before promoting anything. Do not promote a previously uploaded source bundle. Keep both noindex directives during review. If indexing is authorized, update the meta tag and the Vercel header together, revise the matching tests, and check HTTP headers after deployment.


### Site update · December 15, 2026

- The home page now leads directly from the kitchen to the footer. Events and the contact form live at `/events/` and `/events/#contact`. Older homepage fragments for Events and Find us redirect to Events and Visit respectively.
- The new film in `public/assets/bistro-tour.mp4` plays inline, muted, on Events and Our Family. The shared player honors reduced motion and manual pauses. The room photos are frames at 11, 15, 17 and 19 seconds. The poster comes from 33 seconds.
- Update the hours, phone, email, Maps listing and interior photos in `visit` in `src/data/site.json`. Hours were provided from Google Maps by the owner. The contact number and listing match Google Maps CID 938392708371706156. The ordering destination in `orderUrl` comes from the business profile at https://linktr.ee/elle.li182025. Recheck the provider in a regular browser before launch.
- The contact form prepares a local mailto draft. The visitor sends the message from their email app. No data is submitted to a server by the form.
- Use the existing Vercel project `easy-j-o-y/wine-to-three-website` and verify https://wine-to-three-website.vercel.app/ after release.
