# Local typography sources

Copied unchanged from the user's extracted reference on 2026-10-17. The reference CSS identifies these Google Fonts files as PT Sans regular (400) and bold (700).

| Local file | Original public URL |
| --- | --- |
| pt-sans-regular.ttf | https://fonts.gstatic.com/s/ptsans/v18/jizaRExUiTo99u79D0KEwA.ttf |
| pt-sans-bold.ttf | https://fonts.gstatic.com/s/ptsans/v18/jizfRExUiTo99u79B_mh0O6tKA.ttf |

The app serves these files locally. Chinese characters use system font fallbacks. This replaces the earlier Latin system-font choice following the user's explicit request to match the reference UI more closely.

## Manrope homepage brand title

The user's latest 2026-10-17 direction retains Manrope only for the homepage MutiaLine Hub brand title (650 weight, -0.03em tracking). Navigation, expanded-menu and footer wordmarks are now outlined Barlow Condensed SVG assets. Body copy and functional interface text retain PT Sans. These are subsequent visual requirements, not provisions of the original PRD.

| Local file | Source / licence |
| --- | --- |
| manrope-variable.ttf | [Google Fonts repository: Manrope[wght].ttf](https://raw.githubusercontent.com/google/fonts/main/ofl/manrope/Manrope%5Bwght%5D.ttf); local variable TTF with a `wght` axis from 200 to 800 |
| OFL-Manrope.txt | [Original licence file](https://raw.githubusercontent.com/google/fonts/main/ofl/manrope/OFL.txt), bundled SIL Open Font License 1.1; copyright 2018 The Manrope Project Authors ([project repository](https://github.com/googlefonts/manrope)) |

Manrope is served locally with no runtime font request. Its licence applies to the font; it does not license unrelated reference-site photographs or imply an institutional endorsement. The original bridge-line wordmark's design reference and non-official status are documented in [DESIGN.md](../../DESIGN.md).

## Barlow Condensed wordmark export

Barlow Condensed ExtraBold Italic (800) supplies the uppercase MUTIALINE and smaller HUB lettering in the final SVG wordmark. The lettering is converted to paths during asset export. The website displays those SVG images directly; it does not load Barlow through a CSS font-face or request it at runtime. The simplified ML mark and favicon also use outlined lettering.

| Local file | Source / licence |
| --- | --- |
| barlow-condensed-extrabold-italic.ttf | [Google Fonts: ofl/barlowcondensed](https://github.com/google/fonts/tree/main/ofl/barlowcondensed), BarlowCondensed-ExtraBoldItalic.ttf |
| OFL-BarlowCondensed.txt | SIL Open Font License 1.1 from the same Google Fonts directory; copyright 2017 The Barlow Project Authors ([project repository](https://github.com/jpt/barlow)) |

The SVG wordmark and flowing bridge lines are project assets, not an official MRT CORP or PLUS logo. Cultural inspiration comes from the [Penang Bridge section of PLUS's Our Expressways page](https://www.plus.com.my/our-expressways/); it is not a precise engineering illustration.
