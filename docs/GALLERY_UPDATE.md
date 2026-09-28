# Gallery update — v0.8.0

Release verification completed on 2026-09-28 before merging to `main`.

Implemented: image grid (default card width target 320px, adjustable minimum 180–620px with compact spacing at 260px and below), saved size/layout
preferences, detailed list, visible channel names, always-visible Note and Wavenumber (cm⁻¹), collapsible other metadata and groups,
in-place preview with channel and previous/next controls, Escape and focus return,
Multi actions, direct Spectra/Overview shortcuts, measurement counts, measurement-time
sorting, and viewport-based preview loading (three cards at once).
Canvas display preserves the complete image and its aspect ratio.

Validation: JavaScript syntax and git diff whitespace checks passed. Local Python
server on port 8124 and browser UI exercised with 12 synthetic runs, each containing
three 96×96 int32 channels. Checked grid/detail switching, size preference persistence,
Multi selection, preview next/channel switch/Escape/focus restoration, and absence
of horizontal page overflow at wide/narrow viewports. No browser warnings/errors in
final checked session. Actual research datasets and Windows execution remain untested.
Existing macOS/Windows package frontend copies synchronized for the v0.8.0 release.

Preview: `python3 viewer_server.py --port 8124`, then open http://localhost:8124.
The current demo folder `/tmp/AFM-Synthetic-Demo` is synthetic test data, not a measurement.
Use Browse Folder to inspect real data.

Limitations: thumbnail values use the existing backend downsampling. The dialog is
an enlarged preview, not full-resolution zoom/pan. Auto Contrast can still scan all
selected runs before display when no processed previews are cached. DOM cards are
not virtualized; only preview work is deferred. Larger dataset benchmarks are pending.
