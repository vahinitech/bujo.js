# Prints and typefaces in ink/

Used by the dated bullet journal and its single pages (`src/pages/ink.js`).
Not published to npm: `package.json` lists only `src` in `files`.

## The prints

Katsushika Hokusai, *One Hundred Views of Mount Fuji* (Fugaku hyakkei), from
[The Metropolitan Museum of Art](https://www.metmuseum.org/art/collection/search/78803),
Purchase, Mary and James G. Wallach Foundation Gift, 2013. The museum marks
the work as public domain and allows any use of these photographs, business
use included, under its
[open access policy](https://www.metmuseum.org/policies/image-resources).

`sources.json` records each photograph, its digest and the crop.
`scripts/export_ink.py` makes the files from them: it crops inside the
printed border, takes out the paper colour, and prints the ink in the
journal's black. Two things are added and are not Hokusai's: the red sun on
the cover, and the red of the moon in September.

These are not Vahini characters, so the rules of `art/` do not apply here.
Add a print only if its museum marks it as public domain, and record it in
`sources.json` the same way.

## The typefaces

`serif.ttf` and `medium.ttf` are Spectral, `sans.ttf` is Hanken Grotesk, cut
down to the characters the pages can print. Both are under the SIL Open Font
License 1.1: `Spectral-OFL.txt` and `HankenGrotesk-OFL.txt`.
