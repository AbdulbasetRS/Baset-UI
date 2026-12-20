# Third-party material

## Phosphor Icons

- Used for: the icon artwork in `assets/icons/` and, through the generator, in `assets/css/extensions/baset-ui-icons.css`.
- Source: https://github.com/phosphor-icons/core (npm package `@phosphor-icons/core`, version 2.1.1), https://phosphoricons.com
- Subset: 67 icons in six weights (Phosphor "fill" is named `solid` here). The SVG files keep the original artwork; they were copied and renamed to `assets/icons/{weight}/{name}.svg`. The names, categories and tags in `assets/icons/icons.json` come from the Phosphor catalog metadata.
- The Rich Text Editor toolbar embeds 18 regular-weight paths as CSS masks in `assets/css/extensions/baset-ui-richtext.css`.
- The Video Player controls embed 10 paths (play and pause in the fill weight; speaker-high, speaker-slash, closed-captioning, picture-in-picture, corners-out, corners-in, repeat and dots-three-vertical in the regular weight) as CSS masks in `assets/css/extensions/baset-ui-video.css`.
- Phosphor is only the source of the files. It is not a dependency of Baset-UI and nothing is loaded from it at run time.
- License: MIT. The notice and the permission text below must be kept with any copy of these files.

```text
MIT License

Copyright (c) 2023 Phosphor Icons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Leaflet

- Used for: drawing the map of the Maps Extension (`assets/js/extensions/baset-ui-maps.js`).
- Version: 1.9.4, taken from the npm package `leaflet@1.9.4` (https://leafletjs.com, https://github.com/Leaflet/Leaflet).
- Files in this repository: `assets/js/extensions/vendor/leaflet.js` (the minified build `dist/leaflet.js`), `assets/css/extensions/vendor/leaflet.css` (`dist/leaflet.css`, unmodified) and `assets/css/extensions/vendor/images/*.png` (`dist/images/*`, unmodified: the style sheet refers to them). The license is kept in `assets/js/extensions/vendor/LEAFLET-LICENSE.txt`.
- The only change to the upstream files: the last line of `leaflet.js`, the comment `//# sourceMappingURL=leaflet.js.map`, was removed, because the map file is not shipped and a browser with its developer tools open would request it and get a 404. The code is otherwise unchanged (SHA-256 of the shipped `leaflet.js`: `c973489bbc5ac530af0ffd1016a88122d3fa02b7b0c8de375ed906e04a46d10f`).
- Leaflet is a dependency of the Maps Extension only, and it is a local copy: nothing is loaded from a CDN. The Extension keeps it private (it takes `window.L` once and releases the globals `L` and `leaflet`).
- License: BSD 2-Clause. The notice and the text below must be kept with any copy of these files.

```text
BSD 2-Clause License

Copyright (c) 2010-2023, Volodymyr Agafonkin
Copyright (c) 2010-2011, CloudMade
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## OpenStreetMap tiles (a service, not a file)

- The Maps Extension uses, **by default**, the public OpenStreetMap tile server `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. No tile and no map data is stored in this repository.
- Map data: (c) OpenStreetMap contributors, available under the Open Database License (ODbL): https://www.openstreetmap.org/copyright. The attribution is shown on every map that uses these tiles and cannot be removed by a setting.
- The tile server is run by the OpenStreetMap Foundation and its use is governed by the Tile Usage Policy: https://operations.osmfoundation.org/policies/tiles/ . The policy requires visible attribution, a valid Referer, normal browser caching, and no bulk download or offline use, and it says that heavy use may be blocked and that there is no guarantee of service. The Extension does not prefetch, does not add parameters to tile URLs, and does not store tiles.
- **It is not a production service for your product.** For a real product use your own tile server or a tile provider you chose and comply with its terms: the provider is a setting (`tiles` option or `BUI.map.config({ tiles })`). This library has no account, no API key and no paid service with any provider.

## QR & Barcode (no third-party material)

- The QR and barcode encoders (`assets/js/extensions/baset-ui-codes.js`) are written for Baset-UI from the public specifications: ISO/IEC 18004 (QR), ISO/IEC 15417 (Code 128), ISO/IEC 16388 (Code 39), ISO/IEC 15420 (EAN and UPC) and ISO/IEC 16390 (ITF). The tables in the file (error correction blocks, symbol patterns) are the data of those standards.
- No library or file of another project is shipped or loaded at run time.
- During development the output was compared with, and decoded by, other open-source tools (the Python packages `qrcode`, `segno` and `python-barcode`, and the readers `zxing-cpp`, OpenCV and `zbar`). They were used only on a test machine outside this repository and none of their code is in it.
