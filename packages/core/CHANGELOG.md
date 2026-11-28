# @elementalfx/core

## 0.1.1

### Patch Changes

- 8487db7: Built and published from GitHub Actions with npm provenance, so you can check that each package came from this repository.
- f800e47: Type declarations now resolve under `moduleResolution: "node16"` and `"nodenext"`. Relative imports in `dist/*.d.ts` were missing their `.js` extensions, so those settings saw every export as `any`.
