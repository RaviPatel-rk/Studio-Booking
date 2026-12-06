# Placeholder image credits

Every file here is a stand-in for your own photography. Two different licences
are in play and they do **not** carry the same obligations.

## Unsplash (no attribution required)

Free for commercial use, no credit needed. Safe to ship as they are.

| File | Source |
|---|---|
| `hero-studio.jpg` | Unsplash `photo-1471341971476-ae15ff5dd4ea` |
| `shoot-ad-film.jpg` | Unsplash `photo-1612544409025-e1f6a56c1152` |
| `shoot-feature.jpg` | Unsplash `photo-1632187981988-40f3cbaeef5e` |
| `shoot-music-video.jpg` | Unsplash `photo-1514320291840-2e0a9bf2a9ae` |
| `shoot-song.jpg` | Unsplash `photo-1598488035139-bdbb2231ce04` |
| `shoot-podcast.jpg` | Unsplash `photo-1590602847861-f357a9332bbc` |
| `shoot-fashion.jpg` | Unsplash `photo-1536293283170-b4604bbe272f` |
| `shoot-portfolio.jpg` | Unsplash `photo-1758613655976-e8c8f85849a2` |
| `shoot-dance.jpg` | Unsplash `photo-1779617926288-fde3f7fb7b5d` |
| `shoot-event.jpg` | Unsplash `photo-1783990349147-906f62b882c1` |
| `space-studio.jpg` | Unsplash `photo-1786325492063-8967ed6ad88d` |
| `space-live.jpg` | Unsplash `photo-1613977257365-aaae5a9817ff` |

## Wikimedia Commons (ATTRIBUTION REQUIRED)

The location tiles are Creative Commons. **Each one requires visible credit to
the photographer and a link to the licence.** Shipping them without credit is a
licence breach, so either add a credits page before launch or, better, replace
them with your own photographs of these belts.

| File | Commons file | Licence |
|---|---|---|
| `loc-mumbai.jpg` | Mumbai Skyline Marine Drive Night.jpg | CC BY-SA 4.0 |
| `loc-thane.jpg` | Talao Pali, Thane.jpg | CC BY-SA 3.0 |
| `loc-navi-mumbai.jpg` | Palm Beach Road 1.jpg | CC BY-SA 3.0 |
| `loc-panvel.jpg` | Kharghar Hills (4353469810).jpg | CC BY-SA 2.0 |
| `loc-lonavala.jpg` | Lonavala Valley (51430314386).jpg | CC BY-SA 2.0 |
| `loc-karjat.jpg` | Karjat - panoramio.jpg | CC BY 3.0 |
| `loc-alibaug.jpg` | Alibaug beach sun set scene.jpg | CC BY-SA 4.0 |
| `shoot-product.jpg` | Zitronen -- 2025 -- 7284.jpg | CC BY-SA 4.0 |
| `shoot-wedding.jpg` | Wedding Stage.jpg | CC BY-SA 4.0 |

Look each one up at `https://commons.wikimedia.org/wiki/File:<name>` for the
photographer's name and the exact attribution string.

## Missing on purpose

No free photograph of the right subject could be found for these, so the cards
run on the designed fallback panel: a textured gradient with a line icon. That
is a deliberate state, not a broken image.

To add one, drop the file at the path below **and** add `image: '<path>'` to
that entry in `src/shared/constants.js`. The entry is left without an `image`
key on purpose, so the browser never requests a file that is not there.

- `shoot-reels.jpg` — creator filming vertical video
- `shoot-corporate.jpg` — corporate interview or training setup

## A note on photographs of people

`shoot-wedding.jpg` is a decorated mandap rather than a couple, and the search
deliberately avoided images whose subject is an identifiable private person.
A Creative Commons licence covers copyright only; it does not grant the right
to use someone's likeness to promote a commercial service. If you replace any
of these with photographs of people, use your own shoots or licensed stock
with a model release.
