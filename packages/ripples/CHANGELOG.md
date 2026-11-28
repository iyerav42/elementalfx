# @elementalfx/ripples

## 0.1.1

### Patch Changes

- 8487db7: Built and published from GitHub Actions with npm provenance, so you can check that each package came from this repository.
- 8487db7: The package description now says "no third-party dependencies" instead of "zero dependencies", since every effect uses the shared elementalfx runtime.
- f800e47: Type declarations now resolve under `moduleResolution: "node16"` and `"nodenext"`. Relative imports in `dist/*.d.ts` were missing their `.js` extensions, so those settings saw every export as `any`.
- Updated dependencies [8487db7]
- Updated dependencies [f800e47]
  - @elementalfx/core@0.1.1
  - @elementalfx/gl@0.1.1
