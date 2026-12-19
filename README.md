# Yuefan Shen’s homepage

Edit the templates and data under `src/`. Do not modify HTML files in the root directory directly.

Run `python src/build.py` with Jinja2 installed, then open `index.html` in a browser. The build generates `index.html`, `projects.html`, `resume.html` and `photography.html`.

## Publications

- Add a paper by copying an entry in `src/pubs/`. Newer filenames appear first.
- Set `selected` to `true` to include a paper in the default view. Every paper appears in All and in each category listed in its `topics` array. The available categories are Hair, Rendering, Geometry and Body.
- Use `image` for a static thumbnail and optionally `animation` for an on-demand animated WebP or MP4. Store both in `img/profile/`.
- Edit `src/autolink.json` for author websites and `src/timeline/` for experience.

## News

Papers with a `comparison` object appear in the homepage viewer in publication order. Use two aligned images of the same size, set the labels and choose the `scene` or `model` layout. The title links to the project, paper or arXiv entry, in that order. The optional `comparison.status` appears next to the venue. While visible, News advances after six seconds of inactivity. Visitors can pause rotation, and reduced-motion preferences start it paused. Behavior and styling live in `js/profile.js` and `css/style_v2.css`.

- [HairFlow, Fig. 2](https://arxiv.org/html/2610.17348v1#S3.F2) pairs the input photograph and the 3D orientation field. The `hairflow` layout aligns the faces in the two original images.
- [Neural Hair G-Buffer AA, Fig. 6](https://arxiv.org/pdf/2605.17557v3#page=9) pairs Input and Ours from the first row, the blonde curls in the [project’s Results figure](https://theo-wu.github.io/NeuralHairGAA/static/images/static.jpg).
- [HairLRM](HairLRM.html) pairs the mesh and strand views from [the project gallery](static/images/HairLRM/Gallery.jpg).
- [Auto Hair Card, Fig. 2](https://kuiwuchn.github.io/diffcard/diffcard.pdf#page=4) pairs the strands and optimized hair cards from panels (a) and (c).

## Photography

Drop one uncropped JPG, PNG, WebP or HEIC (macOS) per city in [photo-inbox/](photo-inbox/) and ask Codex to update Photography. Use the location followed by the year, e.g. `Santa Barbara, California, USA 2022.jpg` or `杭州，中国 2024.jpg`. Git ignores inbox photos. The site build never scans the inbox or publishes originals.

### Importing photos as a maintainer

Check the location and composition of each new file. Use the existing city ID from [src/photos/](src/photos/) for replacements. For a new city, choose a unique ASCII ID, verify the city center and add `--coords LAT LON`. Use `--city` and `--region` for English display names when needed. Resolve ambiguous locations before importing. The helper requires Pillow and runs offline.

```sh
python src/import_photo.py "Santa Barbara, California, USA 2022.jpg" --slug santa-barbara --alt "A boat at sunset beneath a mountain ridge"
python src/build.py
```

- The importer reads a trailing four-digit year. The gallery shows the newest years first, preserves file order within each year and places undated records last. Add an optional `landmark` to the city JSON to include a site name before the city.
- The importer writes two uncropped WebP copies without EXIF or GPS metadata. The long edge is capped at 3200 pixels for the viewer and 960 for previews. The source file stays in the inbox.
- Review the map, gallery and full image. Use `--ratio 16:9` or `--ratio 4:3` to override the map crop and adjust `focus` in the city's JSON for framing. The gallery uses 4:3. The stable city ID keeps links such as `photography.html#santa-barbara` working.
- Rebuild with `python src/build.py`. Pins use city centers from GeoNames.
  - United States — [Santa Barbara](https://www.geonames.org/5392952), [Los Angeles](https://www.geonames.org/5368361), [San Francisco](https://www.geonames.org/5391959), [Palo Alto](https://www.geonames.org/5380748), [Seattle](https://www.geonames.org/5809844), [Denver](https://www.geonames.org/5419384), [Atlanta](https://www.geonames.org/4180439), [Pittsburgh](https://www.geonames.org/5206379), [New York City](https://www.geonames.org/5128581).
  - Australia — [Brisbane](https://www.geonames.org/2174003), [Gold Coast](https://www.geonames.org/2165087).
  - East Asia — [Hangzhou](https://www.geonames.org/1808926/hangzhou.html), [Chongqing](https://www.geonames.org/1814906/chongqing.html), [Hong Kong](https://www.geonames.org/1819729/hong-kong.html), [Lhasa](https://www.geonames.org/1280737/lhasa.html), [Seoul](https://www.geonames.org/1835848/seoul.html), [Busan](https://www.geonames.org/1838524/busan.html).
  - Southeast Asia — [Kota Kinabalu](https://www.geonames.org/1733432/kota-kinabalu.html), [Bangkok](https://www.geonames.org/1609350/bangkok.html), [Pattaya](https://www.geonames.org/1614295/pattaya.html), [Singapore](https://www.geonames.org/1880252/singapore.html).
- The basemap is a local SVG derived from [Natural Earth 1:50m land](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/). To regenerate the map artwork, download [ne_50m_land.geojson](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_land.geojson) and run `python src/world.py /path/to/ne_50m_land.geojson`. This step is optional when adding photographs.

## Credits

The HairLRM publication preview combines the final three cases from the [teaser image](static/images/HairLRM/Teaser.png) and [turntable video](static/images/HairLRM/Teaser.mp4).

The [VFOM-GS preview](https://xieyouchen.github.io/vfom-gs/imgs/p22_img03.webp) shows the blue and purple local lighting examples from the Unreal Engine section of the project page.

The Meta and Zhejiang University marks come from the original site. The [Shandong University seal](https://www.sdu.edu.cn/images/logo.svg) comes from the university website. The LightSpeed icons use the lightning emblem from the supplied blue and gold brand assets. Timeline entries can set `logo_dark` to use a separate image in dark mode.

The original site template and build system were adapted from [Alex Yu’s homepage](https://github.com/sxyu/sxyu.github.io).
