# Extensions

One folder per app: `extensions/<app>/` holds that app's extension sources, built `.cpx` packages (`dist/`), `catalog.json` (status and category per extension) and the generated `index.json` (the app's own catalog, schema `clackpad-catalog/1` for Clackpad) and `store.json` (the web store's data, schema `asoc-extension-store/1`).

- Store page: `/extensions` on asystemofcells.com, filtered by app.
- Clackpad's in-app Browse tab reads `extensions/clackpad/index.json` from `main` via raw.githubusercontent.com.
- Rebuild after any change: `node extensions/tools/build.mjs clackpad` (CI runs it with `--check`).
- `tools/` and `sdk/` are shared by every app; `sdk/` is vendored from the Clackpad repository (`clackpad/extensions-sdk`).

Publishing is a pull request. Reviewers use the checklist in the Clackpad repository (`docs/EXTENSIONS_REVIEW.md`).
