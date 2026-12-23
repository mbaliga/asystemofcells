# The engine's build

`public/print/orca-2.4.2/slicer.{mjs,wasm,data}` is OrcaSlicer 2.4.2's slicing library compiled to WebAssembly, for one
thread, with nothing of OrcaSlicer's changed beyond the patch in orcaslicer-wasm.

- OrcaSlicer: tag `v2.4.2`, commit `8500fcdccaa10b5099ac20d252af3a7c560046f1`
- orcaslicer-wasm: commit `873ad293b5efbedd78de7ae6cda8d40c76d958e6` (its `patches/orca-wasm.patch` and `bridge/`)
- Emscripten 6.0.10

Steps, in a checkout of orcaslicer-wasm at that commit, with its `orca` submodule:

    git apply build-deps.patch            # MPFR 4.2.1 instead of 4.2.2, see below
    bash toolchain/bootstrap.sh
    bash toolchain/build-deps.sh all
    bash scripts/build-wasm.sh
    node tests/cs-slice-test.mjs build-wasm

Two libraries came from a mirror because the usual hosts were out of reach: GMP 6.3.0 and MPFR 4.2.1 from Ubuntu's source
archive. Ubuntu leaves out GMP's manual, so a one-line `doc/Makefile.in` stands in for it. Boost 1.84.0 came from its
GitHub release (sha256 4d27e9efed0f6f152dc28db6430b9d3dfb40c0345da7342eaa5a987dde57bd95).
