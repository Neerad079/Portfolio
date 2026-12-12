# Resume (LaTeX)

`resume.tex` is the source of the one-page resume the site links to.

## Requirements

- [MiKTeX](https://miktex.org/download) with **automatic package installs** turned on
  (MiKTeX Console → Settings → "Always install missing packages"). The first build downloads
  `inter` and friends; later builds are offline.
- Engine: **XeLaTeX** (needed for the Inter font through `fontspec`).

## Build

```sh
npm run resume            # → resume/build/resume.pdf, fails if it is not exactly 1 page
npm run resume:publish    # build, then copy to public/Neerad_Resume_Full_Stack.pdf for the site
```

Without npm: `powershell -File resume/build.ps1 [-Publish]`.

In VS Code, the LaTeX Workshop extension can preview it live. Set its recipe to `xelatex`.

## Editing rules

- Keep it to one page; the build fails otherwise. Cut words rather than shrinking the type.
- No icons: some PDF parsers read icon glyphs as stray letters. Write links out as text (`neerad.tech`).
- Every number should be traceable to a repo (README, code, or a count you can reproduce).
