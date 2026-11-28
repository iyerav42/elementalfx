---
'@elementalfx/core': patch
'@elementalfx/gl': patch
'@elementalfx/ripples': patch
'@elementalfx/weather': patch
'@elementalfx/fluid': patch
'@elementalfx/gravity': patch
'@elementalfx/dissolve': patch
'@elementalfx/react': patch
---

Type declarations now resolve under `moduleResolution: "node16"` and `"nodenext"`. Relative imports in `dist/*.d.ts` were missing their `.js` extensions, so those settings saw every export as `any`.
