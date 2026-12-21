# Project introduction: reference and image evidence

Checked on 18 October 2026. This record covers asset selection and reference inspection only; it is not a browser acceptance or deployment record.

## Selected images

All five selected images were opened and visually inspected. Files are unmodified copies of the downloaded or mirrored originals. No generated landmark image, compositing, cropping or invented location is used. Website CSS may frame the image without changing its contents. The photographs illustrate places along the planned corridor; they do not establish a station entrance, surveyed station coordinate, current works status or safe walking route.

| Station association | Local image | Size and bytes | Visible subject and recommended caption |
| --- | --- | --- | --- |
| S03 Penang International Airport | `assets/images/project-airport.jpg` | 1024 × 767; 210,060 bytes | Airport terminal, runway, surrounding access roads and construction area. Caption: **Penang International Airport and its surroundings**. |
| S05 FIZ South | `assets/images/project-fiz.jpg` | 1024 × 767; 206,525 bytes | Factory buildings, an identifiable OSRAM sign, industrial roads and airport runway in the background. Caption: **Bayan Lepas industrial area near FIZ South**. This is not a photograph of a fictitious directory business. |
| S13 Jalan Universiti / USM | `assets/images/project-usm-campus.png` | 1920 × 900; 3,358,216 bytes | Night view of the signed Dewan Tuanku Syed Putra hall and neighbouring USM campus buildings. Caption: **Dewan Tuanku Syed Putra at USM's main campus**. The hall illustrates the campus, not the proposed station entrance. |
| S20 KOMTAR / George Town | `assets/images/project-george-town.jpg` | 1024 × 767; 224,505 bytes | City streets, 1st Avenue retail complex, Capri building, older roofs and a construction plot. Caption: **George Town streets around the KOMTAR area**. Do not call this a photograph of KOMTAR Tower; the tower is not clearly visible. |
| S31 Penang Sentral | `assets/images/project-penang-sentral.jpg` | 1920 × 850; 1,313,512 bytes | Signed Penang Sentral terminal building, neighbouring ferry facilities, waterfront and access roads. Caption: **Penang Sentral and the Butterworth waterfront**. This is the existing transport hub, not a completed Mutiara Line station. |

The downloaded USM PNG is larger than the JPEG assets. Lazy-load it in the place selector and do not preload all five full images. A smaller production derivative can be created separately if required; the above source file remains unchanged.

## Exact provenance and dates

### S03, S05 and S20 — MRT Corp / Mutiara Line

- Publisher page: [Segment 1: CMC1 Package Aerial Photos and Project Progress Update As Of 21 September 2026](https://laluanmutiara.mymrt.com.my/segment-1-cmc1-package-aerial-photos-and-project-progress-update-as-of-21-september-2026/).
- The [Progress in Motion index](https://laluanmutiara.mymrt.com.my/progress-in-motion/) was checked live and lists this update on 21 September 2026. The local mirrored HTML includes the corresponding photographs and exact 1024-pixel srcset URLs.
- Each selected photograph visibly bears a **2026-09-18** capture date. This differs from the publication date. The photographs must not be presented as a live construction feed.
- S03 image URL: <https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/09/S03-DJI_20260918141217_0004_V_S03-1024x767.jpg>.
- S05 image URL: <https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/09/S05-DJI_20260918115305_0001_V_S05-1024x767.jpg>.
- S20 image URL: <https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/09/S20-DJI_20260918145835_0001_V_S20-1024x767.jpg>.
- Copied from `E:/web/laluan-mutiara/public/wp-content/uploads/2026/09/` on 18 October 2026. Original source filenames are unchanged in the mirror.

### S13 — Universiti Sains Malaysia

- Publisher page: [USM official homepage](https://www.usm.my/en/), checked live on 18 October 2026.
- Exact image URL: <https://www.usm.my/images/hero/s1.png>. Homepage image alt text is “Universiti Sains Malaysia campus”; the hall's name is also readable on the image.
- Main-campus identification is corroborated by the [USM 63rd convocation guidelines](https://convo.usm.my/images/convo63/GARIS_PANDUAN_GRADUAN_KONVO63_BI_v1.pdf), whose venue table names “Dewan Tuanku Syed Putra (DTSP), Main Campus”. This source is used to identify the place, not to claim a current event.
- The photograph's capture date is **not supplied**. Do not apply the MRT aerial photographs' September 2026 date to it.
- Downloaded unmodified on 18 October 2026. The initially copied S13 aerial backup `project-usm.jpg` was removed because this campus image was selected instead.

### S31 — Penang Sentral

- Publisher page: [Penang Sentral official homepage](https://penangsentral.com.my/), checked live on 18 October 2026. The footer identifies Penang Sentral as a subsidiary of MRCB; the page presents its own address, facilities and transport connections.
- Exact image URL: <https://penangsentral.com.my/media/1251/penang-website-banner.jpg>, taken from the homepage hero background.
- The building's “PENANG SENTRAL” sign is clearly legible. The photo shows the terminal next to the waterfront and ferry facilities.
- The photograph's capture date is **not supplied**. Downloaded unmodified on 18 October 2026.
- Do not confuse the operator's `penangsentral.com.my` domain with `penangsentral.com`, which was not used for the selected asset or factual evidence.

The source pages identify their respective publishers. No open image licence was supplied in these pages or the mirror; this inventory records provenance and does not assert an open licence or institutional endorsement.

## Source-file integrity

SHA-256 values for the selected copies:

| File | SHA-256 |
| --- | --- |
| `project-airport.jpg` | `A13C45C2F69A07328A7A726B363D54BAAD01B8F987AD55FBDDA2D76A5124D716` |
| `project-fiz.jpg` | `3F76D5F9889FC7392867A2E9E25B0D12232D8EA5D23C0EF7BD86237371D8841F` |
| `project-usm-campus.png` | `E1C525CF352A97C985CC1DF4BB139CEBA1E31E5454BC4935B2A8055A161C28E4` |
| `project-george-town.jpg` | `D21EA599C3269B9172520BB8298241605171CD2561CCC7FB7C099ABD62ABB9A4` |
| `project-penang-sentral.jpg` | `BB296F6571E50F7DDA1C96703BC819CA3C393233E9C8D630B68D65CFA26B4D75` |

## Reference layout and motion: evidence versus adaptation

Inspected [Mutiara Line's official route page](https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/) and its extracted DOM at `E:/web/laluan-mutiara/source/pages/lrt-mutiara-line/index.dom.html`.

1. **Introductory image and text composition:** the route page uses `page-intro-mutiara-lie.png` beside the route introduction, followed by a large route visual and station descriptions. Its banner also uses separate desktop/mobile image assets. This supports a large image-led introduction and a dedicated route overview, rather than repeated small generic cards.
2. **Heading entrances:** the extracted route page's section headings carry Elementor `_animation: fadeInUp`; the route Lottie widget carries `_animation: fadeIn`. These are actual source settings. A restrained fade/translate reveal is an appropriate adaptation, with reduced-motion support added by this project.
3. **Animated route drawing:** the page loads `https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/horizontal-segment-map-EN-v1.json` for desktop and `vertical-segment-map-EN-v1.json` for mobile, with looping enabled. The desktop source is 1283 × 703, 24 fps, 288 frames. The JSON has separate KOMTAR and Penang Sentral route shape layers, with animated trim-path end values. Thus the verified effect is a route line progressively drawing along the branches. Do not claim that every station is individually animated by this JSON: no separate animated station properties were found in the inspected file.
4. **Responsive route compositions:** the extracted page hides the horizontal Lottie on mobile and uses the vertical version instead. This supports a differently arranged narrow-screen route overview, rather than shrinking all desktop labels until unreadable.
5. **Station descriptions:** the official page gives individual station headings and nearby-place text, including airport, FIZ South, SPICE and USM. Those station entries use repeated circular SVG icons; no unique landmark photograph accompanies every entry. The selected official campus/terminal photographs supplement this pattern with accurately identified place imagery.
6. **Accordion is a project adaptation:** no station accordion was verified in the extracted official route page. The inspected FAQ mirror also did not provide evidence for an accordion component. The proposed single-open place selector with a large image, and its link to route selection, should be described as a compact adaptation for this project's content, not an exact copied official interaction.

Archived `E:/web/laluan-mutiara/verification/station-animation/checks.json` records historical changing path geometry in desktop and mobile captures. That archive corroborates the moving-line interpretation but is not a test run performed during this asset-selection task.

## Exclusions and precision

- The mirrored S08 September aerial photograph shows housing, roads and a playing field; SPICE Arena is not clearly identifiable in that frame, so it was not used as an arena photograph.
- No photo is used to infer or change map coordinates. S17's unresolved coordinate status is unaffected.
- The images do not establish final engineering alignments, opening dates, fares, journey times, current road closures, available entrances or accessibility conditions.
- Image metadata/source notes belong in the project's consolidated source disclosure; repeated demo or coursework warnings are not needed inside each place panel.
