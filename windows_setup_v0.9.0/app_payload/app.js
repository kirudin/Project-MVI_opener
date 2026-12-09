const state = {
  summary: null,
  selectedRunId: null,
  selectedTab: "overview",
  multiRunEntries: [],
  multiSummaries: {},
  selectedMultiRepresentativeChannel: "",
  multiAutoContrastEnabled: false,
  galleryAutoContrastEnabled: false,
  multiPanelRequestToken: 0,
  galleryPanelRequestToken: 0,
  gallerySelectedChannels: ["Topography", "PiFM", "Phase"],
  galleryContrastRange: { low: 0, high: 100 },
  galleryPreviewCache: new Map(),
  viewRenderToken: 0,
  selectedSpectra: new Set(),
  selectedSpectraOrder: [],
  selectedSeriesName: "",
  selectedHyperPath: null,
  hyperSlice: 0,
  hyperImageSelection: { type: "point", targetIndex: 0, startIndex: 0, endIndex: 0 },
  textCache: new Map(),
  intCache: new Map(),
  hyperTraceCache: new Map(),
  hyperPreviewCache: new Map(),
  overviewAutoContrastEnabled: false,
  markerAutoContrastEnabled: false,
  hyperAutoContrastEnabled: false,
  sidebarCollapsed: false,
  visibleDirections: new Set(["Fwd"]),
  berlinPalette: null,
  selectedImageColormap: "sky",
  selectedSpectrumColormap: "sky",
  invertImageColormap: false,
  invertSpectrumColormap: false,
  selectedTheme: "deepblue",
  selectedPlotBg: "deep",
  promotedChannels: new Set(),
  favoriteRuns: new Set(),
  lastPlotBundles: [],
  lastPlotBaseBundles: [],
  lastPlotExportBundles: [],
  lastPlotSeriesName: "",
  lastPlotBaseSubtitle: "",
  currentSpectraPayloadRunKey: "",
  currentSpectraPayloadSelectionKey: "",
  currentSpectraPayloads: new Map(),
  spectraViewMode: "spectra",
  spectraHeatmapNormalizeAxis: "none",
  spectraHeatmapRenderMode: "pcolormesh",
  spectraHeatmapTranspose: false,
  spectraPlotView: null,
  spectraPlotGeometry: null,
  spectraAxisZoomDrag: null,
  spectraPlotRenderQueued: false,
  spectraPlotRenderGeneration: 0,
  spectraRangeSelection: null,
  spectraRangeDrag: null,
  selectedMarkerImagePath: "",
  preferredMarkerChannel: "",
  currentMarkerPreview: null,
  currentMarkerImageRecord: null,
  hoverGuide: null,
  hoverPinnedGuides: [],
  hyperPlotView: null,
  hyperMeanPlotGeometry: null,
  hyperClickPlotGeometry: null,
  hyperAxisZoomDrag: null,
  hyperPlotRenderQueued: false,
  hyperPlotRenderGeneration: 0,
  hyperPanelRequestToken: 0,
  hyperRequestedSliceIndex: null,
  hyperSliceNavigationPending: false,
  hyperRangeSelection: null,
  hyperRangeDrag: null,
  hyperMeanHoverGuide: null,
  hyperSuppressNextMeanCanvasClick: false,
  hyperSuppressNextClickCanvasClick: false,
  hyperClickHoverGuide: null,
  hyperClickPinnedGuides: [],
  hyperMode: "point",
  hyperLine: null,
  hyperLineDrag: null,
  hyperSuppressNextCanvasClick: false,
  hyperAutoSelectPeakSlice: true,
  hyperPendingMarkers: [],
  hyperPendingMarkerSeq: 0,
  hyperClickViewMode: "spectra",
  hyperLineHeatmapSource: "",
  hyperLineHeatmapNormalizeAxis: "none",
  hyperLineHeatmapRenderMode: "pcolormesh",
  hyperLineHeatmapTranspose: false,
  saveDirectory: "",
  cacheBytes: {
    text: 0,
    int: 0,
    hyperPreview: 0,
    hyperTrace: 0,
  },
  recentDatasets: [],
  recentRuns: [],
  runNotes: {},
  runGroups: {},
  runSpectraSelection: {},
  runSeriesSelection: {},
  runSpectraSettings: {},
  runHyperSettings: {},
  runHyperClickedTraces: {},
  activityEvents: [],
  activeGroupFilter: null,
  activeMultiFilter: false,
  favoriteSort: false,
  runSortOrder: "name",
  currentHyperPreview: null,
  hyperClickedTraces: [],
  lastHyperClickedBundles: [],
  lastHyperClickedExportBundles: [],
  lastHyperMeanBundles: [],
  lastHyperAxisValues: [],
  lastHyperAxisLabel: "Index",
};

const RECENT_RUN_LIMIT = 6;
const MULTI_RUN_LIMIT = 96;
const GALLERY_CHANNEL_LIMIT = 3;
const ACTIVITY_PREVIEW_LIMIT = 2;
const TEXT_CACHE_LIMIT = 96;
const INT_CACHE_LIMIT = 96;
const HYPER_PREVIEW_CACHE_LIMIT = 192;
const HYPER_TRACE_CACHE_LIMIT = 768;
const EXIT_PERSIST_SNAPSHOT_KEY = "afm-exit-persist-snapshot";
let persistSaveTimer = null;
let hyperResizeTimer = null;
let resourceMetaTimer = null;
let persistStateDirty = false;
const savgolKernelCache = new Map();
const heatmapScratchCanvas = document.createElement("canvas");
const heatmapScratchCtx = heatmapScratchCanvas.getContext("2d");
const heatmapFieldCanvas = document.createElement("canvas");
const heatmapFieldCtx = heatmapFieldCanvas.getContext("2d");
const byteEncoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;

const els = {
  datasetMeta: document.getElementById("dataset-meta"),
  resourceMeta: document.getElementById("resource-meta"),
  sidebarToggle: document.getElementById("sidebar-toggle"),
  runSearch: document.getElementById("run-search"),
  favoriteSortButton: document.getElementById("favorite-sort-button"),
  multiFilterButton: document.getElementById("multi-filter-button"),
  groupFilterButtons: [1, 2, 3].map((groupId) => document.getElementById(`group-filter-${groupId}`)),
  imageColormapSelect: document.getElementById("image-colormap-select"),
  spectrumColormapSelect: document.getElementById("spectrum-colormap-select"),
  invertImageColormap: document.getElementById("invert-image-colormap"),
  invertSpectrumColormap: document.getElementById("invert-spectrum-colormap"),
  themeSelect: document.getElementById("theme-select"),
  plotBgSelect: document.getElementById("plot-bg-select"),
  datasetPath: document.getElementById("dataset-path"),
  loadDatasetButton: document.getElementById("load-dataset-button"),
  removeDatasetButton: document.getElementById("remove-dataset-button"),
  selectedDatasetList: document.getElementById("selected-dataset-list"),
  folderManagerBox: document.getElementById("folder-manager-box"),
  folderManagerList: document.getElementById("folder-manager-list"),
  folderManagerAddButton: document.getElementById("folder-manager-add-button"),
  folderManagerRemoveButton: document.getElementById("folder-manager-remove-button"),
  folderManagerCloseButton: document.getElementById("folder-manager-close-button"),
  addRunToMultiButton: document.getElementById("add-run-to-multi-button"),
  saveLogButton: document.getElementById("save-log-button"),
  loadLogButton: document.getElementById("load-log-button"),
  pickSaveDirectoryButton: document.getElementById("pick-save-directory-button"),
  saveDirectoryLabel: document.getElementById("save-directory-label"),
  resetFolderStateButton: document.getElementById("reset-folder-state-button"),
  logFileInput: document.getElementById("log-file-input"),
  recentDatasets: document.getElementById("recent-datasets"),
  multiFolderBox: document.getElementById("multi-folder-box"),
  multiFolderList: document.getElementById("multi-folder-list"),
  recentRuns: document.getElementById("recent-runs"),
  runList: document.getElementById("run-list"),
  heroMain: document.getElementById("hero-main"),
  runTitle: document.getElementById("run-title"),
  multiBadge: document.getElementById("multi-badge"),
  favoriteBadge: document.getElementById("favorite-badge"),
  runSummary: document.getElementById("run-summary"),
  runGroupChecks: [1, 2, 3].map((groupId) => document.getElementById(`run-group-${groupId}`)),
  runNote: document.getElementById("run-note"),
  editRunNoteButton: document.getElementById("edit-run-note-button"),
  runActivity: document.getElementById("run-activity"),
  tabRow: document.querySelector(".tab-row"),
  tabRowTitle: document.getElementById("tab-row-title"),
  tabRowNote: document.getElementById("tab-row-note"),
  resetTabButton: document.getElementById("reset-tab-button"),
  tabButtons: Array.from(document.querySelectorAll(".tab-button")),
  tabPanels: {
    overview: document.getElementById("tab-overview"),
    gallery: document.getElementById("tab-gallery"),
    multi: document.getElementById("tab-multi"),
    spectra: document.getElementById("tab-spectra"),
    hyper: document.getElementById("tab-hyper"),
  },
  galleryBrowserSummary: document.getElementById("gallery-browser-summary"),
  galleryBrowserList: document.getElementById("gallery-browser-list"),
  galleryChannelSelector: document.getElementById("gallery-channel-selector"),
  galleryChannelHelp: document.getElementById("gallery-channel-help"),
  galleryAutoContrast: document.getElementById("gallery-auto-contrast"),
  galleryFullContrast: document.getElementById("gallery-full-contrast"),
  multiSummary: document.getElementById("multi-summary"),
  multiGroups: document.getElementById("multi-groups"),
  multiChannelSelect: document.getElementById("multi-channel-select"),
  multiLow: document.getElementById("multi-low"),
  multiHigh: document.getElementById("multi-high"),
  multiAutoContrast: document.getElementById("multi-auto-contrast"),
  multiFullContrast: document.getElementById("multi-full-contrast"),
  multiRemoveAll: document.getElementById("multi-remove-all"),
  multiRangeLabel: document.getElementById("multi-range-label"),
  overviewLow: document.getElementById("overview-low"),
  overviewHigh: document.getElementById("overview-high"),
  overviewAutoContrast: document.getElementById("overview-auto-contrast"),
  overviewFullContrast: document.getElementById("overview-full-contrast"),
  overviewRangeLabel: document.getElementById("overview-range-label"),
  showFwd: document.getElementById("show-fwd"),
  showBwd: document.getElementById("show-bwd"),
  flattenTopo: document.getElementById("flatten-topo"),
  primaryImages: document.getElementById("primary-images"),
  hiddenImages: document.getElementById("hidden-images"),
  checkAllButton: document.getElementById("check-all-button"),
  seriesSelect: document.getElementById("series-select"),
  referenceToggle: document.getElementById("reference-toggle"),
  referenceSelect: document.getElementById("reference-select"),
  referenceOffset: document.getElementById("reference-offset"),
  normalizeToggle: document.getElementById("normalize-toggle"),
  savgolWindow: document.getElementById("savgol-window"),
  savgolPoly: document.getElementById("savgol-poly"),
  markerLow: document.getElementById("marker-low"),
  markerHigh: document.getElementById("marker-high"),
  markerChannelSelect: document.getElementById("marker-channel-select"),
  markerAutoContrast: document.getElementById("marker-auto-contrast"),
  markerFullContrast: document.getElementById("marker-full-contrast"),
  markerRangeLabel: document.getElementById("marker-range-label"),
  markerScale: document.getElementById("marker-scale"),
  markerScaleValue: document.getElementById("marker-scale-value"),
  offsetRange: document.getElementById("offset-range"),
  offsetValue: document.getElementById("offset-value"),
  lineWidth: document.getElementById("line-width"),
  lineAlpha: document.getElementById("line-alpha"),
  xMin: document.getElementById("x-min"),
  xMax: document.getElementById("x-max"),
  yMin: document.getElementById("y-min"),
  yMax: document.getElementById("y-max"),
  showGuideLine: document.getElementById("show-guide-line"),
  autoFitButton: document.getElementById("auto-fit-button"),
  plotCopyButton: document.getElementById("plot-copy-button"),
  plotExportPngButton: document.getElementById("plot-export-png-button"),
  plotExportCsvButton: document.getElementById("plot-export-csv-button"),
  plotSpectraModeButton: document.getElementById("plot-spectra-mode-button"),
  plotHeatmapModeButton: document.getElementById("plot-heatmap-mode-button"),
  plotHeatmapNormalize: document.getElementById("plot-heatmap-normalize"),
  plotHeatmapRenderMode: document.getElementById("plot-heatmap-render-mode"),
  plotHeatmapTransposeButton: document.getElementById("plot-heatmap-transpose-button"),
  spectrumList: document.getElementById("spectrum-list"),
  markerView: document.getElementById("marker-view"),
  markerSummary: document.getElementById("marker-summary"),
  markerCopyButton: document.getElementById("marker-copy-button"),
  markerExportPngButton: document.getElementById("marker-export-png-button"),
  markerExportCsvButton: document.getElementById("marker-export-csv-button"),
  plotTitle: document.getElementById("plot-title"),
  plotSubtitle: document.getElementById("plot-subtitle"),
  plotHover: document.getElementById("plot-hover"),
  plotResizer: document.getElementById("plot-resizer"),
  plotCanvas: document.getElementById("plot-canvas"),
  hyperList: document.getElementById("hyper-list"),
  hyperAutoContrast: document.getElementById("hyper-auto-contrast"),
  hyperFullContrast: document.getElementById("hyper-full-contrast"),
  hyperNormalizeToggle: document.getElementById("hyper-normalize-toggle"),
  hyperReferenceToggle: document.getElementById("hyper-reference-toggle"),
  hyperReferenceSelect: document.getElementById("hyper-reference-select"),
  hyperReferenceOffset: document.getElementById("hyper-reference-offset"),
  hyperSavgolWindow: document.getElementById("hyper-savgol-window"),
  hyperSavgolPoly: document.getElementById("hyper-savgol-poly"),
  hyperOffsetRange: document.getElementById("hyper-offset-range"),
  hyperOffsetValue: document.getElementById("hyper-offset-value"),
  hyperLineWidth: document.getElementById("hyper-line-width"),
  hyperLineAlpha: document.getElementById("hyper-line-alpha"),
  hyperXMin: document.getElementById("hyper-x-min"),
  hyperXMax: document.getElementById("hyper-x-max"),
  hyperYMin: document.getElementById("hyper-y-min"),
  hyperYMax: document.getElementById("hyper-y-max"),
  hyperShowGuideLine: document.getElementById("hyper-show-guide-line"),
  hyperAutoFitButton: document.getElementById("hyper-auto-fit-button"),
  hyperImageCopyButton: document.getElementById("hyper-image-copy-button"),
  hyperImageExportPngButton: document.getElementById("hyper-image-export-png-button"),
  hyperImageExportCsvButton: document.getElementById("hyper-image-export-csv-button"),
  hyperTitle: document.getElementById("hyper-title"),
  hyperSubtitle: document.getElementById("hyper-subtitle"),
  hyperLow: document.getElementById("hyper-low"),
  hyperHigh: document.getElementById("hyper-high"),
  hyperRangeLabel: document.getElementById("hyper-range-label"),
  hyperSliderValue: document.getElementById("hyper-slider-value"),
  hyperSliceWavenumber: document.getElementById("hyper-slice-wavenumber"),
  hyperCanvasStage: document.getElementById("hyper-canvas-stage"),
  hyperCanvas: document.getElementById("hyper-canvas"),
  hyperMarkerLayer: document.getElementById("hyper-marker-layer"),
  hyperMeanTitle: document.getElementById("hyper-mean-title"),
  hyperMeanSubtitle: document.getElementById("hyper-mean-subtitle"),
  hyperMeanCanvas: document.getElementById("hyper-mean-canvas"),
  hyperMeanCopyButton: document.getElementById("hyper-mean-copy-button"),
  hyperMeanExportPngButton: document.getElementById("hyper-mean-export-png-button"),
  hyperMeanExportCsvButton: document.getElementById("hyper-mean-export-csv-button"),
  hyperClickTitle: document.getElementById("hyper-click-title"),
  hyperClickSubtitle: document.getElementById("hyper-click-subtitle"),
  hyperClickHover: document.getElementById("hyper-click-hover"),
  hyperPointModeButton: document.getElementById("hyper-point-mode-button"),
  hyperLineModeButton: document.getElementById("hyper-line-mode-button"),
  hyperLineExtractButton: document.getElementById("hyper-line-extract-button"),
  hyperLineThickness: document.getElementById("hyper-line-thickness"),
  hyperClickSpectraModeButton: document.getElementById("hyper-click-spectra-mode"),
  hyperClickHeatmapModeButton: document.getElementById("hyper-click-heatmap-mode"),
  hyperLineHeatmapSource: document.getElementById("hyper-line-heatmap-source"),
  hyperLineHeatmapNormalize: document.getElementById("hyper-line-heatmap-normalize"),
  hyperLineHeatmapRenderMode: document.getElementById("hyper-line-heatmap-render-mode"),
  hyperLineHeatmapTransposeButton: document.getElementById("hyper-line-heatmap-transpose-button"),
  hyperClickList: document.getElementById("hyper-click-list"),
  hyperClickCanvas: document.getElementById("hyper-click-canvas"),
  hyperClickCopyButton: document.getElementById("hyper-click-copy-button"),
  hyperClickExportPngButton: document.getElementById("hyper-click-export-png-button"),
  hyperClickExportCsvButton: document.getElementById("hyper-click-export-csv-button"),
  hyperClearButton: document.getElementById("hyper-clear-button"),
  hyperClickResizer: document.getElementById("hyper-click-resizer"),
  imageCardTemplate: document.getElementById("image-card-template"),
};

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json();
}

async function postJson(url, payload, options = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
    keepalive: !!options.keepalive,
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json();
}

function postJsonBeacon(url, payload) {
  if (!navigator.sendBeacon) return false;
  try {
    const blob = new Blob([JSON.stringify(payload || {})], { type: "application/json; charset=UTF-8" });
    return navigator.sendBeacon(url, blob);
  } catch (error) {
    return false;
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return "-";
  return Number(value).toFixed(digits);
}

function formatCompactTick(value, digits = 2, maxChars = 4) {
  if (!Number.isFinite(value)) return "-";
  const fixed = Number(value).toFixed(digits);
  const lengthWithoutSign = fixed.replace("-", "").length;
  if (lengthWithoutSign > maxChars) {
    return Number(value).toExponential(2);
  }
  return fixed;
}

function formatScientificTick(value, digits = 2) {
  if (!Number.isFinite(value)) return "-";
  return Number(value).toExponential(digits);
}

function updateAxisInputPlaceholders(xMinInput, xMaxInput, yMinInput, yMaxInput, xMinAuto, xMaxAuto, yMinAuto, yMaxAuto) {
  if (xMinInput && !String(xMinInput.value || "").trim()) xMinInput.placeholder = formatNumber(xMinAuto, 2);
  if (xMaxInput && !String(xMaxInput.value || "").trim()) xMaxInput.placeholder = formatNumber(xMaxAuto, 2);
  if (yMinInput && !String(yMinInput.value || "").trim()) yMinInput.placeholder = formatNumber(yMinAuto, 2);
  if (yMaxInput && !String(yMaxInput.value || "").trim()) yMaxInput.placeholder = formatNumber(yMaxAuto, 2);
}

const SI_PREFIX_STEPS = ["p", "n", "u", "m", "", "k", "M", "G"];
const NON_SCALABLE_UNITS = new Set(["a.u.", "deg", "index", "cm-1", "1/cm", "hz"]);

function parseSIPrefixUnit(unit) {
  const rawUnit = String(unit || "").trim();
  if (!rawUnit) return null;
  const lower = rawUnit.toLowerCase();
  if (NON_SCALABLE_UNITS.has(lower)) return null;
  for (let i = 0; i < SI_PREFIX_STEPS.length; i += 1) {
    const prefix = SI_PREFIX_STEPS[i];
    if (!prefix) continue;
    if (rawUnit.startsWith(prefix) && rawUnit.length > prefix.length) {
      return { prefixIndex: i, baseUnit: rawUnit.slice(prefix.length) };
    }
  }
  return { prefixIndex: SI_PREFIX_STEPS.indexOf(""), baseUnit: rawUnit };
}

function scaleValuesByUnitStep(values, min, max, unit) {
  const parsed = parseSIPrefixUnit(unit);
  if (!parsed) {
    return { values, min, max, unit };
  }
  const magnitude = Math.max(Math.abs(min), Math.abs(max));
  if (!Number.isFinite(magnitude) || magnitude === 0) {
    return { values, min, max, unit };
  }

  let nextPrefixIndex = parsed.prefixIndex;
  let factor = 1;
  if (magnitude < 1 && parsed.prefixIndex > 0) {
    nextPrefixIndex -= 1;
    factor = 1e3;
  } else if (magnitude >= 1000 && parsed.prefixIndex < SI_PREFIX_STEPS.length - 1) {
    nextPrefixIndex += 1;
    factor = 1e-3;
  } else {
    return { values, min, max, unit };
  }

  const scaledValues = values.map((value) => value * factor);
  const nextUnit = `${SI_PREFIX_STEPS[nextPrefixIndex]}${parsed.baseUnit}`;
  return {
    values: scaledValues,
    min: min * factor,
    max: max * factor,
    unit: nextUnit,
  };
}

const THEMES = {
  deepblue: {
    "--bg": "#081018",
    "--bg-soft": "#0f1a2b",
    "--panel": "rgba(14, 26, 42, 0.92)",
    "--line": "rgba(255, 255, 255, 0.08)",
    "--text": "#ecf6ff",
    "--muted": "#96abc2",
    "--accent": "#4dd0e1",
    "--accent-2": "#ffcc66",
  },
  slate: {
    "--bg": "#11151b",
    "--bg-soft": "#1a2029",
    "--panel": "rgba(25, 32, 41, 0.94)",
    "--line": "rgba(255, 255, 255, 0.08)",
    "--text": "#eef2f7",
    "--muted": "#a4b0c0",
    "--accent": "#7cc6fe",
    "--accent-2": "#f6bd60",
  },
  warmlab: {
    "--bg": "#17110f",
    "--bg-soft": "#221916",
    "--panel": "rgba(34, 25, 22, 0.94)",
    "--line": "rgba(255, 238, 220, 0.08)",
    "--text": "#fff3e8",
    "--muted": "#d5b9a1",
    "--accent": "#ff9f1c",
    "--accent-2": "#ffd166",
  },
  forest: {
    "--bg": "#0d1712",
    "--bg-soft": "#14211a",
    "--panel": "rgba(20, 33, 26, 0.94)",
    "--line": "rgba(220, 255, 235, 0.08)",
    "--text": "#eefcf4",
    "--muted": "#9cc7ad",
    "--accent": "#52b788",
    "--accent-2": "#dde5b6",
  },
  light: {
    "--bg": "#edf3f8",
    "--bg-soft": "#dfe7ef",
    "--panel": "rgba(255, 255, 255, 0.95)",
    "--line": "rgba(10, 20, 30, 0.08)",
    "--text": "#10253c",
    "--muted": "#51667b",
    "--accent": "#0f7c90",
    "--accent-2": "#b26b00",
  },
  sunset: {
    "--bg": "#1d1412",
    "--bg-soft": "#2e1e1a",
    "--panel": "rgba(46, 30, 26, 0.94)",
    "--line": "rgba(255, 225, 210, 0.09)",
    "--text": "#fff1eb",
    "--muted": "#d6b0a2",
    "--accent": "#ff7f51",
    "--accent-2": "#ffd166",
  },
  ocean: {
    "--bg": "#0a1620",
    "--bg-soft": "#102433",
    "--panel": "rgba(16, 36, 51, 0.94)",
    "--line": "rgba(220, 245, 255, 0.08)",
    "--text": "#eef9ff",
    "--muted": "#99bfd6",
    "--accent": "#48cae4",
    "--accent-2": "#caf0f8",
  },
  ember: {
    "--bg": "#1a0f0d",
    "--bg-soft": "#281612",
    "--panel": "rgba(40, 22, 18, 0.94)",
    "--line": "rgba(255, 220, 200, 0.08)",
    "--text": "#fff4ed",
    "--muted": "#d7b3a0",
    "--accent": "#ff6b35",
    "--accent-2": "#ffba08",
  },
  mint: {
    "--bg": "#0d1716",
    "--bg-soft": "#142422",
    "--panel": "rgba(20, 36, 34, 0.94)",
    "--line": "rgba(225, 255, 245, 0.08)",
    "--text": "#eefcf8",
    "--muted": "#9ecdbf",
    "--accent": "#52b788",
    "--accent-2": "#d8f3dc",
  },
  ink: {
    "--bg": "#0b0d14",
    "--bg-soft": "#121621",
    "--panel": "rgba(18, 22, 33, 0.94)",
    "--line": "rgba(230, 235, 255, 0.08)",
    "--text": "#f2f4ff",
    "--muted": "#9ea8c8",
    "--accent": "#8ecae6",
    "--accent-2": "#ffb703",
  },
  rose: {
    "--bg": "#1c1118",
    "--bg-soft": "#2a1824",
    "--panel": "rgba(42, 24, 36, 0.94)",
    "--line": "rgba(255, 230, 240, 0.08)",
    "--text": "#fff1f7",
    "--muted": "#d7aebf",
    "--accent": "#ff8fab",
    "--accent-2": "#ffd6e0",
  },
  glacier: {
    "--bg": "#0d1620",
    "--bg-soft": "#162434",
    "--panel": "rgba(22, 36, 52, 0.94)",
    "--line": "rgba(230, 248, 255, 0.08)",
    "--text": "#f1fbff",
    "--muted": "#a6c4d3",
    "--accent": "#90e0ef",
    "--accent-2": "#caf0f8",
  },
  monochrome: {
    "--bg": "#121212",
    "--bg-soft": "#1d1d1d",
    "--panel": "rgba(29, 29, 29, 0.94)",
    "--line": "rgba(255, 255, 255, 0.08)",
    "--text": "#f3f3f3",
    "--muted": "#b0b0b0",
    "--accent": "#d9d9d9",
    "--accent-2": "#8f8f8f",
  },
  copper: {
    "--bg": "#1b120f",
    "--bg-soft": "#291a16",
    "--panel": "rgba(41, 26, 22, 0.94)",
    "--line": "rgba(255, 228, 214, 0.08)",
    "--text": "#fff2ea",
    "--muted": "#cfab98",
    "--accent": "#c97c5d",
    "--accent-2": "#ffd29d",
  },
  lavender: {
    "--bg": "#151220",
    "--bg-soft": "#211b31",
    "--panel": "rgba(33, 27, 49, 0.94)",
    "--line": "rgba(240, 234, 255, 0.08)",
    "--text": "#f7f3ff",
    "--muted": "#b9aed8",
    "--accent": "#b8a1ff",
    "--accent-2": "#e9ddff",
  },
  citrus: {
    "--bg": "#16170d",
    "--bg-soft": "#232515",
    "--panel": "rgba(35, 37, 21, 0.94)",
    "--line": "rgba(248, 255, 225, 0.08)",
    "--text": "#fbffef",
    "--muted": "#bdc79f",
    "--accent": "#b7e04a",
    "--accent-2": "#ffe66d",
  },
  midnight: {
    "--bg": "#090b11",
    "--bg-soft": "#101522",
    "--panel": "rgba(16, 21, 34, 0.94)",
    "--line": "rgba(220, 230, 255, 0.08)",
    "--text": "#eef2ff",
    "--muted": "#97a6c9",
    "--accent": "#5dade2",
    "--accent-2": "#f5b041",
  },
  coral: {
    "--bg": "#1b1312",
    "--bg-soft": "#2b1d1b",
    "--panel": "rgba(43, 29, 27, 0.94)",
    "--line": "rgba(255, 236, 230, 0.08)",
    "--text": "#fff5f0",
    "--muted": "#d2b0a3",
    "--accent": "#ff7f6a",
    "--accent-2": "#ffd166",
  },
  moss: {
    "--bg": "#12170f",
    "--bg-soft": "#1b2316",
    "--panel": "rgba(27, 35, 22, 0.94)",
    "--line": "rgba(234, 248, 229, 0.08)",
    "--text": "#f3fbf0",
    "--muted": "#afc3a4",
    "--accent": "#84a98c",
    "--accent-2": "#cad2c5",
  },
  sakura: {
    "--bg": "#1a1216",
    "--bg-soft": "#261a20",
    "--panel": "rgba(38, 26, 32, 0.94)",
    "--line": "rgba(255, 236, 244, 0.08)",
    "--text": "#fff4f8",
    "--muted": "#d7b7c4",
    "--accent": "#f4a7b9",
    "--accent-2": "#ffe0e9",
  },
  cobalt: {
    "--bg": "#0c1321",
    "--bg-soft": "#13203a",
    "--panel": "rgba(19, 32, 58, 0.94)",
    "--line": "rgba(228, 238, 255, 0.08)",
    "--text": "#f2f7ff",
    "--muted": "#a8b8d4",
    "--accent": "#5c7cfa",
    "--accent-2": "#a5d8ff",
  },
  dune: {
    "--bg": "#19150f",
    "--bg-soft": "#261f16",
    "--panel": "rgba(38, 31, 22, 0.94)",
    "--line": "rgba(255, 243, 222, 0.08)",
    "--text": "#fff7eb",
    "--muted": "#cbb79b",
    "--accent": "#d4a373",
    "--accent-2": "#faedcd",
  },
  plum: {
    "--bg": "#160f18",
    "--bg-soft": "#221625",
    "--panel": "rgba(34, 22, 37, 0.94)",
    "--line": "rgba(246, 231, 255, 0.08)",
    "--text": "#fbf3ff",
    "--muted": "#c0a7cc",
    "--accent": "#c77dff",
    "--accent-2": "#e0aaff",
  },
  tealpaper: {
    "--bg": "#0f1717",
    "--bg-soft": "#182525",
    "--panel": "rgba(24, 37, 37, 0.94)",
    "--line": "rgba(228, 250, 247, 0.08)",
    "--text": "#f1fffd",
    "--muted": "#a6c9c2",
    "--accent": "#2ec4b6",
    "--accent-2": "#cbf3f0",
  },
  ivory: {
    "--bg": "#f5f1e8",
    "--bg-soft": "#ebe3d6",
    "--panel": "rgba(255, 252, 246, 0.95)",
    "--line": "rgba(32, 28, 22, 0.08)",
    "--text": "#2a241d",
    "--muted": "#74685a",
    "--accent": "#8c5e34",
    "--accent-2": "#c89f65",
  },
  paperwhite: {
    "--bg": "#fbfcfe",
    "--bg-soft": "#edf2f7",
    "--panel": "rgba(255, 255, 255, 0.97)",
    "--line": "rgba(16, 30, 44, 0.1)",
    "--text": "#1b2a3a",
    "--muted": "#617386",
    "--accent": "#2a9d8f",
    "--accent-2": "#e76f51",
  },
  mist: {
    "--bg": "#f1f5f9",
    "--bg-soft": "#e2e8f0",
    "--panel": "rgba(249, 252, 255, 0.96)",
    "--line": "rgba(23, 33, 43, 0.1)",
    "--text": "#1f2d3d",
    "--muted": "#5f7185",
    "--accent": "#3a86ff",
    "--accent-2": "#ff9f1c",
  },
  sunlit: {
    "--bg": "#fffaf0",
    "--bg-soft": "#f7eddc",
    "--panel": "rgba(255, 252, 244, 0.97)",
    "--line": "rgba(41, 31, 16, 0.1)",
    "--text": "#2f2618",
    "--muted": "#7f6e56",
    "--accent": "#c77d2b",
    "--accent-2": "#588157",
  },
};

const PLOT_BACKGROUNDS = {
  deep: ["#10253c", "#081018"],
  navy: ["#133150", "#09131d"],
  slate: ["#283547", "#111821"],
  forest: ["#1b3527", "#0d1712"],
  light: ["#f4f8fc", "#dfe7ef"],
  sunset: ["#5b2d1f", "#1d1412"],
  violet: ["#3d2c5a", "#16111f"],
  graphite: ["#2d3238", "#101317"],
  sand: ["#f7ecd6", "#d8c3a5"],
  aurora: ["#1c4e5d", "#101826"],
  cobalt: ["#274690", "#0c1321"],
  rose: ["#6d435a", "#1a1216"],
  moss: ["#385a3c", "#12170f"],
  copper: ["#8c5a3c", "#1b120f"],
  dusk: ["#4f4b78", "#171526"],
  ice: ["#dff6ff", "#8ecae6"],
  mono: ["#4a4a4a", "#111111"],
  lava: ["#8a2a16", "#180b08"],
  emerald: ["#157a6e", "#0c1c18"],
  blush: ["#f7cad0", "#d98c9b"],
  sepia: ["#b08968", "#5e503f"],
  neon: ["#2de2e6", "#0f0c29"],
  storm: ["#556270", "#1f2a36"],
  pearl: ["#f8f9fa", "#dfe7ef"],
  orchid: ["#7b2cbf", "#240046"],
  transparent: ["rgba(0,0,0,0)", "rgba(0,0,0,0)"],
};

function applyTheme(themeName) {
  const root = document.documentElement;
  const theme = THEMES[themeName] || THEMES.deepblue;
  state.selectedTheme = THEMES[themeName] ? themeName : "deepblue";
  for (const [key, value] of Object.entries(theme)) {
    root.style.setProperty(key, value);
  }
  root.style.colorScheme = state.selectedTheme === "light" ? "light" : "dark";
  try {
    localStorage.setItem("afm-theme", state.selectedTheme);
  } catch (error) {
    console.warn("Failed to save theme", error);
  }
}

function getPlotBackgroundStops() {
  return PLOT_BACKGROUNDS[state.selectedPlotBg] || PLOT_BACKGROUNDS.deep;
}

function fillPlotBackground(ctx, width, height) {
  if (state.selectedPlotBg === "transparent") {
    ctx.clearRect(0, 0, width, height);
    return;
  }
  const [top, bottom] = getPlotBackgroundStops();
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function updatePlotCanvasSurface() {
  const transparent = state.selectedPlotBg === "transparent";
  const bg = transparent ? "transparent" : "#081018";
  [els.plotCanvas, els.hyperCanvas, els.hyperMeanCanvas, els.hyperClickCanvas].forEach((canvas) => {
    if (canvas) {
      canvas.style.background = bg;
    }
  });
}

function getPlotUiColors() {
  const lightBg = new Set(["light", "sand", "ice", "blush", "pearl"]);
  const lightTheme = new Set(["light", "ivory", "paperwhite", "mist", "sunlit"]);
  const light = lightBg.has(state.selectedPlotBg) || (state.selectedPlotBg === "transparent" && lightTheme.has(state.selectedTheme));
  return {
    axis: light ? "rgba(16,37,60,0.28)" : "rgba(255,255,255,0.18)",
    text: light ? "rgba(16,37,60,0.82)" : "rgba(255,255,255,0.72)",
    empty: light ? "rgba(16,37,60,0.58)" : "rgba(255,255,255,0.55)",
  };
}

function loadRecentDatasets() {
  try {
    const raw = localStorage.getItem("afm-selected-datasets") || localStorage.getItem("afm-recent-datasets");
    if (!raw) return;
    const values = JSON.parse(raw);
    if (Array.isArray(values)) {
      state.recentDatasets = [...new Set(values.map((value) => normalizeDatasetPath(value)).filter(Boolean))];
    }
  } catch (error) {
    console.warn("Failed to load recent datasets", error);
  }
}

function saveRecentDatasets() {
  try {
    localStorage.setItem("afm-selected-datasets", JSON.stringify(state.recentDatasets));
    localStorage.removeItem("afm-recent-datasets");
  } catch (error) {
    console.warn("Failed to save recent datasets", error);
  }
}

function normalizeMultiRunEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const datasetDir = normalizeDatasetPath(entry.datasetDir);
  const runId = String(entry.runId || "").trim();
  if (!datasetDir || !runId) return null;
  return { datasetDir, runId };
}

function getMultiRunEntryKey(datasetDir, runId) {
  const normalizedDatasetDir = normalizeDatasetPath(datasetDir);
  const normalizedRunId = String(runId || "").trim();
  return normalizedDatasetDir && normalizedRunId ? `${normalizedDatasetDir}::${normalizedRunId}` : "";
}

function hasOwnStateKey(store, key) {
  return !!key && !!store && Object.prototype.hasOwnProperty.call(store, key);
}

function getRunStateKey(runId, datasetDir = state.summary?.dataset_dir || "") {
  const normalizedDatasetDir = normalizeDatasetPath(datasetDir);
  const normalizedRunId = String(runId || "").trim();
  return normalizedDatasetDir && normalizedRunId ? `${normalizedDatasetDir}::${normalizedRunId}` : "";
}

function getFavoriteKey(runId, datasetDir = state.summary?.dataset_dir || "") {
  return getRunStateKey(runId, datasetDir) || String(runId || "").trim();
}

function normalizeFavoriteValues(values, datasetDir = state.summary?.dataset_dir || "") {
  if (!Array.isArray(values)) return [];
  const normalizedDatasetDir = normalizeDatasetPath(datasetDir);
  const next = [];
  const seen = new Set();
  for (const value of values) {
    const raw = String(value || "").trim();
    if (!raw) continue;
    const key = raw.includes("::") ? raw : normalizedDatasetDir ? getFavoriteKey(raw, normalizedDatasetDir) : raw;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    next.push(key);
  }
  return next;
}

function isFavoriteRun(runId, datasetDir = state.summary?.dataset_dir || "") {
  const scopedKey = getFavoriteKey(runId, datasetDir);
  const legacyKey = String(runId || "").trim();
  return state.favoriteRuns.has(scopedKey) || state.favoriteRuns.has(legacyKey);
}

function setFavoriteRun(runId, favorite, datasetDir = state.summary?.dataset_dir || "") {
  const scopedKey = getFavoriteKey(runId, datasetDir);
  const legacyKey = String(runId || "").trim();
  if (favorite) {
    if (scopedKey) state.favoriteRuns.add(scopedKey);
    if (legacyKey && legacyKey !== scopedKey) state.favoriteRuns.delete(legacyKey);
    return;
  }
  if (scopedKey) state.favoriteRuns.delete(scopedKey);
  if (legacyKey) state.favoriteRuns.delete(legacyKey);
}

function getRunScopedValue(store, runId, datasetDir = state.summary?.dataset_dir || "") {
  const scopedKey = getRunStateKey(runId, datasetDir);
  if (hasOwnStateKey(store, scopedKey)) {
    return store[scopedKey];
  }
  const legacyKey = String(runId || "").trim();
  if (hasOwnStateKey(store, legacyKey)) {
    return store[legacyKey];
  }
  return undefined;
}

function setRunScopedValue(store, runId, value, datasetDir = state.summary?.dataset_dir || "") {
  const scopedKey = getRunStateKey(runId, datasetDir);
  if (!scopedKey || !store || typeof store !== "object") return "";
  store[scopedKey] = value;
  return scopedKey;
}

function clearDatasetScopedStore(store, datasetDir, runIds = []) {
  if (!store || typeof store !== "object") return;
  const normalizedDatasetDir = normalizeDatasetPath(datasetDir);
  const prefix = normalizedDatasetDir ? `${normalizedDatasetDir}::` : "";
  const legacyRunIds = new Set(runIds.map((value) => String(value || "").trim()).filter(Boolean));
  for (const key of Object.keys(store)) {
    if ((prefix && key.startsWith(prefix)) || legacyRunIds.has(key)) {
      delete store[key];
    }
  }
}

function loadMultiDatasets() {
  try {
    const raw = localStorage.getItem("afm-multi-run-entries");
    if (!raw) return;
    const values = JSON.parse(raw);
    if (Array.isArray(values)) {
      const unique = new Map();
      values.map((value) => normalizeMultiRunEntry(value)).filter(Boolean).forEach((entry) => {
        unique.set(getMultiRunEntryKey(entry.datasetDir, entry.runId), entry);
      });
      state.multiRunEntries = [...unique.values()].slice(0, MULTI_RUN_LIMIT);
    }
  } catch (error) {
    console.warn("Failed to load multi datasets", error);
  }
}

function saveMultiDatasets() {
  try {
    localStorage.setItem("afm-multi-run-entries", JSON.stringify(state.multiRunEntries.slice(0, MULTI_RUN_LIMIT)));
  } catch (error) {
    console.warn("Failed to save multi datasets", error);
  }
}

function loadRunNotes() {
  try {
    const raw = localStorage.getItem("afm-run-notes");
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      state.runNotes = parsed;
    }
  } catch (error) {
    console.warn("Failed to load run notes", error);
  }
}

function saveRunNotes() {
  try {
    localStorage.setItem("afm-run-notes", JSON.stringify(state.runNotes));
  } catch (error) {
    console.warn("Failed to save run notes", error);
  }
  schedulePersistentStateSave();
}

function getRunNoteText(run) {
  if (!run) return "";
  const saved = getRunScopedValue(state.runNotes, run.id, state.summary?.dataset_dir || "");
  if (saved !== undefined) {
    return String(saved || "");
  }
  return String(run.note || "");
}

function editRunNote(run, afterEdit = null) {
  if (!run) return;
  const current = getRunNoteText(run);
  const edited = window.prompt("Edit note", current);
  if (edited === null) return;
  setRunScopedValue(state.runNotes, run.id, String(edited).trim(), state.summary?.dataset_dir || "");
  saveRunNotes();
  void addPersistentEvent("edit_run_note", run.id, { text: getRunNoteText(run) || "(empty)" });
  if (typeof afterEdit === "function") {
    afterEdit();
    return;
  }
  renderAll();
}

function normalizeDatasetPath(path) {
  const raw = String(path || "").trim();
  if (!raw) return "";
  if (raw === "/") return raw;
  return raw.replace(/\/+$/, "");
}

function pushRecentDataset(path) {
  const normalized = normalizeDatasetPath(path);
  if (!normalized) return;
  const existing = state.recentDatasets.map(normalizeDatasetPath).filter(Boolean);
  state.recentDatasets = [normalized, ...existing.filter((item) => item !== normalized)];
  saveRecentDatasets();
  schedulePersistentStateSave();
}

function removeManagedDataset(path) {
  const normalized = normalizeDatasetPath(path);
  if (!normalized) return;
  state.recentDatasets = state.recentDatasets.map(normalizeDatasetPath).filter((item) => item && item !== normalized);
  saveRecentDatasets();
  pruneMultiEntriesToManagedDatasets();
  saveSessionState();
  schedulePersistentStateSave();
}

function pruneMultiEntriesToManagedDatasets() {
  const allowed = new Set(state.recentDatasets.map((path) => normalizeDatasetPath(path)).filter(Boolean));
  const nextEntries = state.multiRunEntries.filter((entry) => allowed.has(normalizeDatasetPath(entry.datasetDir)));
  const changed = nextEntries.length !== state.multiRunEntries.length;
  if (changed) {
    state.multiRunEntries = nextEntries;
    saveMultiDatasets();
  }
  const nextSummaries = Object.fromEntries(
    Object.entries(state.multiSummaries).filter(([datasetDir]) => allowed.has(normalizeDatasetPath(datasetDir)))
  );
  state.multiSummaries = nextSummaries;
  return changed;
}

function syncActiveDatasetIntoRecentList() {
  const activeDataset = normalizeDatasetPath(state.summary?.dataset_dir || "");
  if (!activeDataset) return false;
  if (state.recentDatasets.some((path) => normalizeDatasetPath(path) === activeDataset)) return false;
  state.recentDatasets = [activeDataset, ...state.recentDatasets.map(normalizeDatasetPath).filter((path) => path && path !== activeDataset)];
  saveRecentDatasets();
  saveSessionState();
  schedulePersistentStateSave();
  return true;
}

function renderRecentDatasets() {
  syncActiveDatasetIntoRecentList();
  if (els.recentDatasets) {
    els.recentDatasets.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.disabled = true;
    placeholder.textContent = state.recentDatasets.length ? "Select folder" : "No folders added";
    els.recentDatasets.appendChild(placeholder);
    for (const path of state.recentDatasets) {
      const option = document.createElement("option");
      option.value = path;
      option.textContent = path;
      option.title = path;
      option.selected = normalizeDatasetPath(state.summary?.dataset_dir) === normalizeDatasetPath(path);
      els.recentDatasets.appendChild(option);
    }
    if (!state.recentDatasets.length || !state.recentDatasets.some((path) => normalizeDatasetPath(path) === normalizeDatasetPath(state.summary?.dataset_dir))) {
      placeholder.selected = true;
    }
  }
  if (els.selectedDatasetList) {
    els.selectedDatasetList.innerHTML = "";
    if (!state.recentDatasets.length) {
      els.selectedDatasetList.innerHTML = `<p class="muted compact">No folders added.</p>`;
    } else {
      const activeDataset = normalizeDatasetPath(state.summary?.dataset_dir || "");
      state.recentDatasets.forEach((path) => {
        const item = document.createElement("div");
        item.className = "selected-dataset-item";
        if (normalizeDatasetPath(path) === activeDataset) item.classList.add("is-active");

        const pick = document.createElement("button");
        pick.type = "button";
        pick.className = "selected-dataset-pick";
        pick.innerHTML = `<strong>${getDatasetLabel(path)}</strong><span>${path}</span>`;
        pick.title = path;
        pick.addEventListener("click", async () => {
          try {
            await loadDataset(path, false);
            renderRecentDatasets();
          } catch (error) {
            console.warn("Failed to load selected dataset", error);
            els.datasetMeta.textContent = "Failed to load dataset.";
          }
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "selected-dataset-remove";
        remove.textContent = "x";
        remove.setAttribute("aria-label", `Remove ${getDatasetLabel(path)}`);
        remove.addEventListener("click", async () => {
          await removeDatasetFromWorkspace(path);
        });

        item.append(pick, remove);
        els.selectedDatasetList.appendChild(item);
      });
    }
  }
  if (els.removeDatasetButton) {
    els.removeDatasetButton.disabled = !state.recentDatasets.length;
  }
  if (els.folderManagerRemoveButton) {
    const checked = els.folderManagerList?.querySelectorAll?.('input[type="checkbox"]:checked')?.length || 0;
    els.folderManagerRemoveButton.disabled = checked === 0;
  }
}

function renderFolderManager() {
  if (!els.folderManagerBox || !els.folderManagerList) return;
  const hasFolders = state.recentDatasets.length > 0;
  els.folderManagerList.innerHTML = "";
  if (!hasFolders) {
    els.folderManagerList.innerHTML = `<p class="muted compact">No folders added.</p>`;
    if (els.folderManagerRemoveButton) els.folderManagerRemoveButton.disabled = true;
    return;
  }
  const activeDataset = normalizeDatasetPath(state.summary?.dataset_dir || "");
  state.recentDatasets.forEach((path) => {
    const row = document.createElement("label");
    row.className = "folder-manager-item";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = path;
    checkbox.addEventListener("change", () => {
      if (els.folderManagerRemoveButton) {
        const checked = els.folderManagerList.querySelectorAll('input[type="checkbox"]:checked').length;
        els.folderManagerRemoveButton.disabled = checked === 0;
      }
    });
    const pathSpan = document.createElement("span");
    pathSpan.className = "folder-manager-path";
    pathSpan.textContent = path;
    pathSpan.title = path;
    const active = document.createElement("span");
    active.className = "folder-manager-active";
    active.textContent = normalizeDatasetPath(path) === activeDataset ? "Current" : "";
    row.append(checkbox, pathSpan, active);
    els.folderManagerList.appendChild(row);
  });
  if (els.folderManagerRemoveButton) els.folderManagerRemoveButton.disabled = true;
}

function openFolderManager() {
  if (!els.folderManagerBox) return;
  els.folderManagerBox.classList.remove("hidden");
  renderFolderManager();
}

function closeFolderManager() {
  if (!els.folderManagerBox) return;
  els.folderManagerBox.classList.add("hidden");
}

async function clearActiveDatasetState(message = "No folders selected. Browse Folder to open a dataset.") {
  state.viewRenderToken += 1;
  state.hyperPanelRequestToken += 1;
  state.multiPanelRequestToken += 1;
  pruneMultiEntriesToManagedDatasets();
  state.summary = null;
  state.selectedRunId = null;
  state.selectedSpectra = new Set();
  state.selectedSpectraOrder = [];
  state.selectedSeriesName = "";
  state.selectedHyperPath = null;
  state.selectedMarkerImagePath = "";
  state.currentMarkerPreview = null;
  state.currentMarkerImageRecord = null;
  state.currentHyperPreview = null;
  state.hyperClickedTraces = [];
  state.hyperPendingMarkers = [];
  state.lastPlotBundles = [];
  state.lastPlotBaseBundles = [];
  state.lastPlotExportBundles = [];
  state.lastHyperClickedBundles = [];
  state.lastHyperClickedExportBundles = [];
  state.lastHyperMeanBundles = [];
  if (els.datasetPath) els.datasetPath.value = "";
  els.runTitle.textContent = "No Folder Selected";
  els.favoriteBadge.classList.add("hidden");
  els.runSummary.textContent = message;
  els.runNote.textContent = "";
  els.editRunNoteButton.disabled = true;
  els.runActivity.innerHTML = `<p class="muted compact">${message}</p>`;
  els.datasetMeta.textContent = message;
  renderRecentDatasets();
  renderFolderManager();
  renderMultiDatasets();
  renderRecentRuns();
  await renderNoDatasetSelectedState(message);
  saveSessionState();
  await renderAll();
}

async function removeDatasetFromWorkspace(path) {
  const normalized = normalizeDatasetPath(path);
  if (!normalized) return;
  const wasActive = normalized === normalizeDatasetPath(state.summary?.dataset_dir || "");
  removeManagedDataset(normalized);
  if (wasActive) {
    const message = state.recentDatasets.length
      ? "Active folder removed from workspace. Select another folder to continue."
      : "No folders selected. Browse Folder to open a dataset.";
    await clearActiveDatasetState(message);
    return;
  }
  renderRecentDatasets();
  renderFolderManager();
  renderMultiDatasets();
  updateMultiRunButton();
  refreshRunBrowserViews();
  if (state.selectedTab === "multi") {
    await renderMultiPanel();
  }
}

function setMultiDatasets(entries) {
  const unique = new Map();
  (entries || [])
    .map((value) => normalizeMultiRunEntry(value))
    .filter(Boolean)
    .forEach((entry) => {
      unique.set(getMultiRunEntryKey(entry.datasetDir, entry.runId), entry);
    });
  state.multiRunEntries = [...unique.values()].slice(0, MULTI_RUN_LIMIT);
  saveMultiDatasets();
}

function addMultiRunEntry(datasetDir, runId) {
  const entry = normalizeMultiRunEntry({ datasetDir, runId });
  if (!entry) return;
  setMultiDatasets([...state.multiRunEntries, entry]);
}

function removeMultiDataset(datasetDir, runId = "") {
  const entryKey = getMultiRunEntryKey(datasetDir, runId);
  if (!entryKey) return;
  state.multiRunEntries = state.multiRunEntries.filter((item) => getMultiRunEntryKey(item.datasetDir, item.runId) !== entryKey);
  saveMultiDatasets();
}

function isMultiRunSelected(datasetDir, runId) {
  const entryKey = getMultiRunEntryKey(datasetDir, runId);
  return !!entryKey && state.multiRunEntries.some((item) => getMultiRunEntryKey(item.datasetDir, item.runId) === entryKey);
}

function getDatasetLabel(datasetDir) {
  const normalized = normalizeDatasetPath(datasetDir);
  if (!normalized) return "";
  const parts = normalized.split("/");
  return parts[parts.length - 1] || normalized;
}

function renderMultiDatasets() {
  if (!els.multiFolderBox || !els.multiFolderList) return;
  els.multiFolderList.innerHTML = "";
  const hasFolders = state.multiRunEntries.length > 0;
  els.multiFolderBox.classList.toggle("hidden", !hasFolders);
  if (!hasFolders) return;
  for (const entry of state.multiRunEntries) {
    const datasetDir = entry.datasetDir;
    const pill = document.createElement("span");
    pill.className = "pill multi-folder-pill";
    pill.title = `${entry.runId} • ${datasetDir}`;
    const label = document.createElement("span");
    label.className = "multi-folder-pill-label";
    label.textContent = `${entry.runId} • ${getDatasetLabel(datasetDir)}`;
    label.title = `${entry.runId} • ${datasetDir}`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "multi-folder-remove";
    remove.textContent = "x";
    remove.setAttribute("aria-label", `Remove ${entry.runId} from multi runs`);
    remove.addEventListener("click", async () => {
      removeMultiDataset(datasetDir, entry.runId);
      renderMultiDatasets();
      if (state.selectedTab === "multi") {
        await renderMultiPanel();
      }
      updateMultiRunButton();
      saveSessionState();
    });
    pill.append(label, remove);
    els.multiFolderList.appendChild(pill);
  }
}

function pushRecentRun(runId) {
  if (!runId) return;
  state.recentRuns = [runId, ...state.recentRuns.filter((item) => item !== runId)].slice(0, RECENT_RUN_LIMIT);
  schedulePersistentStateSave();
}

function getLruCacheValue(cache, key) {
  if (!cache.has(key)) return undefined;
  const value = cache.get(key);
  cache.delete(key);
  cache.set(key, value);
  return value;
}

function estimateCacheEntryBytes(key, value) {
  return estimateValueBytes(key) + estimateValueBytes(value);
}

function setLruCacheValue(cache, key, value, limit, cacheName) {
  if (cache.has(key)) {
    const previous = cache.get(key);
    if (cacheName) {
      state.cacheBytes[cacheName] = Math.max(0, Number(state.cacheBytes[cacheName] || 0) - estimateCacheEntryBytes(key, previous));
    }
    cache.delete(key);
  }
  cache.set(key, value);
  if (cacheName) {
    state.cacheBytes[cacheName] = Math.max(0, Number(state.cacheBytes[cacheName] || 0) + estimateCacheEntryBytes(key, value));
  }
  while (cache.size > limit) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey == null) break;
    if (cacheName) {
      const oldestValue = cache.get(oldestKey);
      state.cacheBytes[cacheName] = Math.max(0, Number(state.cacheBytes[cacheName] || 0) - estimateCacheEntryBytes(oldestKey, oldestValue));
    }
    cache.delete(oldestKey);
  }
  scheduleResourceMetaUpdate();
}

function estimateValueBytes(value) {
  try {
    const serialized = JSON.stringify(value);
    if (typeof serialized !== "string") return 0;
    return byteEncoder ? byteEncoder.encode(serialized).length : serialized.length * 2;
  } catch (error) {
    return 0;
  }
}

function formatBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toFixed(2)} GB`;
  if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${Math.round(value)} B`;
}

function updateResourceMeta() {
  if (!els.resourceMeta) return;
  const cacheTotal =
    Number(state.cacheBytes.text || 0) +
    Number(state.cacheBytes.int || 0) +
    Number(state.cacheBytes.hyperPreview || 0) +
    Number(state.cacheBytes.hyperTrace || 0);
  const parts = [`Cache ${formatBytes(cacheTotal)}`];
  const heapUsed = performance?.memory?.usedJSHeapSize;
  if (Number.isFinite(heapUsed) && heapUsed > 0) {
    parts.push(`Heap ${formatBytes(heapUsed)}`);
  }
  els.resourceMeta.textContent = parts.join(" • ");
}

function scheduleResourceMetaUpdate() {
  if (resourceMetaTimer) cancelAnimationFrame(resourceMetaTimer);
  resourceMetaTimer = requestAnimationFrame(() => {
    resourceMetaTimer = null;
    updateResourceMeta();
  });
}

function removeRecentRun(runId) {
  if (!runId) return;
  state.recentRuns = state.recentRuns.filter((item) => item !== runId);
  schedulePersistentStateSave();
}

function renderRecentRuns() {
  els.recentRuns.innerHTML = "";
  if (!state.summary?.runs?.length || !state.recentRuns.length) {
    els.recentRuns.innerHTML = `<p class="muted compact">No recent runs.</p>`;
    return;
  }
  const valid = state.recentRuns.filter((runId) => state.summary.runs.some((run) => run.id === runId));
  state.recentRuns = valid.slice(0, RECENT_RUN_LIMIT);
  if (!state.recentRuns.length) {
    els.recentRuns.innerHTML = `<p class="muted compact">No recent runs.</p>`;
    return;
  }
  for (const runId of state.recentRuns) {
    const row = document.createElement("div");
    row.className = "recent-run-item";

    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "recent-run-pick";
    pick.textContent = runId;
    pick.title = runId;
    pick.addEventListener("click", () => {
      selectRun(runId);
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "recent-run-remove";
    remove.setAttribute("aria-label", `Remove ${runId} from recent runs`);
    remove.textContent = "x";
    remove.addEventListener("click", () => {
      removeRecentRun(runId);
      renderRecentRuns();
    });

    row.appendChild(pick);
    row.appendChild(remove);
    els.recentRuns.appendChild(row);
  }
}

function renderSaveDirectory() {
  if (!els.saveDirectoryLabel || !els.pickSaveDirectoryButton) return;
  const path = normalizeDatasetPath(state.saveDirectory || "");
  if (!path) {
    els.saveDirectoryLabel.textContent = "Not set. Exports will use the browser download location.";
    els.pickSaveDirectoryButton.textContent = "Set Dir";
    return;
  }
  els.saveDirectoryLabel.textContent = path;
  els.saveDirectoryLabel.title = path;
  els.pickSaveDirectoryButton.textContent = "Change Dir";
}

async function pickSaveDirectory() {
  try {
    const picked = await fetchJson("/api/pick-save-directory");
    const directory = normalizeDatasetPath(picked?.dir || "");
    if (!directory) return "";
    state.saveDirectory = directory;
    renderSaveDirectory();
    saveSessionState();
    return directory;
  } catch (error) {
    return "";
  }
}

async function ensureSaveDirectory() {
  const current = normalizeDatasetPath(state.saveDirectory || "");
  if (current) return current;
  return "";
}

function buildSessionStatePayload() {
  return {
    datasetDir: state.summary?.dataset_dir || "",
    selectedDatasetDirs: state.recentDatasets.slice(),
    selectedRunId: state.selectedRunId,
    selectedTab: state.selectedTab,
    runSortOrder: state.runSortOrder,
    visibleDirections: [...state.visibleDirections],
    flattenTopo: !!els.flattenTopo.checked,
    overviewLow: els.overviewLow.value,
    overviewHigh: els.overviewHigh.value,
    overviewAutoContrastEnabled: state.overviewAutoContrastEnabled,
    multiLow: els.multiLow.value,
    multiHigh: els.multiHigh.value,
    multiAutoContrastEnabled: state.multiAutoContrastEnabled,
    markerLow: els.markerLow.value,
    markerHigh: els.markerHigh.value,
    markerAutoContrastEnabled: state.markerAutoContrastEnabled,
    spectraViewMode: state.spectraViewMode,
    spectraHeatmapNormalizeAxis: state.spectraHeatmapNormalizeAxis,
    spectraHeatmapRenderMode: state.spectraHeatmapRenderMode,
    spectraHeatmapTranspose: !!state.spectraHeatmapTranspose,
    hyperLow: els.hyperLow.value,
    hyperHigh: els.hyperHigh.value,
    hyperAutoContrastEnabled: state.hyperAutoContrastEnabled,
    selectedHyperPath: state.selectedHyperPath || "",
    hyperSlice: Number.isFinite(state.hyperSlice) ? state.hyperSlice : 0,
    hyperImageSelection:
      state.hyperImageSelection && typeof state.hyperImageSelection === "object"
        ? {
            type: state.hyperImageSelection.type === "range" ? "range" : "point",
            targetIndex: Number.isFinite(state.hyperImageSelection.targetIndex) ? state.hyperImageSelection.targetIndex : 0,
            startIndex: Number.isFinite(state.hyperImageSelection.startIndex) ? state.hyperImageSelection.startIndex : 0,
            endIndex: Number.isFinite(state.hyperImageSelection.endIndex) ? state.hyperImageSelection.endIndex : 0,
          }
        : null,
    selectedMarkerImagePath: state.selectedMarkerImagePath,
    preferredMarkerChannel: state.preferredMarkerChannel,
    multiRunEntries: state.multiRunEntries.slice(0, MULTI_RUN_LIMIT),
    multiRepresentativeChannel: state.selectedMultiRepresentativeChannel,
    gallerySelectedChannels: state.gallerySelectedChannels.slice(0, GALLERY_CHANNEL_LIMIT),
    galleryAutoContrastEnabled: !!state.galleryAutoContrastEnabled,
    galleryContrastLow: state.galleryContrastRange?.low ?? 0,
    galleryContrastHigh: state.galleryContrastRange?.high ?? 100,
  };
}

function saveSessionState() {
  try {
    localStorage.setItem("afm-session", JSON.stringify(buildSessionStatePayload()));
  } catch (error) {
    console.warn("Failed to save session state", error);
  }
}

function loadSessionState() {
  try {
    const raw = localStorage.getItem("afm-session");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (error) {
    console.warn("Failed to load session state", error);
    return null;
  }
}

function applySessionState(session) {
  if (!session) return;
  state.runSortOrder = ["name", "time-asc", "time-desc"].includes(session.runSortOrder) ? session.runSortOrder : "name";
  document.getElementById("run-sort-order").value = state.runSortOrder;
  if (Array.isArray(session.selectedDatasetDirs)) {
    state.recentDatasets = [...new Set(session.selectedDatasetDirs.map((value) => normalizeDatasetPath(value)).filter(Boolean))];
    saveRecentDatasets();
    renderRecentDatasets();
  }
  if (Array.isArray(session.multiRunEntries)) {
    setMultiDatasets(session.multiRunEntries);
  } else if (Array.isArray(session.multiDatasetDirs)) {
    const legacyEntries = session.multiDatasetDirs.map((datasetDir) => ({
      datasetDir,
      runId: String(session.selectedRunId || "").trim(),
    }));
    setMultiDatasets(legacyEntries);
  }
  pruneMultiEntriesToManagedDatasets();
  renderMultiDatasets();
  if (typeof session.multiRepresentativeChannel === "string") {
    state.selectedMultiRepresentativeChannel = session.multiRepresentativeChannel;
  }
  if (Array.isArray(session.gallerySelectedChannels)) {
    state.gallerySelectedChannels = session.gallerySelectedChannels.map((value) => String(value || "").trim()).filter(Boolean).slice(0, GALLERY_CHANNEL_LIMIT);
  }
  state.galleryAutoContrastEnabled = !!session.galleryAutoContrastEnabled;
  state.galleryContrastRange = clampColorRange(session.galleryContrastLow ?? 0, session.galleryContrastHigh ?? 100);
  if (Array.isArray(session.visibleDirections) && session.visibleDirections.length) {
    state.visibleDirections = new Set(session.visibleDirections);
    els.showFwd.checked = state.visibleDirections.has("Fwd");
    els.showBwd.checked = state.visibleDirections.has("Bwd");
  }
  if (typeof session.flattenTopo === "boolean") {
    els.flattenTopo.checked = session.flattenTopo;
  }
  if (session.overviewLow != null) els.overviewLow.value = String(session.overviewLow);
  if (session.overviewHigh != null) els.overviewHigh.value = String(session.overviewHigh);
  state.overviewAutoContrastEnabled = !!session.overviewAutoContrastEnabled;
  if (session.multiLow != null) els.multiLow.value = String(session.multiLow);
  if (session.multiHigh != null) els.multiHigh.value = String(session.multiHigh);
  state.multiAutoContrastEnabled = !!session.multiAutoContrastEnabled;
  if (session.markerLow != null) els.markerLow.value = String(session.markerLow);
  if (session.markerHigh != null) els.markerHigh.value = String(session.markerHigh);
  state.markerAutoContrastEnabled = !!session.markerAutoContrastEnabled;
  if (session.spectraViewMode === "heatmap") {
    state.spectraViewMode = "heatmap";
  }
  state.spectraHeatmapNormalizeAxis = ["x", "y"].includes(session.spectraHeatmapNormalizeAxis) ? session.spectraHeatmapNormalizeAxis : "none";
  state.spectraHeatmapRenderMode = session.spectraHeatmapRenderMode === "contourf" ? "contourf" : "pcolormesh";
  state.spectraHeatmapTranspose = !!session.spectraHeatmapTranspose;
  if (session.hyperLow != null) els.hyperLow.value = String(session.hyperLow);
  if (session.hyperHigh != null) els.hyperHigh.value = String(session.hyperHigh);
  state.hyperAutoContrastEnabled = !!session.hyperAutoContrastEnabled;
  if (typeof session.selectedHyperPath === "string") {
    state.selectedHyperPath = session.selectedHyperPath || null;
  }
  if (Number.isFinite(Number(session.hyperSlice))) {
    state.hyperSlice = Math.max(0, Math.round(Number(session.hyperSlice)));
  }
  if (session.hyperImageSelection && typeof session.hyperImageSelection === "object") {
    const selectionType = session.hyperImageSelection.type === "range" ? "range" : "point";
    const targetIndex = Math.max(0, Math.round(Number(session.hyperImageSelection.targetIndex || 0)));
    const startIndex = Math.max(0, Math.round(Number(session.hyperImageSelection.startIndex ?? targetIndex)));
    const endIndex = Math.max(0, Math.round(Number(session.hyperImageSelection.endIndex ?? targetIndex)));
    state.hyperImageSelection = {
      type: selectionType,
      targetIndex,
      startIndex: Math.min(startIndex, endIndex),
      endIndex: Math.max(startIndex, endIndex),
    };
  }
  if (session.selectedTab && els.tabPanels[session.selectedTab]) {
    setTab(session.selectedTab);
  }
  state.preferredMarkerChannel = String(session.preferredMarkerChannel || "");
  if (session.selectedMarkerImagePath) {
    state.selectedMarkerImagePath = session.selectedMarkerImagePath;
  }
}


function loadPromotedChannels() {
  try {
    const raw = localStorage.getItem("afm-promoted-channels");
    if (!raw) return;
    const values = JSON.parse(raw);
    if (Array.isArray(values)) {
      state.promotedChannels = new Set(values);
    }
  } catch (error) {
    console.warn("Failed to load promoted channels", error);
  }
}

function savePromotedChannels() {
  try {
    localStorage.setItem("afm-promoted-channels", JSON.stringify([...state.promotedChannels]));
  } catch (error) {
    console.warn("Failed to save promoted channels", error);
  }
}

function loadFavoriteRunsFromStorage(defaultRuns) {
  const normalizedDefaults = normalizeFavoriteValues(defaultRuns, state.summary?.dataset_dir || "");
  try {
    const raw = localStorage.getItem("afm-favorite-runs");
    if (!raw) {
      state.favoriteRuns = new Set(normalizedDefaults);
      localStorage.setItem("afm-favorite-runs", JSON.stringify([...state.favoriteRuns]));
      return;
    }
    const values = JSON.parse(raw);
    if (Array.isArray(values)) {
      state.favoriteRuns = new Set([...normalizeFavoriteValues(values, state.summary?.dataset_dir || ""), ...normalizedDefaults]);
      localStorage.setItem("afm-favorite-runs", JSON.stringify([...state.favoriteRuns]));
    }
  } catch (error) {
    console.warn("Failed to load favorite runs", error);
    state.favoriteRuns = new Set(normalizedDefaults);
  }
}

function saveFavoriteRuns() {
  try {
    localStorage.setItem("afm-favorite-runs", JSON.stringify([...state.favoriteRuns]));
  } catch (error) {
    console.warn("Failed to save favorite runs", error);
  }
  schedulePersistentStateSave();
}

function loadRunGroups() {
  try {
    const raw = localStorage.getItem("afm-run-groups");
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
    const normalized = {};
    for (const [runId, groups] of Object.entries(parsed)) {
      if (!Array.isArray(groups)) continue;
      normalized[runId] = [...new Set(groups.map((value) => Number(value)).filter((value) => value >= 1 && value <= 3))].sort();
    }
    state.runGroups = normalized;
  } catch (error) {
    console.warn("Failed to load run groups", error);
  }
}

function saveRunGroups() {
  try {
    localStorage.setItem("afm-run-groups", JSON.stringify(state.runGroups));
  } catch (error) {
    console.warn("Failed to save run groups", error);
  }
  schedulePersistentStateSave();
}

function saveExitPersistSnapshot(payload) {
  try {
    localStorage.setItem(
      EXIT_PERSIST_SNAPSHOT_KEY,
      JSON.stringify({
        dataset_dir: normalizeDatasetPath(state.summary?.dataset_dir || ""),
        saved_at: new Date().toISOString(),
        state: payload && typeof payload === "object" ? payload : {},
      })
    );
  } catch (error) {
    console.warn("Failed to save exit persist snapshot", error);
  }
}

function loadExitPersistSnapshot() {
  try {
    const raw = localStorage.getItem(EXIT_PERSIST_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (error) {
    console.warn("Failed to load exit persist snapshot", error);
    return null;
  }
}

function clearExitPersistSnapshot() {
  try {
    localStorage.removeItem(EXIT_PERSIST_SNAPSHOT_KEY);
  } catch (error) {
    console.warn("Failed to clear exit persist snapshot", error);
  }
}

function applyPersistentStateObject(persisted = {}, defaultFavoriteRuns = [], events = null, options = {}) {
  const restoreWorkspaceState = !!options.restoreWorkspaceState;
  if (Array.isArray(persisted.favorite_runs)) {
    state.favoriteRuns = new Set([
      ...normalizeFavoriteValues(defaultFavoriteRuns, state.summary?.dataset_dir || ""),
      ...normalizeFavoriteValues(persisted.favorite_runs, state.summary?.dataset_dir || ""),
    ]);
  }
  if (persisted.run_notes && typeof persisted.run_notes === "object" && !Array.isArray(persisted.run_notes)) {
    state.runNotes = persisted.run_notes;
  }
  if (persisted.run_groups && typeof persisted.run_groups === "object" && !Array.isArray(persisted.run_groups)) {
    state.runGroups = persisted.run_groups;
  }
  if (restoreWorkspaceState) {
    if (
      persisted.run_spectra_selection &&
      typeof persisted.run_spectra_selection === "object" &&
      !Array.isArray(persisted.run_spectra_selection)
    ) {
      state.runSpectraSelection = persisted.run_spectra_selection;
    }
    if (
      persisted.run_series_selection &&
      typeof persisted.run_series_selection === "object" &&
      !Array.isArray(persisted.run_series_selection)
    ) {
      state.runSeriesSelection = persisted.run_series_selection;
    }
    if (
      persisted.run_spectra_settings &&
      typeof persisted.run_spectra_settings === "object" &&
      !Array.isArray(persisted.run_spectra_settings)
    ) {
      state.runSpectraSettings = persisted.run_spectra_settings;
    }
    if (
      persisted.run_hyper_settings &&
      typeof persisted.run_hyper_settings === "object" &&
      !Array.isArray(persisted.run_hyper_settings)
    ) {
      state.runHyperSettings = persisted.run_hyper_settings;
    }
    if (
      persisted.run_hyper_clicked_traces &&
      typeof persisted.run_hyper_clicked_traces === "object" &&
      !Array.isArray(persisted.run_hyper_clicked_traces)
    ) {
      state.runHyperClickedTraces = Object.fromEntries(
        Object.entries(persisted.run_hyper_clicked_traces).map(([runId, items]) => [
          runId,
          Array.isArray(items) ? items.map((item) => normalizeHyperTraceItem(item)).filter(Boolean) : [],
        ])
      );
      state.hyperClickedTraces = Object.values(persisted.run_hyper_clicked_traces)
        .flat()
        .map((item) => normalizeHyperTraceItem(item))
        .filter((item) => item && typeof item === "object");
    }
    if (Array.isArray(persisted.recent_runs)) {
      state.recentRuns = persisted.recent_runs.map((value) => String(value)).slice(0, RECENT_RUN_LIMIT);
    }
    if (Array.isArray(persisted.selected_dataset_dirs)) {
      state.recentDatasets = [...new Set(persisted.selected_dataset_dirs.map((value) => normalizeDatasetPath(value)).filter(Boolean))];
    } else if (Array.isArray(persisted.recent_datasets)) {
      state.recentDatasets = [...new Set(persisted.recent_datasets.map((value) => normalizeDatasetPath(value)).filter(Boolean))];
    }
  }
  if (Array.isArray(events)) {
    state.activityEvents = events.slice(-400);
  }
  return restoreWorkspaceState ? String(persisted.selected_run_id || "") : "";
}

function buildPersistentStatePayload() {
  const runId = state.selectedRunId;
  const runKey = getRunStateKey(runId);
  if (runId && runKey) {
    const selected = state.selectedSpectraOrder.filter((path) => state.selectedSpectra.has(path));
    state.runSpectraSelection[runKey] = selected;
    state.runSeriesSelection[runKey] = state.selectedSeriesName || "";
    state.runSpectraSettings[runKey] = {
      reference_toggle: !!els.referenceToggle.checked,
      reference_path: String(els.referenceSelect.value || ""),
      reference_offset: Number(els.referenceOffset.value || 0),
      normalize: !!els.normalizeToggle.checked,
      savgol_window: Number(els.savgolWindow.value || 0),
      savgol_poly: Number(els.savgolPoly.value || 1),
      marker_scale: Number(els.markerScale.value || 35),
      view_mode: state.spectraViewMode,
      heatmap_normalize_axis: state.spectraHeatmapNormalizeAxis,
      heatmap_render_mode: state.spectraHeatmapRenderMode,
      heatmap_transpose: !!state.spectraHeatmapTranspose,
    };
    state.runHyperSettings[runKey] = {
      reference_toggle: !!els.hyperReferenceToggle.checked,
      reference_path: String(els.hyperReferenceSelect.value || ""),
      reference_offset: Number(els.hyperReferenceOffset.value || 0),
      normalize: !!els.hyperNormalizeToggle.checked,
      savgol_window: Number(els.hyperSavgolWindow.value || 0),
      savgol_poly: Number(els.hyperSavgolPoly.value || 1),
      line_thickness: sanitizeHyperLineThickness(els.hyperLineThickness?.value || 1),
      selected_path: state.selectedHyperPath || "",
      slice_index: Number.isFinite(state.hyperSlice) ? state.hyperSlice : 0,
      image_selection:
        state.hyperImageSelection && typeof state.hyperImageSelection === "object"
          ? {
              type: state.hyperImageSelection.type === "range" ? "range" : "point",
              targetIndex: Number.isFinite(state.hyperImageSelection.targetIndex) ? state.hyperImageSelection.targetIndex : 0,
              startIndex: Number.isFinite(state.hyperImageSelection.startIndex) ? state.hyperImageSelection.startIndex : 0,
              endIndex: Number.isFinite(state.hyperImageSelection.endIndex) ? state.hyperImageSelection.endIndex : 0,
            }
          : null,
      click_view_mode: state.hyperClickViewMode,
      line_heatmap_source: state.hyperLineHeatmapSource,
      line_heatmap_normalize_axis: state.hyperLineHeatmapNormalizeAxis,
      line_heatmap_render_mode: state.hyperLineHeatmapRenderMode,
      line_heatmap_transpose: !!state.hyperLineHeatmapTranspose,
    };
    const currentHyper = state.hyperClickedTraces
      .filter((item) => item.run_id === runId)
      .map((item) => ({
        run_id: runId,
        path: item.path,
        kind: item.kind || "point",
        lineId: item.lineId || "",
        lineIndex: Number.isFinite(item.lineIndex) ? item.lineIndex : null,
        lineSampleCount: Number.isFinite(item.lineSampleCount) ? item.lineSampleCount : null,
        lineThickness: Number.isFinite(item.lineThickness) ? item.lineThickness : null,
        lineAverageCount: Number.isFinite(item.lineAverageCount) ? item.lineAverageCount : null,
        lineSourceCount: Number.isFinite(item.lineSourceCount) ? item.lineSourceCount : null,
        normalizedPosition: Number.isFinite(item.normalizedPosition) ? item.normalizedPosition : null,
        distancePx: Number.isFinite(item.distancePx) ? item.distancePx : null,
        distancePhysical: Number.isFinite(item.distancePhysical) ? item.distancePhysical : null,
        distanceUnit: item.distanceUnit || "",
        label: item.label,
        pixelX: item.pixelX,
        pixelY: item.pixelY,
        x: Array.isArray(item.x) ? item.x : [],
        y: Array.isArray(item.y) ? item.y : [],
      }));
    state.runHyperClickedTraces[runKey] = currentHyper;
  }
  return {
    favorite_runs: [...state.favoriteRuns],
    run_notes: state.runNotes,
    run_groups: state.runGroups,
    run_spectra_selection: state.runSpectraSelection,
    run_series_selection: state.runSeriesSelection,
    run_spectra_settings: state.runSpectraSettings,
    run_hyper_settings: state.runHyperSettings,
    run_hyper_clicked_traces: state.runHyperClickedTraces,
    recent_runs: state.recentRuns.slice(0, RECENT_RUN_LIMIT),
    selected_dataset_dirs: state.recentDatasets.slice(),
    recent_datasets: state.recentDatasets.slice(),
    selected_run_id: state.selectedRunId || "",
  };
}

function snapshotCurrentRunSelections() {
  const runId = state.selectedRunId;
  if (!runId) return;
  setRunScopedValue(
    state.runSpectraSelection,
    runId,
    state.selectedSpectraOrder.filter((path) => state.selectedSpectra.has(path))
  );
  setRunScopedValue(state.runSeriesSelection, runId, state.selectedSeriesName || "");
  schedulePersistentStateSave();
}

function snapshotCurrentRunSpectraSettings() {
  const runId = state.selectedRunId;
  if (!runId) return;
  setRunScopedValue(state.runSpectraSettings, runId, {
    reference_toggle: !!els.referenceToggle.checked,
    reference_path: String(els.referenceSelect.value || ""),
    reference_offset: Number(els.referenceOffset.value || 0),
    normalize: !!els.normalizeToggle.checked,
    savgol_window: Number(els.savgolWindow.value || 0),
    savgol_poly: Number(els.savgolPoly.value || 1),
    marker_scale: Number(els.markerScale.value || 35),
    view_mode: state.spectraViewMode,
    heatmap_normalize_axis: state.spectraHeatmapNormalizeAxis,
    heatmap_render_mode: state.spectraHeatmapRenderMode,
    heatmap_transpose: !!state.spectraHeatmapTranspose,
  });
  schedulePersistentStateSave();
}

function applyRunSpectraSettings(runId, datasetDir = state.summary?.dataset_dir || "") {
  const settings = getRunScopedValue(state.runSpectraSettings, runId, datasetDir) || {};
  els.referenceToggle.checked = !!settings.reference_toggle;
  els.referenceOffset.value = String(Number(settings.reference_offset ?? 0));
  els.normalizeToggle.checked = !!settings.normalize;
  els.savgolWindow.value = String(Number(settings.savgol_window ?? 2));
  els.savgolPoly.value = String(Number(settings.savgol_poly ?? 1));
  els.markerScale.value = String(Number(settings.marker_scale ?? 35));
  els.markerScaleValue.textContent = `${Math.round(Number(settings.marker_scale ?? 35))}%`;
  state.spectraViewMode = settings.view_mode === "heatmap" ? "heatmap" : "spectra";
  state.spectraHeatmapNormalizeAxis = ["x", "y"].includes(settings.heatmap_normalize_axis) ? settings.heatmap_normalize_axis : "none";
  state.spectraHeatmapRenderMode = settings.heatmap_render_mode === "contourf" ? "contourf" : "pcolormesh";
  state.spectraHeatmapTranspose = !!settings.heatmap_transpose;
}

function snapshotCurrentRunHyperSettings() {
  const runId = state.selectedRunId;
  if (!runId) return;
  setRunScopedValue(state.runHyperSettings, runId, {
    reference_toggle: !!els.hyperReferenceToggle.checked,
    reference_path: String(els.hyperReferenceSelect.value || ""),
    reference_offset: Number(els.hyperReferenceOffset.value || 0),
    normalize: !!els.hyperNormalizeToggle.checked,
    savgol_window: Number(els.hyperSavgolWindow.value || 0),
    savgol_poly: Number(els.hyperSavgolPoly.value || 1),
    line_thickness: sanitizeHyperLineThickness(els.hyperLineThickness?.value || 1),
    selected_path: state.selectedHyperPath || "",
    slice_index: Number.isFinite(state.hyperSlice) ? state.hyperSlice : 0,
    image_selection:
      state.hyperImageSelection && typeof state.hyperImageSelection === "object"
        ? {
            type: state.hyperImageSelection.type === "range" ? "range" : "point",
            targetIndex: Number.isFinite(state.hyperImageSelection.targetIndex) ? state.hyperImageSelection.targetIndex : 0,
            startIndex: Number.isFinite(state.hyperImageSelection.startIndex) ? state.hyperImageSelection.startIndex : 0,
            endIndex: Number.isFinite(state.hyperImageSelection.endIndex) ? state.hyperImageSelection.endIndex : 0,
          }
        : null,
    click_view_mode: state.hyperClickViewMode,
    line_heatmap_source: state.hyperLineHeatmapSource,
    line_heatmap_normalize_axis: state.hyperLineHeatmapNormalizeAxis,
    line_heatmap_render_mode: state.hyperLineHeatmapRenderMode,
    line_heatmap_transpose: !!state.hyperLineHeatmapTranspose,
  });
  schedulePersistentStateSave();
}

function snapshotCurrentRunHyperClickedTraces() {
  const runId = state.selectedRunId;
  if (!runId) return;
  setRunScopedValue(
    state.runHyperClickedTraces,
    runId,
    state.hyperClickedTraces
      .filter((item) => item.run_id === runId)
      .map((item) => ({
        run_id: runId,
        path: item.path,
        kind: item.kind || "point",
        lineId: item.lineId || "",
        lineIndex: Number.isFinite(item.lineIndex) ? item.lineIndex : null,
        lineSampleCount: Number.isFinite(item.lineSampleCount) ? item.lineSampleCount : null,
        lineThickness: Number.isFinite(item.lineThickness) ? item.lineThickness : null,
        lineAverageCount: Number.isFinite(item.lineAverageCount) ? item.lineAverageCount : null,
        lineSourceCount: Number.isFinite(item.lineSourceCount) ? item.lineSourceCount : null,
        normalizedPosition: Number.isFinite(item.normalizedPosition) ? item.normalizedPosition : null,
        distancePx: Number.isFinite(item.distancePx) ? item.distancePx : null,
        distancePhysical: Number.isFinite(item.distancePhysical) ? item.distancePhysical : null,
        distanceUnit: item.distanceUnit || "",
        label: item.label,
        pixelX: item.pixelX,
        pixelY: item.pixelY,
        x: Array.isArray(item.x) ? item.x : [],
        y: Array.isArray(item.y) ? item.y : [],
      }))
  );
  schedulePersistentStateSave();
}

function applyRunHyperSettings(runId, datasetDir = state.summary?.dataset_dir || "") {
  const settings = getRunScopedValue(state.runHyperSettings, runId, datasetDir) || {};
  els.hyperReferenceToggle.checked = !!settings.reference_toggle;
  els.hyperReferenceOffset.value = String(Number(settings.reference_offset ?? 0));
  els.hyperNormalizeToggle.checked = !!settings.normalize;
  els.hyperSavgolWindow.value = String(Number(settings.savgol_window ?? 2));
  els.hyperSavgolPoly.value = String(Number(settings.savgol_poly ?? 1));
  if (els.hyperLineThickness) {
    els.hyperLineThickness.value = String(sanitizeHyperLineThickness(settings.line_thickness ?? 1));
  }
  state.hyperClickViewMode = settings.click_view_mode === "heatmap" ? "heatmap" : "spectra";
  state.hyperLineHeatmapSource = String(settings.line_heatmap_source || "");
  state.hyperLineHeatmapNormalizeAxis = ["x", "y"].includes(settings.line_heatmap_normalize_axis) ? settings.line_heatmap_normalize_axis : "none";
  state.hyperLineHeatmapRenderMode = settings.line_heatmap_render_mode === "contourf" ? "contourf" : "pcolormesh";
  state.hyperLineHeatmapTranspose = !!settings.line_heatmap_transpose;
  state.selectedHyperPath = settings.selected_path ? String(settings.selected_path) : state.selectedHyperPath;
  state.hyperSlice = Math.max(0, Math.round(Number(settings.slice_index ?? state.hyperSlice ?? 0)));
  if (settings.image_selection && typeof settings.image_selection === "object") {
    const selectionType = settings.image_selection.type === "range" ? "range" : "point";
    const targetIndex = Math.max(0, Math.round(Number(settings.image_selection.targetIndex || 0)));
    const startIndex = Math.max(0, Math.round(Number(settings.image_selection.startIndex ?? targetIndex)));
    const endIndex = Math.max(0, Math.round(Number(settings.image_selection.endIndex ?? targetIndex)));
    state.hyperImageSelection = {
      type: selectionType,
      targetIndex,
      startIndex: Math.min(startIndex, endIndex),
      endIndex: Math.max(startIndex, endIndex),
    };
    state.hyperAutoSelectPeakSlice = false;
  } else {
    state.hyperImageSelection = null;
    state.hyperAutoSelectPeakSlice = true;
  }
  if (els.hyperLineHeatmapNormalize) {
    els.hyperLineHeatmapNormalize.value = state.hyperLineHeatmapNormalizeAxis;
  }
  if (els.hyperLineHeatmapRenderMode) {
    els.hyperLineHeatmapRenderMode.value = state.hyperLineHeatmapRenderMode;
  }
  if (els.hyperLineHeatmapTransposeButton) {
    els.hyperLineHeatmapTransposeButton.classList.toggle("active", !!state.hyperLineHeatmapTranspose);
  }
}

function schedulePersistentStateSave() {
  persistStateDirty = true;
}

function nowKstTimestamp() {
  const formatted = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
  return `${formatted} KST`;
}

async function flushPersistentStateSave(useKeepalive = false) {
  if (!persistStateDirty) return;
  const nextState = buildPersistentStatePayload();
  saveExitPersistSnapshot(nextState);
  const payload = { state: nextState };
  if (useKeepalive && postJsonBeacon("/api/persistent-state", payload)) {
    persistStateDirty = false;
    return;
  }
  try {
    await postJson("/api/persistent-state", payload, { keepalive: useKeepalive });
    persistStateDirty = false;
    clearExitPersistSnapshot();
  } catch (error) {
    console.warn("Failed to save persistent state", error);
  }
}

function formatActivityLabel(event) {
  const action = String(event?.action || "");
  if (action === "select_run") return "Run selected";
  if (action === "toggle_favorite") return "Favorite changed";
  if (action === "set_run_group") return "Group updated";
  if (action === "edit_run_note") return "Note edited";
  if (action === "set_dataset") return "Dataset changed";
  return action || "Activity";
}

function formatKstTimestamp(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (text.endsWith(" KST")) return text;
  const parsed = new Date(text);
  if (Number.isFinite(parsed.getTime())) {
    const formatted = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(parsed);
    return `${formatted} KST`;
  }
  return text.replace("T", " ").replace(/\+\d{2}:\d{2}$/, "").replace(/Z$/, " UTC");
}

function sanitizeDownloadPart(value, fallback = "viewer") {
  const text = String(value || "").trim();
  if (!text) return fallback;
  return text.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "") || fallback;
}

function buildViewerLogPayload() {
  return {
    format: "afm-quick-viewer-log",
    version: "0.9.0",
    exported_at: new Date().toISOString(),
    dataset_dir: state.summary?.dataset_dir || "",
    selected_dataset_dirs: state.recentDatasets.slice(),
    multi_run_entries: state.multiRunEntries.slice(0, MULTI_RUN_LIMIT),
    session_state: buildSessionStatePayload(),
    persistent_state: buildPersistentStatePayload(),
    ui_preferences: {
      theme: state.selectedTheme,
      plot_bg: state.selectedPlotBg,
      image_colormap: state.selectedImageColormap,
      spectrum_colormap: state.selectedSpectrumColormap,
      invert_image_colormap: !!state.invertImageColormap,
      invert_spectrum_colormap: !!state.invertSpectrumColormap,
      promoted_channels: [...state.promotedChannels],
    },
    activity_events: state.activityEvents.slice(-400),
  };
}

async function downloadJsonFile(payload, fileName, button = null) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  await saveBlob(blob, fileName, button);
}

async function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Failed to read file"));
    reader.readAsText(file);
  });
}

function applyViewerPreferences(preferences = {}) {
  if (preferences.theme && THEMES[preferences.theme]) {
    state.selectedTheme = preferences.theme;
    els.themeSelect.value = state.selectedTheme;
    applyTheme(state.selectedTheme);
  }
  if (preferences.plot_bg && PLOT_BACKGROUNDS[preferences.plot_bg]) {
    state.selectedPlotBg = preferences.plot_bg;
    els.plotBgSelect.value = state.selectedPlotBg;
    updatePlotCanvasSurface();
    try {
      localStorage.setItem("afm-plot-bg", state.selectedPlotBg);
    } catch (error) {
      console.warn("Failed to save plot background", error);
    }
  }
  if (preferences.image_colormap && Array.from(els.imageColormapSelect.options).some((item) => item.value === preferences.image_colormap)) {
    state.selectedImageColormap = preferences.image_colormap;
    els.imageColormapSelect.value = state.selectedImageColormap;
    try {
      localStorage.setItem("afm-image-colormap", state.selectedImageColormap);
    } catch (error) {
      console.warn("Failed to save image colormap", error);
    }
  }
  if (
    preferences.spectrum_colormap &&
    Array.from(els.spectrumColormapSelect.options).some((item) => item.value === preferences.spectrum_colormap)
  ) {
    state.selectedSpectrumColormap = preferences.spectrum_colormap;
    els.spectrumColormapSelect.value = state.selectedSpectrumColormap;
    try {
      localStorage.setItem("afm-spectrum-colormap", state.selectedSpectrumColormap);
    } catch (error) {
      console.warn("Failed to save spectrum colormap", error);
    }
  }
  state.invertImageColormap = !!preferences.invert_image_colormap;
  state.invertSpectrumColormap = !!preferences.invert_spectrum_colormap;
  els.invertImageColormap.checked = state.invertImageColormap;
  els.invertSpectrumColormap.checked = state.invertSpectrumColormap;
  try {
    localStorage.setItem("afm-invert-image-colormap", state.invertImageColormap ? "1" : "0");
    localStorage.setItem("afm-invert-spectrum-colormap", state.invertSpectrumColormap ? "1" : "0");
  } catch (error) {
    console.warn("Failed to save invert colormap", error);
  }
  if (Array.isArray(preferences.promoted_channels)) {
    state.promotedChannels = new Set(preferences.promoted_channels.map((value) => String(value)));
    savePromotedChannels();
  }
}

async function applyViewerLogPayload(payload) {
  const datasetDir = normalizeDatasetPath(payload?.dataset_dir || payload?.session_state?.datasetDir || "");
  const multiRunEntries = Array.isArray(payload?.multi_run_entries)
    ? payload.multi_run_entries
    : Array.isArray(payload?.session_state?.multiRunEntries)
      ? payload.session_state.multiRunEntries
      : Array.isArray(payload?.multi_dataset_dirs)
        ? payload.multi_dataset_dirs.map((value) => ({ datasetDir: value, runId: String(payload?.session_state?.selectedRunId || "") }))
        : [];
  const selectedDatasetDirs = Array.isArray(payload?.selected_dataset_dirs)
    ? payload.selected_dataset_dirs
    : Array.isArray(payload?.session_state?.selectedDatasetDirs)
      ? payload.session_state.selectedDatasetDirs
      : Array.isArray(payload?.persistent_state?.selected_dataset_dirs)
        ? payload.persistent_state.selected_dataset_dirs
        : Array.isArray(payload?.persistent_state?.recent_datasets)
          ? payload.persistent_state.recent_datasets
          : [];

  setMultiDatasets(multiRunEntries);
  state.recentDatasets = [...new Set(selectedDatasetDirs.map((value) => normalizeDatasetPath(value)).filter(Boolean))];
  saveRecentDatasets();
  pruneMultiEntriesToManagedDatasets();
  renderMultiDatasets();
  renderRecentDatasets();
  applyViewerPreferences(payload?.ui_preferences || {});

  if (datasetDir && normalizeDatasetPath(state.summary?.dataset_dir) !== datasetDir) {
    await loadDataset(datasetDir, false);
  }

  const defaultFavorites = state.summary?.runs?.filter((run) => run.favorite).map((run) => run.id) || [];
  const importedRunId = payload?.persistent_state
    ? applyPersistentStateObject(payload.persistent_state, defaultFavorites, payload.activity_events, { restoreWorkspaceState: true })
    : "";
  renderRecentDatasets();
  renderRecentRuns();
  updateGroupFilterButtons();

  if (payload?.session_state && typeof payload.session_state === "object") {
    applySessionState(payload.session_state);
  }

  const preferredRunId = String(payload?.session_state?.selectedRunId || importedRunId || "");
  if (preferredRunId && state.summary?.runs?.some((run) => run.id === preferredRunId)) {
    state.selectedRunId = preferredRunId;
    const run = getSelectedRun();
    const available = new Set((run?.spectra || []).map((item) => item.path));
    const savedValue = getRunScopedValue(state.runSpectraSelection, preferredRunId, state.summary?.dataset_dir || "");
    const saved = Array.isArray(savedValue) ? savedValue : [];
    const restored = saved.filter((path) => available.has(path));
    const initialSpectra = restored.length ? restored : run?.spectra.slice(0, 3).map((item) => item.path) || [];
    state.selectedSpectra = new Set(initialSpectra);
    state.selectedSpectraOrder = initialSpectra.slice();
    state.selectedSeriesName = String(getRunScopedValue(state.runSeriesSelection, preferredRunId, state.summary?.dataset_dir || "") || "");
    applyRunSpectraSettings(preferredRunId, state.summary?.dataset_dir || "");
    applyRunHyperSettings(preferredRunId, state.summary?.dataset_dir || "");
    const restoredHyperTraceValue = getRunScopedValue(state.runHyperClickedTraces, preferredRunId, state.summary?.dataset_dir || "");
    const restoredHyperTraces = Array.isArray(restoredHyperTraceValue)
      ? restoredHyperTraceValue.map((item) => normalizeHyperTraceItem(item)).filter(Boolean)
      : [];
    state.hyperClickedTraces = restoredHyperTraces;
  }

  saveRecentDatasets();
  saveMultiDatasets();
  saveRunNotes();
  saveRunGroups();
  saveFavoriteRuns();
  saveSessionState();
  await flushPersistentStateSave();
  await renderAll();
}

function renderRunActivity(runId = state.selectedRunId) {
  if (!els.runActivity) return;
  const filtered = state.activityEvents
    .filter((event) => !runId || !event?.run_id || event.run_id === runId)
    .slice(-ACTIVITY_PREVIEW_LIMIT)
    .reverse();
  if (!filtered.length) {
    els.runActivity.innerHTML = `<p class="muted compact">No recent activity.</p>`;
    return;
  }
  const html = filtered
    .map((event) => {
      const when = formatKstTimestamp(event.timestamp || "");
      const details = event?.details?.text ? ` • ${event.details.text}` : "";
      const runTag = event?.run_id ? ` [${event.run_id}]` : "";
      return `<div class="activity-row"><span class="activity-time">${when}</span><span class="activity-text">${formatActivityLabel(event)}${runTag}${details}</span></div>`;
    })
    .join("");
  els.runActivity.innerHTML = html;
}

async function addPersistentEvent(action, runId = state.selectedRunId, details = {}) {
  const event = {
    timestamp: nowKstTimestamp(),
    action,
    run_id: runId || "",
    details: details && typeof details === "object" ? details : {},
  };
  state.activityEvents.push(event);
  state.activityEvents = state.activityEvents.slice(-400);
  renderRunActivity();
  try {
    await postJson("/api/persistent-event", {
      action,
      run_id: runId || "",
      details: details && typeof details === "object" ? details : {},
    });
  } catch (error) {
    console.warn("Failed to append persistent event", error);
  }
}

async function loadPersistentState(defaultFavoriteRuns = [], options = {}) {
  let persisted = {};
  let serverUpdatedAt = "";
  try {
    const payload = await fetchJson("/api/persistent-state");
    persisted = payload?.state && typeof payload.state === "object" ? payload.state : {};
    serverUpdatedAt = String(payload?.updated_at || "");
  } catch (error) {
    console.warn("Failed to load persistent state", error);
  }
  const datasetDir = normalizeDatasetPath(state.summary?.dataset_dir || "");
  const exitSnapshot = loadExitPersistSnapshot();
  const snapshotDatasetDir = normalizeDatasetPath(exitSnapshot?.dataset_dir || "");
  const snapshotSavedAt = Date.parse(String(exitSnapshot?.saved_at || ""));
  const serverUpdatedMs = Date.parse(serverUpdatedAt);
  let preferredState = persisted;
  if (
    exitSnapshot &&
    snapshotDatasetDir &&
    datasetDir &&
    snapshotDatasetDir === datasetDir &&
    exitSnapshot.state &&
    typeof exitSnapshot.state === "object" &&
    (!Number.isFinite(serverUpdatedMs) || (Number.isFinite(snapshotSavedAt) && snapshotSavedAt >= serverUpdatedMs))
  ) {
    preferredState = exitSnapshot.state;
    persistStateDirty = true;
  } else if (
    exitSnapshot &&
    snapshotDatasetDir &&
    datasetDir &&
    snapshotDatasetDir === datasetDir &&
    Number.isFinite(serverUpdatedMs) &&
    Number.isFinite(snapshotSavedAt) &&
    snapshotSavedAt < serverUpdatedMs
  ) {
    clearExitPersistSnapshot();
  }
  return applyPersistentStateObject(preferredState, defaultFavoriteRuns, null, {
    restoreWorkspaceState: !!options.restoreWorkspaceState,
  });
}

function getRunGroups(runId) {
  const groups = getRunScopedValue(state.runGroups, runId, state.summary?.dataset_dir || "");
  return Array.isArray(groups) ? groups : [];
}

function runHasGroup(runId, groupId) {
  return getRunGroups(runId).includes(groupId);
}

function setRunGroupSelection(runId, groupId, checked) {
  const current = new Set(getRunGroups(runId));
  if (checked) current.add(groupId);
  else current.delete(groupId);
  const next = [...current].sort();
  setRunScopedValue(state.runGroups, runId, next, state.summary?.dataset_dir || "");
  saveRunGroups();
  void addPersistentEvent("set_run_group", runId, { text: `Group ${groupId} ${checked ? "on" : "off"}` });
}

function updateGroupFilterButtons() {
  els.groupFilterButtons.forEach((button, index) => {
    const groupId = index + 1;
    button.classList.toggle("active", state.activeGroupFilter === groupId);
  });
  if (els.multiFilterButton) {
    els.multiFilterButton.classList.toggle("active", state.activeMultiFilter);
  }
}

function updateRunGroupChecks(run) {
  const groups = run ? new Set(getRunGroups(run.id)) : new Set();
  els.runGroupChecks.forEach((input, index) => {
    const groupId = index + 1;
    input.checked = run ? groups.has(groupId) : false;
    input.disabled = !run;
  });
}

function updateMultiRunButton() {
  if (!els.addRunToMultiButton) return;
  const datasetDir = state.summary?.dataset_dir || "";
  const run = getSelectedRun();
  if (!run || !datasetDir) {
    if (els.multiBadge) els.multiBadge.classList.add("hidden");
    els.addRunToMultiButton.textContent = "Add to Multi";
    els.addRunToMultiButton.disabled = true;
    return;
  }
  const active = isMultiRunSelected(datasetDir, run.id);
  if (els.multiBadge) els.multiBadge.classList.toggle("hidden", !active);
  els.addRunToMultiButton.textContent = active ? "Remove from Multi" : "Add to Multi";
  els.addRunToMultiButton.disabled = false;
  els.addRunToMultiButton.classList.toggle("active", active);
}

function isTopography(item) {
  return (item.display_name || item.name || "").toLowerCase().startsWith("topography");
}

function isPiFM(item) {
  return (item.display_name || item.name || "").toLowerCase().startsWith("pifm");
}

function isPhase(item) {
  return (item.display_name || item.name || "").toLowerCase().startsWith("phase");
}

function isPowerSpectrumRecord(item) {
  const name = (item?.name || item?.display_name || "").toLowerCase();
  return name.includes("powerspectrum");
}

function getImageChannelLabel(item) {
  return String(item?.display_name || item?.name || "").trim();
}

function isHiddenArtifactItem(item) {
  const name = String(item?.name || "").trim();
  const label = getImageChannelLabel(item);
  return name.startsWith(".") || label.startsWith(".");
}

function getRepresentativeImageCandidates(run) {
  const combined = [...(run?.primary_images || []), ...(run?.hidden_images || [])];
  const seen = new Set();
  return combined.filter((item) => {
    if (isHiddenArtifactItem(item)) return false;
    const label = getImageChannelLabel(item);
    if (!label || seen.has(label)) return false;
    seen.add(label);
    return true;
  });
}

function getRepresentativeImageForRun(run, preferredChannel = "") {
  const candidates = getRepresentativeImageCandidates(run);
  const preferred = String(preferredChannel || "").trim();
  if (preferred) {
    const matched = candidates.find((item) => getImageChannelLabel(item) === preferred);
    if (matched) return matched;
  }
  const topoCandidate = candidates.find((item) => isTopography(item));
  if (topoCandidate) return topoCandidate;
  const pifmCandidate = candidates.find((item) => isPiFM(item));
  if (pifmCandidate) return pifmCandidate;
  return getVisibleMainImages(run)[0] || run?.primary_images?.[0] || run?.hidden_images?.[0] || candidates[0] || null;
}

function getGalleryChannelKey(label) {
  return String(label || "").trim();
}

function getGalleryPreviewCacheKey(item, datasetDir = "") {
  return `${normalizeDatasetPath(datasetDir || state.summary?.dataset_dir || "")}::${String(item?.path || "").trim()}`;
}

async function getGalleryProcessedPreview(item, datasetDir = "") {
  const cacheKey = getGalleryPreviewCacheKey(item, datasetDir);
  const cached = state.galleryPreviewCache.get(cacheKey);
  if (cached) return cached;
  const preview = await getIntPreview(item.path, datasetDir);
  const processed = processPreviewValues(item, preview);
  const size = computeDisplayBox(item, {
    maxWidth: 560,
    maxHeight: 560,
    minWidth: 92,
    minHeight: 92,
  });
  const result = { processed, width: size.width, height: size.height };
  state.galleryPreviewCache.set(cacheKey, result);
  return result;
}

function getGalleryAvailableChannels() {
  const channelSet = new Set();
  for (const run of state.summary?.runs || []) {
    for (const item of getRepresentativeImageCandidates(run)) {
      const key = getGalleryChannelKey(getImageChannelLabel(item));
      if (key) channelSet.add(key);
    }
  }
  const channels = [...channelSet];
  channels.sort((a, b) => {
    const priorityOf = (value) => {
      const lowered = value.toLowerCase();
      if (lowered.startsWith("topography")) return 0;
      if (lowered.startsWith("pifm")) return 1;
      if (lowered.startsWith("phase")) return 2;
      return 100;
    };
    const directionOf = (value) => {
      if (value.includes("Fwd")) return 0;
      if (value.includes("Bwd")) return 1;
      return 2;
    };
    const rankA = priorityOf(a);
    const rankB = priorityOf(b);
    if (rankA !== rankB) return rankA - rankB;
    const dirA = directionOf(a);
    const dirB = directionOf(b);
    if (dirA !== dirB) return dirA - dirB;
    return a.localeCompare(b);
  });
  return channels;
}

function getDefaultGalleryChannels(availableChannels = []) {
  const defaults = [];
  ["topography", "pifm", "phase"].forEach((prefix) => {
    const match = availableChannels.find((channel) => channel.toLowerCase().startsWith(prefix));
    if (match && !defaults.includes(match)) {
      defaults.push(match);
    }
  });
  availableChannels.forEach((channel) => {
    if (defaults.length >= GALLERY_CHANNEL_LIMIT) return;
    if (!defaults.includes(channel)) defaults.push(channel);
  });
  return defaults.slice(0, GALLERY_CHANNEL_LIMIT);
}

function syncGallerySelectedChannels(availableChannels = getGalleryAvailableChannels()) {
  const desiredCount = Math.min(
    GALLERY_CHANNEL_LIMIT,
    availableChannels.length,
    Math.max(1, state.gallerySelectedChannels.length || GALLERY_CHANNEL_LIMIT)
  );
  let selected = state.gallerySelectedChannels.filter((channel) => availableChannels.includes(channel)).slice(0, GALLERY_CHANNEL_LIMIT);
  if (!selected.length) {
    selected = getDefaultGalleryChannels(availableChannels);
  }
  availableChannels.forEach((channel) => {
    if (selected.length >= desiredCount) return;
    if (!selected.includes(channel)) selected.push(channel);
  });
  state.gallerySelectedChannels = selected.slice(0, GALLERY_CHANNEL_LIMIT);
  return state.gallerySelectedChannels;
}

function getCurrentRunQuery() {
  return String(els.runSearch?.value || "")
    .trim()
    .toLowerCase();
}

function compareRunOrder(a, b) {
  if (state.favoriteSort) {
    const favoriteDifference = Number(isFavoriteRun(b.id)) - Number(isFavoriteRun(a.id));
    if (favoriteDifference) return favoriteDifference;
  }
  if (state.runSortOrder !== "name") {
    const timeKey = (run) => /^\d{4}-\d{2}-\d{2}, \d{2}:\d{2}$/.test(run.recorded_at || "") ? run.recorded_at : "";
    const aTime = timeKey(a), bTime = timeKey(b);
    if (!!aTime !== !!bTime) return aTime ? -1 : 1;
    if (aTime !== bTime) return aTime.localeCompare(bTime) * (state.runSortOrder === "time-desc" ? -1 : 1);
  }
  return a.id.localeCompare(b.id);
}

function getFilteredRuns() {
  const query = getCurrentRunQuery();
  const sourceRuns = Array.isArray(state.summary?.runs) ? state.summary.runs : [];
  let runs = sourceRuns.filter((run) => run.id.toLowerCase().includes(query));
  if (state.activeGroupFilter != null) {
    runs = runs.filter((run) => runHasGroup(run.id, state.activeGroupFilter));
  }
  if (state.activeMultiFilter) {
    const datasetDir = state.summary?.dataset_dir || "";
    runs = runs.filter((run) => isMultiRunSelected(datasetDir, run.id));
  }
  if (state.favoriteSort || state.runSortOrder !== "name") {
    runs = runs.slice().sort(compareRunOrder);
  }
  return runs;
}

function refreshRunBrowserViews({ scrollToTop = false } = {}) {
  renderRunList({ scrollToTop });
  if (state.selectedTab === "gallery") {
    void renderGalleryBrowserPanel({ scrollToTop });
  }
}

function getGalleryPreviewSlots(run) {
  const candidates = [...(run?.primary_images || []), ...(run?.hidden_images || [])];
  const selectedChannels = syncGallerySelectedChannels();
  return selectedChannels.map((channel) => {
    const exactMatches = candidates.filter((item) => getGalleryChannelKey(getImageChannelLabel(item)) === channel);
    exactMatches.sort((a, b) => {
      const directionRank = (value) => {
        if (value?.direction === "Fwd") return 0;
        if (value?.direction === "Bwd") return 1;
        return 2;
      };
      const byDirection = directionRank(a) - directionRank(b);
      if (byDirection !== 0) return byDirection;
      return String(a?.name || "").localeCompare(String(b?.name || ""));
    });
    return {
      channel,
      item: exactMatches[0] || null,
    };
  });
}

function buildGallerySummaryText(runCount) {
  if (!state.summary?.dataset_dir) {
    return "No folder selected.";
  }
  const datasetLabel = getDatasetLabel(state.summary.dataset_dir);
  const filterBits = [];
  if (getCurrentRunQuery()) filterBits.push(`Search "${els.runSearch.value.trim()}"`);
  if (state.favoriteSort) filterBits.push("Favorites first");
  if (state.activeGroupFilter != null) filterBits.push(`Group ${state.activeGroupFilter}`);
  if (state.activeMultiFilter) filterBits.push("Multi only");
  const suffix = filterBits.length ? ` • ${filterBits.join(" • ")}` : "";
  return `${datasetLabel} • ${runCount} runs visible • ${syncGallerySelectedChannels().length} preview channels${suffix}`;
}

function getCompactSpectrumLabel(name) {
  const raw = String(name || "");
  const direct = raw.match(/(?:afmspectrum|powerspectrum|delaylim_spectrum)[^\d]*(\d{2,})/i);
  if (direct?.[1]) return direct[1];
  const fallback = raw.match(/(\d{4,})(?!.*\d)/);
  if (fallback?.[1]) return fallback[1];
  const stripped = raw.replace(/^PtSe\d+_?/, "");
  return stripped.length > 20 ? stripped.slice(-20) : stripped;
}

function isPiFMSpectrumSeries(name) {
  const lowered = (name || "").toLowerCase();
  return lowered.includes("pif") || lowered.includes("pifm");
}

function getSelectedRun() {
  if (!state.summary) return null;
  return state.summary.runs.find((run) => run.id === state.selectedRunId) || null;
}

async function fetchSummaryForDataset(datasetDir) {
  const normalized = normalizeDatasetPath(datasetDir);
  const url = normalized ? `/api/summary?dir=${encodeURIComponent(normalized)}` : "/api/summary";
  return fetchJson(url);
}

async function refreshMultiSummaries() {
  const allowed = new Set(state.recentDatasets.map((path) => normalizeDatasetPath(path)).filter(Boolean));
  const datasetDirs = [...new Set(state.multiRunEntries.map((entry) => normalizeDatasetPath(entry.datasetDir)).filter((dir) => dir && allowed.has(dir)))];
  if (!datasetDirs.length) {
    state.multiSummaries = {};
    return;
  }
  const nextSummaries = {};
  const missingDirs = [];
  for (const datasetDir of datasetDirs) {
    if (normalizeDatasetPath(state.summary?.dataset_dir || "") === datasetDir && state.summary) {
      nextSummaries[datasetDir] = state.summary;
      continue;
    }
    const cached = state.multiSummaries[datasetDir];
    if (cached) {
      nextSummaries[datasetDir] = cached;
      continue;
    }
    missingDirs.push(datasetDir);
  }
  if (missingDirs.length) {
    const summaries = await Promise.all(missingDirs.map((datasetDir) => fetchSummaryForDataset(datasetDir)));
    summaries.forEach((summary) => {
      nextSummaries[normalizeDatasetPath(summary.dataset_dir)] = summary;
    });
  }
  state.multiSummaries = nextSummaries;
}

async function loadSummary(preferredRunId = null, options = {}) {
  state.summary = await fetchJson("/api/summary");
  const defaultFavorites = state.summary.runs.filter((run) => run.favorite).map((run) => run.id);
  loadFavoriteRunsFromStorage(defaultFavorites);
  const persistedSelectedRunId = await loadPersistentState(defaultFavorites, {
    restoreWorkspaceState: !!options.restoreWorkspaceState,
  });
  els.datasetMeta.innerHTML = `
    <span class="dataset-count">${state.summary.run_count} runs detected</span>
    <span class="dataset-dir">${state.summary.dataset_dir}</span>
  `;
  if (state.summary.plan_issues?.length) {
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = `${state.summary.plan_issues.length} Plans could not be loaded`;
    details.append(summary);
    for (const issue of state.summary.plan_issues) {
      const message = document.createElement("p");
      message.textContent = issue;
      details.append(message);
    }
    els.datasetMeta.append(details);
  }
  els.datasetPath.value = state.summary.dataset_dir;
  renderRecentDatasets();
  renderFolderManager();
  renderRecentRuns();

  if (state.summary.runs.length) {
    const preferredRun =
      state.summary.runs.find((run) => run.id === persistedSelectedRunId) ||
      state.summary.runs.find((run) => run.id === preferredRunId) ||
      state.summary.runs.find((run) => run.id === state.selectedRunId) ||
      state.summary.runs.find((run) => run.spectrum_count > 0) ||
      state.summary.runs[0];
    selectRun(preferredRun.id);
  } else {
    state.selectedRunId = null;
    state.selectedSpectra = new Set();
    state.selectedSpectraOrder = [];
    state.selectedSeriesName = "";
    state.selectedHyperPath = null;
    state.selectedMarkerImagePath = "";
    await renderAll();
  }
  saveSessionState();
}

async function loadDataset(path, keepSession = false) {
  const target = (path || "").trim();
  if (!target) return;
  const previousSelectedRunId = state.selectedRunId;
  snapshotCurrentRunHyperSettings();
  snapshotCurrentRunHyperClickedTraces();
  snapshotCurrentRunSpectraSettings();
  snapshotCurrentRunSelections();
  await flushPersistentStateSave();
  await fetchJson(`/api/set-dataset?dir=${encodeURIComponent(target)}`);
  void addPersistentEvent("set_dataset", "", { text: target });
  // Reset run grouping filter when switching dataset folders.
  state.activeGroupFilter = null;
  state.textCache.clear();
  state.intCache.clear();
  state.hyperTraceCache.clear();
  state.hyperPreviewCache.clear();
  state.cacheBytes.text = 0;
  state.cacheBytes.int = 0;
  state.cacheBytes.hyperTrace = 0;
  state.cacheBytes.hyperPreview = 0;
  scheduleResourceMetaUpdate();
  state.selectedRunId = null;
  clearCurrentSpectraPayloadCache();
  state.hyperClickedTraces = [];
  scheduleResourceMetaUpdate();
  await loadSummary(keepSession ? previousSelectedRunId : null, { restoreWorkspaceState: false });
}

async function resetCurrentFolderState() {
  const datasetDir = normalizeDatasetPath(state.summary?.dataset_dir || "");
  const runs = Array.isArray(state.summary?.runs) ? state.summary.runs : [];
  if (!datasetDir) return;
  const confirmed = window.confirm(
    "Warning: Reset workspace for the current folder?\n\nThis will clear saved favorites, notes, groups, recent activity, and saved spectra/hyper work state for this folder."
  );
  if (!confirmed) return;

  const runIds = runs.map((run) => String(run.id || "").trim()).filter(Boolean);
  try {
    await postJson("/api/reset-persistent-state", {});
    clearDatasetScopedStore(state.runNotes, datasetDir, runIds);
    clearDatasetScopedStore(state.runGroups, datasetDir, runIds);
    clearDatasetScopedStore(state.runSpectraSelection, datasetDir, runIds);
    clearDatasetScopedStore(state.runSeriesSelection, datasetDir, runIds);
    clearDatasetScopedStore(state.runSpectraSettings, datasetDir, runIds);
    clearDatasetScopedStore(state.runHyperSettings, datasetDir, runIds);
    clearDatasetScopedStore(state.runHyperClickedTraces, datasetDir, runIds);
    runIds.forEach((runId) => setFavoriteRun(runId, false, datasetDir));
    state.recentRuns = state.recentRuns.filter((runId) => !runIds.includes(String(runId || "").trim()));
    state.activityEvents = [];
    state.hyperClickedTraces = [];
    state.hyperPendingMarkers = [];
    clearExitPersistSnapshot();
    saveRunNotes();
    saveRunGroups();
    saveFavoriteRuns();
    saveSessionState();
    await flushPersistentStateSave();
    await loadSummary(null, { restoreWorkspaceState: false });
    renderRecentRuns();
    renderRunActivity();
  } catch (error) {
    console.warn("Failed to reset current folder state", error);
    els.datasetMeta.textContent = "Failed to reset current folder state.";
  }
}

function getColormapStops(name) {
  if (name === "cool") return ["#00ffff", "#ff00ff"];
  if (name === "viridis") return ["#440154", "#414487", "#2a788e", "#22a884", "#7ad151", "#fde725"];
  if (name === "plasma") return ["#0d0887", "#6a00a8", "#b12a90", "#e16462", "#fca636", "#f0f921"];
  if (name === "inferno") return ["#000004", "#320a5a", "#781c6d", "#bb3754", "#ed6925", "#f7d13d", "#fcffa4"];
  if (name === "magma") return ["#000004", "#221150", "#5f187f", "#982d80", "#d3436e", "#f8765c", "#febb81", "#fcfdbf"];
  if (name === "cividis") return ["#00204c", "#2e4a7d", "#576d92", "#7c8f93", "#a5af8e", "#d1cf7a", "#fee838"];
  if (name === "spectral") return ["#5e4fa2", "#3288bd", "#66c2a5", "#abdda4", "#e6f598", "#fee08b", "#fdae61", "#f46d43", "#d53e4f", "#9e0142"];
  if (name === "seismic") return ["#00004d", "#0000ff", "#ffffff", "#ff0000", "#4d0000"];
  if (name === "berlin") return ["#113c6d", "#4a7fb4", "#b8c8d8", "#efe4a2", "#d98d5f", "#8e3b2f"];
  if (name === "grey") return ["#000000", "#ffffff"];
  if (name === "hot") return ["#000000", "#ff6600", "#ffff66", "#ffffff"];
  if (name === "afmhot") return ["#000000", "#660000", "#ff6600", "#ffcc33", "#ffffcc"];
  if (name === "rdbu_r") return ["#053061", "#2166ac", "#f7f7f7", "#b2182b", "#67001f"];
  if (name === "turbo") return ["#30123b", "#3b4cc0", "#26c6da", "#84e04a", "#f9d057", "#f29e2e", "#d7191c"];
  return ["#f4f7b4", "#d78b47", "#727db6", "#1c2a79"];
}

function interpolateStops(stops, t) {
  const x = Math.max(0, Math.min(1, t));
  if (stops.length === 1) return stops[0];
  const scaled = x * (stops.length - 1);
  const index = Math.min(stops.length - 2, Math.floor(scaled));
  const local = scaled - index;
  const parse = (hex) => {
    const clean = hex.replace("#", "");
    return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
  };
  const a = parse(stops[index]);
  const b = parse(stops[index + 1]);
  const mix = a.map((value, i) => Math.round(value + (b[i] - value) * local));
  return mix;
}

function getColormapColor(name, t, invert = false) {
  if (name === "sky" && state.berlinPalette?.length) {
    const sample = invert ? t : 1 - t;
    const index = Math.max(0, Math.min(state.berlinPalette.length - 1, Math.round(sample * (state.berlinPalette.length - 1))));
    return state.berlinPalette[index];
  }
  const sample = invert ? 1 - t : t;
  return interpolateStops(getColormapStops(name), sample);
}

function getCurrentColor(t) {
  return getColormapColor(state.selectedImageColormap, t, state.invertImageColormap);
}

function getSpectrumColor(t) {
  return getColormapColor(state.selectedSpectrumColormap, t, state.invertSpectrumColormap);
}

function setCanvasSize(canvas, width, height) {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function getFixedCanvasRenderSize(canvas, fallbackWidth = 960, fallbackHeight = 280) {
  const attrWidth = Number(canvas.getAttribute("width")) || fallbackWidth;
  const attrHeight = Number(canvas.dataset.baseHeight || canvas.getAttribute("height")) || fallbackHeight;
  if (!canvas.dataset.baseHeight) {
    canvas.dataset.baseHeight = String(attrHeight);
  }
  const parentWidth = canvas.parentElement?.clientWidth || 0;
  const currentWidth = canvas.clientWidth || 0;
  const resizableParent = canvas.parentElement?.dataset?.resizableHeight ? canvas.parentElement : null;
  const width = Math.max(320, Math.round(parentWidth || currentWidth || attrWidth));
  const dynamicHeight = resizableParent?.clientHeight || 0;
  const height = Math.max(180, Math.round(dynamicHeight || attrHeight));
  return { width, height };
}

function turboColor(t) {
  return getCurrentColor(t);
}

function clampColorRange(lowPercent, highPercent) {
  const low = Math.max(0, Math.min(95, Number(lowPercent)));
  const high = Math.max(low + 1, Math.min(100, Number(highPercent)));
  return { low, high };
}

function toRgba(color, alpha) {
  if (typeof color !== "string") return `rgba(255,255,255,${alpha})`;
  if (color.startsWith("rgb(")) {
    return color.replace("rgb(", "rgba(").replace(")", `, ${alpha})`);
  }
  const match = color.match(/^#([0-9a-f]{6})$/i);
  if (!match) return color;
  const hex = match[1];
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function parseOptionalNumber(value) {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function getMarkerRange() {
  return clampColorRange(els.markerLow.value, els.markerHigh.value);
}

function fittedImageRect(sourceWidth, sourceHeight, width, height) {
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const imageWidth = sourceWidth * scale;
  const imageHeight = sourceHeight * scale;
  return { x: (width - imageWidth) / 2, y: (height - imageHeight) / 2, width: imageWidth, height: imageHeight };
}

function markerPointInImage(position, rect) {
  return { x: rect.x + position.norm_x * rect.width, y: rect.y + position.norm_y * rect.height };
}

function renderHeatmapToCanvas(canvas, preview, width, height, lowPercent, highPercent) {
  const ctx = setCanvasSize(canvas, width, height);
  ctx.clearRect(0, 0, width, height);
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#182434");
  bg.addColorStop(1, "#0a1422");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (!heatmapScratchCtx) return;
  if (heatmapScratchCanvas.width !== preview.width) heatmapScratchCanvas.width = preview.width;
  if (heatmapScratchCanvas.height !== preview.height) heatmapScratchCanvas.height = preview.height;
  const image = heatmapScratchCtx.createImageData(preview.width, preview.height);
  const { low, high } = clampColorRange(lowPercent, highPercent);
  const dataMin = preview.min + ((preview.max - preview.min) * low) / 100;
  const dataMax = preview.min + ((preview.max - preview.min) * high) / 100;
  const range = Math.max(1e-12, dataMax - dataMin);

  for (let index = 0; index < preview.values.length; index += 1) {
    if (Array.isArray(preview.validMask) && preview.validMask[index] === false) {
      const offset = index * 4;
      image.data[offset] = 0;
      image.data[offset + 1] = 0;
      image.data[offset + 2] = 0;
      image.data[offset + 3] = 0;
      continue;
    }
    const clipped = Math.max(dataMin, Math.min(dataMax, preview.values[index]));
    const normalized = (clipped - dataMin) / range;
    const color = turboColor(normalized);
    const offset = index * 4;
    image.data[offset] = color[0];
    image.data[offset + 1] = color[1];
    image.data[offset + 2] = color[2];
    image.data[offset + 3] = 255;
  }

  heatmapScratchCtx.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const rect = fittedImageRect(preview.width, preview.height, width, height);
  ctx.drawImage(heatmapScratchCanvas, rect.x, rect.y, rect.width, rect.height);
  return rect;
}

async function loadPalette() {
  const image = new Image();
  image.src = "/gwyddion_sky.png";
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });
  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = image.width;
  sampleCanvas.height = image.height;
  const ctx = sampleCanvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, image.width, image.height).data;
  const x = Math.floor(image.width / 2);
  const palette = [];
  for (let y = 0; y < image.height; y += 1) {
    const offset = (y * image.width + x) * 4;
    palette.push([data[offset], data[offset + 1], data[offset + 2]]);
  }
  state.berlinPalette = palette;
}

function forEachLineIndices(width, height, axis, callback) {
  if (axis === "col") {
    for (let col = 0; col < width; col += 1) {
      const indices = [];
      for (let row = 0; row < height; row += 1) indices.push(row * width + col);
      callback(indices);
    }
    return;
  }
  for (let row = 0; row < height; row += 1) {
    const base = row * width;
    const indices = [];
    for (let col = 0; col < width; col += 1) indices.push(base + col);
    callback(indices);
  }
}

function buildEdgeRepeatMask(values, width, height, axis, reverseOrder = false) {
  const mask = Array(values.length).fill(true);
  let totalInvalid = 0;
  let affectedLines = 0;
  const lineCount = axis === "col" ? width : height;
  forEachLineIndices(width, height, axis, (sourceIndices) => {
    const indices = reverseOrder ? sourceIndices.slice().reverse() : sourceIndices;
    if (indices.length < 6) return;
    const tailValue = values[indices[indices.length - 1]];
    const tolerance = Math.max(1e-9, Math.abs(tailValue) * 1e-6);
    let tailStart = indices.length - 1;
    while (tailStart > 0 && Math.abs(values[indices[tailStart - 1]] - tailValue) <= tolerance) {
      tailStart -= 1;
    }
    const tailLength = indices.length - tailStart;
    const minimumTail = 2;
    if (tailLength < minimumTail || tailLength >= indices.length) return;
    affectedLines += 1;
    totalInvalid += tailLength;
    for (let i = tailStart; i < indices.length; i += 1) {
      mask[indices[i]] = false;
    }
  });
  const minimumAffected = Math.max(2, Math.floor(lineCount * 0.08));
  const validCandidate = affectedLines >= minimumAffected && totalInvalid >= minimumAffected;
  return { mask, totalInvalid, affectedLines, validCandidate };
}

function detectIncompleteScanMask(values, width, height) {
  const candidates = [
    { axis: "row", reverseOrder: false }, // left->right
    { axis: "row", reverseOrder: true }, // right->left
    { axis: "col", reverseOrder: false }, // top->bottom
    { axis: "col", reverseOrder: true }, // bottom->top
  ];
  let best = null;
  for (const candidate of candidates) {
    const result = buildEdgeRepeatMask(values, width, height, candidate.axis, candidate.reverseOrder);
    if (!result.validCandidate) continue;
    if (!best || result.totalInvalid > best.totalInvalid) {
      best = { ...candidate, ...result };
    }
  }
  if (best) return best;
  return { axis: "row", reverseOrder: false, mask: Array(values.length).fill(true), totalInvalid: 0, affectedLines: 0 };
}

function subtractValidMean(values, validMask) {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < values.length; i += 1) {
    if (!validMask[i]) continue;
    sum += values[i];
    count += 1;
  }
  if (!count) return values.slice();
  const mean = sum / count;
  return values.map((value) => value - mean);
}

function flattenRowMean(values, width, height, axis, validMask) {
  const output = values.slice();
  forEachLineIndices(width, height, axis, (indices) => {
    let sum = 0;
    let count = 0;
    for (const index of indices) {
      if (!validMask[index]) continue;
      sum += output[index];
      count += 1;
    }
    if (!count) return;
    const mean = sum / count;
    for (const index of indices) {
      output[index] -= mean;
    }
  });
  return subtractValidMean(output, validMask);
}

function fitPlaneCoefficients(values, width, validMask, x0 = 0, x1 = width, y0 = 0, y1 = Math.floor(values.length / width)) {
  let n = 0;
  let sx = 0;
  let sy = 0;
  let sz = 0;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  let sxz = 0;
  let syz = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const index = y * width + x;
      if (!validMask[index]) continue;
      const z = values[index];
      n += 1;
      sx += x;
      sy += y;
      sz += z;
      sxx += x * x;
      syy += y * y;
      sxy += x * y;
      sxz += x * z;
      syz += y * z;
    }
  }
  if (n < 3) return null;
  const matrix = [
    [sxx, sxy, sx],
    [sxy, syy, sy],
    [sx, sy, n],
  ];
  const rhs = [sxz, syz, sz];
  const solved = solveLinearSystem(matrix, rhs);
  return solved ? { a: solved[0], b: solved[1], c: solved[2] } : null;
}

function flattenPlaneFit(values, width, height, validMask) {
  const coeff = fitPlaneCoefficients(values, width, validMask, 0, width, 0, height);
  if (!coeff) return flattenRowMean(values, width, height, "row", validMask);
  const output = values.map((value, index) => {
    const x = index % width;
    const y = Math.floor(index / width);
    return value - (coeff.a * x + coeff.b * y + coeff.c);
  });
  return subtractValidMean(output, validMask);
}

function processPreviewValues(item, preview) {
  let values = preview.values.map((value) => Number(value));
  let validMask = null;
  if (isTopography(item)) {
    if (els.flattenTopo.checked && preview.width > 1 && preview.height > 1) {
      const detected = detectIncompleteScanMask(values, preview.width, preview.height);
      validMask = detected.mask;
      values = flattenRowMean(values, preview.width, preview.height, "row", validMask);
      values = flattenPlaneFit(values, preview.width, preview.height, validMask);
    }
  }
  const displayUnit = preview.unit || "a.u.";
  let scaled = values;
  let min = Infinity;
  let max = -Infinity;
  for (let index = 0; index < scaled.length; index += 1) {
    if (Array.isArray(validMask) && validMask[index] === false) continue;
    const value = scaled[index];
    if (!Number.isFinite(value)) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    min = 0;
    max = 1;
  }
  const unitScaled = scaleValuesByUnitStep(scaled, min, max, displayUnit);
  scaled = unitScaled.values;
  min = unitScaled.min;
  max = unitScaled.max;
  return {
    width: preview.width,
    height: preview.height,
    values: scaled,
    min,
    max,
    unit: unitScaled.unit,
    validMask,
  };
}

function percentile(values, q) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const index = Math.max(0, Math.min(sorted.length - 1, Math.round((sorted.length - 1) * q)));
  return sorted[index];
}

function getMaskedValues(values, validMask) {
  if (!Array.isArray(validMask) || validMask.length !== values.length) return values.slice();
  const masked = [];
  for (let i = 0; i < values.length; i += 1) {
    if (!validMask[i]) continue;
    const value = values[i];
    if (Number.isFinite(value)) masked.push(value);
  }
  return masked;
}

function contrastFromDistribution(processed) {
  const distributionSource = getMaskedValues(processed.values, processed.validMask);
  const q10 = percentile(distributionSource, 0.05);
  const q90 = percentile(distributionSource, 0.95);
  const denom = Math.max(1e-12, processed.max - processed.min);
  const low = Math.max(0, Math.min(95, Math.round(((q10 - processed.min) / denom) * 100)));
  const high = Math.max(low + 1, Math.min(100, Math.round(((q90 - processed.min) / denom) * 100)));
  return { low, high };
}

function contrastFromProcessedCollection(processedItems) {
  const normalized = [];
  for (const processed of processedItems) {
    if (!processed) continue;
    const denom = Math.max(1e-12, processed.max - processed.min);
    const values = getMaskedValues(processed.values, processed.validMask);
    for (const value of values) {
      if (!Number.isFinite(value)) continue;
      normalized.push((value - processed.min) / denom);
    }
  }
  if (!normalized.length) return { low: 0, high: 100 };
  const q10 = percentile(normalized, 0.05);
  const q90 = percentile(normalized, 0.95);
  const low = Math.max(0, Math.min(95, Math.round(q10 * 100)));
  const high = Math.max(low + 1, Math.min(100, Math.round(q90 * 100)));
  return { low, high };
}

function getRenderedMultiProcessedItems() {
  if (!els.multiGroups) return [];
  return Array.from(els.multiGroups.querySelectorAll(".multi-image-card"))
    .map((card) => card.__multiRenderContext?.processed || null)
    .filter(Boolean);
}

function getRenderedGalleryProcessedItems() {
  if (!els.galleryBrowserList) return [];
  return Array.from(els.galleryBrowserList.querySelectorAll(".gallery-preview-slot"))
    .map((slot) => slot.__galleryRenderContext?.processed || null)
    .filter(Boolean);
}

async function refreshOverviewAutoContrast(run) {
  if (!state.overviewAutoContrastEnabled || !run) return;
  const image = getVisibleMainImages(run)[0];
  if (!image) return;
  const preview = await getIntPreview(image.path);
  const processed = processPreviewValues(image, preview);
  const auto = contrastFromDistribution(processed);
  els.overviewLow.value = String(auto.low);
  els.overviewHigh.value = String(auto.high);
  updateRangeLabels();
}

async function refreshMultiAutoContrast(resolvedEntries = null) {
  if (!state.multiAutoContrastEnabled) return null;
  const renderedProcessed = getRenderedMultiProcessedItems();
  if (renderedProcessed.length) {
    const auto = contrastFromProcessedCollection(renderedProcessed);
    els.multiLow.value = String(auto.low);
    els.multiHigh.value = String(auto.high);
    updateRangeLabels();
    return auto;
  }
  const sourceEntries = Array.isArray(resolvedEntries) ? resolvedEntries : [];
  let entries = sourceEntries;
  if (!entries.length) {
    await refreshMultiSummaries();
    entries = resolveMultiEntries().resolvedEntries;
  }
  const processedItems = [];
  for (const entry of entries) {
    if (!entry?.representative) continue;
    const preview = await getIntPreview(entry.representative.path, entry.datasetDir);
    processedItems.push(processPreviewValues(entry.representative, preview));
  }
  const auto = contrastFromProcessedCollection(processedItems);
  els.multiLow.value = String(auto.low);
  els.multiHigh.value = String(auto.high);
  updateRangeLabels();
  return auto;
}

async function refreshGalleryAutoContrast(runs = null, datasetDir = state.summary?.dataset_dir || "") {
  if (!state.galleryAutoContrastEnabled) return getGalleryRange();
  const renderedProcessed = getRenderedGalleryProcessedItems();
  if (renderedProcessed.length) {
    const auto = contrastFromProcessedCollection(renderedProcessed);
    state.galleryContrastRange = auto;
    return auto;
  }
  const sourceRuns = Array.isArray(runs) ? runs : getFilteredRuns();
  const processedItems = [];
  for (const run of sourceRuns) {
    const previewSlots = getGalleryPreviewSlots(run);
    for (const slot of previewSlots) {
      if (!slot?.item) continue;
      const cached = await getGalleryProcessedPreview(slot.item, datasetDir);
      processedItems.push(cached.processed);
    }
  }
  const auto = contrastFromProcessedCollection(processedItems);
  state.galleryContrastRange = auto;
  return auto;
}

function refreshVisibleMultiCardContrast() {
  if (!els.multiGroups) return;
  const range = getMultiRange();
  Array.from(els.multiGroups.querySelectorAll(".multi-image-card")).forEach((card) => {
    const context = card.__multiRenderContext;
    if (!context?.canvas || !context?.processed) return;
    renderHeatmapToCanvas(context.canvas, context.processed, context.width, context.height, range.low, range.high);
  });
}

function refreshVisibleGalleryCardContrast() {
  if (!els.galleryBrowserList) return;
  const range = getGalleryRange();
  Array.from(els.galleryBrowserList.querySelectorAll(".gallery-preview-slot")).forEach((slot) => {
    const context = slot.__galleryRenderContext;
    if (!context?.canvas || !context?.processed) return;
    renderHeatmapToCanvas(context.canvas, context.processed, context.width, context.height, range.low, range.high);
  });
}

async function refreshMarkerAutoContrast(run, imageRecord = null) {
  if (!state.markerAutoContrastEnabled || !run) return null;
  const image = imageRecord || getMarkerImageRecord(run);
  if (!image) return null;
  const preview = await getIntPreview(image.path);
  const processed = processPreviewValues(image, preview);
  const auto = contrastFromDistribution(processed);
  els.markerLow.value = String(auto.low);
  els.markerHigh.value = String(auto.high);
  updateRangeLabels();
  return { preview, processed, auto };
}

function refreshHyperAutoContrast(current) {
  if (!state.hyperAutoContrastEnabled || !current) return null;
  const auto = contrastFromDistribution(current);
  els.hyperLow.value = String(auto.low);
  els.hyperHigh.value = String(auto.high);
  updateRangeLabels();
  return auto;
}

function solveLinearSystem(matrix, rhs) {
  const n = rhs.length;
  const a = matrix.map((row, index) => row.slice().concat(rhs[index]));
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-12) return null;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const div = a[col][col];
    for (let j = col; j <= n; j += 1) a[col][j] /= div;
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = a[row][col];
      for (let j = col; j <= n; j += 1) a[row][j] -= factor * a[col][j];
    }
  }
  return a.map((row) => row[n]);
}

function savitzkyGolay(values, windowSize, polyOrder) {
  const rawWindow = Math.max(0, Math.floor(Number(windowSize) || 0));
  const n = rawWindow < 2 ? rawWindow : rawWindow % 2 === 0 ? rawWindow + 1 : rawWindow;
  const p = Math.max(0, Math.floor(Number(polyOrder) || 0));
  if (!n || n < 3 || p >= n) return values.slice();
  const half = Math.floor(n / 2);
  const kernel = getSavitzkyGolayKernel(n, p);
  if (!kernel?.length) return values.slice();
  const output = [];
  for (let center = 0; center < values.length; center += 1) {
    let sum = 0;
    for (let idx = -half; idx <= half; idx += 1) {
      const sampleIndex = Math.max(0, Math.min(values.length - 1, center + idx));
      sum += kernel[idx + half] * values[sampleIndex];
    }
    output.push(sum);
  }
  return output;
}

function getSavitzkyGolayKernel(windowSize, polyOrder) {
  const key = `${windowSize}:${polyOrder}`;
  if (savgolKernelCache.has(key)) {
    return savgolKernelCache.get(key);
  }
  const half = Math.floor(windowSize / 2);
  const size = polyOrder + 1;
  const xs = [];
  for (let i = -half; i <= half; i += 1) xs.push(i);
  const normal = Array.from({ length: size }, () => Array(size).fill(0));
  const powersByX = [];
  for (const x of xs) {
    const powers = Array(size).fill(1);
    for (let k = 1; k < size; k += 1) powers[k] = powers[k - 1] * x;
    powersByX.push(powers);
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        normal[r][c] += powers[r] * powers[c];
      }
    }
  }
  const interceptBasis = Array(size).fill(0);
  interceptBasis[0] = 1;
  const coeffs = solveLinearSystem(normal, interceptBasis);
  if (!coeffs) {
    savgolKernelCache.set(key, null);
    return null;
  }
  const kernel = powersByX.map((powers) => {
    let weight = 0;
    for (let i = 0; i < size; i += 1) weight += coeffs[i] * powers[i];
    return weight;
  });
  savgolKernelCache.set(key, kernel);
  return kernel;
}

function normalizeSeries(values) {
  const { min, max } = getFiniteMinMax(values);
  const range = Math.max(1e-12, max - min);
  return values.map((value) => (value - min) / range);
}

function getFiniteMinMax(values) {
  let min = Infinity;
  let max = -Infinity;
  let count = 0;
  for (const rawValue of Array.isArray(values) ? values : []) {
    const value = Number(rawValue);
    if (!Number.isFinite(value)) continue;
    if (value < min) min = value;
    if (value > max) max = value;
    count += 1;
  }
  if (!count) return { min: 0, max: 1, count: 0 };
  return { min, max, count };
}

function getNestedFiniteMinMax(rows) {
  let min = Infinity;
  let max = -Infinity;
  let count = 0;
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!Array.isArray(row)) continue;
    for (const rawValue of row) {
      const value = Number(rawValue);
      if (!Number.isFinite(value)) continue;
      if (value < min) min = value;
      if (value > max) max = value;
      count += 1;
    }
  }
  if (!count) return { min: 0, max: 1, count: 0 };
  return { min, max, count };
}

function getHeatmapRenderModeLabel(mode) {
  return mode === "contourf" ? "Contourf" : "PColorMesh";
}

function getHeatmapMatrixShape(zRows) {
  const rowCount = Array.isArray(zRows) ? zRows.length : 0;
  let columnCount = 0;
  for (let row = 0; row < rowCount; row += 1) {
    const width = Array.isArray(zRows[row]) ? zRows[row].length : 0;
    if (!width) return { rowCount, columnCount: 0 };
    columnCount = row === 0 ? width : Math.min(columnCount, width);
  }
  return { rowCount, columnCount };
}

function drawHeatmapField(ctx, geometry, xEdges, yEdges, zRows, zMin, zRange, renderMode, xToPx, yToPx) {
  const { rowCount, columnCount } = getHeatmapMatrixShape(zRows);
  if (!rowCount || !columnCount) return;
  if (renderMode === "contourf") {
    if (!heatmapFieldCtx) return;
    const rasterWidth = Math.max(1, Math.round(geometry.innerWidth));
    const rasterHeight = Math.max(1, Math.round(geometry.innerHeight));
    if (heatmapFieldCanvas.width !== rasterWidth) heatmapFieldCanvas.width = rasterWidth;
    if (heatmapFieldCanvas.height !== rasterHeight) heatmapFieldCanvas.height = rasterHeight;
    heatmapFieldCtx.clearRect(0, 0, rasterWidth, rasterHeight);
    for (let row = 0; row < rowCount; row += 1) {
      for (let col = 0; col < columnCount; col += 1) {
        const value = Number(zRows[row][col]);
        if (!Number.isFinite(value)) continue;
        const x0 = xToPx(xEdges[col]) - geometry.padding.left;
        const x1 = xToPx(xEdges[col + 1]) - geometry.padding.left;
        const y0 = yToPx(yEdges[row]) - geometry.padding.top;
        const y1 = yToPx(yEdges[row + 1]) - geometry.padding.top;
        const left = Math.min(x0, x1);
        const top = Math.min(y0, y1);
        const cellWidth = Math.max(1, Math.abs(x1 - x0));
        const cellHeight = Math.max(1, Math.abs(y1 - y0));
        const color = getSpectrumColor((value - zMin) / zRange);
        heatmapFieldCtx.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
        heatmapFieldCtx.fillRect(left, top, cellWidth, cellHeight);
      }
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(geometry.padding.left, geometry.padding.top, geometry.innerWidth, geometry.innerHeight);
    ctx.clip();
    ctx.filter = "blur(1.2px)";
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(heatmapFieldCanvas, geometry.padding.left, geometry.padding.top, geometry.innerWidth, geometry.innerHeight);
    ctx.filter = "none";
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(geometry.padding.left, geometry.padding.top, geometry.innerWidth, geometry.innerHeight);
  ctx.clip();
  for (let row = 0; row < rowCount; row += 1) {
    for (let col = 0; col < columnCount; col += 1) {
      const value = Number(zRows[row][col]);
      if (!Number.isFinite(value)) continue;
      const x0 = xToPx(xEdges[col]);
      const x1 = xToPx(xEdges[col + 1]);
      const y0 = yToPx(yEdges[row]);
      const y1 = yToPx(yEdges[row + 1]);
      const left = Math.min(x0, x1);
      const top = Math.min(y0, y1);
      const cellWidth = Math.max(1, Math.abs(x1 - x0));
      const cellHeight = Math.max(1, Math.abs(y1 - y0));
      const color = getSpectrumColor((value - zMin) / zRange);
      ctx.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
      ctx.fillRect(left, top, cellWidth, cellHeight);
    }
  }
  ctx.restore();
}

function updateTabChrome(tabName) {
  const browserTab = tabName === "multi" || tabName === "gallery";
  els.heroMain.classList.toggle("hidden", browserTab);
  if (els.tabRow) {
    els.tabRow.classList.toggle("tab-row-right", browserTab);
  }
  if (els.tabRowTitle) {
    if (tabName === "multi") {
      els.tabRowTitle.textContent = "Multi Run Browser";
      els.tabRowTitle.classList.remove("hidden");
    } else if (tabName === "gallery") {
      els.tabRowTitle.textContent = "Gallery Browser";
      els.tabRowTitle.classList.remove("hidden");
    } else {
      els.tabRowTitle.classList.add("hidden");
    }
  }
  if (els.tabRowNote) {
    if (tabName === "multi") {
      els.tabRowNote.textContent = "Multi tags are workspace-only. Use Save Log to restore later.";
      els.tabRowNote.classList.remove("hidden");
    } else if (tabName === "gallery") {
      els.tabRowNote.textContent = "Click an image to preview. Select + Multi to compare runs, or Overview for full inspection.";
      els.tabRowNote.classList.remove("hidden");
    } else {
      els.tabRowNote.classList.add("hidden");
    }
  }
  for (const button of els.tabButtons) {
    button.classList.toggle("active", button.dataset.tab === tabName);
  }
  for (const [key, panel] of Object.entries(els.tabPanels)) {
    panel.classList.toggle("active", key === tabName);
  }
}

function setTab(tabName) {
  state.selectedTab = tabName;
  updateTabChrome(tabName);
  saveSessionState();
  if (tabName === "gallery") {
    requestAnimationFrame(() => {
      if (state.selectedTab !== "gallery") return;
      void renderGalleryBrowserPanel();
    });
    return;
  }
  if (tabName === "multi") {
    requestAnimationFrame(() => {
      if (state.selectedTab !== "multi") return;
      void renderMultiPanel();
    });
    return;
  }
  const run = getSelectedRun();
  if (run) {
    const renderToken = ++state.viewRenderToken;
    requestAnimationFrame(() => {
      const currentRun = getSelectedRun();
      if (!currentRun || currentRun.id !== run.id || state.selectedTab !== tabName || renderToken !== state.viewRenderToken) return;
      void renderActiveTab(currentRun, renderToken);
    });
  }
}

async function renderActiveTab(run, renderToken = state.viewRenderToken) {
  if (renderToken !== state.viewRenderToken) return;
  if (state.selectedTab === "gallery") {
    await renderGalleryBrowserPanel();
    return;
  }
  if (state.selectedTab === "multi") {
    await renderMultiPanel();
    return;
  }
  if (!run) return;
  if (state.selectedTab === "overview" && isTimeOnlyRun(run)) {
    state.selectedTab = "spectra";
    updateTabChrome("spectra");
  }
  if (state.selectedTab === "overview") {
    await renderOverview(run, renderToken);
    return;
  }
  if (state.selectedTab === "spectra") {
    await renderSpectraPanel(run, renderToken);
    return;
  }
  if (state.selectedTab === "hyper") {
    await renderHyperPanel(run, renderToken);
  }
}

function renderRunList({ scrollToTop = false } = {}) {
  els.runList.innerHTML = "";
  if (!state.summary?.runs?.length) {
    els.favoriteSortButton.textContent = state.favoriteSort ? "★ First: On" : "★ First: Off";
    updateGroupFilterButtons();
    return;
  }
  const runs = getFilteredRuns();
  els.favoriteSortButton.textContent = state.favoriteSort ? "★ First: On" : "★ First: Off";
  updateGroupFilterButtons();

  for (const run of runs) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "run-item";
    button.classList.toggle("favorite-run", isFavoriteRun(run.id));
    button.dataset.short = run.id.replace("PtSe", "");
    if (run.id === state.selectedRunId) button.classList.add("active");
    const isInMulti = isMultiRunSelected(state.summary?.dataset_dir || "", run.id);
    button.innerHTML = `
      <span class="favorite-indicator ${isFavoriteRun(run.id) ? "active" : ""}" role="button" aria-label="Toggle favorite" tabindex="-1">★</span>
      <span class="multi-indicator ${isInMulti ? "active" : ""}" role="button" aria-label="Toggle multi" tabindex="-1">+</span>
      <div class="run-item-head">
        <strong>${run.id}</strong>
      </div>
      <span>${run.primary_images.length} main / ${run.spectrum_count} spectra / ${run.hyperspectral_count} hyper</span>
    `;
    const favoriteIndicator = button.querySelector(".favorite-indicator");
    if (favoriteIndicator) {
      favoriteIndicator.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const nextFavorite = !isFavoriteRun(run.id);
        setFavoriteRun(run.id, nextFavorite);
        saveFavoriteRuns();
        void addPersistentEvent("toggle_favorite", run.id, {
          text: isFavoriteRun(run.id) ? "favorite on" : "favorite off",
        });
        if (run.id === state.selectedRunId && els.favoriteBadge) {
          els.favoriteBadge.classList.toggle("hidden", !isFavoriteRun(run.id));
        }
        refreshRunBrowserViews();
      });
    }
    const multiIndicator = button.querySelector(".multi-indicator");
    if (multiIndicator) {
      multiIndicator.addEventListener("click", async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const datasetDir = state.summary?.dataset_dir || "";
        if (!datasetDir) return;
        if (isMultiRunSelected(datasetDir, run.id)) {
          removeMultiDataset(datasetDir, run.id);
        } else {
          addMultiRunEntry(datasetDir, run.id);
        }
        renderMultiDatasets();
        updateMultiRunButton();
        refreshRunBrowserViews();
        saveSessionState();
        if (state.selectedTab === "multi") {
          await renderMultiPanel();
        }
      });
    }
    button.addEventListener("click", () => {
      selectRun(run.id);
    });
    els.runList.appendChild(button);
  }
  if (scrollToTop) {
    els.runList.scrollTop = 0;
  }
}

function getVisibleMainImages(run) {
  const combined = [...run.primary_images];
  for (const item of run.hidden_images) {
    if (isHiddenArtifactItem(item)) continue;
    if (state.promotedChannels.has(item.display_name)) {
      combined.push(item);
    }
  }
  const seen = new Set();
  return combined.filter((item) => {
    if (isHiddenArtifactItem(item)) return false;
    const key = item.path;
    if (seen.has(key)) return false;
    seen.add(key);
    return state.visibleDirections.has(item.direction);
  });
}

function isTimeOnlyRun(run) {
  return !!run && !(run.primary_images?.length || run.hidden_images?.length || run.hyperspectral?.length)
    && (run.spectra || []).some((item) => item.measurement_kind === "time_resolved");
}

function selectRun(runId) {
  saveCurveView();
  snapshotCurrentRunHyperSettings();
  snapshotCurrentRunHyperClickedTraces();
  snapshotCurrentRunSpectraSettings();
  snapshotCurrentRunSelections();
  clearCurrentSpectraPayloadCache();
  const targetRun = state.summary?.runs.find((item) => item.id === runId);
  const targetTab = isTimeOnlyRun(targetRun) ? "spectra" : state.selectedTab && els.tabPanels[state.selectedTab] ? state.selectedTab : "overview";
  state.selectedRunId = runId;
  state.selectedTab = targetTab;
  pushRecentRun(runId);
  state.hoverGuide = null;
  state.hoverPinnedGuides = [];
  state.hyperClickHoverGuide = null;
  state.hyperClickPinnedGuides = [];
  state.hyperLine = null;
  state.hyperLineDrag = null;
  state.hyperSuppressNextCanvasClick = false;
  const run = getSelectedRun();
  const datasetDir = state.summary?.dataset_dir || "";
  const available = new Set((run?.spectra || []).map((item) => item.path));
  const savedValue = getRunScopedValue(state.runSpectraSelection, runId, datasetDir);
  const saved = Array.isArray(savedValue) ? savedValue : [];
  const restored = saved.filter((path) => available.has(path));
  const initialSpectra = restored.length ? restored : run?.spectra.slice(0, 3).map((item) => item.path) || [];
  state.selectedSpectra = new Set(initialSpectra);
  state.selectedSpectraOrder = initialSpectra.slice();
  state.selectedSeriesName = String(getRunScopedValue(state.runSeriesSelection, runId, datasetDir) || "");
  applyRunSpectraSettings(runId, datasetDir);
  applyRunHyperSettings(runId, datasetDir);
  const restoredHyperTraceValue = getRunScopedValue(state.runHyperClickedTraces, runId, datasetDir);
  const restoredHyperTraces = Array.isArray(restoredHyperTraceValue)
    ? restoredHyperTraceValue.map((item) => normalizeHyperTraceItem(item)).filter(Boolean)
    : [];
  state.hyperClickedTraces = restoredHyperTraces;
  const savedHyperSettings = getRunScopedValue(state.runHyperSettings, runId, datasetDir) || {};
  const availableHyperPaths = new Set((run?.hyperspectral || []).map((item) => item.path));
  const savedHyperPath = String(savedHyperSettings.selected_path || "").trim();
  state.selectedHyperPath = availableHyperPaths.has(savedHyperPath) ? savedHyperPath : run?.hyperspectral[0]?.path || null;
  if (!savedHyperSettings.image_selection) {
    state.hyperSlice = 0;
    state.hyperImageSelection = null;
    state.hyperAutoSelectPeakSlice = true;
  }
  updateTabChrome(targetTab);
  snapshotCurrentRunSelections();
  saveSessionState();
  void addPersistentEvent("select_run", runId, { text: "selected" });
  renderRecentRuns();
  renderAll();
}

async function getTextPayload(path) {
  if (state.textCache.has(path)) return getLruCacheValue(state.textCache, path);
  const payload = await fetchJson(`/api/text-data?path=${encodeURIComponent(path)}`);
  setLruCacheValue(state.textCache, path, payload, TEXT_CACHE_LIMIT, "text");
  return payload;
}

async function getTextPayloadBatch(paths) {
  const uniquePaths = [...new Set((Array.isArray(paths) ? paths : []).map((value) => String(value || "").trim()).filter(Boolean))];
  const result = new Map();
  const missing = [];
  for (const path of uniquePaths) {
    if (state.textCache.has(path)) {
      result.set(path, getLruCacheValue(state.textCache, path));
    } else {
      missing.push(path);
    }
  }
  if (missing.length) {
    const response = await postJson("/api/text-data-batch", { paths: missing });
    const items = Array.isArray(response?.items) ? response.items : [];
    for (const item of items) {
      const path = String(item?.path || "").trim();
      const payload = item?.payload;
      if (!path || !payload) continue;
      setLruCacheValue(state.textCache, path, payload, TEXT_CACHE_LIMIT, "text");
      result.set(path, payload);
    }
  }
  return result;
}

function clearCurrentSpectraPayloadCache() {
  state.currentSpectraPayloadRunKey = "";
  state.currentSpectraPayloadSelectionKey = "";
  state.currentSpectraPayloads = new Map();
}

async function loadSelectedSpectraPayloads(run, renderToken = state.viewRenderToken) {
  if (!run) {
    clearCurrentSpectraPayloadCache();
    return new Map();
  }
  const selectedRecords = getActiveSpectrumRecords(run);
  const runKey = getRunStateKey(run.id, state.summary?.dataset_dir || "");
  const selectionKey = selectedRecords.map((record) => record.path).join("|");
  if (
    state.currentSpectraPayloadRunKey === runKey &&
    state.currentSpectraPayloadSelectionKey === selectionKey &&
    state.currentSpectraPayloads.size === selectedRecords.length
  ) {
    return state.currentSpectraPayloads;
  }
  const previousMap = state.currentSpectraPayloadRunKey === runKey ? state.currentSpectraPayloads : new Map();
  const nextMap = new Map();
  const missingPaths = [];
  for (const record of selectedRecords) {
    const cachedPayload = previousMap.get(record.path);
    if (cachedPayload) {
      nextMap.set(record.path, cachedPayload);
    } else {
      missingPaths.push(record.path);
    }
  }
  if (missingPaths.length) {
    try {
      const fetchedPayloads = await getTextPayloadBatch(missingPaths);
      if (renderToken !== state.viewRenderToken) return new Map();
      for (const path of missingPaths) {
        const payload = fetchedPayloads.get(path);
        if (payload) nextMap.set(path, payload);
      }
    } catch (error) {
      console.warn("Failed to batch load spectrum payloads", error);
      for (const path of missingPaths) {
        try {
          const payload = await getTextPayload(path);
          if (renderToken !== state.viewRenderToken) return new Map();
          if (payload) nextMap.set(path, payload);
        } catch (fallbackError) {
          console.warn("Failed to load spectrum payload for", path, fallbackError);
        }
      }
    }
  }
  state.currentSpectraPayloadRunKey = runKey;
  state.currentSpectraPayloadSelectionKey = selectionKey;
  state.currentSpectraPayloads = nextMap;
  return nextMap;
}

async function getIntPreview(path, datasetDir = "") {
  const normalizedDatasetDir = normalizeDatasetPath(datasetDir);
  const cacheKey = normalizedDatasetDir ? `${normalizedDatasetDir}::${path}` : path;
  if (state.intCache.has(cacheKey)) return getLruCacheValue(state.intCache, cacheKey);
  const params = new URLSearchParams({ path });
  if (normalizedDatasetDir) params.set("dir", normalizedDatasetDir);
  const payload = await fetchJson(`/api/int-preview?${params.toString()}`);
  setLruCacheValue(state.intCache, cacheKey, payload, INT_CACHE_LIMIT, "int");
  return payload;
}

async function getHyperTracePayload(path, x, y) {
  const key = `${path}:${x}:${y}`;
  if (state.hyperTraceCache.has(key)) return getLruCacheValue(state.hyperTraceCache, key);
  const payload = await fetchJson(
    `/api/hyper-trace?path=${encodeURIComponent(path)}&x=${encodeURIComponent(String(x))}&y=${encodeURIComponent(String(y))}`
  );
  setLruCacheValue(state.hyperTraceCache, key, payload, HYPER_TRACE_CACHE_LIMIT, "hyperTrace");
  return payload;
}

async function getHyperPreviewPayload(path, selection) {
  const normalized = selection?.type === "range"
    ? {
        type: "range",
        startIndex: Math.min(selection.startIndex, selection.endIndex),
        endIndex: Math.max(selection.startIndex, selection.endIndex),
      }
    : {
        type: "point",
        targetIndex: Number(selection?.targetIndex || 0),
      };
  const key =
    normalized.type === "range"
      ? `${path}:range:${normalized.startIndex}:${normalized.endIndex}`
      : `${path}:point:${normalized.targetIndex}`;
  if (state.hyperPreviewCache.has(key)) return getLruCacheValue(state.hyperPreviewCache, key);
  const payload =
    normalized.type === "range"
      ? await fetchJson(
          `/api/hyper-preview-range?path=${encodeURIComponent(path)}&start=${encodeURIComponent(String(normalized.startIndex))}&end=${encodeURIComponent(
            String(normalized.endIndex)
          )}`
        )
      : await fetchJson(`/api/hyper-preview?path=${encodeURIComponent(path)}&index=${encodeURIComponent(String(normalized.targetIndex))}`);
  setLruCacheValue(state.hyperPreviewCache, key, payload, HYPER_PREVIEW_CACHE_LIMIT, "hyperPreview");
  return payload;
}

function getHyperStageLayout(current) {
  if (
    !current ||
    !Number.isFinite(current.width) ||
    !Number.isFinite(current.height) ||
    current.width <= 0 ||
    current.height <= 0
  ) {
    return null;
  }
  const stageRect = els.hyperCanvasStage.getBoundingClientRect();
  if (
    !Number.isFinite(stageRect.width) ||
    !Number.isFinite(stageRect.height) ||
    stageRect.width <= 0 ||
    stageRect.height <= 0
  ) {
    return null;
  }
  const scale = Math.min(stageRect.width / current.width, stageRect.height / current.height);
  if (!Number.isFinite(scale) || scale <= 0) return null;
  const drawWidth = current.width * scale;
  const drawHeight = current.height * scale;
  return {
    stageRect,
    drawWidth,
    drawHeight,
    originX: (stageRect.width - drawWidth) / 2,
    originY: (stageRect.height - drawHeight) / 2,
  };
}

function getHyperRenderSize(current, fallbackWidth = 960, fallbackHeight = 280) {
  const MAX_HYPER_HEIGHT = 300;
  const MIN_HYPER_HEIGHT = 170;
  const panelWidth =
    els.hyperCanvasStage.parentElement?.clientWidth || els.hyperCanvasStage.clientWidth || els.hyperCanvas.clientWidth || fallbackWidth;
  const width = Math.max(320, Math.round(panelWidth));
  if (!current || !Number.isFinite(current.width) || !Number.isFinite(current.height) || current.width <= 0 || current.height <= 0) {
    return { width, height: fallbackHeight };
  }
  const aspectHeight = Math.round(width * (current.height / current.width));
  const height = Math.max(MIN_HYPER_HEIGHT, Math.min(MAX_HYPER_HEIGHT, aspectHeight));
  return { width, height };
}

const curveModeMemory = new Map();
let activeCurveKind = "spectrum";
let activeCurveSet = "";
let activeFdAxis = "";
let activeCurveRunKey = "";
const curveKindSelect = document.getElementById("curve-kind");
function curveKind(record) { return record?.measurement_kind || "spectrum"; }
function curveRecords(run) { return (run?.spectra || []).filter((item) => curveKind(item) === activeCurveKind &&
  (activeCurveKind !== "force_distance" || item.x_label === activeFdAxis) &&
  (activeCurveKind !== "time_resolved" || !activeCurveSet || (activeCurveSet === "individual" ? !item.plan_path : item.plan_path === activeCurveSet))); }
function curveAxisLabel() { return state.curveAxisLabel || (activeCurveKind === "force_distance" ? activeFdAxis : activeCurveKind === "time_resolved" ? "Delay (ps)" : activeCurveKind === "time_series" ? "Time (s)" : "Wavenumber (cm-1)"); }
function curveAxisUnit() { return state.curveAxisUnit ?? (activeCurveKind === "force_distance" ? (activeFdAxis.match(/\(([^)]+)\)/)?.[1] || "") : activeCurveKind === "time_resolved" ? "ps" : activeCurveKind === "time_series" ? "s" : "cm-1"); }
function usesCommonTimeGrid() {
  return activeCurveKind === "time_resolved" && document.getElementById("curve-grid-mode").value === "aligned";
}
function smoothTimeGrid() {
  return usesCommonTimeGrid() && Number(els.savgolWindow.value) >= 2;
}

// Keep invalid time points as gaps; never extrapolate beyond a measured range.
function alignTimeBundles(bundles, requestedStep = 0, axisBundles = bundles) {
  const prepared = bundles.map((bundle) => {
    const grouped = new Map();
    bundle.x.forEach((x, i) => {
      if (!Number.isFinite(x)) return;
      if (!grouped.has(x)) grouped.set(x, []);
      if (Number.isFinite(bundle.y[i])) grouped.get(x).push(bundle.y[i]);
    });
    const x = [...grouped.keys()].sort((a, b) => a - b);
    const y = x.map((t) => { const v = grouped.get(t); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; });
    if (x.length < 2) throw new Error("Each curve needs at least two distinct times. Use Original samples.");
    const steps = x.slice(1).map((t, i) => t - x[i]).sort((a, b) => a - b);
    const mid = Math.floor(steps.length / 2);
    const median = steps.length % 2 ? steps[mid] : (steps[mid - 1] + steps[mid]) / 2;
    return { ...bundle, x, y, median };
  });
  const axes = axisBundles.map(b => {
    const x = [...new Set(b.x.filter(Number.isFinite))].sort((a,b)=>a-b);
    const steps = x.slice(1).map((t,i)=>t-x[i]).sort((a,b)=>a-b), mid=Math.floor(steps.length/2);
    return {start:x[0], end:x.at(-1), median:steps.length%2?steps[mid]:(steps[mid-1]+steps[mid])/2};
  }).filter(a=>Number.isFinite(a.median)&&a.median>0);
  if (!axes.length) throw new Error("No usable time axis in this set.");
  const start = Math.min(...axes.map(b=>b.start)), end = Math.max(...axes.map(b=>b.end));
  const reference = axes.reduce((a,b)=>b.end-b.start>a.end-a.start?b:a);
  // Auto preserves both union endpoints and uses the widest trace's typical step.
  const step = requestedStep || (end-start)/Math.max(1,Math.ceil((end-start)/reference.median));
  if (!Number.isFinite(step) || step <= 0) throw new Error("Step must be a positive number.");
  const count = Math.floor((end - start) / step + 1e-10) + 1;
  if (count < 2) throw new Error("Step exceeds the time range. Reduce Step or use Auto.");
  if (count * prepared.length > 1000000) throw new Error("Grid too large. Increase Step.");
  const grid = Array.from({ length: count }, (_, i) => !requestedStep && i === count-1 ? end : start + i * step);
  const result = prepared.map((bundle) => {
    let j = 0;
    const y = grid.map((t) => {
      if (t < bundle.x[0] || t > bundle.x[bundle.x.length-1]) return NaN;
      while (j + 1 < bundle.x.length && bundle.x[j + 1] < t) j++;
      if (t === bundle.x[j]) return bundle.y[j];
      if (t === bundle.x[j + 1]) return bundle.y[j + 1];
      if (j + 1 >= bundle.x.length || !Number.isFinite(bundle.y[j]) || !Number.isFinite(bundle.y[j + 1])) return NaN;
      const fraction = (t - bundle.x[j]) / (bundle.x[j + 1] - bundle.x[j]);
      return bundle.y[j] + fraction * (bundle.y[j + 1] - bundle.y[j]);
    });
    return { label: bundle.label, x: grid, y };
  });
  return { bundles: result, step, count };
}

function smoothFiniteTimeSegments(values, windowSize, polyOrder) {
  const result = values.slice();
  const window = windowSize % 2 === 0 ? windowSize + 1 : windowSize;
  for (let start = 0; start < values.length;) {
    if (!Number.isFinite(values[start])) { start++; continue; }
    let end = start;
    while (end < values.length && Number.isFinite(values[end])) end++;
    if (end - start >= window) {
      const smoothed = savitzkyGolay(values.slice(start, end), window, polyOrder);
      smoothed.forEach((value, i) => { result[start + i] = value; });
    }
    start = end;
  }
  return result;
}

function prepareForceDistanceBundles(record, payload, series, options = {}, fileIndex = 0) {
  const segments = payload.fd_segments || [{start:0,end:payload.rows.length,region:null,direction:"recorded"}];
  const processed = segments.map(segment => {
    let y = series.values.slice(segment.start, segment.end).map((value, i) =>
      Number.isFinite(value) && series.valid?.[segment.start+i] !== false ? value : NaN);
    if (options.window >= 2) y = smoothFiniteTimeSegments(y, options.window, options.poly);
    return {...segment, y};
  });
  const finite = processed.flatMap(s => s.y).filter(Number.isFinite);
  if (!finite.length) return [];
  const low = Math.min(...finite), range = Math.max(1e-12, Math.max(...finite)-low);
  return processed.map((s, i) => ({
    label: `${record.name} / Segment ${i+1} · Region ${s.region ?? "?"} · ${s.direction}`,
    file: record.path, segment: i+1, region: s.region, sampleStart: s.start,
    time: payload.rows.slice(s.start,s.end).map(row=>row[0]),
    x: payload.rows.slice(s.start,s.end).map(row=>row[payload.x_index]),
    y: options.normalize ? s.y.map(y=>(y-low)/range) : s.y,
    fdOffsetIndex: fileIndex, fdOffsetRange: options.normalize ? 1 : range,
  }));
}

function forceDistanceCsv(bundles, signal, axis, processing) {
  const quote = v => `"${String(v ?? "").replace(/"/g,'""')}"`;
  const cell = v => Number.isFinite(v) ? v : "";
  const lines = ["# acquisition order retained; no sorting, interpolation or duplicate averaging",
    `# processing,${quote(processing)}`,
    ["file","sample_index","segment","region","time (s)",axis,signal].map(quote).join(",")];
  for (const b of bundles) b.x.forEach((x,i)=>lines.push([
    quote(b.file),b.sampleStart+i+1,b.segment,cell(b.region),cell(b.time[i]),cell(x),cell(b.y[i])].join(",")));
  return lines;
}

function saveCurveView() {
  if (!activeCurveRunKey) return;
  curveModeMemory.set(`${activeCurveRunKey}:${activeCurveKind}`, {
    series: state.selectedSeriesName, view: state.spectraPlotView,
    axes: [els.xMin.value, els.xMax.value, els.yMin.value, els.yMax.value],
    offset: document.getElementById("curve-time-zero").value,
    fdAxis: activeFdAxis,
  });
}
function syncCurveKind(run, requested = null) {
  const key = `${state.summary?.dataset_dir || ""}:${run?.id || ""}`;
  const kinds = [...new Set([...(run?.spectra || []).map(curveKind), ...(run?.delay_plans?.length ? ["time_resolved"] : [])])];
  const changedRun = key !== activeCurveRunKey;
  const next = requested || (!changedRun && kinds.includes(activeCurveKind) ? activeCurveKind : kinds.includes("time_resolved") ? "time_resolved" : kinds[0] || "spectrum");
  if (changedRun || next !== activeCurveKind) {
    if (!changedRun) saveCurveView();
    activeCurveRunKey = key;
    activeCurveKind = next;
    activeCurveSet = "";
    const saved = curveModeMemory.get(`${key}:${next}`);
    const fdAxes = [...new Set((run?.spectra || []).filter(r=>curveKind(r)==="force_distance").map(r=>r.x_label))];
    activeFdAxis = fdAxes.includes(saved?.fdAxis) ? saved.fdAxis : fdAxes.find(a=>/^Scanner-Z/i.test(a)) || fdAxes[0] || "";
    state.selectedSeriesName = saved?.series || "";
    state.spectraPlotView = saved?.view || null;
    [els.xMin, els.xMax, els.yMin, els.yMax].forEach((input, i) => { input.value = saved?.axes[i] || ""; });
    document.getElementById("curve-time-zero").value = saved?.offset || "0";
    state.hoverGuide = null;
    state.hoverPinnedGuides = [];
    state.spectraRangeSelection = null;
    state.curveAxisLabel = null;
    state.curveAxisUnit = null;
    if (!saved && !curveRecords(run).some((item) => state.selectedSpectra.has(item.path))) {
      curveRecords(run).slice(0, 3).forEach((item) => addSelectedSpectrum(item.path));
    }
  }
  const heatmapSupported = activeCurveKind === "spectrum" || usesCommonTimeGrid();
  if (!heatmapSupported) state.spectraViewMode = "spectra";
  if (els.plotHeatmapModeButton) {
    els.plotHeatmapModeButton.disabled = !heatmapSupported;
    els.plotHeatmapModeButton.title = heatmapSupported ? "" : activeCurveKind === "time_resolved"
      ? "Select Common grid in Time settings to compare curves as a heatmap."
      : "Use overlay view to preserve each curve's sampling and sweep order.";
  }
  curveKindSelect.value = activeCurveKind;
  [...curveKindSelect.options].forEach((option) => {
    option.disabled = !kinds.includes(option.value);
    option.hidden = option.value === "time_series" && option.disabled;
  });
  document.getElementById("fd-controls").hidden = activeCurveKind !== "force_distance";
  const fdSelect = document.getElementById("fd-axis");
  const fdAxes = [...new Set((run?.spectra || []).filter(r=>curveKind(r)==="force_distance").map(r=>r.x_label))];
  fdSelect.replaceChildren(...fdAxes.map(axis=>new Option(axis,axis)));
  fdSelect.value = activeFdAxis;
  document.getElementById("curve-grid-controls").hidden = activeCurveKind !== "time_resolved";
  document.getElementById("curve-time-controls").hidden = activeCurveKind !== "time_resolved";
  document.getElementById("curve-kind-note").textContent = activeCurveKind === "time_resolved"
    ? ""
    : activeCurveKind === "force_distance" ? `${activeFdAxis}. Recorded sweep segments stay separate; signal units are unchanged.${activeFdAxis === "Time (s)" ? " No distance/bias column was recorded." : ""}`
    : activeCurveKind === "time_series" ? "Acquisition time in seconds, as recorded in the file header." : "Spectral axis from file header.";
}
document.getElementById("fd-axis").addEventListener("change", event => {
  activeFdAxis = event.target.value;
  const run = getSelectedRun();
  if (!curveRecords(run).some(r=>state.selectedSpectra.has(r.path))) curveRecords(run).slice(0,3).forEach(r=>addSelectedSpectrum(r.path));
  state.selectedSeriesName = "";
  state.curveAxisLabel = null; state.curveAxisUnit = null;
  state.spectraPlotView = null;
  clearAxisInputs(els.xMin,els.xMax,els.yMin,els.yMax);
  state.hoverGuide = null; state.hoverPinnedGuides = []; state.spectraRangeSelection = null;
  saveCurveView();
  renderAll();
});
curveKindSelect.addEventListener("change", () => {
  syncCurveKind(getSelectedRun(), curveKindSelect.value);
  renderAll();
});
document.getElementById("curve-time-zero").addEventListener("change", () => {
  state.spectraPlotView = null;
  clearAxisInputs(els.xMin, els.xMax, els.yMin, els.yMax);
  state.hoverGuide = null;
  state.hoverPinnedGuides = [];
  state.spectraRangeSelection = null;
  saveCurveView();
  renderAll();
});

["curve-grid-mode", "curve-grid-step"].forEach((id) => {
  document.getElementById(id).addEventListener("change", () => {
    state.spectraPlotView = null;
    clearAxisInputs(els.xMin, els.xMax, els.yMin, els.yMax);
    renderAll();
  });
});

function renderCurveSets(run) {
  const box=document.getElementById("curve-set-controls"), select=document.getElementById("curve-set");
  const plans=run?.delay_plans || [];
  box.hidden=activeCurveKind!=="time_resolved" || !plans.length;
  select.replaceChildren(new Option(`All sets (${plans.length} Plans)`,""));
  const individual=(run?.spectra || []).filter(r=>curveKind(r)==="time_resolved"&&!r.plan_path).length;
  if(individual)select.add(new Option(`Individual curves · ${individual}`,"individual"));
  plans.forEach((p,i)=>select.add(new Option(`Plan ${i+1} · ${[...new Set(p.groups.map(g=>g.kind))].join("+") || "points"} · ${p.saved_count}/${p.total} · ${p.phase}`,p.path)));
  select.value=activeCurveSet;
  const selected=plans.find(p=>p.path===activeCurveSet);
  select.title=selected?.label || "Choose a measurement Plan or compare all sets";
  document.getElementById("curve-set-info").textContent=selected
    ? `${selected.saved_count}/${selected.total} saved${selected.shortfall_count?` · ${selected.shortfall_count} sampling warnings`:""}`
    : `${curveRecords(run).length} curves`;
  document.getElementById("curve-open-plan").disabled=!selected;
}
document.getElementById("curve-set").addEventListener("change",event=>{
  activeCurveSet=event.target.value;
  const run=getSelectedRun();
  for(const r of run.spectra)removeSelectedSpectrum(r.path);
  for(const r of curveRecords(run))addSelectedSpectrum(r.path);
  state.spectraPlotView=null;
  clearAxisInputs(els.xMin,els.xMax,els.yMin,els.yMax);
  renderAll();
});
document.getElementById("curve-open-plan").addEventListener("click",()=>{
  delayPlanView.requestedPath=activeCurveSet;
  document.getElementById("hyper-measurement-kind").value="delay";
  setTab("hyper");
});

function getActiveSpectrumRecords(run) {
  const byPath = new Map(curveRecords(run).map((item) => [item.path, item]));
  const ordered = [];
  const seen = new Set();
  for (const path of state.selectedSpectraOrder) {
    const record = byPath.get(path);
    if (record && state.selectedSpectra.has(path)) {
      ordered.push(record);
      seen.add(path);
    }
  }
  for (const item of curveRecords(run)) {
    if (state.selectedSpectra.has(item.path) && !seen.has(item.path)) {
      ordered.push(item);
    }
  }
  return ordered;
}

function addSelectedSpectrum(path) {
  state.selectedSpectra.add(path);
  state.selectedSpectraOrder = state.selectedSpectraOrder.filter((item) => item !== path);
  state.selectedSpectraOrder.push(path);
  snapshotCurrentRunSelections();
}

function removeSelectedSpectrum(path) {
  state.selectedSpectra.delete(path);
  state.selectedSpectraOrder = state.selectedSpectraOrder.filter((item) => item !== path);
  snapshotCurrentRunSelections();
}

async function renderHyperClickedTraceAt(event) {
  const current = state.currentHyperPreview;
  if (!current?.path) return;
  if (
    !Number.isFinite(current.width) ||
    !Number.isFinite(current.height) ||
    !Number.isFinite(current.source_width) ||
    !Number.isFinite(current.source_height) ||
    current.width <= 0 ||
    current.height <= 0 ||
    current.source_width <= 0 ||
    current.source_height <= 0
  ) {
    return;
  }
  const layout = getHyperStageLayout(current);
  if (!layout) return;
  const localX = event.clientX - layout.stageRect.left;
  const localY = event.clientY - layout.stageRect.top;
  if (
    localX < layout.originX ||
    localX > layout.originX + layout.drawWidth ||
    localY < layout.originY ||
    localY > layout.originY + layout.drawHeight
  ) {
    return;
  }
  const normX = (localX - layout.originX) / Math.max(1, layout.drawWidth);
  const normY = (localY - layout.originY) / Math.max(1, layout.drawHeight);
  if (!Number.isFinite(normX) || !Number.isFinite(normY)) return;
  const sourceX = Math.max(0, Math.min(current.source_width - 1, Math.round(normX * (current.source_width - 1))));
  const sourceY = Math.max(0, Math.min(current.source_height - 1, Math.round(normY * (current.source_height - 1))));
  if (!Number.isFinite(sourceX) || !Number.isFinite(sourceY)) return;
  await appendHyperPixelTrace(current.path, sourceX, sourceY);
}

function getHyperPixelFromEvent(event) {
  const current = state.currentHyperPreview;
  if (!current?.path) return null;
  if (
    !Number.isFinite(current.width) ||
    !Number.isFinite(current.height) ||
    !Number.isFinite(current.source_width) ||
    !Number.isFinite(current.source_height) ||
    current.width <= 0 ||
    current.height <= 0 ||
    current.source_width <= 0 ||
    current.source_height <= 0
  ) {
    return null;
  }
  const layout = getHyperStageLayout(current);
  if (!layout) return null;
  const localX = event.clientX - layout.stageRect.left;
  const localY = event.clientY - layout.stageRect.top;
  if (
    localX < layout.originX ||
    localX > layout.originX + layout.drawWidth ||
    localY < layout.originY ||
    localY > layout.originY + layout.drawHeight
  ) {
    return null;
  }
  const normX = (localX - layout.originX) / Math.max(1, layout.drawWidth);
  const normY = (localY - layout.originY) / Math.max(1, layout.drawHeight);
  if (!Number.isFinite(normX) || !Number.isFinite(normY)) return null;
  const sourceX = Math.max(0, Math.min(current.source_width - 1, Math.round(normX * (current.source_width - 1))));
  const sourceY = Math.max(0, Math.min(current.source_height - 1, Math.round(normY * (current.source_height - 1))));
  if (!Number.isFinite(sourceX) || !Number.isFinite(sourceY)) return null;
  return { path: current.path, x: sourceX, y: sourceY };
}

function createDefaultHyperLine(current) {
  if (!current?.source_width || !current?.source_height) return null;
  const maxX = Math.max(0, current.source_width - 1);
  const maxY = Math.max(0, current.source_height - 1);
  const y = Math.round(maxY * 0.5);
  return {
    x1: Math.round(maxX * 0.15),
    y1: y,
    x2: Math.round(maxX * 0.85),
    y2: y,
  };
}

function clampHyperSourcePoint(x, y, current) {
  const maxX = Math.max(0, (current?.source_width || 1) - 1);
  const maxY = Math.max(0, (current?.source_height || 1) - 1);
  return {
    x: Math.max(0, Math.min(maxX, Math.round(Number(x)))),
    y: Math.max(0, Math.min(maxY, Math.round(Number(y)))),
  };
}

function sourceToStagePoint(sourceX, sourceY, current, layout) {
  const denomX = Math.max(1, (current?.source_width || 1) - 1);
  const denomY = Math.max(1, (current?.source_height || 1) - 1);
  return {
    x: layout.originX + (sourceX / denomX) * layout.drawWidth,
    y: layout.originY + (sourceY / denomY) * layout.drawHeight,
  };
}

function getHyperPixelFromLocal(localX, localY, current, layout) {
  const clampedX = Math.max(layout.originX, Math.min(layout.originX + layout.drawWidth, localX));
  const clampedY = Math.max(layout.originY, Math.min(layout.originY + layout.drawHeight, localY));
  const normX = (clampedX - layout.originX) / Math.max(1, layout.drawWidth);
  const normY = (clampedY - layout.originY) / Math.max(1, layout.drawHeight);
  return clampHyperSourcePoint(
    normX * Math.max(0, current.source_width - 1),
    normY * Math.max(0, current.source_height - 1),
    current
  );
}

function ensureHyperLine() {
  if (state.hyperLine || state.hyperMode !== "line") return;
  state.hyperLine = createDefaultHyperLine(state.currentHyperPreview);
}

function getLinePixels(x0, y0, x1, y1) {
  const points = [];
  let x = Math.round(Number(x0));
  let y = Math.round(Number(y0));
  const tx = Math.round(Number(x1));
  const ty = Math.round(Number(y1));
  const dx = Math.abs(tx - x);
  const sx = x < tx ? 1 : -1;
  const dy = -Math.abs(ty - y);
  const sy = y < ty ? 1 : -1;
  let err = dx + dy;
  while (true) {
    points.push({ x, y });
    if (x === tx && y === ty) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
  return points;
}

function sampleLineTraceItems(traces, maxCount = 96) {
  if (!Array.isArray(traces) || traces.length <= maxCount) return Array.isArray(traces) ? traces.slice() : [];
  const sampled = [];
  const lastIndex = traces.length - 1;
  for (let i = 0; i < maxCount; i += 1) {
    const index = Math.round((i / Math.max(1, maxCount - 1)) * lastIndex);
    sampled.push(traces[index]);
  }
  return sampled;
}

function createHyperLineId(start, end) {
  return `line_${Date.now()}_${Math.round(start.x)}_${Math.round(start.y)}_${Math.round(end.x)}_${Math.round(end.y)}`;
}

function normalizeHyperTraceItem(item) {
  if (!item || typeof item !== "object") return item;
  return {
    ...item,
    kind: item.kind || "point",
    lineId: item.lineId || item.line_id || "",
    lineIndex: item.lineIndex ?? item.line_index ?? null,
    lineSampleCount: item.lineSampleCount ?? item.line_sample_count ?? null,
    lineThickness: item.lineThickness ?? item.line_thickness ?? null,
    lineAverageCount: item.lineAverageCount ?? item.line_average_count ?? null,
    lineSourceCount: item.lineSourceCount ?? item.line_source_count ?? null,
    normalizedPosition: item.normalizedPosition ?? item.normalized_position ?? null,
    distancePx: item.distancePx ?? item.distance_px ?? null,
    distancePhysical: item.distancePhysical ?? item.distance_physical ?? null,
    distanceUnit: item.distanceUnit || item.distance_unit || "",
  };
}

function sanitizeHyperLineThickness(value) {
  const numeric = Math.round(Number(value));
  if (!Number.isFinite(numeric)) return 1;
  return Math.max(1, Math.min(21, numeric));
}

function getHyperLineThickness() {
  return sanitizeHyperLineThickness(els.hyperLineThickness?.value || 1);
}

function getHyperSpatialCalibrationForPath(path) {
  const run = getSelectedRun();
  const record = run?.hyperspectral?.find((item) => item.path === path) || getCurrentHyperRecord();
  const xSize = Number(record?.size_x);
  const ySize = Number(record?.size_y);
  const xUnit = String(record?.size_unit_x || "").trim();
  const yUnit = String(record?.size_unit_y || "").trim();
  const width = Number(state.currentHyperPreview?.source_width || record?.pixel_width || 0);
  const height = Number(state.currentHyperPreview?.source_height || record?.pixel_height || 0);
  const xStep = Number.isFinite(xSize) && width > 1 ? xSize / (width - 1) : null;
  const yStep = Number.isFinite(ySize) && height > 1 ? ySize / (height - 1) : null;
  const distanceUnit = xUnit && xUnit === yUnit ? xUnit : xUnit || yUnit || "";
  return { xStep, yStep, distanceUnit };
}

async function getHyperMeanPeakIndex(path) {
  if (!path) return 0;
  try {
    const payload = await getHyperTracePayload(path, 0, 0);
    const meanTrace = Array.isArray(payload?.mean_trace) ? payload.mean_trace : [];
    let bestIndex = 0;
    let bestValue = -Infinity;
    for (let index = 0; index < meanTrace.length; index += 1) {
      const value = Number(meanTrace[index]);
      if (!Number.isFinite(value)) continue;
      if (value > bestValue) {
        bestValue = value;
        bestIndex = index;
      }
    }
    return bestIndex;
  } catch (error) {
    return 0;
  }
}

function getHyperSourceDimensions(path) {
  const current = state.currentHyperPreview;
  if (current?.path === path && Number.isFinite(current.source_width) && Number.isFinite(current.source_height)) {
    return {
      width: Math.max(1, Math.round(current.source_width)),
      height: Math.max(1, Math.round(current.source_height)),
    };
  }
  const record = getSelectedRun()?.hyperspectral?.find((item) => item.path === path) || getCurrentHyperRecord();
  return {
    width: Math.max(1, Math.round(Number(record?.pixel_width || 1))),
    height: Math.max(1, Math.round(Number(record?.pixel_height || 1))),
  };
}

function buildHyperLineBandPixels(centerX, centerY, start, end, thickness, width, height) {
  const safeThickness = sanitizeHyperLineThickness(thickness);
  if (safeThickness <= 1 || width <= 1 || height <= 1) return [{ x: centerX, y: centerY }];
  const dx = Number(end?.x ?? centerX) - Number(start?.x ?? centerX);
  const dy = Number(end?.y ?? centerY) - Number(start?.y ?? centerY);
  const length = Math.hypot(dx, dy) || 1;
  const normalX = -dy / length;
  const normalY = dx / length;
  const half = (safeThickness - 1) / 2;
  const seen = new Set();
  const pixels = [];
  for (let index = 0; index < safeThickness; index += 1) {
    const offset = index - half;
    const x = Math.max(0, Math.min(width - 1, Math.round(centerX + normalX * offset)));
    const y = Math.max(0, Math.min(height - 1, Math.round(centerY + normalY * offset)));
    const key = `${x}:${y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pixels.push({ x, y });
  }
  return pixels.length ? pixels : [{ x: centerX, y: centerY }];
}

async function fetchAveragedHyperTrace(path, samplePixels) {
  const payloads = await Promise.all(
    samplePixels.map(async (point) => {
      try {
        return await getHyperTracePayload(path, point.x, point.y);
      } catch (error) {
        return null;
      }
    })
  );
  const valid = payloads.filter((payload) => payload?.x?.length && payload?.trace?.length);
  if (!valid.length) return null;
  const trace = new Array(valid[0].trace.length).fill(0);
  for (const payload of valid) {
    for (let index = 0; index < trace.length; index += 1) {
      trace[index] += Number(payload.trace[index] || 0);
    }
  }
  return {
    x: valid[0].x.slice(),
    trace: trace.map((value) => value / valid.length),
    averageCount: valid.length,
  };
}

async function fetchSampledHyperLineFallback(path, start, end, maxCount = 96, thickness = 1) {
  const safeThickness = sanitizeHyperLineThickness(thickness);
  const sampledPoints = sampleLineTraceItems(getLinePixels(start.x, start.y, end.x, end.y), maxCount);
  const source = getHyperSourceDimensions(path);
  const traces = [];
  let xAxis = [];
  for (const point of sampledPoints) {
    const samplePixels = buildHyperLineBandPixels(point.x, point.y, start, end, safeThickness, source.width, source.height);
    const payload = await fetchAveragedHyperTrace(path, samplePixels);
    if (!payload?.x?.length || !payload?.trace?.length) continue;
    if (!xAxis.length) xAxis = payload.x.slice();
    traces.push({
      pixel_x: point.x,
      pixel_y: point.y,
      trace: payload.trace.slice(),
      average_count: payload.averageCount,
    });
  }
  return {
    x: xAxis,
    start_x: start.x,
    start_y: start.y,
    end_x: end.x,
    end_y: end.y,
    thickness: safeThickness,
    traces,
    fallback: true,
  };
}

async function appendHyperLineTrace(path, start, end, thickness = 1) {
  try {
    const safeThickness = sanitizeHyperLineThickness(thickness);
    let payload;
    try {
      payload = await fetchJson(
        `/api/hyper-line-trace?path=${encodeURIComponent(path)}&x1=${encodeURIComponent(String(start.x))}&y1=${encodeURIComponent(
          String(start.y)
        )}&x2=${encodeURIComponent(String(end.x))}&y2=${encodeURIComponent(String(end.y))}&thickness=${encodeURIComponent(
          String(safeThickness)
        )}`
      );
    } catch (error) {
      console.warn("Falling back to sampled per-pixel line extraction", error);
      payload = await fetchSampledHyperLineFallback(path, start, end, 96, safeThickness);
    }
    if (safeThickness > 1 && !Number.isFinite(Number(payload?.thickness))) {
      payload = await fetchSampledHyperLineFallback(path, start, end, 96, safeThickness);
    }
    const traces = Array.isArray(payload?.traces) ? payload.traces : [];
    if (!traces.length || !Array.isArray(payload?.x) || !payload.x.length) return;
    const displayTraces = sampleLineTraceItems(traces, 96);
    const runId = state.selectedRunId || "";
    const lineId = createHyperLineId(start, end);
    const lineThickness = sanitizeHyperLineThickness(payload?.thickness ?? safeThickness);
    const lineLabel = `Line (${payload.start_x}, ${payload.start_y})→(${payload.end_x}, ${payload.end_y})${
      lineThickness > 1 ? ` • ${lineThickness}px avg` : ""
    }`;
    const spatial = getHyperSpatialCalibrationForPath(path);
    for (let index = 0; index < displayTraces.length; index += 1) {
      const item = displayTraces[index];
      if (!item?.trace?.length) continue;
      const distancePx = Math.hypot(item.pixel_x - payload.start_x, item.pixel_y - payload.start_y);
      const distancePhysical =
        Number.isFinite(spatial.xStep) && Number.isFinite(spatial.yStep)
          ? Math.hypot((item.pixel_x - payload.start_x) * spatial.xStep, (item.pixel_y - payload.start_y) * spatial.yStep)
          : null;
      state.hyperClickedTraces.push({
        run_id: runId,
        path,
        kind: "line",
        lineId,
        lineIndex: index,
        lineSampleCount: displayTraces.length,
        lineThickness,
        lineAverageCount: Number.isFinite(item.average_count) ? item.average_count : lineThickness,
        lineSourceCount: traces.length,
        normalizedPosition: displayTraces.length > 1 ? index / (displayTraces.length - 1) : 0,
        distancePx,
        distancePhysical,
        distanceUnit: spatial.distanceUnit,
        label: `${lineLabel} #${index + 1}/${displayTraces.length}${displayTraces.length < traces.length ? ` of ${traces.length}` : ""} (${item.pixel_x}, ${item.pixel_y})`,
        pixelX: item.pixel_x,
        pixelY: item.pixel_y,
        x: payload.x.slice(),
        y: item.trace.slice(),
      });
    }
    snapshotCurrentRunHyperClickedTraces();
    await renderHyperExtraPlots();
  } catch (error) {
    console.warn("Failed to load line hyper trace", error);
  }
}

async function appendHyperPixelTrace(path, sourceX, sourceY) {
  const pendingMarker = {
    id: state.hyperPendingMarkerSeq + 1,
    path,
    pixelX: sourceX,
    pixelY: sourceY,
  };
  state.hyperPendingMarkerSeq = pendingMarker.id;
  state.hyperPendingMarkers.push(pendingMarker);
  renderHyperMarkers();
  try {
    const payload = await getHyperTracePayload(path, sourceX, sourceY);
    state.hyperPendingMarkers = state.hyperPendingMarkers.filter((item) => item.id !== pendingMarker.id);
    const runId = state.selectedRunId || "";
    state.hyperClickedTraces.push({
      run_id: runId,
      path,
      kind: "point",
      label: `(${payload.pixel_x}, ${payload.pixel_y})`,
      pixelX: payload.pixel_x,
      pixelY: payload.pixel_y,
      x: payload.x.slice(),
      y: payload.trace.slice(),
    });
    snapshotCurrentRunHyperClickedTraces();
    renderHyperMarkers();
    await renderHyperExtraPlots();
  } catch (error) {
    state.hyperPendingMarkers = state.hyperPendingMarkers.filter((item) => item.id !== pendingMarker.id);
    renderHyperMarkers();
    console.warn("Failed to load clicked hyper trace", error);
  }
}

function getOverviewRange() {
  return clampColorRange(els.overviewLow.value, els.overviewHigh.value);
}

function getGalleryRange() {
  return clampColorRange(state.galleryContrastRange?.low ?? 0, state.galleryContrastRange?.high ?? 100);
}

function getMultiRange() {
  return clampColorRange(els.multiLow.value, els.multiHigh.value);
}

function getHyperRange() {
  return clampColorRange(els.hyperLow.value, els.hyperHigh.value);
}

function getSharedTraceSettings() {
  return {
    normalize: !!els.normalizeToggle.checked,
    savgolWindow: Math.max(0, Math.floor(Number(els.savgolWindow.value || 0))),
    savgolPoly: Math.max(0, Math.floor(Number(els.savgolPoly.value || 1))),
    offsetFactor: (Number(els.offsetRange.value || 0) / 100) ** 2,
    lineWidth: Math.max(0.5, Math.min(6, Number(els.lineWidth.value || 1.5))),
    lineAlpha: Math.max(0.05, Math.min(1, Number(els.lineAlpha.value || 0.9))),
  };
}

function getHyperTraceSettings() {
  return {
    normalize: !!els.hyperNormalizeToggle.checked,
    savgolWindow: Math.max(0, Math.floor(Number(els.hyperSavgolWindow.value || 0))),
    savgolPoly: Math.max(0, Math.floor(Number(els.hyperSavgolPoly.value || 1))),
    offsetFactor: (Number(els.hyperOffsetRange.value || 0) / 100) ** 2,
    lineWidth: Math.max(0.5, Math.min(6, Number(els.hyperLineWidth.value || 1.5))),
    lineAlpha: Math.max(0.05, Math.min(1, Number(els.hyperLineAlpha.value || 0.9))),
  };
}

function applyTraceSettings(rawBundles, { applyOffset = true } = {}) {
  const settings = getSharedTraceSettings();
  return rawBundles.map((bundle, index) => {
    let yValues = bundle.y.slice();
    if (settings.savgolWindow >= 2) {
      yValues = savitzkyGolay(yValues, settings.savgolWindow, settings.savgolPoly);
    }
    if (settings.normalize) {
      yValues = normalizeSeries(yValues);
    }
    if (applyOffset) {
      const localRange = Math.max(1e-12, Math.max(...yValues) - Math.min(...yValues));
      yValues = yValues.map((value) => value + index * localRange * settings.offsetFactor);
    }
    return { ...bundle, y: yValues };
  });
}

function applyHyperReference(yValues, referenceValues, referenceOffset) {
  if (!referenceValues?.length) return yValues.slice();
  const length = Math.min(yValues.length, referenceValues.length);
  return yValues.slice(0, length).map((value, index) => {
    const rawDenominator = Number(referenceValues[index]) + Number(referenceOffset || 0);
    if (!Number.isFinite(rawDenominator)) return Number.NaN;
    const safeDenominator =
      Math.abs(rawDenominator) < 1e-12
        ? (rawDenominator < 0 ? -1e-12 : 1e-12)
        : rawDenominator;
    return value / safeDenominator;
  });
}

function applyHyperTraceSettings(rawBundles, referenceBundle = null, { applyOffset = true } = {}) {
  const settings = getHyperTraceSettings();
  const processedReference = referenceBundle?.y ? referenceBundle.y.slice() : null;
  return rawBundles.map((bundle, index) => {
    let xValues = bundle.x.slice();
    let yValues = bundle.y.slice();
    // Reference division first, then smoothing, then normalization.
    if (processedReference?.length) {
      const length = Math.min(xValues.length, yValues.length, processedReference.length);
      xValues = xValues.slice(0, length);
      yValues = applyHyperReference(yValues.slice(0, length), processedReference.slice(0, length), Number(els.hyperReferenceOffset.value || 0));
    }
    if (settings.savgolWindow >= 2) {
      yValues = savitzkyGolay(yValues, settings.savgolWindow, settings.savgolPoly);
    }
    if (settings.normalize) {
      yValues = normalizeSeries(yValues);
    }
    if (applyOffset) {
      const localRange = Math.max(1e-12, Math.max(...yValues) - Math.min(...yValues));
      yValues = yValues.map((value) => value + index * localRange * settings.offsetFactor);
    }
    return { ...bundle, x: xValues, y: yValues };
  });
}

function updateRangeLabels() {
  const overview = getOverviewRange();
  const multi = getMultiRange();
  const hyper = getHyperRange();
  const marker = getMarkerRange();
  els.overviewRangeLabel.textContent = `${overview.low}% - ${overview.high}%`;
  if (els.multiRangeLabel) els.multiRangeLabel.textContent = `${multi.low}% - ${multi.high}%`;
  els.hyperRangeLabel.textContent = `${hyper.low}% - ${hyper.high}%`;
  els.markerRangeLabel.textContent = `${marker.low}% - ${marker.high}%`;
  saveSessionState();
}

function createMarkerLayer(run) {
  const layer = document.createElement("div");
  layer.className = "marker-layer";
  const selectedOrder = getActiveSpectrumRecords(run).filter((item) => item.position).map((item) => item.path);
  const selectedIndex = new Map(selectedOrder.map((path, index) => [path, index]));
  const selectedColors = getPlotColors(selectedOrder.length);
  const positioned = curveRecords(run).filter((item) => item.position);
  for (const item of positioned) {
    const marker = document.createElement("button");
    marker.type = "button";
    marker.className = "image-marker";
    const number = selectedIndex.has(item.path) ? selectedIndex.get(item.path) : -1;
    if (number >= 0) {
      marker.classList.add("active", "numbered");
      marker.textContent = String(item.plan_index ?? number + 1);
      const color = selectedColors[number % selectedColors.length];
      marker.style.backgroundColor = color;
    }
    marker.style.left = `${item.position.norm_x * 100}%`;
    marker.style.top = `${item.position.norm_y * 100}%`;
    marker.title = item.plan_path ? `${item.plan_label} · ${item.plan_point_label || `Point ${item.plan_index}`}` : `${item.name}\nGrid (${item.grid_x}, ${item.grid_y})`;
    marker.addEventListener("click", () => {
      if (state.selectedSpectra.has(item.path)) removeSelectedSpectrum(item.path);
      else addSelectedSpectrum(item.path);
      setTab("spectra");
      renderAll();
    });
    layer.appendChild(marker);
  }
  return layer;
}

function buildImageStats(item) {
  const bits = [
    item.direction || "N/A",
    `${item.pixel_width} x ${item.pixel_height} px`,
    `${formatNumber(item.size_x, 2)} ${item.size_unit_x} x ${formatNumber(item.size_y, 2)} ${item.size_unit_y}`,
  ];
  if (item.wavenumber_cm1) {
    bits.push(`${formatNumber(item.wavenumber_cm1, 1)} cm-1`);
  }
  return bits.join(" • ");
}

function getMeasurementWavenumber(item, run) {
  const direct = Number(item?.wavenumber_cm1);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const scanValue = Number(run?.scan?.laser_wavenumber_cm1);
  if (Number.isFinite(scanValue) && scanValue > 0) return scanValue;
  return null;
}

function buildMultiImageStats(item, run, processed = null) {
  const bits = [];
  bits.push(`${item.pixel_width} x ${item.pixel_height} px`);
  bits.push(`${formatNumber(item.size_x, 2)} ${item.size_unit_x} x ${formatNumber(item.size_y, 2)} ${item.size_unit_y}`);
  const measurementWavenumber = getMeasurementWavenumber(item, run);
  if (measurementWavenumber != null) {
    bits.push(`${formatNumber(measurementWavenumber, 1)} cm-1`);
  }
  bits.push(`Spectra ${run?.spectrum_count ?? 0}`);
  bits.push(`Hyper ${run?.hyperspectral_count ?? 0}`);
  if (processed) {
    bits.push(`Range ${formatNumber(processed.min, 2)} to ${formatNumber(processed.max, 2)} ${processed.unit}`);
  }
  return bits.join(" • ");
}

function computeDisplayBox(item, options = {}) {
  const maxWidth = Math.max(120, Number(options.maxWidth) || 520);
  const maxHeight = Math.max(90, Number(options.maxHeight) || 320);
  const minWidth = Math.max(80, Number(options.minWidth) || 160);
  const minHeight = Math.max(60, Number(options.minHeight) || 120);
  const width = Math.max(minWidth, item.pixel_width || 250);
  const height = Math.max(minHeight, item.pixel_height || 250);
  const scale = Math.min(maxWidth / width, maxHeight / height);
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

async function renderImageCard(item, run, datasetDir = "", options = {}) {
  const fragment = els.imageCardTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".image-card");
  const variant = options.variant === "multi" ? "multi" : "default";
  if (variant === "multi") {
    card.classList.add("multi-image-card");
  }
  fragment.querySelector(".card-title").textContent = item.display_name || item.name;
  fragment.querySelector(".file-name").textContent = datasetDir ? `${getDatasetLabel(datasetDir)} • ${item.name}` : item.name;
  fragment.querySelector(".stats").textContent = variant === "multi" ? buildMultiImageStats(item, run) : buildImageStats(item);
  const badge = fragment.querySelector(".badge");
  const previewMedia = fragment.querySelector(".preview-media");
  const { width, height } =
    variant === "multi"
      ? computeDisplayBox(item, { maxWidth: 300, maxHeight: 190, minWidth: 120, minHeight: 90 })
      : computeDisplayBox(item);
  fragment.querySelector(".preview-stage").style.height = `${height}px`;

  badge.textContent = "INT";
  badge.classList.add("parsed-badge");

  const canvas = document.createElement("canvas");
  previewMedia.appendChild(canvas);
  try {
    const preview = await getIntPreview(item.path, datasetDir);
    const processed = processPreviewValues(item, preview);
    const range = variant === "multi" ? getMultiRange() : getOverviewRange();
    renderHeatmapToCanvas(canvas, processed, width, height, range.low, range.high);
    if (variant === "default") {
      const actions = document.createElement("div");
      actions.className = "toolbar-group";
      const sourceDir = datasetDir || state.summary?.dataset_dir || "";
      const stem = sanitizeDownloadPart(item.name, "overview");
      const flattened = isTopography(item) && els.flattenTopo.checked;
      const png = document.createElement("button");
      png.type = "button";
      png.className = "action-button compact-action";
      png.textContent = "Export PNG";
      png.title = "Save the displayed preview with its current colors and processing";
      png.addEventListener("click", () => {
        const output = document.createElement("canvas");
        output.width = Math.max(640, canvas.width);
        output.height = canvas.height + 120;
        const ctx = output.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, output.width, output.height);
        ctx.drawImage(canvas, (output.width - canvas.width) / 2, 0);
        ctx.fillStyle = "#111827";
        ctx.font = "14px sans-serif";
        const lines = [item.name, `${item.size_x} ${item.size_unit_x} × ${item.size_y} ${item.size_unit_y} · preview ${processed.width} × ${processed.height}`, `Color range: ${formatNumber(processed.min + (processed.max - processed.min) * range.low / 100, 4)} to ${formatNumber(processed.min + (processed.max - processed.min) * range.high / 100, 4)} ${processed.unit}`, `Flatten: ${flattened ? "row mean + plane" : "off"} · AFM Quick Viewer 0.9.0`];
        lines.forEach((line, i) => ctx.fillText(line, 12, canvas.height + 24 + i * 24, output.width - 24));
        void downloadCanvasAsPng(output, `${stem}_overview.png`, png);
      });
      const csv = document.createElement("button");
      csv.type = "button";
      csv.className = "action-button compact-action";
      csv.textContent = "Export CSV (full)";
      csv.title = "All calibrated source pixels; no flattening or contrast clipping";
      csv.addEventListener("click", async () => {
        csv.disabled = true;
        try {
          const params = new URLSearchParams({ path: item.path, dir: sourceDir, full: "1" });
          const full = await fetchJson(`/api/int-preview?${params}`);
          await exportCsvLines(buildOverviewCsvLines(item, full), `${stem}_full_calibrated.csv`, csv);
        } catch (error) {
          console.warn("Overview CSV export failed", error);
          flashButtonText(csv, "Export failed");
        } finally {
          csv.disabled = false;
        }
      });
      const note = document.createElement("span");
      note.className = "muted";
      note.textContent = "CSV: full pixels, no flattening";
      actions.append(png, csv, note);
      card.append(actions);
    }
    if (variant === "multi") {
      card.__multiRenderContext = { canvas, processed, width, height };
    }
    fragment.querySelector(".stats").textContent =
      variant === "multi"
        ? buildMultiImageStats(item, run, processed)
        : `${buildImageStats(item)} • Range ${formatNumber(processed.min, 2)} to ${formatNumber(processed.max, 2)} ${processed.unit}`;
  } catch {
    previewMedia.textContent = "Preview failed";
  }

  return card;
}

async function renderOverview(run, renderToken = state.viewRenderToken) {
  els.primaryImages.innerHTML = "";
  els.hiddenImages.innerHTML = "";
  if (!run) {
    els.primaryImages.className = "image-grid empty";
    els.primaryImages.textContent = "No run selected.";
    return;
  }

  await refreshOverviewAutoContrast(run);
  if (renderToken !== state.viewRenderToken) return;
  els.primaryImages.className = "image-grid";
  const visiblePrimary = getVisibleMainImages(run);
  const primaryCards = await Promise.all(visiblePrimary.map((item) => renderImageCard(item, run)));
  if (renderToken !== state.viewRenderToken) return;
  for (const card of primaryCards) {
    els.primaryImages.appendChild(card);
  }

  if (!visiblePrimary.length) {
    els.primaryImages.className = "image-grid empty";
    els.primaryImages.textContent = "No main images match the selected Fwd/Bwd filters.";
  }

  if (!run.hidden_images.length) {
    els.hiddenImages.innerHTML = `<p class="muted compact">No hidden channels.</p>`;
  } else {
    els.hiddenImages.innerHTML = "";
    for (const item of run.hidden_images.filter((entry) => !isHiddenArtifactItem(entry))) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pill pill-button";
      if (state.promotedChannels.has(item.display_name)) {
        button.classList.add("active");
      }
      button.textContent = item.display_name || item.name;
      button.addEventListener("click", () => {
        if (state.promotedChannels.has(item.display_name)) {
          state.promotedChannels.delete(item.display_name);
        } else {
          state.promotedChannels.add(item.display_name);
        }
        savePromotedChannels();
        renderAll();
      });
      els.hiddenImages.appendChild(button);
    }
  }
}

function createGalleryMetaCell(label, value) {
  const cell = document.createElement("div");
  cell.className = "gallery-meta-cell";
  const labelEl = document.createElement("p");
  labelEl.className = "gallery-meta-label";
  labelEl.textContent = label;
  const valueEl = document.createElement("p");
  valueEl.className = "gallery-meta-value";
  valueEl.textContent = value;
  cell.append(labelEl, valueEl);
  return cell;
}

function renderGalleryChannelSelector() {
  if (!els.galleryChannelSelector || !els.galleryChannelHelp) return;
  const availableChannels = getGalleryAvailableChannels();
  const selectedChannels = syncGallerySelectedChannels(availableChannels);
  els.galleryChannelSelector.innerHTML = "";
  if (!availableChannels.length) {
    els.galleryChannelHelp.textContent = "No image channels found in the current folder.";
    return;
  }
  els.galleryChannelHelp.textContent = `${selectedChannels.length}/${GALLERY_CHANNEL_LIMIT} selected`;
  availableChannels.forEach((channel) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pill pill-button gallery-channel-pill";
    const active = selectedChannels.includes(channel);
    button.classList.toggle("active", active);
    button.disabled = !active && selectedChannels.length >= GALLERY_CHANNEL_LIMIT;
    button.textContent = channel;
    button.addEventListener("click", () => {
      const current = syncGallerySelectedChannels(availableChannels).slice();
      if (current.includes(channel)) {
        if (current.length === 1) return;
        state.gallerySelectedChannels = current.filter((value) => value !== channel);
      } else {
        if (current.length >= GALLERY_CHANNEL_LIMIT) return;
        state.gallerySelectedChannels = [...current, channel];
      }
      void renderGalleryBrowserPanel();
    });
    els.galleryChannelSelector.appendChild(button);
  });
}

async function populateGalleryPreviewSlot(slotStage, slot, datasetDir = "") {
  const media = slotStage.querySelector(".preview-media");
  if (!media) return;
  media.innerHTML = "";
  slotStage.title = slot.channel || "";
  if (!slot.item) {
    const empty = document.createElement("div");
    empty.className = "gallery-preview-empty";
    empty.textContent = "No preview";
    media.appendChild(empty);
    return;
  }
  const canvas = document.createElement("canvas");
  media.appendChild(canvas);
  try {
    const { processed, width, height } = await getGalleryProcessedPreview(slot.item, datasetDir);
    const range = getGalleryRange();
    renderHeatmapToCanvas(canvas, processed, width, height, range.low, range.high);
    slotStage.__galleryRenderContext = { canvas, processed, width, height };
  } catch (error) {
    console.warn("Failed to render gallery preview", slot.item?.path, error);
    media.innerHTML = "";
    const fallback = document.createElement("div");
    fallback.className = "gallery-preview-empty";
    fallback.textContent = "Preview failed";
    media.appendChild(fallback);
  }
}

function openGalleryRun(runId, tab = "overview") {
  state.selectedTab = tab;
  selectRun(runId);
}

// Gallery display preferences are independent of dataset and analysis settings.
const galleryLayoutInput = document.getElementById("gallery-layout");
const gallerySizeInput = document.getElementById("gallery-card-size");
try {
  galleryLayoutInput.value = localStorage.getItem("afm-gallery-layout") === "list" ? "list" : "grid";
  gallerySizeInput.value = localStorage.getItem("afm-gallery-size") || "320";
} catch (_) { /* Storage may be unavailable in private browser sessions. */ }
function applyGalleryLayout() {
  const list = document.getElementById("gallery-browser-list");
  list.dataset.layout = galleryLayoutInput.value;
  list.classList.toggle("gallery-compact", Number(gallerySizeInput.value) <= 260);
  list.style.setProperty("--gallery-card-size", `${gallerySizeInput.value}px`);
  list.querySelectorAll(".gallery-card-details").forEach((details) => {
    details.open = galleryLayoutInput.value === "list";
  });
}
[galleryLayoutInput, gallerySizeInput].forEach((input) => input.addEventListener("input", () => {
  applyGalleryLayout();
  try {
    localStorage.setItem("afm-gallery-layout", galleryLayoutInput.value);
    localStorage.setItem("afm-gallery-size", gallerySizeInput.value);
  } catch (_) { /* Preferences remain active for this session. */ }
}));
const galleryPreviewQueue = [];
let galleryPreviewWorkers = 0;
function drainGalleryPreviews() {
  while (galleryPreviewWorkers < 3 && galleryPreviewQueue.length) {
    const card = galleryPreviewQueue.shift();
    if (!card.isConnected) continue;
    galleryPreviewWorkers++;
    card.__loadPreviews().finally(() => {
      galleryPreviewWorkers--;
      drainGalleryPreviews();
    });
  }
}
const galleryPreviewObserver = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    galleryPreviewObserver.unobserve(target);
    galleryPreviewQueue.push(target);
  });
  drainGalleryPreviews();
}, { rootMargin: "300px" });
const galleryLightbox = document.getElementById("gallery-lightbox");
let galleryLightboxRuns = [];
let galleryLightboxIndex = 0;
let galleryLightboxChannel = 0;
let galleryLightboxToken = 0;
let galleryLightboxReturnFocus = null;
function openGalleryLightbox(runId, channelIndex = 0) {
  if (isTimeOnlyRun(state.summary?.runs.find((run) => run.id === runId))) {
    openGalleryRun(runId);
    return;
  }
  galleryLightboxRuns = getFilteredRuns().slice();
  galleryLightboxIndex = galleryLightboxRuns.findIndex((run) => run.id === runId);
  if (galleryLightboxIndex < 0) return;
  galleryLightboxChannel = channelIndex;
  galleryLightboxReturnFocus = document.activeElement;
  galleryLightbox.showModal();
  void renderGalleryLightbox();
}
async function renderGalleryLightbox() {
  const token = ++galleryLightboxToken;
  const run = galleryLightboxRuns[galleryLightboxIndex];
  const slots = getGalleryPreviewSlots(run);
  galleryLightboxChannel = Math.min(galleryLightboxChannel, Math.max(0, slots.length - 1));
  const slot = slots[galleryLightboxChannel];
  document.getElementById("gallery-lightbox-title").textContent = run.id;
  document.getElementById("gallery-lightbox-meta").textContent = `${run.recorded_at || ""} · ${slot?.channel || "No image"}`;
  document.getElementById("gallery-lightbox-position").textContent = `${galleryLightboxIndex + 1} / ${galleryLightboxRuns.length}`;
  document.getElementById("gallery-lightbox-prev").disabled = galleryLightboxIndex === 0;
  document.getElementById("gallery-lightbox-next").disabled = galleryLightboxIndex === galleryLightboxRuns.length - 1;
  const channels = document.getElementById("gallery-lightbox-channels");
  channels.replaceChildren();
  slots.forEach((entry, index) => {
    const button = document.createElement("button");
    button.className = "pill pill-button";
    button.textContent = entry.channel;
    button.setAttribute("aria-pressed", String(index === galleryLightboxChannel));
    button.classList.toggle("active", index === galleryLightboxChannel);
    button.addEventListener("click", () => { galleryLightboxChannel = index; void renderGalleryLightbox(); });
    channels.append(button);
  });
  const media = document.querySelector("#gallery-lightbox-image .preview-media");
  media.textContent = slot?.item ? "Loading preview…" : "No preview for this channel";
  if (!slot?.item) return;
  try {
    const { processed, width, height } = await getGalleryProcessedPreview(slot.item, state.summary.dataset_dir);
    if (token !== galleryLightboxToken || !galleryLightbox.open) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1200 / width, 900 / height);
    const range = getGalleryRange();
    renderHeatmapToCanvas(canvas, processed, Math.round(width * scale), Math.round(height * scale), range.low, range.high);
    media.replaceChildren(canvas);
  } catch (_) {
    if (token === galleryLightboxToken) media.textContent = "Preview unavailable. Open Overview to inspect this run.";
  }
}
function stepGalleryLightbox(step) {
  const index = galleryLightboxIndex + step;
  if (index < 0 || index >= galleryLightboxRuns.length) return;
  galleryLightboxIndex = index;
  void renderGalleryLightbox();
}
document.getElementById("gallery-lightbox-close").onclick = () => galleryLightbox.close();
document.getElementById("gallery-lightbox-prev").onclick = () => stepGalleryLightbox(-1);
document.getElementById("gallery-lightbox-next").onclick = () => stepGalleryLightbox(1);
document.getElementById("gallery-lightbox-overview").onclick = () => {
  const run = galleryLightboxRuns[galleryLightboxIndex];
  galleryLightbox.close();
  openGalleryRun(run.id);
};
galleryLightbox.addEventListener("close", () => {
  galleryLightboxToken++;
  galleryLightboxReturnFocus?.focus({ preventScroll: true });
});
galleryLightbox.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight"].includes(event.key)) {
    event.preventDefault();
    stepGalleryLightbox(event.key === "ArrowLeft" ? -1 : 1);
  }
});

function buildGalleryRunCard(run, datasetDir = "") {
  const card = document.createElement("article");
  card.className = "panel gallery-run-card interactive-card";
  card.tabIndex = 0;
  card.setAttribute("aria-label", `Preview ${run.id}`);
  if (run.id === state.selectedRunId) {
    card.classList.add("active");
  }

  const previewColumn = document.createElement("div");
  previewColumn.className = "gallery-preview-column";
  const titleBlock = document.createElement("div");
  titleBlock.className = "gallery-title-block";
  const titleRow = document.createElement("div");
  titleRow.className = "gallery-title-row";
  const title = document.createElement("h3");
  title.className = "gallery-run-title";
  title.textContent = run.id;
  const recorded = document.createElement("p");
  recorded.className = "gallery-run-time muted";
  recorded.textContent = run.recorded_at || "-";
  titleRow.append(title, recorded);
  titleBlock.append(titleRow);

  const previewStrip = document.createElement("div");
  previewStrip.className = "gallery-preview-strip";
  const previewSlots = getGalleryPreviewSlots(run);
  previewStrip.style.setProperty("--gallery-preview-count", String(Math.max(1, previewSlots.length)));
  previewSlots.forEach((slot, slotIndex) => {
    const slotEl = document.createElement("div");
    slotEl.className = "gallery-preview-slot";
    slotEl.innerHTML = `
      <div class="preview-stage">
        <div class="preview-media"></div>
      </div>
    `;
    const label = document.createElement("span");
    label.className = "gallery-channel-caption";
    label.textContent = slot.channel;
    slotEl.appendChild(label);
    slotEl.addEventListener("click", (event) => {
      event.stopPropagation();
      openGalleryLightbox(run.id, slotIndex);
    });
    previewStrip.appendChild(slotEl);
  });
  previewColumn.append(titleBlock, previewStrip);

  const meta = document.createElement("div");
  meta.className = "gallery-run-meta";
  const scan = run.scan || {};
  const scanText = (scan.x_range || scan.y_range)
    ? `Scan ${formatNumber(scan.x_range, 2)} ${scan.x_unit || ""} x ${formatNumber(scan.y_range, 2)} ${scan.y_unit || ""}`.replace(/\s+/g, " ").trim()
    : "Not available";
  const pixelText = scan.x_pixel && scan.y_pixel ? `${scan.x_pixel} x ${scan.y_pixel}` : "Not available";
  const filesText = `${run.image_count} images • ${run.spectrum_count} spectra • ${run.hyperspectral_count} hyper`;
  const laserText = scan.laser_wavenumber_cm1 ? `${formatNumber(scan.laser_wavenumber_cm1, 1)} cm⁻¹` : "Not available";
  const primaryColumn = document.createElement("div");
  primaryColumn.className = "gallery-meta-column";
  primaryColumn.append(
    createGalleryMetaCell("Pixels", pixelText),
    createGalleryMetaCell("Scan", scanText)
  );
  const secondaryColumn = document.createElement("div");
  secondaryColumn.className = "gallery-meta-column";
  secondaryColumn.append(
    createGalleryMetaCell("Files", filesText),
    createGalleryMetaCell("Folder", getDatasetLabel(datasetDir))
  );

  const note = document.createElement("div");
  note.className = "gallery-meta-cell gallery-note-cell";
  const noteHead = document.createElement("div");
  noteHead.className = "gallery-note-head";
  const noteLabel = document.createElement("span");
  noteLabel.className = "gallery-meta-label gallery-note-label";
  noteLabel.textContent = "Note";
  const noteEditButton = document.createElement("button");
  noteEditButton.type = "button";
  noteEditButton.className = "note-inline-button gallery-note-edit";
  noteEditButton.textContent = "Edit";
  noteEditButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    editRunNote(run, () => {
      refreshRunBrowserViews();
      renderAll();
    });
  });
  noteHead.append(noteLabel, noteEditButton);
  const noteBody = document.createElement("p");
  noteBody.className = "gallery-note-body";
  const noteText = getRunNoteText(run);
  noteBody.textContent = noteText || "-";
  note.append(noteHead, noteBody);

  note.addEventListener("click", (event) => event.stopPropagation());
  meta.append(primaryColumn, secondaryColumn);

  const actions = document.createElement("div");
  actions.className = "gallery-run-actions";

  const favoriteButton = document.createElement("button");
  favoriteButton.type = "button";
  favoriteButton.className = "action-button compact-action gallery-action-button gallery-favorite-button";
  favoriteButton.classList.toggle("active", isFavoriteRun(run.id));
  favoriteButton.textContent = isFavoriteRun(run.id) ? "Favorite On" : "Favorite";
  favoriteButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const nextFavorite = !isFavoriteRun(run.id);
    setFavoriteRun(run.id, nextFavorite);
    saveFavoriteRuns();
    void addPersistentEvent("toggle_favorite", run.id, {
      text: nextFavorite ? "favorite on" : "favorite off",
    });
    refreshRunBrowserViews();
  });

  const multiButton = document.createElement("button");
  multiButton.type = "button";
  multiButton.className = "action-button compact-action gallery-action-button gallery-multi-button";
  multiButton.classList.toggle("active", isMultiRunSelected(datasetDir, run.id));
  multiButton.textContent = isMultiRunSelected(datasetDir, run.id) ? "Remove Multi" : "Add Multi";
  multiButton.addEventListener("click", async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (isMultiRunSelected(datasetDir, run.id)) {
      removeMultiDataset(datasetDir, run.id);
    } else {
      addMultiRunEntry(datasetDir, run.id);
    }
    renderMultiDatasets();
    updateMultiRunButton();
    refreshRunBrowserViews();
    saveSessionState();
    if (state.selectedTab === "multi") {
      await renderMultiPanel();
    }
  });

  const groupButtons = document.createElement("div");
  groupButtons.className = "gallery-group-buttons";
  [1, 2, 3].forEach((groupId) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "action-button compact-action gallery-action-button gallery-group-button";
    button.classList.toggle("active", runHasGroup(run.id, groupId));
    button.textContent = `G${groupId}`;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const nextChecked = !runHasGroup(run.id, groupId);
      setRunGroupSelection(run.id, groupId, nextChecked);
      refreshRunBrowserViews();
    });
    groupButtons.appendChild(button);
  });

  favoriteButton.textContent = isFavoriteRun(run.id) ? "★ Favorite" : "☆ Favorite";
  multiButton.textContent = isMultiRunSelected(datasetDir, run.id) ? "✓ In Multi" : "+ Multi";
  const details = document.createElement("details");
  details.className = "gallery-card-details";
  const summary = document.createElement("summary");
  summary.textContent = "Details & groups";
  details.append(summary, meta, groupButtons);
  details.addEventListener("click", (event) => event.stopPropagation());
  const scanLabel = document.createElement("p");
  scanLabel.className = "gallery-scan-label muted";
  scanLabel.textContent = scanText;
  const overviewButton = document.createElement("button");
  overviewButton.type = "button";
  overviewButton.className = "action-button compact-action";
  const hasSpectra = (run.spectrum_count ?? run.spectra?.length ?? 0) > 0;
  overviewButton.textContent = hasSpectra ? "Spectra ↗" : "Overview ↗";
  overviewButton.addEventListener("click", (event) => {
    event.stopPropagation();
    openGalleryRun(run.id, hasSpectra ? "spectra" : "overview");
  });
  actions.append(favoriteButton, multiButton, overviewButton);
  const essentials = document.createElement("div");
  essentials.className = "gallery-card-essentials";
  const curveCounts = document.createElement("p");
  curveCounts.className = "gallery-scan-label";
  curveCounts.textContent = `Spectra ${run.spectrum_count ?? 0} · Hyper ${run.hyperspectral_count ?? 0}`;
  essentials.append(scanLabel, curveCounts, createGalleryMetaCell("Wavenumber", laserText), note);
  card.append(previewColumn, essentials, actions, details);
  card.addEventListener("click", () => {
    openGalleryLightbox(run.id);
  });
  card.addEventListener("keydown", (event) => {
    if (event.target === card && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      openGalleryLightbox(run.id);
    }
  });
  card.__loadPreviews = () => Promise.all(
    previewSlots.map((slot, index) => populateGalleryPreviewSlot(previewStrip.children[index], slot, datasetDir))
  );
  previewStrip.querySelectorAll(".preview-media").forEach((media) => { media.textContent = "Loading preview…"; });
  return card;
}

async function renderGalleryBrowserPanel({ scrollToTop = false } = {}) {
  if (!els.galleryBrowserList || !els.galleryBrowserSummary) return;
  const requestToken = state.galleryPanelRequestToken + 1;
  state.galleryPanelRequestToken = requestToken;

  if (!state.summary?.runs?.length) {
    els.galleryBrowserSummary.textContent = "No folder selected.";
    els.galleryBrowserList.className = "gallery-browser-list empty";
    els.galleryBrowserList.textContent = "No folder selected.";
    renderGalleryChannelSelector();
    return;
  }

  renderGalleryChannelSelector();
  const runs = getFilteredRuns();
  if (state.galleryAutoContrastEnabled) {
    await refreshGalleryAutoContrast(runs, state.summary?.dataset_dir || "");
    if (requestToken !== state.galleryPanelRequestToken) return;
  }
  els.galleryBrowserSummary.textContent = buildGallerySummaryText(runs.length);
  if (!runs.length) {
    els.galleryBrowserList.className = "gallery-browser-list empty";
    els.galleryBrowserList.textContent = "No runs match the current search or filters.";
    return;
  }

  els.galleryBrowserList.className = "gallery-browser-list";
  galleryPreviewObserver.disconnect();
  galleryPreviewQueue.length = 0;
  els.galleryBrowserList.innerHTML = "";
  const datasetDir = state.summary?.dataset_dir || "";
  const cards = runs.map((run) => buildGalleryRunCard(run, datasetDir));
  if (requestToken !== state.galleryPanelRequestToken) return;
  els.galleryBrowserList.replaceChildren(...cards);
  applyGalleryLayout();
  cards.forEach((card) => galleryPreviewObserver.observe(card));
  if (scrollToTop) {
    els.galleryBrowserList.scrollTop = 0;
  }
}

function buildMultiFallbackCard(datasetDir, run) {
  const card = document.createElement("article");
  card.className = "panel image-card multi-image-card interactive-card";
  const scan = run.scan || {};
  const summaryBits = [];
  if (scan.x_pixel && scan.y_pixel) {
    summaryBits.push(`Pixels ${scan.x_pixel} x ${scan.y_pixel}`);
  }
  if (scan.x_range || scan.y_range) {
    summaryBits.push(
      `Scan ${formatNumber(scan.x_range, 2)} ${scan.x_unit || ""} x ${formatNumber(scan.y_range, 2)} ${scan.y_unit || ""}`.replace(/\s+/g, " ").trim()
    );
  }
  if (scan.laser_wavenumber_cm1) {
    summaryBits.push(`${formatNumber(scan.laser_wavenumber_cm1, 1)} cm⁻¹`);
  }
  summaryBits.push(`Spectra ${run.spectrum_count}`);
  summaryBits.push(`Hyper ${run.hyperspectral_count}`);
  card.innerHTML = `
    <div class="card-head">
      <div>
        <strong class="card-title">${getDatasetLabel(datasetDir)} • ${run.id}</strong>
        <p class="muted file-name">${datasetDir}</p>
      </div>
      <span class="badge parsed-badge">RUN</span>
    </div>
    <div class="preview-stage" style="height: 180px;">
      <div class="preview-media" style="display:flex;align-items:center;justify-content:center;color:var(--muted);">No preview image</div>
    </div>
    <p class="muted stats">${summaryBits.join(" • ")}</p>
  `;
  return card;
}

function resolveMultiEntries() {
  const resolvedEntries = [];
  const channelLabels = new Set();
  for (const entry of state.multiRunEntries) {
    const summary = state.multiSummaries[normalizeDatasetPath(entry.datasetDir)];
    const run = summary?.runs?.find((item) => item.id === entry.runId);
    if (!summary || !run) continue;
    const datasetDir = summary.dataset_dir;
    getRepresentativeImageCandidates(run).forEach((item) => {
      const label = getImageChannelLabel(item);
      if (label) channelLabels.add(label);
    });
    resolvedEntries.push({
      datasetDir,
      run,
      representative: getRepresentativeImageForRun(run, state.selectedMultiRepresentativeChannel),
    });
  }
  return {
    resolvedEntries,
    channelLabels: [...channelLabels].sort((a, b) => a.localeCompare(b)),
  };
}

async function renderMultiPanel() {
  if (!els.multiGroups || !els.multiSummary) return;
  const requestToken = state.multiPanelRequestToken + 1;
  state.multiPanelRequestToken = requestToken;
  els.multiGroups.innerHTML = "";
  if (!state.multiRunEntries.length) {
    els.multiGroups.className = "multi-groups empty";
    els.multiGroups.textContent = "No multi runs selected.";
    els.multiSummary.textContent = "Add the current run to Multi.";
    if (els.multiRemoveAll) els.multiRemoveAll.disabled = true;
    if (els.multiChannelSelect) {
      els.multiChannelSelect.innerHTML = `<option value="">Auto</option>`;
      els.multiChannelSelect.value = "";
    }
    return;
  }

  await refreshMultiSummaries();
  if (requestToken !== state.multiPanelRequestToken) return;
  const { resolvedEntries, channelLabels } = resolveMultiEntries();
  if (els.multiChannelSelect) {
    els.multiChannelSelect.innerHTML = "";
    const autoOption = document.createElement("option");
    autoOption.value = "";
    autoOption.textContent = "Auto";
    els.multiChannelSelect.appendChild(autoOption);
    channelLabels.forEach((label) => {
      const option = document.createElement("option");
      option.value = label;
      option.textContent = label;
      els.multiChannelSelect.appendChild(option);
    });
    if (state.selectedMultiRepresentativeChannel && channelLabels.includes(state.selectedMultiRepresentativeChannel)) {
      els.multiChannelSelect.value = state.selectedMultiRepresentativeChannel;
    } else {
      state.selectedMultiRepresentativeChannel = "";
      els.multiChannelSelect.value = "";
    }
  }

  if (!resolvedEntries.length) {
    if (requestToken !== state.multiPanelRequestToken) return;
    els.multiGroups.className = "multi-groups empty";
    els.multiGroups.textContent = "Selected multi runs are no longer available.";
    els.multiSummary.textContent = `Multi runs ${state.multiRunEntries.length}`;
    if (els.multiRemoveAll) els.multiRemoveAll.disabled = state.multiRunEntries.length === 0;
    return;
  }

  resolvedEntries.sort((a, b) => {
    const runCompare = a.run.id.localeCompare(b.run.id);
    if (runCompare !== 0) return runCompare;
    return a.datasetDir.localeCompare(b.datasetDir);
  });
  if (state.multiAutoContrastEnabled) {
    await refreshMultiAutoContrast(resolvedEntries);
    if (requestToken !== state.multiPanelRequestToken) return;
  }

  const runIds = [...new Set(resolvedEntries.map((entry) => entry.run.id))];
  els.multiGroups.className = "image-grid multi-image-grid";
  const cards = await Promise.all(
    resolvedEntries.map(async ({ datasetDir, run, representative }) => {
      const card =
        representative
          ? await renderImageCard(representative, run, datasetDir, { variant: "multi" })
          : buildMultiFallbackCard(datasetDir, run);
      card.classList.add("interactive-card");
      const title = card.querySelector(".card-title");
      const fileName = card.querySelector(".file-name");
      const stats = card.querySelector(".stats");
      const cardHead = card.querySelector(".card-head");
      const head = card.querySelector(".card-head > div");
      const badge = card.querySelector(".badge");
      if (head) {
        const eyebrow = document.createElement("p");
        eyebrow.className = "multi-run-chip";
        eyebrow.textContent = getDatasetLabel(datasetDir);
        head.prepend(eyebrow);
      }
      if (cardHead) {
        const actions = document.createElement("div");
        actions.className = "multi-card-actions";
        if (badge) actions.appendChild(badge);
        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "multi-card-remove";
        removeButton.textContent = "Remove";
        removeButton.setAttribute("aria-label", `Remove ${run.id} from Multi`);
        removeButton.addEventListener("click", async (event) => {
          event.preventDefault();
          event.stopPropagation();
          removeMultiDataset(datasetDir, run.id);
          renderMultiDatasets();
          updateMultiRunButton();
          refreshRunBrowserViews();
          saveSessionState();
          await renderMultiPanel();
        });
        actions.appendChild(removeButton);
        cardHead.appendChild(actions);
      }
      if (title) title.textContent = run.id;
      if (fileName) fileName.textContent = datasetDir;
      if (stats && representative) {
        stats.textContent = buildMultiImageStats(representative, run);
      }
      card.addEventListener("click", async () => {
        try {
          await loadDataset(datasetDir, false);
          selectRun(run.id);
          setTab("overview");
        } catch (error) {
          console.warn("Failed to open multi run", error);
        }
      });
      return card;
    })
  );
  if (requestToken !== state.multiPanelRequestToken) return;
  els.multiGroups.replaceChildren(...cards);
  if (els.multiRemoveAll) els.multiRemoveAll.disabled = false;
  const channelText = state.selectedMultiRepresentativeChannel ? ` • Channel ${state.selectedMultiRepresentativeChannel}` : " • Channel Auto";
  els.multiSummary.textContent = `Multi runs ${state.multiRunEntries.length} • Run groups ${runIds.length}${channelText}`;
}

async function updateSeriesOptions(run, payloadMap = null, renderToken = state.viewRenderToken) {
  const selectedRecords = getActiveSpectrumRecords(run);
  const effectiveRecords = selectedRecords;
  const selectedPayloads = payloadMap || (await loadSelectedSpectraPayloads(run, renderToken));
  const union = new Set();

  for (const record of effectiveRecords) {
    try {
      const payload = selectedPayloads.get(record.path);
      if (renderToken !== state.viewRenderToken) return;
      if (!payload) continue;
      for (const name of payload.preferred_series || []) {
        union.add(name);
      }
    } catch (error) {
      console.warn("Failed to load series options for", record.path, error);
    }
  }

  if (!union.size) {
    els.seriesSelect.innerHTML = `<option value="">No available signals</option>`;
    if (!selectedRecords.length) {
      return;
    }
    state.selectedSeriesName = "";
    return;
  }

  const names = Array.from(union);
  if (!state.selectedSeriesName || !union.has(state.selectedSeriesName)) {
    state.selectedSeriesName = names[0];
  }

  els.seriesSelect.innerHTML = names
    .map((name) => `<option value="${name}" ${name === state.selectedSeriesName ? "selected" : ""}>${name}</option>`)
    .join("");
}

function updateReferenceControls(run) {
  const allRecords = curveRecords(run);
  const runSettings = run ? getRunScopedValue(state.runSpectraSettings, run.id, state.summary?.dataset_dir || "") || {} : {};
  const previous = String(runSettings.reference_path || els.referenceSelect.value || "");
  const options = ['<option value="">None</option>'];
  for (const item of allRecords) {
    options.push(`<option value="${item.path}">${item.name.replace(/^PtSe\d+_?/, "")}</option>`);
  }
  els.referenceSelect.innerHTML = options.join("");
  if (previous && allRecords.some((item) => item.path === previous)) {
    els.referenceSelect.value = previous;
  } else {
    els.referenceSelect.value = "";
  }
  const enabled = !!els.referenceToggle.checked;
  els.referenceSelect.disabled = !enabled;
  els.referenceOffset.disabled = !enabled;
}

function setSpectraControlsDisabled(disabled) {
  els.checkAllButton.disabled = disabled;
  els.seriesSelect.disabled = disabled;
  els.referenceToggle.disabled = disabled;
  els.referenceSelect.disabled = disabled || !els.referenceToggle.checked;
  els.referenceOffset.disabled = disabled || !els.referenceToggle.checked;
  els.normalizeToggle.disabled = disabled;
  els.savgolWindow.disabled = disabled;
  els.savgolPoly.disabled = disabled;
  els.offsetRange.disabled = disabled;
  els.lineWidth.disabled = disabled;
  els.lineAlpha.disabled = disabled;
  els.xMin.disabled = disabled;
  els.xMax.disabled = disabled;
  els.yMin.disabled = disabled;
  els.yMax.disabled = disabled;
  els.showGuideLine.disabled = disabled;
  els.autoFitButton.disabled = disabled;
  if (els.plotHeatmapRenderMode) els.plotHeatmapRenderMode.disabled = disabled || state.spectraViewMode !== "heatmap";
  els.plotCopyButton.disabled = disabled;
  els.plotExportPngButton.disabled = disabled;
  els.plotExportCsvButton.disabled = disabled;
  if (disabled) {
    if (els.markerCopyButton) els.markerCopyButton.disabled = true;
    if (els.markerExportPngButton) els.markerExportPngButton.disabled = true;
    if (els.markerExportCsvButton) els.markerExportCsvButton.disabled = true;
  } else {
    updateMarkerActionStates();
  }
}

function updateCheckAllButton(run) {
  const selectable = run ? curveRecords(run).filter((item) => !isPowerSpectrumRecord(item)) : [];
  const allChecked = selectable.length > 0 && selectable.every((item) => state.selectedSpectra.has(item.path));
  els.checkAllButton.textContent = allChecked ? "Uncheck All" : "Check All";
  els.checkAllButton.disabled = selectable.length === 0;
}

function appendSpectrumSectionTitle(container, title) {
  const heading = document.createElement("div");
  heading.className = "spectrum-section-title";
  heading.textContent = title;
  container.appendChild(heading);
}

const spectrumPlanExpansion = new Map();

function appendSpectrumPlan(container, run, plan, items) {
  const index = run.delay_plans.findIndex(p => p.path === plan.path) + 1;
  const key = JSON.stringify([state.summary?.dataset_dir, run.id, plan.path]);
  const selected = items.filter(item => state.selectedSpectra.has(item.path)).length;
  const details = document.createElement("details");
  details.className = "spectrum-plan-group";
  details.dataset.planPath = plan.path;
  details.open = spectrumPlanExpansion.get(key) ?? (activeCurveSet === plan.path || selected > 0);
  const summary = document.createElement("summary");
  const title = document.createElement("span");
  title.className = "spectrum-plan-title";
  title.textContent = `Plan ${index}`;
  title.title = plan.label;
  const count = document.createElement("span");
  count.className = "spectrum-plan-count";
  count.textContent = `${selected}/${items.length} selected`;
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "action-button compact-action spectrum-plan-check";
  const allChecked = items.length > 0 && selected === items.length;
  toggle.textContent = allChecked ? "Uncheck All" : "Check All";
  toggle.setAttribute("aria-label", `Plan ${index}: ${toggle.textContent}`);
  toggle.disabled = !items.length;
  toggle.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    spectrumPlanExpansion.set(key, details.open);
    for (const item of items) {
      if (allChecked) removeSelectedSpectrum(item.path);
      else addSelectedSpectrum(item.path);
    }
    renderAll();
  });
  summary.append(title, count, toggle);
  details.append(summary);
  const body = document.createElement("div");
  body.className = "spectrum-plan-body";
  if (!items.length) {
    const note = document.createElement("p");
    note.className = "muted";
    note.textContent = `No saved curves · ${plan.phase}`;
    body.append(note);
  }
  for (const item of items) appendSpectrumRow(body, item);
  details.append(body);
  details.addEventListener("toggle", () => {
    if (details.isConnected) spectrumPlanExpansion.set(key, details.open);
  });
  container.append(details);
}

function appendSpectrumRow(container, item) {
  const row = document.createElement("label");
  row.className = "spectrum-inline-row";
  row.title = item.name;
  const checked = state.selectedSpectra.has(item.path) ? "checked" : "";
  row.innerHTML = `
    <input type="checkbox" data-path="${item.path}" ${checked} />
    <strong class="spectrum-inline-name">${getCompactSpectrumLabel(item.name)}</strong>
  `;
  row.querySelector("input").addEventListener("change", (event) => {
    if (event.target.checked) addSelectedSpectrum(item.path);
    else removeSelectedSpectrum(item.path);
    renderAll();
  });
  if (item.plan_path) {
    row.querySelector("strong").textContent = `${item.plan_point_label || `Point ${item.plan_index}`}${item.plan_status === "incomplete" ? " · incomplete" : item.sampling_shortfall ? " · fewer samples" : ""}`;
    row.title = `${item.plan_label} / ${item.name}`;
  }
  container.appendChild(row);
}

function getPlotColors(count) {
  if (count <= 10) {
    return ["#4dd0e1", "#ffcc66", "#ff7b72", "#9ef0a0", "#c7a4ff", "#ff9f80", "#87f5ff", "#ffd166", "#06d6a0", "#ef476f"].slice(0, count);
  }
  const colors = [];
  for (let index = 0; index < count; index += 1) {
    const [r, g, b] = getSpectrumColor(index / Math.max(1, count - 1));
    colors.push(`rgb(${r}, ${g}, ${b})`);
  }
  return colors;
}

function drawPolylineWithNaNGaps(ctx, xValues, yValues, mapX, mapY) {
  let drawing = false;
  const length = Math.min(xValues.length, yValues.length);
  for (let i = 0; i < length; i += 1) {
    const xv = Number(xValues[i]);
    const yv = Number(yValues[i]);
    if (!Number.isFinite(xv) || !Number.isFinite(yv)) {
      drawing = false;
      continue;
    }
    const px = mapX(xv);
    const py = mapY(yv);
    if (!drawing) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      drawing = true;
    } else {
      ctx.lineTo(px, py);
    }
    const nextX = Number(xValues[i + 1]);
    const nextY = Number(yValues[i + 1]);
    if (!Number.isFinite(nextX) || !Number.isFinite(nextY) || i === length - 1) {
      ctx.stroke();
      drawing = false;
    }
  }
}

function clearPlot(message) {
  document.getElementById("fd-legend").replaceChildren();
  updateSpectraViewControls();
  els.plotSubtitle.textContent = message;
  state.lastPlotBaseSubtitle = message;
  state.lastPlotBundles = [];
  state.lastPlotBaseBundles = [];
  state.lastPlotExportBundles = [];
  state.lastPlotSeriesName = "";
  clearCurrentSpectraPayloadCache();
  state.spectraPlotView = null;
  state.spectraPlotGeometry = null;
  state.spectraAxisZoomDrag = null;
  state.spectraRangeSelection = null;
  state.spectraRangeDrag = null;
  state.hoverGuide = null;
  state.hoverPinnedGuides = [];
  els.plotHover.textContent = `Hover over the plot to read ${curveAxisLabel()}.`;
  const { width, height } = getOverlayPlotMetrics();
  const ctx = setCanvasSize(els.plotCanvas, width, height);
  fillPlotBackground(ctx, width, height);
}

function syncAxisInputs(view, xMinInput, xMaxInput, yMinInput, yMaxInput) {
  if (!view) return;
  if (xMinInput) xMinInput.value = formatNumber(view.xMin, 2);
  if (xMaxInput) xMaxInput.value = formatNumber(view.xMax, 2);
  if (yMinInput) yMinInput.value = formatNumber(view.yMin, 2);
  if (yMaxInput) yMaxInput.value = formatNumber(view.yMax, 2);
}

function clearAxisInputs(xMinInput, xMaxInput, yMinInput, yMaxInput) {
  if (xMinInput) xMinInput.value = "";
  if (xMaxInput) xMaxInput.value = "";
  if (yMinInput) yMinInput.value = "";
  if (yMaxInput) yMaxInput.value = "";
}

function buildOffsetPlotBundles(baseBundles) {
  if (!Array.isArray(baseBundles) || !baseBundles.length) return [];
  const offsetFactor = Number(els.offsetRange.value || 0) / 100;
  const fineOffset = offsetFactor * offsetFactor;
  return baseBundles.map((bundle, index) => {
    const yValues = Array.isArray(bundle?.y) ? bundle.y.map((value) => Number(value)) : [];
    const finite = yValues.filter((value) => Number.isFinite(value));
    const localRange = bundle.fdOffsetRange ?? (finite.length ? Math.max(1e-12, Math.max(...finite) - Math.min(...finite)) : 1);
    return {
      label: bundle.label,
      x: Array.isArray(bundle?.x) ? bundle.x.slice() : [],
      y: yValues.map((value) => (Number.isFinite(value) ? value + (bundle.fdOffsetIndex ?? index) * localRange * fineOffset : value)),
    };
  });
}

function updateSpectraViewControls() {
  if (els.plotSpectraModeButton) {
    els.plotSpectraModeButton.classList.toggle("active", state.spectraViewMode !== "heatmap");
  }
  if (els.plotHeatmapModeButton) {
    els.plotHeatmapModeButton.classList.toggle("active", state.spectraViewMode === "heatmap");
  }
  if (els.plotHeatmapNormalize) {
    els.plotHeatmapNormalize.value = state.spectraHeatmapNormalizeAxis;
    els.plotHeatmapNormalize.disabled = state.spectraViewMode !== "heatmap";
  }
  if (els.plotHeatmapRenderMode) {
    els.plotHeatmapRenderMode.value = state.spectraHeatmapRenderMode;
    els.plotHeatmapRenderMode.disabled = state.spectraViewMode !== "heatmap";
  }
  if (els.plotHeatmapTransposeButton) {
    els.plotHeatmapTransposeButton.classList.toggle("active", !!state.spectraHeatmapTranspose);
    els.plotHeatmapTransposeButton.disabled = state.spectraViewMode !== "heatmap";
  }
}

function getSpectraHeatmapData(bundles = state.lastPlotExportBundles) {
  if (activeCurveKind !== "spectrum" && !usesCommonTimeGrid()) return null;
  if (!Array.isArray(bundles) || !bundles.length) return null;
  const validBundles = bundles.filter((bundle) => Array.isArray(bundle?.x) && Array.isArray(bundle?.y) && bundle.x.length && bundle.y.length);
  if (!validBundles.length) return null;
  if (activeCurveKind !== "spectrum" && validBundles.some((bundle) => bundle.x.length !== validBundles[0].x.length || bundle.x.some((x, i) => x !== validBundles[0].x[i]))) return null;
  const minLen = Math.min(...validBundles.map((bundle) => Math.min(bundle.x.length, bundle.y.length)));
  if (!Number.isFinite(minLen) || minLen < 1) return null;
  const baseXValues = validBundles[0].x.slice(0, minLen);
  const baseYValues = validBundles.map((_, index) => index + 1);
  const baseRowLabels = validBundles.map((bundle, index) => String(bundle.label || "").replace(/^PtSe\d+_?/, "") || `Trace ${index + 1}`);
  let xValues = baseXValues.slice();
  let yValues = baseYValues.slice();
  let columnLabels = baseXValues.slice();
  let rowLabels = baseRowLabels.slice();
  let xLabel = curveAxisLabel();
  let yLabel = "Trace index";
  let rawRows = validBundles.map((bundle) => bundle.y.slice(0, minLen).map((value) => Number.isFinite(value) ? value : NaN));
  if (state.spectraHeatmapTranspose) {
    const transposedRows = [];
    for (let columnIndex = 0; columnIndex < minLen; columnIndex += 1) {
      transposedRows.push(rawRows.map((row) => row[columnIndex]));
    }
    rawRows = transposedRows;
    xValues = baseYValues.slice();
    yValues = baseXValues.slice();
    columnLabels = baseRowLabels.slice();
    rowLabels = baseXValues.map(String);
    xLabel = "Trace index";
    yLabel = curveAxisLabel();
  }
  const zRows =
    state.spectraHeatmapNormalizeAxis === "x"
      ? normalizeHeatmapRows(rawRows)
      : state.spectraHeatmapNormalizeAxis === "y"
        ? normalizeHeatmapCols(rawRows)
        : rawRows;
  return {
    xValues,
    yValues,
    zRows,
    columnLabels,
    rowLabels,
    xLabel,
    yLabel,
  };
}

function drawSpectraHeatmap(heatmap, selectedSeriesName) {
  const { width, height } = getOverlayPlotMetrics();
  const padding = { left: 68, right: 18, top: 24, bottom: 42 };
  const ctx = setCanvasSize(els.plotCanvas, width, height);
  ctx.clearRect(0, 0, width, height);
  fillPlotBackground(ctx, width, height);
  const uiColors = getPlotUiColors();
  if (!heatmap?.xValues?.length || !heatmap?.yValues?.length || !heatmap?.zRows?.length) {
    ctx.fillStyle = uiColors.empty;
    ctx.font = "13px Menlo, Consolas, monospace";
    ctx.fillText("No data.", 18, 24);
    return null;
  }
  const geometry = {
    padding,
    innerWidth: width - padding.left - padding.right,
    innerHeight: height - padding.top - padding.bottom,
  };
  const xEdges = buildCenteredEdges(heatmap.xValues);
  const yEdges = buildCenteredEdges(heatmap.yValues);
  if (xEdges.length < 2 || yEdges.length < 2) return null;
  const { min: zMin, max: zMax } = getNestedFiniteMinMax(heatmap.zRows);
  const zRange = Math.max(1e-12, zMax - zMin);
  const xMin = xEdges[0];
  const xMax = xEdges[xEdges.length - 1];
  const yMin = yEdges[0];
  const yMax = yEdges[yEdges.length - 1];
  const xToPx = (value) => padding.left + ((value - xMin) / Math.max(1e-12, xMax - xMin)) * geometry.innerWidth;
  const yToPx = (value) => height - padding.bottom - ((value - yMin) / Math.max(1e-12, yMax - yMin)) * geometry.innerHeight;

  drawHeatmapField(
    ctx,
    { padding, innerWidth: geometry.innerWidth, innerHeight: geometry.innerHeight },
    xEdges,
    yEdges,
    heatmap.zRows,
    zMin,
    zRange,
    state.spectraHeatmapRenderMode,
    xToPx,
    yToPx
  );

  ctx.strokeStyle = uiColors.axis;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, height - padding.bottom);
  ctx.lineTo(width - padding.right, height - padding.bottom);
  ctx.stroke();

  ctx.fillStyle = uiColors.text;
  ctx.font = "12px Menlo, Consolas, monospace";
  ctx.fillText(
    `${selectedSeriesName} • ${heatmap.zRows.length} trace(s) heatmap • ${getHeatmapRenderModeLabel(state.spectraHeatmapRenderMode)}`,
    padding.left,
    14
  );
  ctx.fillText(heatmap.xLabel || "Wavenumber (cm-1)", width / 2 - 58, height - 8);

  const xTickCount = 5;
  for (let i = 0; i <= xTickCount; i += 1) {
    const t = i / xTickCount;
    const x = padding.left + t * geometry.innerWidth;
    const value = xMin + t * Math.max(1e-12, xMax - xMin);
    ctx.strokeStyle = state.selectedPlotBg === "light" ? "rgba(16,37,60,0.12)" : "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.moveTo(x, height - padding.bottom);
    ctx.lineTo(x, height - padding.bottom + 4);
    ctx.stroke();
    ctx.fillStyle = uiColors.text;
    ctx.fillText(formatNumber(value, 1), x - 16, height - padding.bottom + 16);
  }
  const yTickCount = Math.min(heatmap.yValues.length - 1, 4);
  for (let i = 0; i <= yTickCount; i += 1) {
    const t = yTickCount === 0 ? 0 : i / yTickCount;
    const value = heatmap.yValues[Math.round(t * (heatmap.yValues.length - 1))];
    const y = yToPx(value);
    ctx.strokeStyle = state.selectedPlotBg === "light" ? "rgba(16,37,60,0.1)" : "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(padding.left - 4, y);
    ctx.lineTo(padding.left, y);
    ctx.stroke();
    ctx.fillStyle = uiColors.text;
    ctx.fillText(formatNumber(value, state.spectraHeatmapTranspose ? 2 : 0), 18, y + 4);
  }
  ctx.save();
  ctx.translate(14, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(heatmap.yLabel || "Trace index", -36, 0);
  ctx.restore();
  return null;
}

function renderSpectraPlotFromState() {
  state.spectraPlotRenderGeneration += 1;
  if (!state.lastPlotBaseBundles.length) {
    state.spectraPlotGeometry = null;
    return;
  }
  updateSpectraViewControls();
  state.lastPlotBundles = buildOffsetPlotBundles(state.lastPlotBaseBundles);
  els.plotTitle.textContent = state.spectraViewMode === "heatmap" ? (activeCurveKind === "time_resolved" ? "Time-resolved Heatmap" : "Spectra Heatmap") : "Overlay Plot";
  const heatmapModeText =
    state.spectraHeatmapNormalizeAxis === "none"
      ? `Heatmap • Raw • ${getHeatmapRenderModeLabel(state.spectraHeatmapRenderMode)}`
      : `Heatmap • ${state.spectraHeatmapNormalizeAxis.toUpperCase()} norm • ${getHeatmapRenderModeLabel(state.spectraHeatmapRenderMode)}`;
  const transposeText = state.spectraHeatmapTranspose ? " • Transposed" : "";
  els.plotSubtitle.textContent = `${state.lastPlotBaseSubtitle} • ${state.spectraViewMode === "heatmap" ? `${heatmapModeText}${transposeText} • ${getSpectraStatusText()}` : getSpectraStatusText()}`;
  if (state.spectraViewMode === "heatmap") {
    state.spectraPlotGeometry = null;
    state.hoverGuide = null;
    state.hoverPinnedGuides = [];
    state.spectraRangeSelection = null;
    drawSpectraHeatmap(getSpectraHeatmapData(), state.lastPlotSeriesName || state.selectedSeriesName);
    updatePlotHoverText();
    return;
  }
  drawOverlayPlot(state.lastPlotBundles, state.lastPlotSeriesName || state.selectedSeriesName);
  updatePlotHoverText();
}

function renderHyperPlotsFromState() {
  state.hyperPlotRenderGeneration += 1;
  const current = state.currentHyperPreview;
  const currentAxisLabel = current?.wavelength_axis_label || "Axis";
  const currentAxisUnit = current?.wavelength_unit || "";
  const axisText = state.lastHyperAxisLabel || (currentAxisUnit && currentAxisUnit !== "Index" ? `${currentAxisLabel} (${currentAxisUnit})` : currentAxisLabel);
  const traceSettings = getHyperTraceSettings();
  const meanGuides = [];
  if (current?.selection_type !== "range" && Number.isFinite(current?.wavelength_label)) {
    meanGuides.push({
      xValue: current.wavelength_label,
      label: `${formatNumber(current.wavelength_label, 2)}${currentAxisUnit && currentAxisUnit !== "Index" ? ` ${currentAxisUnit}` : ""}`,
    });
  }
  if (Number.isFinite(state.hyperMeanHoverGuide?.xValue)) {
    meanGuides.push({
      xValue: state.hyperMeanHoverGuide.xValue,
      label: `${formatNumber(state.hyperMeanHoverGuide.xValue, 2)}${currentAxisUnit && currentAxisUnit !== "Index" ? ` ${currentAxisUnit}` : ""}`,
    });
  }
  state.hyperMeanPlotGeometry = drawSimplePlot(els.hyperMeanCanvas, state.lastHyperMeanBundles, axisText, {
    xMinInput: els.hyperXMin,
    xMaxInput: els.hyperXMax,
    yMinInput: els.hyperYMin,
    yMaxInput: els.hyperYMax,
    view: state.hyperPlotView,
    pinnedGuides: meanGuides,
    showGuide: !!els.hyperShowGuideLine.checked && meanGuides.length > 0,
    lineWidth: traceSettings.lineWidth,
    lineAlpha: traceSettings.lineAlpha,
    axisZoomDrag: state.hyperAxisZoomDrag?.target === "hyper-mean" ? state.hyperAxisZoomDrag : null,
    rangeSelection: getActiveHyperRangeSelection(),
  });
  const hyperGuideSuffix = currentAxisUnit && currentAxisUnit !== "Index" ? ` ${currentAxisUnit}` : "";
  const currentTraceItems = getCurrentHyperClickedTraceItems();
  const heatmapData = getHyperLineHeatmapData(currentTraceItems, state.lastHyperClickedExportBundles);
  if (state.hyperClickViewMode === "heatmap" && heatmapData) {
    els.hyperClickTitle.textContent = "Line Spectra Heatmap";
    els.hyperClickHover.textContent = buildHyperHeatmapHoverText(heatmapData, axisText);
    drawHyperLineHeatmap(els.hyperClickCanvas, heatmapData, axisText);
    state.hyperClickPlotGeometry = null;
    return;
  }
  els.hyperClickTitle.textContent = "Clicked Pixel Spectra";
  updateHyperClickHoverText(currentAxisLabel, currentAxisUnit);
  state.hyperClickPlotGeometry = drawSimplePlot(els.hyperClickCanvas, state.lastHyperClickedBundles, axisText, {
    xMinInput: els.hyperXMin,
    xMaxInput: els.hyperXMax,
    yMinInput: els.hyperYMin,
    yMaxInput: els.hyperYMax,
    view: state.hyperPlotView,
    guideX: state.hyperClickHoverGuide?.xValue,
    guideLabel: state.hyperClickHoverGuide ? `${formatNumber(state.hyperClickHoverGuide.xValue, 2)}${hyperGuideSuffix}` : "",
    pinnedGuides: state.hyperClickPinnedGuides,
    showGuide: !!els.hyperShowGuideLine.checked && (!!state.hyperClickHoverGuide || state.hyperClickPinnedGuides.length > 0),
    lineWidth: traceSettings.lineWidth,
    lineAlpha: traceSettings.lineAlpha,
    axisZoomDrag: state.hyperAxisZoomDrag?.target === "hyper-click" ? state.hyperAxisZoomDrag : null,
    rangeSelection: getActiveHyperRangeSelection(),
  });
}

function getActiveRangeSelection(drag, selection) {
  if (drag) {
    if (!drag.moved && drag.previousSelection) {
      return normalizeRangeSelection(drag.previousSelection);
    }
    return normalizeRangeSelection(drag);
  }
  return normalizeRangeSelection(selection);
}

function getActiveSpectraRangeSelection() {
  return getActiveRangeSelection(state.spectraRangeDrag, state.spectraRangeSelection);
}

function getActiveHyperRangeSelection() {
  return getActiveRangeSelection(state.hyperRangeDrag, state.hyperRangeSelection);
}

function scheduleSpectraPlotRender() {
  if (state.spectraPlotRenderQueued) return;
  state.spectraPlotRenderQueued = true;
  const generation = state.spectraPlotRenderGeneration;
  window.requestAnimationFrame(() => {
    state.spectraPlotRenderQueued = false;
    if (generation !== state.spectraPlotRenderGeneration) return;
    renderSpectraPlotFromState();
  });
}

function scheduleHyperPlotRender() {
  if (state.hyperPlotRenderQueued) return;
  state.hyperPlotRenderQueued = true;
  const generation = state.hyperPlotRenderGeneration;
  window.requestAnimationFrame(() => {
    state.hyperPlotRenderQueued = false;
    if (generation !== state.hyperPlotRenderGeneration) return;
    renderHyperPlotsFromState();
  });
}

async function copyCanvasToClipboard(canvas, button = null) {
  if (!canvas || typeof canvas.toBlob !== "function" || !navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    console.warn("Clipboard PNG copy is not available in this browser.");
    return;
  }
  const originalText = button?.textContent || "";
  try {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Failed to create PNG blob");
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    if (button) {
      button.textContent = "Copied";
      setTimeout(() => {
        button.textContent = originalText;
      }, 1200);
    }
  } catch (error) {
    console.warn("Failed to copy PNG", error);
    if (button) {
      button.textContent = "Copy Failed";
      setTimeout(() => {
        button.textContent = originalText;
      }, 1400);
    }
  }
}

function sanitizeDownloadPart(value, fallback = "export") {
  const trimmed = String(value || "")
    .split(/[\\/]/)
    .pop()
    .replace(/\.[^.]+$/, "")
    .trim();
  const safe = trimmed.replace(/[^a-z0-9._-]+/gi, "_").replace(/^_+|_+$/g, "");
  return safe || fallback;
}

function buildHyperPanelFileStem(panelName) {
  const runPart = sanitizeDownloadPart(state.selectedRunId, "hyper");
  const pathPart = sanitizeDownloadPart(state.selectedHyperPath || state.currentHyperPreview?.caption, panelName);
  return `${runPart}_${pathPart}_${panelName}`;
}

function buildMarkerFileStem(panelName) {
  const runPart = sanitizeDownloadPart(state.selectedRunId, "spectra");
  const pathPart = sanitizeDownloadPart(state.selectedMarkerImagePath || state.currentMarkerImageRecord?.display_name, panelName);
  return `${runPart}_${pathPart}_${panelName}`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function blobToBase64(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(arrayBuffer);
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function saveBlob(blob, filename, button = null) {
  try {
    const directory = await ensureSaveDirectory();
    if (!directory) {
      downloadBlob(blob, filename);
      flashButtonText(button, "Downloaded");
      return true;
    }
    const contentBase64 = await blobToBase64(blob);
    await postJson("/api/save-file", {
      dir: directory,
      filename,
      content_base64: contentBase64,
    });
    flashButtonText(button, "Saved");
    return true;
  } catch (error) {
    console.warn("Failed to save file", error);
    flashButtonText(button, "Save Failed", 1400);
    return false;
  }
}

function flashButtonText(button, nextText, delay = 1200) {
  if (!button) return;
  const originalText = button.textContent || "";
  button.textContent = nextText;
  window.setTimeout(() => {
    button.textContent = originalText;
  }, delay);
}

async function downloadCanvasAsPng(canvas, filename, button = null) {
  if (!canvas || typeof canvas.toBlob !== "function") return;
  try {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Failed to create PNG blob");
    await saveBlob(blob, filename, button);
  } catch (error) {
    console.warn("Failed to export PNG", error);
    flashButtonText(button, "Save Failed", 1400);
  }
}

async function exportCsvLines(lines, filename, button = null) {
  if (!Array.isArray(lines) || !lines.length) return;
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  await saveBlob(blob, filename, button);
}

async function exportBundlesCsv(bundles, axisLabel, filename, button = null) {
  if (!bundles.length) return;
  const maxLen = Math.max(...bundles.map((bundle) => bundle.x.length));
  const header = [axisLabel || "X", ...bundles.map((bundle) => bundle.label)];
  const lines = [header.join(",")];
  for (let i = 0; i < maxLen; i += 1) {
    const row = [bundles[0].x[i] ?? ""];
    for (const bundle of bundles) {
      row.push(bundle.y[i] ?? "");
    }
    lines.push(row.join(","));
  }
  await exportCsvLines(lines, filename, button);
}

function buildOverviewCsvLines(item, preview) {
  const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const metadata = [
    ["source", item.name],
    ["channel", item.display_name || item.name],
    ["direction", item.direction || "unspecified"],
    ["value_unit", preview.unit || "a.u."],
    ["width_pixels", preview.width],
    ["height_pixels", preview.height],
    ["scan_size_x", item.size_x ?? "unspecified", item.size_unit_x || "unspecified"],
    ["scan_size_y", item.size_y ?? "unspecified", item.size_unit_y || "unspecified"],
    ["layout", "rows=Y pixels; columns=X pixels; zero-based source array order; no axis flip"],
    ["processing", "calibrated source values; no flattening, resampling or contrast clipping"],
    ["missing_values", "empty cell"],
    ["viewer", "0.9.0"],
  ];
  // Unquoted # at line start allows pandas.read_csv(..., comment='#', index_col=0).
  const lines = metadata.map(([key, ...values]) => `# ${key},${values.map((value) => cell(String(value).replace(/[\r\n]+/g, " "))).join(",")}`);
  lines.push(["y_pixel / x_pixel", ...Array.from({ length: preview.width }, (_, x) => x)].join(","));
  for (let y = 0; y < preview.height; y++) {
    const row = [y];
    for (let x = 0; x < preview.width; x++) {
      const value = preview.values[y * preview.width + x];
      row.push(Number.isFinite(value) ? value : "");
    }
    lines.push(row.join(","));
  }
  return lines;
}

function getImageSpatialMeta(imageRecord = null) {
  const run = getSelectedRun();
  const scan = run?.scan || {};
  const source = imageRecord || {};
  const xSize = Number.isFinite(Number(source.size_x)) ? Number(source.size_x) : Number(scan.x_range);
  const ySize = Number.isFinite(Number(source.size_y)) ? Number(source.size_y) : Number(scan.y_range);
  const xUnit = String(source.size_unit_x || scan.x_unit || "").trim();
  const yUnit = String(source.size_unit_y || scan.y_unit || "").trim();
  return {
    xSize: Number.isFinite(xSize) ? xSize : null,
    ySize: Number.isFinite(ySize) ? ySize : null,
    xUnit,
    yUnit,
  };
}

function buildCoordinateLabels(count, sizeValue) {
  if (!Number.isFinite(sizeValue) || sizeValue == null || count <= 0) {
    return Array.from({ length: count }, (_, index) => String(index));
  }
  if (count === 1) return [formatNumber(0, 2)];
  return Array.from({ length: count }, (_, index) => formatNumber((sizeValue * index) / (count - 1), 2));
}

function buildImageGridCsvLines(preview, spatialMeta) {
  const xLabels = buildCoordinateLabels(preview.width, spatialMeta.xSize);
  const yLabels = buildCoordinateLabels(preview.height, spatialMeta.ySize);
  const lines = [["", ...xLabels].join(",")];
  for (let y = 0; y < preview.height; y += 1) {
    const row = [yLabels[y] ?? String(y)];
    for (let x = 0; x < preview.width; x += 1) {
      row.push(String(preview.values[y * preview.width + x] ?? ""));
    }
    lines.push(row.join(","));
  }
  return lines;
}

function updateMarkerActionStates() {
  const disabled = !state.currentMarkerPreview || !state.currentMarkerImageRecord;
  if (els.markerCopyButton) els.markerCopyButton.disabled = disabled;
  if (els.markerExportPngButton) els.markerExportPngButton.disabled = disabled;
  if (els.markerExportCsvButton) els.markerExportCsvButton.disabled = disabled;
}

function createMarkerExportCanvas() {
  const preview = state.currentMarkerPreview;
  const imageRecord = state.currentMarkerImageRecord;
  const sourceCanvas = els.markerView.querySelector("canvas");
  if (!preview || !imageRecord || !sourceCanvas) return null;

  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = sourceCanvas.width;
  exportCanvas.height = sourceCanvas.height;
  const ctx = exportCanvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(sourceCanvas, 0, 0);

  const cssWidth = Number.parseFloat(sourceCanvas.style.width) || sourceCanvas.clientWidth || preview.width || 1;
  const cssHeight = Number.parseFloat(sourceCanvas.style.height) || sourceCanvas.clientHeight || preview.height || 1;
  const scaleX = exportCanvas.width / Math.max(1, cssWidth);
  const scaleY = exportCanvas.height / Math.max(1, cssHeight);
  const selectedOrder = getActiveSpectrumRecords(getSelectedRun()).filter((item) => item.position).map((item) => item.path);
  const selectedIndex = new Map(selectedOrder.map((path, index) => [path, index]));
  const selectedColors = getPlotColors(selectedOrder.length);
  const positioned = curveRecords(getSelectedRun()).filter((item) => item.position);
  const imageRect = fittedImageRect(preview.width, preview.height, cssWidth, cssHeight);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${Math.max(9, Math.round(10 * Math.min(scaleX, scaleY)))}px system-ui, sans-serif`;
  for (const item of positioned) {
    const number = selectedIndex.has(item.path) ? selectedIndex.get(item.path) : -1;
    const point = markerPointInImage(item.position, imageRect);
    const x = point.x * scaleX;
    const y = point.y * scaleY;
    const radius = 5 * Math.min(scaleX, scaleY);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (number >= 0) {
      const color = selectedColors[number % selectedColors.length];
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, 2 * Math.min(scaleX, scaleY));
      ctx.strokeStyle = "rgba(8, 16, 24, 0.8)";
      ctx.stroke();
      ctx.fillStyle = "#081018";
      ctx.fillText(String(item.plan_index ?? number + 1), x, y);
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, 2 * Math.min(scaleX, scaleY));
      ctx.strokeStyle = "rgba(8, 16, 24, 0.7)";
      ctx.stroke();
    }
  }
  ctx.restore();
  return exportCanvas;
}

async function exportMarkerImageCsv(button = null) {
  const current = state.currentMarkerPreview;
  if (!current?.values?.length || !current.width || !current.height) return;
  const lines = buildImageGridCsvLines(current, getImageSpatialMeta(state.currentMarkerImageRecord));
  await exportCsvLines(lines, `${buildMarkerFileStem("measurement_map")}.csv`, button);
}

function getCurrentRunSpatialLabel() {
  const run = getSelectedRun();
  const scan = run?.scan || null;
  if (!scan) return "";
  const xRange = Number(scan.x_range);
  const yRange = Number(scan.y_range);
  const xUnit = String(scan.x_unit || "").trim();
  const yUnit = String(scan.y_unit || "").trim();
  if (!Number.isFinite(xRange) || !Number.isFinite(yRange)) return "";
  const xText = `${formatNumber(xRange, 2)} ${xUnit}`.trim();
  const yText = `${formatNumber(yRange, 2)} ${yUnit}`.trim();
  return `${xText} x ${yText}`;
}

function getCurrentHyperRecord() {
  const run = getSelectedRun();
  if (!run?.hyperspectral?.length) return null;
  return run.hyperspectral.find((item) => item.path === state.selectedHyperPath) || run.hyperspectral[0] || null;
}

function createHyperImageExportCanvas() {
  const current = state.currentHyperPreview;
  if (!current || !els.hyperCanvas) return null;
  const cssWidth = Number.parseFloat(els.hyperCanvas.style.width) || els.hyperCanvas.clientWidth || current.width || 1;
  const cssHeight = Number.parseFloat(els.hyperCanvas.style.height) || els.hyperCanvas.clientHeight || current.height || 1;
  const ratioX = els.hyperCanvas.width / Math.max(1, cssWidth);
  const ratioY = els.hyperCanvas.height / Math.max(1, cssHeight);
  const footerText = getCurrentRunSpatialLabel();
  const footerPx = footerText ? Math.max(20, Math.round(24 * Math.min(ratioX, ratioY))) : 0;
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = els.hyperCanvas.width;
  exportCanvas.height = els.hyperCanvas.height + footerPx;
  const ctx = exportCanvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#0a1422";
  ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
  ctx.drawImage(els.hyperCanvas, 0, 0);

  const layout = getHyperStageLayout(current);
  if (!layout) {
    if (footerText && footerPx > 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.fillRect(0, exportCanvas.height - footerPx, exportCanvas.width, footerPx);
      ctx.fillStyle = "#ecf6ff";
      ctx.font = `${Math.max(11, Math.round(12 * Math.min(ratioX, ratioY)))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(footerText, exportCanvas.width / 2, exportCanvas.height - footerPx / 2);
    }
    return exportCanvas;
  }

  const scaleX = ratioX;
  const scaleY = ratioY;
  const mapPoint = (point) => ({ x: point.x * scaleX, y: point.y * scaleY });
  const overlayScale = Math.max(1, Math.min(scaleX, scaleY));

  const traces = state.hyperClickedTraces.filter((trace) => trace.path === current.path);
  const colors = getPlotColors(traces.length);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${Math.max(10, Math.round(11 * overlayScale))}px system-ui, sans-serif`;
  traces.forEach((item, index) => {
    if (!Number.isFinite(item.pixelX) || !Number.isFinite(item.pixelY)) return;
    const point = mapPoint(sourceToStagePoint(item.pixelX, item.pixelY, current, layout));
    ctx.fillStyle = colors[index % colors.length];
    ctx.beginPath();
    ctx.arc(point.x, point.y, 8 * overlayScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, 2 * overlayScale);
    ctx.strokeStyle = "rgba(8, 16, 24, 0.85)";
    ctx.stroke();
    ctx.fillStyle = "#081018";
    ctx.fillText(String(index + 1), point.x, point.y);
  });

  if (state.hyperMode === "line" && state.hyperLine) {
    const p1 = mapPoint(sourceToStagePoint(state.hyperLine.x1, state.hyperLine.y1, current, layout));
    const p2 = mapPoint(sourceToStagePoint(state.hyperLine.x2, state.hyperLine.y2, current, layout));
    ctx.strokeStyle = "rgba(255, 204, 102, 0.95)";
    ctx.lineWidth = Math.max(2, 2.5 * overlayScale);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    [p1, p2].forEach((point) => {
      ctx.fillStyle = "rgba(8, 16, 24, 0.95)";
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6 * overlayScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, 2 * overlayScale);
      ctx.strokeStyle = "rgba(255, 204, 102, 0.95)";
      ctx.stroke();
    });
  }

  ctx.restore();
  if (footerText && footerPx > 0) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fillRect(0, exportCanvas.height - footerPx, exportCanvas.width, footerPx);
    ctx.fillStyle = "#ecf6ff";
    ctx.font = `${Math.max(11, Math.round(12 * overlayScale))}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(footerText, exportCanvas.width / 2, exportCanvas.height - footerPx / 2);
  }
  return exportCanvas;
}

async function exportHyperImageCsv(button = null) {
  const current = state.currentHyperPreview;
  if (!current?.values?.length || !current.width || !current.height) return;
  const lines = buildImageGridCsvLines(current, getImageSpatialMeta(getCurrentHyperRecord()));
  await exportCsvLines(lines, `${buildHyperPanelFileStem("image")}.csv`, button);
}

async function exportHyperMeanCsv(button = null) {
  await exportBundlesCsv(state.lastHyperMeanBundles, state.lastHyperAxisLabel || "X", `${buildHyperPanelFileStem("mean_spectrum")}.csv`, button);
}

function getCurrentHyperClickedTraceItems() {
  const currentPath = state.currentHyperPreview?.path || state.selectedHyperPath || "";
  return state.hyperClickedTraces.filter((item) => item.path === currentPath);
}

function buildHyperClickGroups(items) {
  const groups = [];
  const lineMap = new Map();
  items.forEach((item) => {
    if (item.kind === "line" && item.lineId) {
      if (!lineMap.has(item.lineId)) {
        const match = String(item.label || "").match(/^(Line .*?) #/);
        const baseLabel = match ? match[1] : String(item.label || "Line");
        const group = {
          kind: "line",
          lineId: item.lineId,
          label: baseLabel,
          items: [],
        };
        lineMap.set(item.lineId, group);
        groups.push(group);
      }
      lineMap.get(item.lineId).items.push(item);
      return;
    }
    groups.push({
      kind: "point",
      label: item.label,
      items: [item],
    });
  });
  return groups;
}

function buildHyperReferenceKey(item) {
  if (!item || typeof item !== "object") return "";
  if (item.kind === "line" && item.lineId) {
    return `line:${item.path || ""}:${item.lineId}:${Number.isFinite(item.lineIndex) ? item.lineIndex : ""}`;
  }
  return `point:${item.path || ""}:${Number.isFinite(item.pixelX) ? item.pixelX : ""}:${Number.isFinite(item.pixelY) ? item.pixelY : ""}:${item.label || ""}`;
}

function buildCenteredEdges(values) {
  const centers = values.map((value) => Number(value)).filter((value) => Number.isFinite(value));
  if (!centers.length) return [];
  if (centers.length === 1) {
    return [centers[0] - 0.5, centers[0] + 0.5];
  }
  const edges = Array(centers.length + 1).fill(0);
  edges[0] = centers[0] - (centers[1] - centers[0]) / 2;
  for (let index = 1; index < centers.length; index += 1) {
    edges[index] = (centers[index - 1] + centers[index]) / 2;
  }
  edges[centers.length] = centers[centers.length - 1] + (centers[centers.length - 1] - centers[centers.length - 2]) / 2;
  return edges;
}

function normalizeHeatmapRows(rows) {
  return rows.map((row) => {
    const { min, max, count } = getFiniteMinMax(row);
    if (!count) return row.slice();
    const denom = Math.max(1e-12, max - min);
    return row.map((value) => (Number.isFinite(value) ? (value - min) / denom : Number.NaN));
  });
}

function normalizeHeatmapCols(rows) {
  if (!rows.length) return [];
  const width = rows[0].length;
  const output = rows.map((row) => row.slice());
  for (let col = 0; col < width; col += 1) {
    const finite = [];
    for (let row = 0; row < rows.length; row += 1) {
      const value = rows[row][col];
      if (Number.isFinite(value)) finite.push(value);
    }
    const { min, max, count } = getFiniteMinMax(finite);
    if (!count) continue;
    const denom = Math.max(1e-12, max - min);
    for (let row = 0; row < rows.length; row += 1) {
      const value = rows[row][col];
      output[row][col] = Number.isFinite(value) ? (value - min) / denom : Number.NaN;
    }
  }
  return output;
}

function getCurrentHyperLineGroups(currentTraceItems = getCurrentHyperClickedTraceItems()) {
  return buildHyperClickGroups(currentTraceItems).filter((group) => group.kind === "line" && group.lineId && group.items.length);
}

function updateHyperClickViewControls(currentTraceItems = getCurrentHyperClickedTraceItems()) {
  const lineGroups = getCurrentHyperLineGroups(currentTraceItems);
  const hasLineGroups = lineGroups.length > 0;
  if (!hasLineGroups && state.hyperClickViewMode === "heatmap") {
    state.hyperClickViewMode = "spectra";
  }
  if (hasLineGroups && !lineGroups.some((group) => group.lineId === state.hyperLineHeatmapSource)) {
    state.hyperLineHeatmapSource = lineGroups[lineGroups.length - 1].lineId;
  }
  if (!hasLineGroups) {
    state.hyperLineHeatmapSource = "";
  }
  if (els.hyperLineHeatmapSource) {
    const options = hasLineGroups
      ? lineGroups.map((group, index) => `<option value="${group.lineId}">Line ${index + 1} • ${group.items.length} samples</option>`)
      : ['<option value="">No line data</option>'];
    els.hyperLineHeatmapSource.innerHTML = options.join("");
    els.hyperLineHeatmapSource.value = state.hyperLineHeatmapSource || "";
    els.hyperLineHeatmapSource.disabled = !hasLineGroups || state.hyperClickViewMode !== "heatmap";
  }
  if (els.hyperLineHeatmapNormalize) {
    els.hyperLineHeatmapNormalize.value = state.hyperLineHeatmapNormalizeAxis;
    els.hyperLineHeatmapNormalize.disabled = state.hyperClickViewMode !== "heatmap";
  }
  if (els.hyperLineHeatmapRenderMode) {
    els.hyperLineHeatmapRenderMode.value = state.hyperLineHeatmapRenderMode;
    els.hyperLineHeatmapRenderMode.disabled = state.hyperClickViewMode !== "heatmap";
  }
  if (els.hyperLineHeatmapTransposeButton) {
    els.hyperLineHeatmapTransposeButton.classList.toggle("active", !!state.hyperLineHeatmapTranspose);
    els.hyperLineHeatmapTransposeButton.disabled = state.hyperClickViewMode !== "heatmap";
  }
  if (els.hyperClickSpectraModeButton) {
    els.hyperClickSpectraModeButton.classList.toggle("active", state.hyperClickViewMode !== "heatmap");
  }
  if (els.hyperClickHeatmapModeButton) {
    els.hyperClickHeatmapModeButton.classList.toggle("active", state.hyperClickViewMode === "heatmap");
    els.hyperClickHeatmapModeButton.disabled = !hasLineGroups;
  }
}

function getHyperLineHeatmapData(currentTraceItems, clickedExportBundles) {
  if (state.hyperClickViewMode !== "heatmap") return null;
  if (!Array.isArray(currentTraceItems) || !Array.isArray(clickedExportBundles)) return null;
  const lineId = state.hyperLineHeatmapSource;
  if (!lineId) return null;
  const samples = currentTraceItems
    .map((item, index) => ({ item, bundle: clickedExportBundles[index] || null }))
    .filter(({ item, bundle }) => item?.kind === "line" && item.lineId === lineId && bundle?.x?.length && bundle?.y?.length)
    .sort((a, b) => {
      const left = Number.isFinite(a.item.lineIndex) ? a.item.lineIndex : 0;
      const right = Number.isFinite(b.item.lineIndex) ? b.item.lineIndex : 0;
      return left - right;
    });
  if (!samples.length) return null;
  const axisValues = samples[0].bundle.x.slice();
  const rowsByDistance = samples.map(({ bundle }) => axisValues.map((_, index) => Number(bundle.y[index])));
  const distanceValues = samples.map(({ item }, index) => {
    if (Number.isFinite(item.distancePhysical)) return item.distancePhysical;
    if (Number.isFinite(item.distancePx)) return item.distancePx;
    return Number.isFinite(item.lineIndex) ? item.lineIndex : index;
  });
  const distanceUnit = samples.find(({ item }) => item.distanceUnit)?.item?.distanceUnit || "";
  const distanceLabel = Number.isFinite(samples[0].item.distancePhysical) ? `Distance${distanceUnit ? ` (${distanceUnit})` : ""}` : "Distance (px)";
  const axisLabel = state.lastHyperAxisLabel || "Axis";
  const rowsByAxis = [];
  for (let columnIndex = 0; columnIndex < axisValues.length; columnIndex += 1) {
    rowsByAxis.push(rowsByDistance.map((row) => row[columnIndex]));
  }
  const displayXValues = state.hyperLineHeatmapTranspose ? axisValues.slice() : distanceValues.slice();
  const displayYValues = state.hyperLineHeatmapTranspose ? distanceValues.slice() : axisValues.slice();
  const displayRows = state.hyperLineHeatmapTranspose ? rowsByDistance : rowsByAxis;
  const xLabel = state.hyperLineHeatmapTranspose ? axisLabel : distanceLabel;
  const yLabel = state.hyperLineHeatmapTranspose ? distanceLabel : axisLabel;
  const normalizedRows =
    state.hyperLineHeatmapNormalizeAxis === "x"
      ? normalizeHeatmapRows(displayRows)
      : state.hyperLineHeatmapNormalizeAxis === "y"
        ? normalizeHeatmapCols(displayRows)
        : displayRows;
  return {
    label: samples[0].item.label.replace(/ #\d+.*$/, ""),
    xValues: displayXValues,
    yValues: displayYValues,
    zRows: normalizedRows,
    xLabel,
    yLabel,
  };
}

function buildHyperHeatmapHoverText(heatmapData, axisText = state.lastHyperAxisLabel || "Axis") {
  if (!heatmapData) return "Line heatmap view.";
  const normText = state.hyperLineHeatmapNormalizeAxis === "none" ? "Raw" : `${state.hyperLineHeatmapNormalizeAxis.toUpperCase()} norm`;
  const modeText = getHeatmapRenderModeLabel(state.hyperLineHeatmapRenderMode);
  const transposeText = state.hyperLineHeatmapTranspose ? " • Transposed" : "";
  return `${heatmapData.label} • ${normText} • ${modeText}${transposeText} • x=${heatmapData.xLabel || "Distance"} • y=${heatmapData.yLabel || axisText}`;
}

function drawHyperLineHeatmap(canvas, heatmap, xLabel, options = {}) {
  const { width, height } = getFixedCanvasRenderSize(canvas, 960, 420);
  const padding = { left: 64, right: 16, top: 18, bottom: 42 };
  const ctx = setCanvasSize(canvas, width, height);
  ctx.clearRect(0, 0, width, height);
  fillPlotBackground(ctx, width, height);
  const uiColors = getPlotUiColors();
  if (!heatmap?.xValues?.length || !heatmap?.yValues?.length || !heatmap?.zRows?.length) {
    ctx.fillStyle = uiColors.empty;
    ctx.font = "13px Menlo, Consolas, monospace";
    ctx.fillText("No data.", 18, 24);
    return null;
  }
  const xEdges = buildCenteredEdges(heatmap.xValues);
  const yEdges = buildCenteredEdges(heatmap.yValues);
  if (xEdges.length < 2 || yEdges.length < 2) {
    ctx.fillStyle = uiColors.empty;
    ctx.font = "13px Menlo, Consolas, monospace";
    ctx.fillText("No data.", 18, 24);
    return null;
  }
  const { min: zMinRaw, max: zMaxRaw, count: finiteCount } = getNestedFiniteMinMax(heatmap.zRows);
  if (!finiteCount) {
    ctx.fillStyle = uiColors.empty;
    ctx.font = "13px Menlo, Consolas, monospace";
    ctx.fillText("No data.", 18, 24);
    return null;
  }
  const rawBounds = {
    xMin: xEdges[0],
    xMax: xEdges[xEdges.length - 1],
    yMin: yEdges[0],
    yMax: yEdges[yEdges.length - 1],
  };
  updateAxisInputPlaceholders(
    options.xMinInput || null,
    options.xMaxInput || null,
    options.yMinInput || null,
    options.yMaxInput || null,
    rawBounds.xMin,
    rawBounds.xMax,
    rawBounds.yMin,
    rawBounds.yMax
  );
  const inputView = getAxisLimitsForInputs(
    rawBounds.xMin,
    rawBounds.xMax,
    rawBounds.yMin,
    rawBounds.yMax,
    options.xMinInput || null,
    options.xMaxInput || null,
    options.yMinInput || null,
    options.yMaxInput || null
  );
  const view = sanitizeView(options.view, rawBounds);
  const geometry = buildPlotGeometry(
    canvas,
    width,
    height,
    padding,
    view?.xMin ?? inputView.xMin,
    view?.xMax ?? inputView.xMax,
    view?.yMin ?? inputView.yMin,
    view?.yMax ?? inputView.yMax,
    rawBounds
  );
  const zMin = zMinRaw;
  const zMax = zMaxRaw;
  const zRange = Math.max(1e-12, zMax - zMin);

  ctx.strokeStyle = uiColors.axis;
  ctx.beginPath();
  ctx.moveTo(geometry.padding.left, geometry.padding.top);
  ctx.lineTo(geometry.padding.left, geometry.height - geometry.padding.bottom);
  ctx.lineTo(geometry.width - geometry.padding.right, geometry.height - geometry.padding.bottom);
  ctx.stroke();

  drawHeatmapField(
    ctx,
    geometry,
    xEdges,
    yEdges,
    heatmap.zRows,
    zMin,
    zRange,
    state.hyperLineHeatmapRenderMode,
    geometry.xToPx,
    geometry.yToPx
  );

  ctx.fillStyle = uiColors.text;
  ctx.font = "12px Menlo, Consolas, monospace";
  ctx.fillText(heatmap.xLabel || "Distance", width / 2 - 50, height - 8);
  const tickCount = 5;
  for (let i = 0; i <= tickCount; i += 1) {
    const t = i / tickCount;
    const x = geometry.padding.left + t * geometry.innerWidth;
    const value = geometry.xMin + t * Math.max(1e-12, geometry.xMax - geometry.xMin);
    ctx.strokeStyle = state.selectedPlotBg === "light" ? "rgba(16,37,60,0.12)" : "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.moveTo(x, height - padding.bottom);
    ctx.lineTo(x, height - padding.bottom + 4);
    ctx.stroke();
    ctx.fillText(formatNumber(value, 1), x - 16, height - padding.bottom + 16);
  }
  for (let i = 0; i <= 4; i += 1) {
    const t = i / 4;
    const y = height - padding.bottom - t * geometry.innerHeight;
    const value = geometry.yMin + t * Math.max(1e-12, geometry.yMax - geometry.yMin);
    ctx.strokeStyle = state.selectedPlotBg === "light" ? "rgba(16,37,60,0.1)" : "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(padding.left - 4, y);
    ctx.lineTo(padding.left, y);
    ctx.stroke();
    ctx.fillText(formatNumber(value, 2), 6, y + 4);
  }
  if (heatmap.yLabel || xLabel) {
    ctx.save();
    ctx.translate(12, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(heatmap.yLabel || xLabel || "Axis", -48, 0);
    ctx.restore();
  }
  return geometry;
}

function parseHyperLineEndpoints(item) {
  const match = String(item?.label || "").match(/^Line \(([-\d.]+), ([-\d.]+)\)→\(([-\d.]+), ([-\d.]+)\)/);
  if (!match) return null;
  return {
    startX: Number(match[1]),
    startY: Number(match[2]),
    endX: Number(match[3]),
    endY: Number(match[4]),
  };
}

function getHyperLineDistanceLabel(item) {
  if (!item || item.kind !== "line") return "";
  if (Number.isFinite(item.distancePhysical)) {
    return formatNumber(item.distancePhysical, 4);
  }
  if (Number.isFinite(item.distancePx) && item.distanceUnit === "px") {
    return `${formatNumber(item.distancePx, 4)} px`;
  }
  const endpoints = parseHyperLineEndpoints(item);
  if (!endpoints || !Number.isFinite(item.pixelX) || !Number.isFinite(item.pixelY)) {
    return Number.isFinite(item.distancePx) ? `${formatNumber(item.distancePx, 2)} px` : "";
  }
  const spatial = getHyperSpatialCalibrationForPath(item.path);
  if (Number.isFinite(spatial.xStep) && Number.isFinite(spatial.yStep)) {
    const distancePhysical = Math.hypot(
      (item.pixelX - endpoints.startX) * spatial.xStep,
      (item.pixelY - endpoints.startY) * spatial.yStep
    );
    return formatNumber(distancePhysical, 4);
  }
  const distancePx = Math.hypot(item.pixelX - endpoints.startX, item.pixelY - endpoints.startY);
  return `${formatNumber(distancePx, 4)} px`;
}

async function exportHyperClickCsv(button = null) {
  const traces = getCurrentHyperClickedTraceItems();
  const bundles = state.lastHyperClickedExportBundles;
  if (!bundles.length || !traces.length) return;
  const heatmapData = getHyperLineHeatmapData(traces, bundles);
  if (state.hyperClickViewMode === "heatmap" && heatmapData?.xValues?.length && heatmapData?.yValues?.length && heatmapData?.zRows?.length) {
    const lines = [];
    const axisLabel = state.lastHyperAxisLabel || "X";
    const normLabel =
      state.hyperLineHeatmapNormalizeAxis === "none" ? "Raw" : `${state.hyperLineHeatmapNormalizeAxis.toUpperCase()} norm`;
    const transposeLabel = state.hyperLineHeatmapTranspose ? " • Transposed" : "";
    lines.push([JSON.stringify(`${heatmapData.label} • ${normLabel}${transposeLabel}`)].join(","));
    lines.push(
      [JSON.stringify(heatmapData.yLabel || "Row"), ...heatmapData.xValues.map((value) => value ?? "")]
        .join(",")
    );
    heatmapData.yValues.forEach((rowValue, rowIndex) => {
      const row = [rowValue ?? ""];
      const zRow = Array.isArray(heatmapData.zRows[rowIndex]) ? heatmapData.zRows[rowIndex] : [];
      for (let i = 0; i < heatmapData.xValues.length; i += 1) {
        row.push(zRow[i] ?? "");
      }
      lines.push(row.join(","));
    });
    lines.splice(1, 0, [JSON.stringify(`Axis: ${axisLabel}`), ...new Array(heatmapData.xValues.length).fill("")].join(","));
    await exportCsvLines(lines, `${buildHyperPanelFileStem("clicked_heatmap")}.csv`, button);
    return;
  }
  const lines = [];
  const maxLen = Math.max(...bundles.map((bundle) => bundle.x.length));
  const pixelHeader = [state.lastHyperAxisLabel || "X"];
  const distanceHeader = [""];
  bundles.forEach((bundle, index) => {
    const item = traces[index] || {};
    const pixelLabel = Number.isFinite(item.pixelX) && Number.isFinite(item.pixelY)
      ? `(${item.pixelX}, ${item.pixelY})`
      : (item.label || bundle.label || "");
    const distanceLabel = getHyperLineDistanceLabel(item);
    pixelHeader.push(JSON.stringify(pixelLabel));
    distanceHeader.push(JSON.stringify(distanceLabel));
  });
  lines.push(pixelHeader.join(","));
  lines.push(distanceHeader.join(","));
  for (let i = 0; i < maxLen; i += 1) {
    const row = [bundles[0].x[i] ?? ""];
    for (const bundle of bundles) {
      row.push(bundle.y[i] ?? "");
    }
    lines.push(row.join(","));
  }
  await exportCsvLines(lines, `${buildHyperPanelFileStem("clicked_spectra")}.csv`, button);
}

function updateHyperPanelActionStates() {
  const controlsDisabled = !!els.hyperAutoFitButton.disabled;
  const hasImage = !!state.currentHyperPreview;
  const hasMean = state.lastHyperMeanBundles.length > 0;
  const hasClicked = state.lastHyperClickedExportBundles.length > 0;
  [els.hyperImageCopyButton, els.hyperImageExportPngButton, els.hyperImageExportCsvButton].forEach((button) => {
    if (button) button.disabled = controlsDisabled || !hasImage;
  });
  [els.hyperMeanCopyButton, els.hyperMeanExportPngButton, els.hyperMeanExportCsvButton].forEach((button) => {
    if (button) button.disabled = controlsDisabled || !hasMean;
  });
  [els.hyperClickCopyButton, els.hyperClickExportPngButton, els.hyperClickExportCsvButton].forEach((button) => {
    if (button) button.disabled = controlsDisabled || !hasClicked;
  });
}

function updatePlotHoverText() {
  if (state.spectraViewMode === "heatmap") {
    const heatmapData = getSpectraHeatmapData();
    if (heatmapData) {
      const normText = state.spectraHeatmapNormalizeAxis === "none" ? "Raw" : `${state.spectraHeatmapNormalizeAxis.toUpperCase()} norm`;
      const modeText = getHeatmapRenderModeLabel(state.spectraHeatmapRenderMode);
      const transposeText = state.spectraHeatmapTranspose ? " • Transposed" : "";
      els.plotHover.textContent = `Heatmap view • ${normText} • ${modeText}${transposeText} • x=${heatmapData.xLabel} • y=${heatmapData.yLabel}`;
    } else {
      els.plotHover.textContent = "Heatmap view.";
    }
    return;
  }
  const range = getActiveSpectraRangeSelection();
  if (range) {
    els.plotHover.textContent = `Range: ${formatNumber(range.start, 2)} - ${formatNumber(range.end, 2)} ${curveAxisUnit()}`;
    return;
  }
  const guide = state.hoverGuide || state.hoverPinnedGuides[state.hoverPinnedGuides.length - 1] || null;
  if (guide && Number.isFinite(guide.xValue)) {
    const prefix = state.hoverGuide ? curveAxisLabel() : `Pinned (${state.hoverPinnedGuides.length})`;
    els.plotHover.textContent = `${prefix}: ${formatNumber(guide.xValue, 2)} ${curveAxisUnit()}`;
  } else {
    els.plotHover.textContent = `Hover over the plot to read ${curveAxisLabel()}.`;
  }
}

function updateHyperClickHoverText(axisLabel = "Axis", axisUnit = "") {
  if (state.hyperClickViewMode === "heatmap") {
    const heatmapData = getHyperLineHeatmapData(getCurrentHyperClickedTraceItems(), state.lastHyperClickedExportBundles);
    els.hyperClickHover.textContent = buildHyperHeatmapHoverText(heatmapData, state.lastHyperAxisLabel || axisLabel);
    return;
  }
  const range = getActiveHyperRangeSelection();
  if (range) {
    const suffix = axisUnit && axisUnit !== "Index" ? ` ${axisUnit}` : "";
    els.hyperClickHover.textContent = `Range: ${formatNumber(range.start, 2)} - ${formatNumber(range.end, 2)}${suffix}`;
    return;
  }
  const guide = state.hyperClickHoverGuide || state.hyperClickPinnedGuides[state.hyperClickPinnedGuides.length - 1] || null;
  if (guide && Number.isFinite(guide.xValue)) {
    const suffix = axisUnit && axisUnit !== "Index" ? ` ${axisUnit}` : "";
    const prefix = state.hyperClickHoverGuide ? axisLabel : `Pinned (${state.hyperClickPinnedGuides.length})`;
    els.hyperClickHover.textContent = `${prefix}: ${formatNumber(guide.xValue, 2)}${suffix}`;
  } else {
    els.hyperClickHover.textContent = "Hover over the plot to read axis value.";
  }
}

function clearHyperRangeAndHover() {
  state.hyperRangeDrag = null;
  state.hyperRangeSelection = null;
  state.hyperMeanHoverGuide = null;
  state.hyperClickHoverGuide = null;
  state.hyperSuppressNextMeanCanvasClick = false;
  state.hyperSuppressNextClickCanvasClick = false;
  setHyperPointSelection(state.hyperSlice || 0);
}

function getSpectraStatusText() {
  const bits = [];
  if (usesCommonTimeGrid()) bits.push("Linear common grid");
  if (els.normalizeToggle.checked) bits.push("Norm");
  const useRef = !["time_resolved", "force_distance"].includes(activeCurveKind) && !!els.referenceToggle.checked && !!els.referenceSelect.value;
  if (useRef) bits.push("Ref");
  const sgWindow = Math.max(0, Math.floor(Number(els.savgolWindow.value || 0)));
  const sgPoly = Math.max(0, Math.floor(Number(els.savgolPoly.value || 1)));
  if ((activeCurveKind !== "time_resolved" || smoothTimeGrid()) && sgWindow >= 2) bits.push(`SG(${sgWindow},${sgPoly})`);
  if (state.hoverPinnedGuides.length) bits.push(`${state.hoverPinnedGuides.length} pins`);
  return bits.length ? bits.join(" • ") : "Raw";
}

function getHyperStatusText() {
  const bits = [];
  if (els.hyperNormalizeToggle.checked) bits.push("Norm");
  const useRef = !!els.hyperReferenceToggle.checked && !!els.hyperReferenceSelect.value;
  if (useRef) bits.push("Ref");
  const sgWindow = Math.max(0, Math.floor(Number(els.hyperSavgolWindow.value || 0)));
  const sgPoly = Math.max(0, Math.floor(Number(els.hyperSavgolPoly.value || 1)));
  if (sgWindow >= 2) bits.push(`SG(${sgWindow},${sgPoly})`);
  if (state.hyperClickPinnedGuides.length) bits.push(`${state.hyperClickPinnedGuides.length} pins`);
  return bits.length ? bits.join(" • ") : "Raw";
}

function clampView(view, bounds) {
  return {
    xMin: Math.max(bounds.xMin, Math.min(bounds.xMax, view.xMin)),
    xMax: Math.max(bounds.xMin, Math.min(bounds.xMax, view.xMax)),
    yMin: Math.max(bounds.yMin, Math.min(bounds.yMax, view.yMin)),
    yMax: Math.max(bounds.yMin, Math.min(bounds.yMax, view.yMax)),
  };
}

function getPlotPointFromEvent(event, geometry) {
  if (!geometry?.canvas) return null;
  const rect = geometry.canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function plotBodyHit(event, geometry) {
  const point = getPlotPointFromEvent(event, geometry);
  if (!point || !geometry) return false;
  return (
    point.x >= geometry.padding.left &&
    point.x <= geometry.padding.left + geometry.innerWidth &&
    point.y >= geometry.padding.top &&
    point.y <= geometry.padding.top + geometry.innerHeight
  );
}

function axisZoomHit(event, geometry, target) {
  const point = getPlotPointFromEvent(event, geometry);
  if (!point || !geometry) return null;
  const inXBand =
    point.x >= geometry.padding.left &&
    point.x <= geometry.padding.left + geometry.innerWidth &&
    point.y >= geometry.padding.top + geometry.innerHeight - 10 &&
    point.y <= geometry.padding.top + geometry.innerHeight + 34;
  const inYBand =
    point.x >= 0 &&
    point.x <= geometry.padding.left &&
    point.y >= geometry.padding.top &&
    point.y <= geometry.padding.top + geometry.innerHeight;
  if (inXBand) return { target, axis: "x", startPx: point.x, currentPx: point.x };
  if (inYBand) return { target, axis: "y", startPx: point.y, currentPx: point.y };
  return null;
}

function applyAxisZoom(drag, geometry, currentView) {
  if (!drag || !geometry) return currentView;
  const bounds = geometry.dataBounds;
  if (drag.axis === "x") {
    const left = Math.min(drag.startPx, drag.currentPx);
    const right = Math.max(drag.startPx, drag.currentPx);
    if (Math.abs(right - left) < 8) return currentView;
    return clampView(
      {
        xMin: geometry.invX(left),
        xMax: geometry.invX(right),
        yMin: currentView?.yMin ?? geometry.yMin,
        yMax: currentView?.yMax ?? geometry.yMax,
      },
      bounds
    );
  }
  const top = Math.min(drag.startPx, drag.currentPx);
  const bottom = Math.max(drag.startPx, drag.currentPx);
  if (Math.abs(bottom - top) < 8) return currentView;
  return clampView(
    {
      xMin: currentView?.xMin ?? geometry.xMin,
      xMax: currentView?.xMax ?? geometry.xMax,
      yMin: geometry.invY(bottom),
      yMax: geometry.invY(top),
    },
    bounds
  );
}

function drawAxisZoomOverlay(ctx, geometry, drag) {
  if (!drag || !geometry) return;
  ctx.save();
  ctx.strokeStyle = "rgba(255, 179, 71, 0.95)";
  ctx.fillStyle = "rgba(255, 179, 71, 0.14)";
  if (drag.axis === "x") {
    const left = Math.min(drag.startPx, drag.currentPx);
    const widthPx = Math.abs(drag.currentPx - drag.startPx);
    ctx.fillRect(left, geometry.padding.top, widthPx, geometry.innerHeight);
    ctx.strokeRect(left, geometry.padding.top, widthPx, geometry.innerHeight);
  } else {
    const top = Math.min(drag.startPx, drag.currentPx);
    const heightPx = Math.abs(drag.currentPx - drag.startPx);
    ctx.fillRect(geometry.padding.left, top, geometry.innerWidth, heightPx);
    ctx.strokeRect(geometry.padding.left, top, geometry.innerWidth, heightPx);
  }
  ctx.restore();
}

function normalizeRangeSelection(range) {
  if (!range || !Number.isFinite(range.start)) return null;
  const endValue = Number.isFinite(range.end) ? range.end : Number.isFinite(range.current) ? range.current : null;
  if (!Number.isFinite(endValue)) return null;
  return {
    start: Math.min(range.start, endValue),
    end: Math.max(range.start, endValue),
  };
}

function drawRangeSelectionOverlay(ctx, geometry, range) {
  const normalized = normalizeRangeSelection(range);
  if (!normalized || !geometry) return;
  const start = Math.max(geometry.xMin, Math.min(geometry.xMax, normalized.start));
  const end = Math.max(geometry.xMin, Math.min(geometry.xMax, normalized.end));
  const left = geometry.xToPx(start);
  const right = geometry.xToPx(end);
  const widthPx = Math.max(1, right - left);
  ctx.save();
  ctx.fillStyle = "rgba(98, 179, 255, 0.16)";
  ctx.strokeStyle = "rgba(98, 179, 255, 0.85)";
  ctx.fillRect(left, geometry.padding.top, widthPx, geometry.innerHeight);
  ctx.strokeRect(left, geometry.padding.top, widthPx, geometry.innerHeight);
  ctx.restore();
}

function startRangeDrag(event, geometry, currentSelection) {
  if (!geometry || !plotBodyHit(event, geometry)) return null;
  const point = getPlotPointFromEvent(event, geometry);
  const xValue = Math.max(geometry.xMin, Math.min(geometry.xMax, geometry.invX(point.x)));
  return {
    start: xValue,
    current: xValue,
    moved: false,
    previousSelection: currentSelection,
  };
}

function updateRangeDrag(event, geometry, drag) {
  if (!geometry || !drag) return drag;
  const point = getPlotPointFromEvent(event, geometry);
  if (!point) return drag;
  const xValue = Math.max(geometry.xMin, Math.min(geometry.xMax, geometry.invX(point.x)));
  return {
    ...drag,
    current: xValue,
    moved: drag.moved || Math.abs(xValue - drag.start) > Math.max(1e-9, (geometry.xMax - geometry.xMin) * 0.002),
  };
}

function finalizeRangeDrag(drag) {
  if (!drag) return null;
  if (!drag.moved) return drag.previousSelection || null;
  return normalizeRangeSelection({ start: drag.start, end: drag.current });
}

function resolveHyperRangeGeometry(event) {
  if (plotBodyHit(event, state.hyperClickPlotGeometry)) return state.hyperClickPlotGeometry;
  if (plotBodyHit(event, state.hyperMeanPlotGeometry)) return state.hyperMeanPlotGeometry;
  return state.hyperClickPlotGeometry || state.hyperMeanPlotGeometry || null;
}

function nearestAxisIndexFromValue(values, target) {
  if (!Array.isArray(values) || !values.length || !Number.isFinite(target)) return 0;
  let nearestIndex = 0;
  let nearestDistance = Infinity;
  for (let i = 0; i < values.length; i += 1) {
    const distance = Math.abs(Number(values[i]) - target);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = i;
    }
  }
  return nearestIndex;
}

function setHyperPointSelection(index) {
  const nextIndex = Math.max(0, Math.round(index));
  state.hyperSlice = nextIndex;
  state.hyperImageSelection = {
    type: "point",
    targetIndex: nextIndex,
    startIndex: nextIndex,
    endIndex: nextIndex,
  };
  state.hyperRangeSelection = null;
  state.hyperRangeDrag = null;
}

function setHyperRangeSelectionFromValues(range) {
  const normalized = normalizeRangeSelection(range);
  if (!normalized) return false;
  const startIndex = nearestAxisIndexFromValue(state.lastHyperAxisValues, normalized.start);
  const endIndex = nearestAxisIndexFromValue(state.lastHyperAxisValues, normalized.end);
  const safeStart = Math.min(startIndex, endIndex);
  const safeEnd = Math.max(startIndex, endIndex);
  state.hyperImageSelection = {
    type: "range",
    targetIndex: safeStart,
    startIndex: safeStart,
    endIndex: safeEnd,
  };
  state.hyperRangeSelection = normalized;
  state.hyperRangeDrag = null;
  return true;
}

async function selectHyperSliceFromClickedCanvas(event) {
  const current = state.currentHyperPreview;
  const geometry = state.hyperClickPlotGeometry;
  if (!current?.path || !state.lastHyperAxisValues.length || !geometry) return;
  if (!plotBodyHit(event, geometry)) return;
  const targetX = geometry.invX(getPlotPointFromEvent(event, geometry).x);
  const nextIndex = nearestAxisIndexFromValue(state.lastHyperAxisValues, targetX);
  setHyperPointSelection(nextIndex);
  const run = getSelectedRun();
  if (run) await renderHyperPanel(run);
}

function clearHyperInteractionState() {
  state.hyperRangeDrag = null;
  state.hyperRangeSelection = null;
  state.hyperMeanHoverGuide = null;
  state.hyperClickHoverGuide = null;
  state.hyperSuppressNextMeanCanvasClick = false;
  state.hyperSuppressNextClickCanvasClick = false;
}

function getCurrentHyperSliceCount() {
  if (Number.isFinite(state.currentHyperPreview?.slice_count) && state.currentHyperPreview.slice_count > 0) {
    return state.currentHyperPreview.slice_count;
  }
  const run = getSelectedRun();
  const current = run?.hyperspectral?.find((item) => item.path === state.selectedHyperPath) || run?.hyperspectral?.[0] || null;
  return Math.max(0, Number(current?.slice_count || 0));
}

function shouldHandleHyperSliceKey(event) {
  if (state.selectedTab !== "hyper") return false;
  if (event.metaKey || event.ctrlKey || event.altKey) return false;
  if (!(event.key === "ArrowLeft" || event.key === "ArrowRight")) return false;
  const target = event.target;
  const tagName = target?.tagName?.toLowerCase?.();
  if (tagName === "input" || tagName === "select" || tagName === "textarea" || target?.isContentEditable) return false;
  return true;
}

async function flushHyperSliceNavigation() {
  if (state.hyperSliceNavigationPending) return;
  const run = getSelectedRun();
  if (!run || !run.hyperspectral?.length) return;
  state.hyperSliceNavigationPending = true;
  try {
    while (state.hyperRequestedSliceIndex != null) {
      const targetIndex = state.hyperRequestedSliceIndex;
      state.hyperRequestedSliceIndex = null;
      clearHyperInteractionState();
      setHyperPointSelection(targetIndex);
      await renderHyperPanel(run);
    }
  } finally {
    state.hyperSliceNavigationPending = false;
  }
}

function queueHyperSliceNavigation(delta) {
  const sliceCount = getCurrentHyperSliceCount();
  if (sliceCount <= 0) return;
  const baseIndex =
    state.hyperRequestedSliceIndex != null
      ? state.hyperRequestedSliceIndex
      : state.hyperImageSelection?.type === "point"
        ? state.hyperImageSelection.targetIndex
        : state.hyperSlice;
  const nextIndex = Math.max(0, Math.min(sliceCount - 1, Number(baseIndex || 0) + delta));
  if (nextIndex === baseIndex && !state.hyperSliceNavigationPending) return;
  state.hyperRequestedSliceIndex = nextIndex;
  void flushHyperSliceNavigation();
}

function shouldHandleGlobalShortcut(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return false;
  const key = String(event.key || "").toLowerCase();
  const shortcuts = new Set(["1", "2", "3", "4", "a", "f", "c", "v", "x"]);
  if (!shortcuts.has(key)) return false;
  const target = event.target;
  const tagName = target?.tagName?.toLowerCase?.();
  const inputType = String(target?.type || "").toLowerCase();
  if (tagName === "textarea" || target?.isContentEditable) return false;
  if (tagName === "select") return false;
  if (tagName === "input" && !["checkbox", "range", "button"].includes(inputType)) return false;
  return true;
}

function buildPlotGeometry(canvas, width, height, padding, xMin, xMax, yMin, yMax, dataBounds) {
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const safeXRange = Math.max(1e-12, xMax - xMin);
  const safeYRange = Math.max(1e-12, yMax - yMin);
  return {
    canvas,
    width,
    height,
    padding,
    innerWidth,
    innerHeight,
    xMin,
    xMax,
    yMin,
    yMax,
    dataBounds,
    xToPx: (value) => padding.left + ((value - xMin) / safeXRange) * innerWidth,
    yToPx: (value) => height - padding.bottom - ((value - yMin) / safeYRange) * innerHeight,
    invX: (px) => xMin + ((px - padding.left) / Math.max(1, innerWidth)) * safeXRange,
    invY: (py) => yMin + ((padding.top + innerHeight - py) / Math.max(1, innerHeight)) * safeYRange,
  };
}

function sanitizeView(view, bounds) {
  if (!view) return null;
  const clamped = clampView(view, bounds);
  if (!(clamped.xMax > clamped.xMin && clamped.yMax > clamped.yMin)) return null;
  return clamped;
}

function getPlotBounds(bundles) {
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const bundle of bundles) {
    for (const x of bundle.x) {
      if (x < xMin) xMin = x;
      if (x > xMax) xMax = x;
    }
    for (const y of bundle.y) {
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
  }
  return { xMin, xMax, yMin, yMax };
}

function drawPlotGuides(ctx, geometry, uiColors, options = {}) {
  const pinnedGuides = Array.isArray(options.pinnedGuides) ? options.pinnedGuides : [];
  const hoverGuideX = Number.isFinite(options.guideX) ? options.guideX : null;
  const drawGuide = (guideValue, labelText, dashed = true) => {
    const clampedGuideValue = Math.max(geometry.xMin, Math.min(geometry.xMax, guideValue));
    const guideX = geometry.xToPx(clampedGuideValue);
    ctx.strokeStyle = state.selectedPlotBg === "light" ? "rgba(16,37,60,1)" : "rgba(255,255,255,1)";
    ctx.lineWidth = 1;
    ctx.setLineDash(dashed ? [5, 4] : []);
    ctx.beginPath();
    ctx.moveTo(guideX, geometry.padding.top);
    ctx.lineTo(guideX, geometry.height - geometry.padding.bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    if (labelText) {
      ctx.fillStyle = uiColors.text;
      ctx.font = "11px Menlo, Consolas, monospace";
      const textWidth = ctx.measureText(labelText).width;
      const labelX = Math.max(
        geometry.padding.left,
        Math.min(geometry.width - geometry.padding.right - textWidth - 4, guideX - textWidth / 2)
      );
      ctx.fillText(labelText, labelX, geometry.padding.top + 12);
    }
  };
  pinnedGuides.forEach((guide) => {
    if (!Number.isFinite(guide?.xValue)) return;
    drawGuide(guide.xValue, guide.label || formatNumber(guide.xValue, 2), true);
  });
  if (hoverGuideX != null) {
    drawGuide(hoverGuideX, options.guideLabel || formatNumber(hoverGuideX, 2), true);
  }
}

function updateHyperClickHoverFromEvent(event) {
  const geometry = state.hyperClickPlotGeometry;
  if (state.hyperAxisZoomDrag) return;
  if (!state.lastHyperClickedBundles.length || !geometry) {
    state.hyperClickHoverGuide = null;
    updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
    return;
  }
  if (!plotBodyHit(event, geometry)) {
    state.hyperClickHoverGuide = null;
    updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
    scheduleHyperPlotRender();
    return;
  }
  state.hyperClickHoverGuide = {
    xValue: Math.max(geometry.xMin, Math.min(geometry.xMax, geometry.invX(getPlotPointFromEvent(event, geometry).x))),
  };
  updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
  scheduleHyperPlotRender();
}

async function selectHyperSliceFromMeanCanvas(event) {
  const current = state.currentHyperPreview;
  const geometry = state.hyperMeanPlotGeometry;
  if (!current?.path || !state.lastHyperAxisValues.length || !geometry) return;
  const run = getSelectedRun();
  if (!run) return;
  if (!plotBodyHit(event, geometry)) return;
  const targetX = geometry.invX(getPlotPointFromEvent(event, geometry).x);

  let nearestIndex = 0;
  let nearestDistance = Infinity;
  for (let i = 0; i < state.lastHyperAxisValues.length; i += 1) {
    const distance = Math.abs(state.lastHyperAxisValues[i] - targetX);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = i;
    }
  }
  state.hyperSlice = nearestIndex;
  setHyperPointSelection(nearestIndex);
  await renderHyperPanel(run);
}

function getSimplePlotMetrics(canvas) {
  const { width, height } = getFixedCanvasRenderSize(canvas, 960, 280);
  const padding = { left: 54, right: 16, top: 16, bottom: 34 };
  return { width, height, padding };
}

function getOverlayPlotMetrics() {
  return {
    width: Math.max(480, els.plotResizer.clientWidth || 960),
    height: Math.max(240, els.plotResizer.clientHeight || 360),
    padding: { left: 60, right: 20, top: 20, bottom: 36 },
  };
}

function drawSimplePlot(canvas, bundles, xLabel = "Wavenumber (cm-1)", options = {}) {
  const { width, height, padding } = getSimplePlotMetrics(canvas);
  const ctx = setCanvasSize(canvas, width, height);
  ctx.clearRect(0, 0, width, height);
  fillPlotBackground(ctx, width, height);
  const uiColors = getPlotUiColors();
  const preparedBundles = bundles
    .map((bundle) => {
      const points = bundle.x
        .map((xValue, index) => [Number(xValue), Number(bundle.y[index])])
        .filter(([xValue, yValue]) => Number.isFinite(xValue) && (options.preserveGaps || Number.isFinite(yValue)))
        .sort((a, b) => a[0] - b[0]);
      return {
        label: bundle.label,
        x: points.map((point) => point[0]),
        y: points.map((point) => point[1]),
      };
    })
    .filter((bundle) => bundle.x.length > 1 && bundle.y.length > 1 && bundle.y.some(Number.isFinite));
  if (!preparedBundles.length) {
    ctx.fillStyle = uiColors.empty;
    ctx.font = "13px Menlo, Consolas, monospace";
    ctx.fillText("No data.", 18, 24);
    return null;
  }

  const rawBounds = getPlotBounds(preparedBundles);

  updateAxisInputPlaceholders(
    options.xMinInput || null,
    options.xMaxInput || null,
    options.yMinInput || null,
    options.yMaxInput || null,
    rawBounds.xMin,
    rawBounds.xMax,
    rawBounds.yMin,
    rawBounds.yMax
  );

  const inputView = getAxisLimitsForInputs(
    rawBounds.xMin,
    rawBounds.xMax,
    rawBounds.yMin,
    rawBounds.yMax,
    options.xMinInput || null,
    options.xMaxInput || null,
    options.yMinInput || null,
    options.yMaxInput || null
  );
  const view = sanitizeView(options.view, rawBounds);
  const geometry = buildPlotGeometry(
    canvas,
    width,
    height,
    padding,
    view?.xMin ?? inputView.xMin,
    view?.xMax ?? inputView.xMax,
    view?.yMin ?? inputView.yMin,
    view?.yMax ?? inputView.yMax,
    rawBounds
  );
  const colors = getPlotColors(preparedBundles.length);
  const sharedSettings = getSharedTraceSettings();
  const lineWidth = options.lineWidth ?? sharedSettings.lineWidth;
  const lineAlpha = options.lineAlpha ?? sharedSettings.lineAlpha;

  ctx.strokeStyle = uiColors.axis;
  ctx.beginPath();
  ctx.moveTo(geometry.padding.left, geometry.padding.top);
  ctx.lineTo(geometry.padding.left, geometry.height - geometry.padding.bottom);
  ctx.lineTo(geometry.width - geometry.padding.right, geometry.height - geometry.padding.bottom);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.rect(geometry.padding.left, geometry.padding.top, geometry.innerWidth, geometry.innerHeight);
  ctx.clip();
  preparedBundles.forEach((bundle, index) => {
    ctx.strokeStyle = toRgba(colors[index % colors.length], lineAlpha);
    ctx.lineWidth = lineWidth;
    drawPolylineWithNaNGaps(ctx, bundle.x, bundle.y, geometry.xToPx, geometry.yToPx);
    if (bundle.x.length === 1 && Number.isFinite(bundle.x[0]) && Number.isFinite(bundle.y[0])) {
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath(); ctx.arc(geometry.xToPx(bundle.x[0]), geometry.yToPx(bundle.y[0]), 3, 0, Math.PI*2); ctx.fill();
    }
  });
  ctx.restore();

  if (options.showGuide) {
    drawPlotGuides(ctx, geometry, uiColors, options);
  }
  drawRangeSelectionOverlay(ctx, geometry, options.rangeSelection);
  drawAxisZoomOverlay(ctx, geometry, options.axisZoomDrag);

  ctx.fillStyle = uiColors.text;
  ctx.font = "12px Menlo, Consolas, monospace";
  ctx.fillText(xLabel, width / 2 - 50, height - 8);
  const tickCount = 5;
  for (let i = 0; i <= tickCount; i += 1) {
    const t = i / tickCount;
    const x = geometry.padding.left + t * geometry.innerWidth;
    const value = geometry.xMin + t * Math.max(1e-12, geometry.xMax - geometry.xMin);
    ctx.strokeStyle = state.selectedPlotBg === "light" ? "rgba(16,37,60,0.12)" : "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.moveTo(x, height - padding.bottom);
    ctx.lineTo(x, height - padding.bottom + 4);
    ctx.stroke();
    ctx.fillText(formatNumber(value, 1), x - 16, height - padding.bottom + 16);
  }
  for (let i = 0; i <= tickCount; i += 1) {
    const t = i / tickCount;
    const y = height - padding.bottom - t * geometry.innerHeight;
    const value = geometry.yMin + t * Math.max(1e-12, geometry.yMax - geometry.yMin);
    ctx.strokeStyle = state.selectedPlotBg === "light" ? "rgba(16,37,60,0.1)" : "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(padding.left - 4, y);
    ctx.lineTo(padding.left, y);
    ctx.stroke();
    ctx.fillText(formatScientificTick(value, 2), 6, y + 4);
  }
  return geometry;
}

function getAxisLimitsForInputs(xMinAuto, xMaxAuto, yMinAuto, yMaxAuto, xMinInput, xMaxInput, yMinInput, yMaxInput) {
  let xMin = parseOptionalNumber(xMinInput?.value ?? "");
  let xMax = parseOptionalNumber(xMaxInput?.value ?? "");
  let yMin = parseOptionalNumber(yMinInput?.value ?? "");
  let yMax = parseOptionalNumber(yMaxInput?.value ?? "");
  if (!(xMin != null && xMax != null && xMax > xMin)) {
    xMin = xMinAuto;
    xMax = xMaxAuto;
  }
  if (!(yMin != null && yMax != null && yMax > yMin)) {
    yMin = yMinAuto;
    yMax = yMaxAuto;
  }
  return { xMin, xMax, yMin, yMax };
}

function getAxisLimits(xMinAuto, xMaxAuto, yMinAuto, yMaxAuto) {
  return getAxisLimitsForInputs(xMinAuto, xMaxAuto, yMinAuto, yMaxAuto, els.xMin, els.xMax, els.yMin, els.yMax);
}

function drawOverlayPlot(seriesBundles, selectedSeriesName) {
  const { width, height, padding } = getOverlayPlotMetrics();
  const ctx = setCanvasSize(els.plotCanvas, width, height);
  ctx.clearRect(0, 0, width, height);
  fillPlotBackground(ctx, width, height);
  const uiColors = getPlotUiColors();

  const rawBounds = getPlotBounds(seriesBundles);
  updateAxisInputPlaceholders(els.xMin, els.xMax, els.yMin, els.yMax, rawBounds.xMin, rawBounds.xMax, rawBounds.yMin, rawBounds.yMax);
  const inputView = getAxisLimits(rawBounds.xMin, rawBounds.xMax, rawBounds.yMin, rawBounds.yMax);
  const sanitizedView = sanitizeView(state.spectraPlotView, rawBounds);
  const geometry = buildPlotGeometry(
    els.plotCanvas,
    width,
    height,
    padding,
    sanitizedView?.xMin ?? inputView.xMin,
    sanitizedView?.xMax ?? inputView.xMax,
    sanitizedView?.yMin ?? inputView.yMin,
    sanitizedView?.yMax ?? inputView.yMax,
    rawBounds
  );
  const lineWidth = Math.max(0.5, Math.min(6, Number(els.lineWidth.value || 1.5)));
  const lineAlpha = Math.max(0.05, Math.min(1, Number(els.lineAlpha.value || 0.9)));

  state.hoverGuide = state.hoverGuide
    ? {
        xValue: Math.max(geometry.xMin, Math.min(geometry.xMax, state.hoverGuide.xValue)),
      }
    : null;
  state.hoverPinnedGuides = state.hoverPinnedGuides
    .filter((guide) => guide && Number.isFinite(guide.xValue))
    .map((guide) => ({
      xValue: Math.max(geometry.xMin, Math.min(geometry.xMax, guide.xValue)),
      label: `${formatNumber(Math.max(geometry.xMin, Math.min(geometry.xMax, guide.xValue)), 2)} ${curveAxisUnit()}`,
    }));

  ctx.strokeStyle = uiColors.axis;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, height - padding.bottom);
  ctx.lineTo(width - padding.right, height - padding.bottom);
  ctx.stroke();

  const colors = getPlotColors(seriesBundles.length);
  ctx.save();
  ctx.beginPath();
  ctx.rect(padding.left, padding.top, geometry.innerWidth, geometry.innerHeight);
  ctx.clip();
  seriesBundles.forEach((bundle, index) => {
    ctx.strokeStyle = toRgba(colors[index % colors.length], lineAlpha);
    ctx.lineWidth = lineWidth;
    drawPolylineWithNaNGaps(ctx, bundle.x, bundle.y, geometry.xToPx, geometry.yToPx);
  });
  ctx.restore();

  if (activeCurveKind === "time_resolved" && geometry.xMin <= 0 && geometry.xMax >= 0) {
    drawPlotGuides(ctx, geometry, uiColors, { pinnedGuides: [{ xValue: 0, label: "0 ps" }] });
  }
  if (els.showGuideLine.checked) {
    drawPlotGuides(ctx, geometry, uiColors, {
      pinnedGuides: state.hoverPinnedGuides,
      guideX: state.hoverGuide?.xValue,
      guideLabel: state.hoverGuide ? `${formatNumber(state.hoverGuide.xValue, 2)} ${curveAxisUnit()}` : "",
    });
  }
  drawRangeSelectionOverlay(ctx, geometry, getActiveSpectraRangeSelection());
  drawAxisZoomOverlay(ctx, geometry, state.spectraAxisZoomDrag);

  ctx.font = "12px Menlo, Consolas, monospace";
  ctx.fillStyle = uiColors.text;
  ctx.fillText(`${selectedSeriesName} • ${seriesBundles.length} trace(s)`, padding.left, 14);
  ctx.fillText(curveAxisLabel(), width / 2 - 52, height - 8);
  const tickCount = 5;
  for (let i = 0; i <= tickCount; i += 1) {
    const t = i / tickCount;
    const x = padding.left + t * geometry.innerWidth;
    const value = geometry.xMin + t * Math.max(1e-12, geometry.xMax - geometry.xMin);
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.moveTo(x, height - padding.bottom);
    ctx.lineTo(x, height - padding.bottom + 4);
    ctx.stroke();
    ctx.fillText(formatNumber(value, 1), x - 16, height - padding.bottom + 16);
  }
  for (let i = 0; i <= tickCount; i += 1) {
    const t = i / tickCount;
    const y = height - padding.bottom - t * geometry.innerHeight;
    const value = geometry.yMin + t * Math.max(1e-12, geometry.yMax - geometry.yMin);
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(padding.left - 4, y);
    ctx.lineTo(padding.left, y);
    ctx.stroke();
    ctx.fillText(formatScientificTick(value, 2), 6, y + 4);
  }
  state.spectraPlotGeometry = geometry;
  return geometry;
}

function markerChannelKey(item) {
  return item ? JSON.stringify([item.display_name || item.name, item.direction || ""]) : "";
}

function updateMarkerChannelOptions(run) {
  const previous = state.selectedMarkerImagePath;
  const options = run?.images || [];
  if (!options.length) {
    els.markerChannelSelect.innerHTML = `<option value="">No image</option>`;
    els.markerChannelSelect.disabled = true;
    state.selectedMarkerImagePath = "";
    return;
  }
  els.markerChannelSelect.disabled = false;
  els.markerChannelSelect.innerHTML = options
    .map((item) => {
      const label = [item.display_name || item.name, item.direction].filter(Boolean).join(" • ");
      return `<option value="${item.path}">${label}</option>`;
    })
    .join("");
  // Persist the user's channel choice separately from each run's file path.
  // A missing channel may fall back without replacing that preference.
  if (!state.preferredMarkerChannel) {
    state.preferredMarkerChannel = markerChannelKey(options.find((item) => item.path === previous));
  }
  const preferred = options.find((item) => markerChannelKey(item) === state.preferredMarkerChannel);
  const topography = options.filter((item) => /^Topography(?:Fwd|Bwd)?$/i.test(item.display_name || item.name || ""));
  const fallback = topography.find((item) => item.direction === "Fwd") || topography[0]
    || getVisibleMainImages(run)[0] || run.primary_images[0] || options[0];
  const next = (preferred || fallback).path;
  state.selectedMarkerImagePath = next;
  els.markerChannelSelect.value = next;
}

function getMarkerImageRecord(run) {
  if (!run) return null;
  return (
    run.images.find((item) => item.path === state.selectedMarkerImagePath) ||
    getVisibleMainImages(run)[0] ||
    run.primary_images[0] ||
    run.images[0]
  );
}

async function renderMarkerImage(run, renderToken = state.viewRenderToken) {
  els.markerView.innerHTML = "";
  if (!run) {
    state.currentMarkerPreview = null;
    state.currentMarkerImageRecord = null;
    updateMarkerActionStates();
    els.markerView.className = "marker-view empty";
    els.markerView.textContent = "No run selected.";
    return;
  }

  const imageRecord = getMarkerImageRecord(run);

  if (!imageRecord) {
    state.currentMarkerPreview = null;
    state.currentMarkerImageRecord = null;
    updateMarkerActionStates();
    els.markerView.className = "marker-view empty";
    els.markerView.textContent = "No image available.";
    els.markerSummary.textContent = "No image";
    return;
  }

  els.markerView.className = "marker-view";
  const board = document.createElement("div");
  board.className = "marker-image-board";
  const previewWrap = document.createElement("div");
  previewWrap.className = "marker-preview";
  const canvas = document.createElement("canvas");
  previewWrap.appendChild(canvas);
  const overlay = createMarkerLayer(run);
  previewWrap.appendChild(overlay);
  board.appendChild(previewWrap);
  els.markerView.appendChild(board);

  try {
    const autoResult = await refreshMarkerAutoContrast(run, imageRecord);
    if (renderToken !== state.viewRenderToken) return;
    const preview = autoResult?.preview || (await getIntPreview(imageRecord.path));
    if (renderToken !== state.viewRenderToken) return;
    const processed = autoResult?.processed || processPreviewValues(imageRecord, preview);
    state.currentMarkerPreview = processed;
    state.currentMarkerImageRecord = imageRecord;
    updateMarkerActionStates();
    const range = autoResult?.auto || getMarkerRange();
    const scaleFactor = Math.max(0.1, Math.min(1, Number(els.markerScale.value || 35) / 100));
    const availableWidth = Math.max(220, ((els.markerView.clientWidth || 960) - 24) * scaleFactor);
    const sourceWidth = Math.max(1, imageRecord.pixel_width || preview.width || 1);
    const sourceHeight = Math.max(1, imageRecord.pixel_height || preview.height || 1);
    const maxHeight = Math.max(160, (window.innerHeight - 320) * scaleFactor);
    const scale = Math.min(availableWidth / sourceWidth, maxHeight / sourceHeight);
    const drawWidth = Math.max(220, Math.round(sourceWidth * scale));
    const drawHeight = Math.max(140, Math.round(sourceHeight * scale));
    const imageRect = renderHeatmapToCanvas(canvas, processed, drawWidth, drawHeight, range.low, range.high);
    // Markers are normalized to the image, not its letterboxed canvas.
    // Percentages keep the overlay aligned when CSS scales the canvas.
    overlay.style.inset = "auto";
    overlay.style.left = `${100 * imageRect.x / drawWidth}%`;
    overlay.style.top = `${100 * imageRect.y / drawHeight}%`;
    overlay.style.width = `${100 * imageRect.width / drawWidth}%`;
    overlay.style.height = `${100 * imageRect.height / drawHeight}%`;
  } catch {
    state.currentMarkerPreview = null;
    state.currentMarkerImageRecord = null;
    updateMarkerActionStates();
    els.markerView.className = "marker-view empty";
    els.markerView.textContent = "Image load failed";
  }

  const selectedCount = getActiveSpectrumRecords(run).filter((item) => item.position).length;
  const unmappedCount = curveRecords(run).filter((item) => !item.position).length;
  els.markerSummary.textContent = `${imageRecord.display_name} • ${selectedCount} selected${unmappedCount ? ` • ${unmappedCount} without mapped position` : ""}`;
  els.markerSummary.title = "Missing, invalid or outside-scan coordinates have no marker; their spectra remain available.";
}

async function renderSpectraPlot(run, renderToken = state.viewRenderToken, payloadMap = null) {
  const selectedRecords = getActiveSpectrumRecords(run);
  if (!selectedRecords.length) {
    els.plotTitle.textContent = "Overlay Plot";
    clearPlot("Select spectra with the checkboxes.");
    return;
  }

  const selectedPayloads = payloadMap || (await loadSelectedSpectraPayloads(run, renderToken));
  if (renderToken !== state.viewRenderToken) return;
  const normalize = els.normalizeToggle.checked;
  const savgolWindow = Math.max(0, Math.floor(Number(els.savgolWindow.value || 0)));
  const savgolPoly = Math.max(0, Math.floor(Number(els.savgolPoly.value || 1)));
  const useReference = !["time_resolved", "force_distance"].includes(activeCurveKind) && !!els.referenceToggle.checked && !!els.referenceSelect.value;
  const referenceOffset = Number(els.referenceOffset.value || 0);
  let bundles = [];
  state.lastPlotExportBundles = [];
  state.lastPlotBaseBundles = [];
  let referenceY = null;

  if (useReference) {
    try {
      const payload = selectedPayloads.get(els.referenceSelect.value) || (await getTextPayload(els.referenceSelect.value));
      if (renderToken !== state.viewRenderToken) return;
      const chosen =
        payload.series.find((series) => series.name === state.selectedSeriesName) ||
        (["time_resolved", "force_distance"].includes(activeCurveKind) ? null : payload.series.find((series) => (payload.preferred_series || []).includes(series.name)) || payload.series[0]);
      if (chosen) {
        referenceY = chosen.values.slice();
      }
    } catch (error) {
      console.warn("Failed to render reference", error);
    }
  }

  for (const record of selectedRecords) {
    try {
      const payload = selectedPayloads.get(record.path);
      if (renderToken !== state.viewRenderToken) return;
      if (!payload) continue;
      const chosen =
        payload.series.find((series) => series.name === state.selectedSeriesName) ||
        (["time_resolved", "force_distance"].includes(activeCurveKind) ? null : payload.series.find((series) => (payload.preferred_series || []).includes(series.name)) || payload.series[0]);

      if (!chosen || !payload.rows.length) continue;

      state.curveAxisLabel = payload.x_label || curveAxisLabel();
      state.curveAxisUnit = payload.x_unit ?? curveAxisUnit();
      if (activeCurveKind === "force_distance") {
        const fdBundles = prepareForceDistanceBundles(record, payload, chosen,
          {window:savgolWindow, poly:savgolPoly, normalize}, selectedRecords.indexOf(record));
        bundles.push(...fdBundles);
        state.lastPlotExportBundles.push(...fdBundles);
        continue;
      }
      const shift = activeCurveKind === "time_resolved" ? Number(document.getElementById("curve-time-zero").value || 0) : 0;
      let xValues = payload.rows.map((row) => row[payload.x_index || 0] - (Number.isFinite(shift) ? shift : 0));
      let yValues = chosen.values.map((value, i) => activeCurveKind === "time_resolved" && chosen.valid?.[i] === false ? NaN : value);
      // Reference division first, then smoothing, then normalization.
      if (useReference && referenceY?.length) {
        const length = Math.min(xValues.length, yValues.length, referenceY.length);
        xValues = xValues.slice(0, length);
        yValues = yValues.slice(0, length).map((value, i) => value / (referenceY[i] + referenceOffset));
      }
      if (activeCurveKind !== "time_resolved" && savgolWindow >= 2) {
        yValues = savitzkyGolay(yValues, savgolWindow, savgolPoly);
      }
      if (normalize && !usesCommonTimeGrid()) {
        yValues = normalizeSeries(yValues);
      }
      if (!yValues.some(Number.isFinite)) continue;
      const processed = { label: record.plan_path ? `${record.plan_label} / ${record.plan_point_label || `Point ${record.plan_index}`}` : record.name, x: xValues, y: yValues.slice() };
      bundles.push(processed);
      state.lastPlotExportBundles.push(processed);
    } catch (error) {
      console.warn("Failed to render spectrum", record.path, error);
    }
  }

  const gridStatus = document.getElementById("curve-grid-status");
  gridStatus.textContent = "";
  if (usesCommonTimeGrid() && bundles.length) {
    try {
      const entered = document.getElementById("curve-grid-step").value;
      const requested = entered === "" ? 0 : Number(entered);
      if (entered !== "" && (!Number.isFinite(requested) || requested <= 0)) throw new Error("Step must be positive, or blank for Auto.");
      const allPayloads = await getTextPayloadBatch(curveRecords(run).map(r=>r.path));
      if (renderToken !== state.viewRenderToken) return;
      const shift = Number(document.getElementById("curve-time-zero").value || 0);
      const axes = [...allPayloads.values()].filter(p=>p.rows.length>1).map(p=>({x:p.rows.map(row=>row[p.x_index || 0]-(Number.isFinite(shift)?shift:0))}));
      const aligned = alignTimeBundles(bundles, requested, axes);
      if (smoothTimeGrid() && savgolPoly >= (savgolWindow % 2 ? savgolWindow : savgolWindow + 1)) throw new Error("SavGol Poly must be smaller than the effective odd Window.");
      bundles = aligned.bundles.map((bundle) => {
        let y = smoothTimeGrid() ? smoothFiniteTimeSegments(bundle.y, savgolWindow, savgolPoly) : bundle.y;
        if (normalize) y = normalizeSeries(y);
        return { ...bundle, y };
      });
      gridStatus.textContent = `Δt ${aligned.step.toPrecision(6)} ps · ${aligned.count} points · full set range${smoothTimeGrid() ? " · SavGol" : ""}`;
      state.lastPlotExportBundles = bundles;
    } catch (error) {
      clearPlot(error.message);
      gridStatus.textContent = error.message;
      return;
    }
  } else if (activeCurveKind === "time_resolved") {
    gridStatus.textContent = "Original samples · no interpolation or SavGol";
  }

  if (!bundles.length) {
    clearPlot("No numeric series available for plotting.");
    return;
  }
  if (renderToken !== state.viewRenderToken) return;

  els.plotTitle.textContent = "Overlay Plot";
  if (activeCurveKind === "force_distance") {
    const legend = document.getElementById("fd-legend");
    legend.replaceChildren();
    const colors = getPlotColors(bundles.length);
    bundles.forEach((bundle, i) => {
      const text = document.createElement("span");
      text.style.color = colors[i]; text.title = bundle.label;
      text.textContent = `${i ? " · " : ""}${getCompactSpectrumLabel(bundle.file.split("/").pop())} / Segment ${bundle.segment} (Region ${bundle.region ?? "?"})`;
      legend.append(text);
    });
  }
  state.lastPlotBaseSubtitle = `${activeCurveKind === "force_distance" ? `${new Set(bundles.map(b=>b.file)).size} files • ${bundles.length} sweep segments` : `${bundles.length} files`} • ${state.selectedSeriesName} • ${curveAxisLabel()}${activeCurveKind === "time_resolved" ? " • t₀ shift " + document.getElementById("curve-time-zero").value + " ps" : ""}`;
  els.plotSubtitle.textContent = `${state.lastPlotBaseSubtitle} • ${getSpectraStatusText()}`;
  state.lastPlotBaseBundles = bundles;
  state.lastPlotSeriesName = state.selectedSeriesName;
  updatePlotHoverText();
  renderSpectraPlotFromState();
}

function renderDelaySamplingReport(payloads) {
  const report = document.getElementById("delay-sampling-report");
  const entries = [...payloads.entries()].filter(([, payload]) => payload.delay_diagnostics);
  report.hidden = activeCurveKind !== "time_resolved" || !entries.length;
  const body = report.querySelector("div");
  body.replaceChildren();
  if (report.hidden) return;
  const duplicates = entries.reduce((total, [, p]) => total + p.delay_diagnostics.duplicate_extra_count, 0);
  const reversals = entries.reduce((total, [, p]) => total + p.delay_diagnostics.reversal_data_rows.length, 0);
  report.querySelector("summary").textContent = `Sampling checks · ${entries.length} curves · ${duplicates} repeated samples · ${reversals} direction changes (original samples retained)`;
  for (const [path, payload] of entries) {
    const d = payload.delay_diagnostics;
    const title = document.createElement("strong");
    title.textContent = path;
    const text = document.createElement("p");
    const step = (value) => value == null ? "—" : Number(value).toPrecision(5);
    const invalid = payload.series.map((series) => `${series.name}: ${(series.valid || []).filter((flag) => !flag).length}`).join(", ");
    text.textContent = `${d.point_count} samples / ${d.unique_delay_count} distinct delays · ${d.direction}. Nonzero |Δt| min / median / max: ${step(d.step_min_ps)} / ${step(d.step_median_ps)} / ${step(d.step_max_ps)} ps (${d.uniform_nonzero_spacing ? "uniform" : "nonuniform"}). Trailing repeated samples: ${d.trailing_duplicate_extra_count}. Invalid signals: ${invalid}. Position → Delay: ${d.conversion_max_error_ps == null ? "calibration unavailable" : d.conversion_mismatch_data_rows.length ? "MISMATCH at data rows " + d.conversion_mismatch_data_rows.join(", ") : "consistent (max error " + d.conversion_max_error_ps.toExponential(2) + " ps)"}. Recorded row count: ${d.point_count_matches == null ? "not declared" : d.point_count_matches ? "matches header" : "MISMATCH (header " + d.declared_point_count + ")"}.`;
    body.append(title, text);
    if (d.duplicate_groups.length || d.reversal_data_rows.length) {
      const locations = document.createElement("p");
      locations.textContent = `Repeated delays (1-based data rows): ${d.duplicate_groups.map((group) => `${group.delay_ps} ps → ${group.data_rows.join(", ")}`).join("; ") || "none"}. Direction changes at rows: ${d.reversal_data_rows.join(", ") || "none"}.`;
      body.append(locations);
    }
  }
}

async function renderSpectraPanel(run, renderToken = state.viewRenderToken) {
  syncCurveKind(run);
  document.getElementById("fd-legend").replaceChildren();
  document.getElementById("fd-legend").hidden = activeCurveKind !== "force_distance";
  renderCurveSets(run);
  renderDelaySamplingReport(new Map());
  els.spectrumList.innerHTML = "";
  if (!run || (!run.spectra.length && !run.delay_plans?.length)) {
    updateMarkerChannelOptions(run);
    setSpectraControlsDisabled(true);
    els.spectrumList.className = "spectrum-list empty";
    els.spectrumList.textContent = run
      ? `This run has no spectra. Current run: ${run.id}`
      : "No run selected.";
    els.seriesSelect.innerHTML = `<option value="">No signal</option>`;
    await renderMarkerImage(run, renderToken);
    clearPlot(
      run
        ? `This run has no spectra. Current run: ${run.id}`
        : "No spectrum files found."
    );
    return;
  }

  setSpectraControlsDisabled(false);
  els.spectrumList.className = "spectrum-list compact-list";
  updateMarkerChannelOptions(run);
  updateCheckAllButton(run);
  const regularSpectra = curveRecords(run).filter((item) => !isPowerSpectrumRecord(item));
  const powerSpectra = curveRecords(run).filter((item) => isPowerSpectrumRecord(item));
  const visiblePlans = activeCurveKind === "time_resolved"
    ? (run.delay_plans || []).filter(p => !activeCurveSet || activeCurveSet === p.path) : [];
  if (regularSpectra.length || visiblePlans.length) {
    appendSpectrumSectionTitle(els.spectrumList, activeCurveKind === "force_distance" ? "F–D / Sweep curves" : activeCurveKind === "time_resolved" ? "Time-resolved curves" : activeCurveKind === "time_series" ? "Time traces (s)" : "Spectra");
    const groups = new Map();
    for (const item of regularSpectra) {
      const key = item.plan_path || "Individual files";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    for (const [label, items] of groups) {
      if (items[0].plan_path) continue;
      if (visiblePlans.length) appendSpectrumSectionTitle(els.spectrumList, label);
      for (const item of items) appendSpectrumRow(els.spectrumList, item);
    }
    for (const plan of visiblePlans) appendSpectrumPlan(els.spectrumList, run, plan, groups.get(plan.path) || []);
  }
  if (powerSpectra.length) {
    appendSpectrumSectionTitle(els.spectrumList, "Power Spectra");
    for (const item of powerSpectra) appendSpectrumRow(els.spectrumList, item);
  }

  const selectedPayloads = await loadSelectedSpectraPayloads(run, renderToken);
  if (renderToken !== state.viewRenderToken) return;
  renderDelaySamplingReport(selectedPayloads);
  await updateSeriesOptions(run, selectedPayloads, renderToken);
  if (renderToken !== state.viewRenderToken) return;
  updateReferenceControls(run);
  if (["time_resolved", "force_distance"].includes(activeCurveKind)) {
    els.referenceToggle.disabled = true;
    els.referenceSelect.disabled = true;
    els.referenceOffset.disabled = true;
    els.savgolWindow.disabled = activeCurveKind === "time_resolved" && !usesCommonTimeGrid();
    els.savgolPoly.disabled = activeCurveKind === "time_resolved" && !usesCommonTimeGrid();
    document.getElementById("curve-grid-step").disabled = !usesCommonTimeGrid();
  }
  await renderMarkerImage(run, renderToken);
  if (renderToken !== state.viewRenderToken) return;
  await renderSpectraPlot(run, renderToken, selectedPayloads);
}

async function exportCurrentPlotCsv(button = null) {
  if (state.spectraViewMode === "heatmap") {
    const heatmapData = getSpectraHeatmapData();
    if (!heatmapData?.xValues?.length || !heatmapData?.yValues?.length || !heatmapData?.zRows?.length) return;
    const lines = [];
    const normText = state.spectraHeatmapNormalizeAxis === "none" ? "Raw" : `${state.spectraHeatmapNormalizeAxis.toUpperCase()} norm`;
    const transposeText = state.spectraHeatmapTranspose ? " • Transposed" : "";
    if (activeCurveKind === "time_resolved") {
      lines.push(`# x=${heatmapData.xLabel}; y=${heatmapData.yLabel}; blank=unmeasured/invalid; display offset excluded`);
      lines.push(`# ${getSpectraStatusText()}; time-zero shift (ps)=${document.getElementById("curve-time-zero").value}; ${document.getElementById("curve-grid-status").textContent}`);
    }
    lines.push([JSON.stringify(`${state.lastPlotSeriesName || state.selectedSeriesName} • Heatmap • ${normText}${transposeText}`)].join(","));
    lines.push([JSON.stringify(heatmapData.yLabel || "Row"), ...heatmapData.columnLabels.map((value) => JSON.stringify(value ?? ""))].join(","));
    heatmapData.rowLabels.forEach((label, rowIndex) => {
      const row = [JSON.stringify(label || `Trace ${rowIndex + 1}`)];
      const zRow = Array.isArray(heatmapData.zRows[rowIndex]) ? heatmapData.zRows[rowIndex] : [];
      for (let i = 0; i < heatmapData.xValues.length; i += 1) {
        row.push(Number.isFinite(zRow[i]) ? zRow[i] : "");
      }
      lines.push(row.join(","));
    });
    await exportCsvLines(
      lines,
      `${sanitizeDownloadPart(state.selectedRunId, "spectra")}_${sanitizeDownloadPart(state.selectedSeriesName, "heatmap")}_heatmap.csv`,
      button
    );
    return;
  }
  const bundles = state.lastPlotExportBundles.length ? state.lastPlotExportBundles : state.lastPlotBundles;
  if (!bundles.length) return;
  if (activeCurveKind === "force_distance") {
    await exportCsvLines(forceDistanceCsv(bundles, state.lastPlotSeriesName || state.selectedSeriesName,
      curveAxisLabel(), `${getSpectraStatusText()}; SavGol in acquisition samples within each segment; display offset excluded`),
      `${sanitizeDownloadPart(state.selectedRunId, "curves")}_force_distance.csv`, button);
    return;
  }
  if (activeCurveKind !== "spectrum") {
    // Outer-align exact recorded times. Repeated times occupy separate rows,
    // matched by occurrence within each trace, without averaging or interpolation.
    const times = new Map();
    const columns = bundles.map((bundle) => {
      const samples = new Map();
      bundle.x.forEach((time, i) => {
        if (!Number.isFinite(time)) return;
        if (!samples.has(time)) samples.set(time, []);
        samples.get(time).push(Number.isFinite(bundle.y[i]) ? bundle.y[i] : "");
        times.set(time, Math.max(times.get(time) || 0, samples.get(time).length));
      });
      return samples;
    });
    const csvCell = (value) => `"${String(value).replace(/"/g, '\"\"')}"`;
    const header = [activeCurveKind === "time_resolved" ? "time (ps)" : "time (s)", ...bundles.map((bundle) => bundle.label)];
    const lines = [header.map(csvCell).join(",")];
    for (const time of [...times.keys()].sort((a, b) => a - b)) {
      for (let occurrence = 0; occurrence < times.get(time); occurrence++) {
        lines.push([time, ...columns.map((samples) => samples.get(time)?.[occurrence] ?? "")].join(","));
      }
    }
    await exportCsvLines(lines, `${sanitizeDownloadPart(state.selectedRunId, "curves")}_${activeCurveKind}.csv`, button);
    return;
  }
  const maxLen = Math.max(...bundles.map((bundle) => bundle.x.length));
  const header = [curveAxisLabel(), ...bundles.map((bundle) => bundle.label.replace(/^PtSe\d+_?/, ""))];
  const lines = [header.join(",")];
  for (let i = 0; i < maxLen; i += 1) {
    const firstX = bundles[0].x[i] ?? "";
    const row = [firstX];
    for (const bundle of bundles) {
      row.push(bundle.y[i] ?? "");
    }
    lines.push(row.join(","));
  }
  await exportCsvLines(
    lines,
    `${sanitizeDownloadPart(state.selectedRunId, "spectra")}_${sanitizeDownloadPart(state.selectedSeriesName, "plot")}.csv`,
    button
  );
}

function toggleCheckAllRegularSpectra() {
  const run = getSelectedRun();
  if (!run) return;
  const selectable = curveRecords(run).filter((item) => !isPowerSpectrumRecord(item));
  if (!selectable.length) return;
  const allChecked = selectable.every((item) => state.selectedSpectra.has(item.path));
  if (allChecked) {
    for (const item of selectable) removeSelectedSpectrum(item.path);
  } else {
    state.selectedSpectraOrder = [];
    for (const item of selectable) addSelectedSpectrum(item.path);
  }
  renderAll();
}

async function applyOverviewAutoContrast() {
  const run = getSelectedRun();
  if (!run) return;
  state.overviewAutoContrastEnabled = true;
  await refreshOverviewAutoContrast(run);
  saveSessionState();
  await renderOverview(run);
  await renderMarkerImage(run);
}

async function applyMultiAutoContrast() {
  state.multiAutoContrastEnabled = true;
  await refreshMultiAutoContrast();
  saveSessionState();
  refreshVisibleMultiCardContrast();
}

async function applyMarkerAutoContrast() {
  const run = getSelectedRun();
  if (!run) return;
  state.markerAutoContrastEnabled = true;
  await refreshMarkerAutoContrast(run);
  saveSessionState();
  await renderMarkerImage(run);
}

async function applyOverviewFullContrast() {
  state.overviewAutoContrastEnabled = false;
  els.overviewLow.value = "0";
  els.overviewHigh.value = "100";
  updateRangeLabels();
  saveSessionState();
  const run = getSelectedRun();
  if (run) {
    await renderOverview(run);
    await renderMarkerImage(run);
  }
}

async function applyMultiFullContrast() {
  state.multiAutoContrastEnabled = false;
  els.multiLow.value = "0";
  els.multiHigh.value = "100";
  updateRangeLabels();
  saveSessionState();
  refreshVisibleMultiCardContrast();
}

async function applyMarkerFullContrast() {
  state.markerAutoContrastEnabled = false;
  els.markerLow.value = "0";
  els.markerHigh.value = "100";
  updateRangeLabels();
  saveSessionState();
  const run = getSelectedRun();
  if (run) await renderMarkerImage(run);
}

async function applyHyperAutoContrast() {
  const current = state.currentHyperPreview;
  if (!current) return;
  state.hyperAutoContrastEnabled = true;
  refreshHyperAutoContrast(current);
  saveSessionState();
  const run = getSelectedRun();
  if (run) await renderHyperPanel(run);
}

async function applyHyperFullContrast() {
  state.hyperAutoContrastEnabled = false;
  els.hyperLow.value = "0";
  els.hyperHigh.value = "100";
  updateRangeLabels();
  saveSessionState();
  const run = getSelectedRun();
  if (run) await renderHyperPanel(run);
}

async function resetCurrentTab() {
  const run = getSelectedRun();
  if (state.selectedTab === "gallery") {
    state.galleryAutoContrastEnabled = false;
    state.galleryContrastRange = { low: 0, high: 100 };
    await renderGalleryBrowserPanel({ scrollToTop: true });
    return;
  }
  if (state.selectedTab === "multi") {
    state.multiAutoContrastEnabled = false;
    els.multiLow.value = "0";
    els.multiHigh.value = "100";
    updateRangeLabels();
    await renderMultiPanel();
    return;
  }
  if (state.selectedTab === "overview") {
    els.showFwd.checked = true;
    els.showBwd.checked = false;
    state.visibleDirections = new Set(["Fwd"]);
    els.flattenTopo.checked = true;
    els.overviewLow.value = "0";
    els.overviewHigh.value = "100";
    updateRangeLabels();
    if (run) {
      await renderOverview(run);
      await renderMarkerImage(run);
    }
    return;
  }
  if (state.selectedTab === "spectra") {
    els.normalizeToggle.checked = false;
    els.referenceToggle.checked = false;
    els.referenceSelect.value = "";
    els.referenceOffset.value = "0";
    els.savgolWindow.value = "2";
    els.savgolPoly.value = "1";
    els.offsetRange.value = "0";
    els.offsetValue.textContent = "0.000x";
    els.lineWidth.value = "1.5";
    els.lineAlpha.value = "0.9";
    els.xMin.value = "";
    els.xMax.value = "";
    els.yMin.value = "";
    els.yMax.value = "";
    els.showGuideLine.checked = true;
    state.spectraHeatmapRenderMode = "pcolormesh";
    state.hoverGuide = null;
    state.hoverPinnedGuides = [];
    els.markerLow.value = "0";
    els.markerHigh.value = "100";
    els.markerScale.value = "35";
    els.markerScaleValue.textContent = "35%";
    updateRangeLabels();
    if (run) {
      updateReferenceControls(run);
      await renderSpectraPanel(run);
    }
    return;
  }
  if (state.selectedTab === "hyper") {
    els.hyperNormalizeToggle.checked = false;
    els.hyperReferenceToggle.checked = false;
    els.hyperReferenceSelect.value = "";
    els.hyperReferenceOffset.value = "0";
    els.hyperSavgolWindow.value = "2";
    els.hyperSavgolPoly.value = "1";
    els.hyperOffsetRange.value = "0";
    els.hyperOffsetValue.textContent = "0.000x";
    els.hyperLineWidth.value = "1.5";
    els.hyperLineAlpha.value = "0.9";
    els.hyperXMin.value = "";
    els.hyperXMax.value = "";
    els.hyperYMin.value = "";
    els.hyperYMax.value = "";
    els.hyperShowGuideLine.checked = true;
    state.hyperClickHoverGuide = null;
    state.hyperClickPinnedGuides = [];
    state.hyperClickViewMode = "spectra";
    state.hyperLineHeatmapSource = "";
    state.hyperLineHeatmapNormalizeAxis = "none";
    state.hyperLineHeatmapRenderMode = "pcolormesh";
    if (els.hyperLineHeatmapNormalize) els.hyperLineHeatmapNormalize.value = "none";
    els.hyperLow.value = "0";
    els.hyperHigh.value = "100";
    updateRangeLabels();
    snapshotCurrentRunHyperSettings();
    updateHyperReferenceControls();
    if (run) await renderHyperPanel(run);
  }
}

function updateHyperReferenceControls() {
  const currentPath = state.currentHyperPreview?.path || "";
  const clicked = state.hyperClickedTraces.filter((item) => item.path === currentPath);
  const runId = state.selectedRunId || "";
  const runSettings = runId ? getRunScopedValue(state.runHyperSettings, runId, state.summary?.dataset_dir || "") || {} : {};
  const previous = String(runSettings.reference_path || els.hyperReferenceSelect.value || "");
  const options = ['<option value="">None</option>', '<option value="__mean__">Global Mean</option>'];
  for (const item of clicked) {
    options.push(`<option value="${buildHyperReferenceKey(item)}">${item.label}</option>`);
  }
  els.hyperReferenceSelect.innerHTML = options.join("");
  if (
    previous &&
    (
      previous === "__mean__" ||
      clicked.some((item) => buildHyperReferenceKey(item) === previous) ||
      clicked.some((item) => item.label === previous)
    )
  ) {
    if (clicked.some((item) => buildHyperReferenceKey(item) === previous) || previous === "__mean__") {
      els.hyperReferenceSelect.value = previous;
    } else {
      const legacyItem = clicked.find((item) => item.label === previous);
      els.hyperReferenceSelect.value = legacyItem ? buildHyperReferenceKey(legacyItem) : "";
    }
  } else {
    els.hyperReferenceSelect.value = "";
  }
  const enabled = !!els.hyperReferenceToggle.checked;
  els.hyperReferenceSelect.disabled = !enabled;
  els.hyperReferenceOffset.disabled = !enabled;
}

function getSelectedHyperReference(meanRawBundle, clickedRawBundles) {
  if (!els.hyperReferenceToggle.checked) return null;
  const value = els.hyperReferenceSelect.value;
  if (!value) return null;
  if (value === "__mean__") return meanRawBundle;
  return clickedRawBundles.find((bundle) => bundle.referenceKey === value || bundle.label === value) || null;
}

function setHyperControlsDisabled(disabled) {
  els.hyperAutoContrast.disabled = disabled;
  els.hyperFullContrast.disabled = disabled;
  els.hyperNormalizeToggle.disabled = disabled;
  els.hyperReferenceToggle.disabled = disabled;
  els.hyperReferenceSelect.disabled = disabled || !els.hyperReferenceToggle.checked;
  els.hyperReferenceOffset.disabled = disabled || !els.hyperReferenceToggle.checked;
  els.hyperSavgolWindow.disabled = disabled;
  els.hyperSavgolPoly.disabled = disabled;
  els.hyperOffsetRange.disabled = disabled;
  els.hyperLineWidth.disabled = disabled;
  els.hyperLineAlpha.disabled = disabled;
  els.hyperXMin.disabled = disabled;
  els.hyperXMax.disabled = disabled;
  els.hyperYMin.disabled = disabled;
  els.hyperYMax.disabled = disabled;
  els.hyperShowGuideLine.disabled = disabled;
  els.hyperAutoFitButton.disabled = disabled;
  if (els.hyperClickSpectraModeButton) els.hyperClickSpectraModeButton.disabled = disabled;
  if (els.hyperClickHeatmapModeButton) els.hyperClickHeatmapModeButton.disabled = disabled;
  if (els.hyperLineHeatmapSource) els.hyperLineHeatmapSource.disabled = disabled || state.hyperClickViewMode !== "heatmap";
  if (els.hyperLineHeatmapNormalize) els.hyperLineHeatmapNormalize.disabled = disabled || state.hyperClickViewMode !== "heatmap";
  if (els.hyperLineHeatmapRenderMode) els.hyperLineHeatmapRenderMode.disabled = disabled || state.hyperClickViewMode !== "heatmap";
  if (els.hyperLineHeatmapTransposeButton) els.hyperLineHeatmapTransposeButton.disabled = disabled || state.hyperClickViewMode !== "heatmap";
  updateHyperPanelActionStates();
}

async function exportHyperPlotCsv(button = null) {
  const bundles = state.lastHyperClickedExportBundles.length ? state.lastHyperClickedExportBundles : state.lastHyperMeanBundles;
  if (!bundles.length) return;
  const maxLen = Math.max(...bundles.map((bundle) => bundle.x.length));
  const header = [state.lastHyperAxisLabel || "X", ...bundles.map((bundle) => bundle.label)];
  const lines = [header.join(",")];
  for (let i = 0; i < maxLen; i += 1) {
    const firstX = bundles[0].x[i] ?? "";
    const row = [firstX];
    for (const bundle of bundles) {
      row.push(bundle.y[i] ?? "");
    }
    lines.push(row.join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  await saveBlob(
    blob,
    `${sanitizeDownloadPart(state.selectedRunId, "hyper")}_${sanitizeDownloadPart(state.selectedHyperPath, "trace")}.csv`,
    button
  );
}

function renderHyperMarkers() {
  els.hyperMarkerLayer.innerHTML = "";
  const current = state.currentHyperPreview;
  if (!current?.path || !current.source_width || !current.source_height) {
    updateHyperModeButtons();
    return;
  }
  const layout = getHyperStageLayout(current);
  if (!layout) {
    updateHyperModeButtons();
    return;
  }
  const traces = state.hyperClickedTraces.filter((trace) => trace.path === current.path);
  const pendingMarkers = state.hyperPendingMarkers.filter((marker) => marker.path === current.path);
  const displayMarkers = [
    ...traces.map((item) => ({ ...item, pending: false })),
    ...pendingMarkers.map((item) => ({ ...item, pending: true, label: `(${item.pixelX}, ${item.pixelY})` })),
  ];
  const colors = getPlotColors(displayMarkers.length);
  displayMarkers.forEach((item, index) => {
    if (!Number.isFinite(item.pixelX) || !Number.isFinite(item.pixelY)) return;
    const marker = document.createElement("div");
    marker.className = "hyper-point-marker";
    marker.title = item.pending ? `${item.label} • loading` : item.label;
    marker.textContent = String(index + 1);
    marker.style.backgroundColor = colors[index % colors.length];
    if (item.pending) marker.style.opacity = "0.55";
    const x = layout.originX + (item.pixelX / Math.max(1, current.source_width - 1)) * layout.drawWidth;
    const y = layout.originY + (item.pixelY / Math.max(1, current.source_height - 1)) * layout.drawHeight;
    marker.style.left = `${x}px`;
    marker.style.top = `${y}px`;
    els.hyperMarkerLayer.appendChild(marker);
  });

  if (state.hyperMode === "line") {
    ensureHyperLine();
    if (state.hyperLine) {
      const p1 = sourceToStagePoint(state.hyperLine.x1, state.hyperLine.y1, current, layout);
      const p2 = sourceToStagePoint(state.hyperLine.x2, state.hyperLine.y2, current, layout);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

      const shape = document.createElement("div");
      shape.className = "hyper-line-shape";
      shape.style.left = `${p1.x}px`;
      shape.style.top = `${p1.y}px`;
      shape.style.width = `${length}px`;
      shape.style.transform = `translateY(-50%) rotate(${angle}deg)`;
      els.hyperMarkerLayer.appendChild(shape);

      const hit = document.createElement("div");
      hit.className = "hyper-line-hit";
      hit.dataset.drag = "line";
      hit.style.left = `${p1.x}px`;
      hit.style.top = `${p1.y}px`;
      hit.style.width = `${length}px`;
      hit.style.transform = `translateY(-50%) rotate(${angle}deg)`;
      els.hyperMarkerLayer.appendChild(hit);

      const h1 = document.createElement("div");
      h1.className = "hyper-line-handle";
      h1.dataset.drag = "start";
      h1.style.left = `${p1.x}px`;
      h1.style.top = `${p1.y}px`;
      els.hyperMarkerLayer.appendChild(h1);

      const h2 = document.createElement("div");
      h2.className = "hyper-line-handle";
      h2.dataset.drag = "end";
      h2.style.left = `${p2.x}px`;
      h2.style.top = `${p2.y}px`;
      els.hyperMarkerLayer.appendChild(h2);
    }
  }
  updateHyperModeButtons();
}

function updateHyperModeButtons() {
  if (!els.hyperPointModeButton || !els.hyperLineModeButton || !els.hyperLineExtractButton) return;
  const lineOn = state.hyperMode === "line";
  els.hyperPointModeButton.classList.toggle("active", !lineOn);
  els.hyperLineModeButton.classList.toggle("active", lineOn);
  els.hyperLineExtractButton.disabled = !lineOn || !state.currentHyperPreview?.path || !state.hyperLine;
}

async function renderHyperExtraPlots() {
  const current = state.currentHyperPreview;
  const currentAxisLabel = current?.wavelength_axis_label || "Index";
  const currentAxisUnit = current?.wavelength_unit || "Index";
  if (!current?.path) {
    setHyperControlsDisabled(true);
    state.hyperPlotView = null;
    state.hyperMeanPlotGeometry = drawSimplePlot(els.hyperMeanCanvas, []);
    state.hyperClickPlotGeometry = drawSimplePlot(els.hyperClickCanvas, []);
    els.hyperClickList.innerHTML = "";
    els.hyperClickTitle.textContent = "Clicked Pixel Spectra";
    els.hyperMeanSubtitle.textContent = "Mean across all pixels.";
    els.hyperClickSubtitle.textContent = "Click on the image to add spectra.";
    els.hyperSliderValue.textContent = "Slice 1 / 1";
    els.hyperSliceWavenumber.textContent = `${currentAxisLabel}: -`;
    state.lastHyperClickedBundles = [];
    state.lastHyperClickedExportBundles = [];
    state.lastHyperMeanBundles = [];
    state.lastHyperAxisValues = [];
    state.lastHyperAxisLabel = currentAxisUnit && currentAxisUnit !== "Index" ? `${currentAxisLabel} (${currentAxisUnit})` : currentAxisLabel;
    state.hyperAxisZoomDrag = null;
    state.hyperRangeSelection = null;
    state.hyperRangeDrag = null;
    state.hyperMeanHoverGuide = null;
    state.hyperSuppressNextMeanCanvasClick = false;
    state.hyperSuppressNextClickCanvasClick = false;
    state.hyperClickHoverGuide = null;
    state.hyperClickPinnedGuides = [];
    updateHyperClickViewControls([]);
    updateHyperReferenceControls();
    updateHyperClickHoverText(currentAxisLabel, currentAxisUnit);
    renderHyperMarkers();
    els.hyperClearButton.disabled = true;
    updateHyperPanelActionStates();
    return;
  }

  setHyperControlsDisabled(false);

  let meanRawBundle = null;
  const currentTraceItems = getCurrentHyperClickedTraceItems();
  const clickedRawBundles = currentTraceItems
    .map((item) => ({
      referenceKey: buildHyperReferenceKey(item),
      label: item.label,
      x: item.x.slice(),
      y: item.y.slice(),
    }));
  els.hyperClickList.innerHTML = "";
  buildHyperClickGroups(currentTraceItems).forEach((group, index) => {
      const chip = document.createElement("div");
      chip.className = "mini-pill";
      const label =
        group.kind === "line"
          ? `${index + 1}. ${group.label} (${group.items.length} samples)`
          : `${index + 1}. ${group.label}`;
      chip.innerHTML = `<span>${label}</span><button type="button" aria-label="Remove ${label}">&times;</button>`;
      chip.querySelector("button").addEventListener("click", async () => {
        if (group.kind === "line" && group.lineId) {
          state.hyperClickedTraces = state.hyperClickedTraces.filter((trace) => !(trace.path === current.path && trace.lineId === group.lineId));
        } else {
          const item = group.items[0];
          state.hyperClickedTraces = state.hyperClickedTraces.filter((trace) => !(trace.path === item.path && trace.label === item.label));
        }
        snapshotCurrentRunHyperClickedTraces();
        await renderHyperExtraPlots();
      });
      els.hyperClickList.appendChild(chip);
    });
  updateHyperClickViewControls(currentTraceItems);
  const axisText = currentAxisUnit && currentAxisUnit !== "Index" ? `${currentAxisLabel} (${currentAxisUnit})` : currentAxisLabel;
  try {
    const meanPayload = await getHyperTracePayload(current.path, 0, 0);
    meanRawBundle = {
      label: "Global Mean",
      x: meanPayload.x.slice(),
      y: meanPayload.mean_trace.slice(),
    };
    updateHyperReferenceControls();
    const referenceBundle = getSelectedHyperReference(meanRawBundle, clickedRawBundles);
    const meanBundles = applyHyperTraceSettings([meanRawBundle], referenceBundle, { applyOffset: false });
    state.lastHyperMeanBundles = meanBundles;
    state.lastHyperAxisValues = meanBundles[0]?.x ? meanBundles[0].x.slice() : [];
    state.lastHyperAxisLabel = axisText;
    els.hyperMeanSubtitle.textContent = `Mean across ${meanPayload.width} x ${meanPayload.height} pixels.`;
  } catch (error) {
    console.warn("Failed to render hyper mean", error);
    drawSimplePlot(els.hyperMeanCanvas, []);
    els.hyperMeanSubtitle.textContent = "Failed to load global mean.";
    state.lastHyperMeanBundles = [];
    state.lastHyperAxisValues = [];
  }
  updateHyperReferenceControls();
  const referenceBundle = getSelectedHyperReference(meanRawBundle, clickedRawBundles);
  const clickedExportBundles = applyHyperTraceSettings(clickedRawBundles, referenceBundle, { applyOffset: false });
  const clickedBundles = applyHyperTraceSettings(clickedRawBundles, referenceBundle, { applyOffset: true });
  state.hyperClickPinnedGuides = state.hyperClickPinnedGuides
    .filter((guide) => guide && Number.isFinite(guide.xValue))
    .map((guide) => ({
      xValue: guide.xValue,
      label: guide.label || `${formatNumber(guide.xValue, 2)}${currentAxisUnit && currentAxisUnit !== "Index" ? ` ${currentAxisUnit}` : ""}`,
    }));
  state.lastHyperClickedBundles = clickedBundles;
  state.lastHyperClickedExportBundles = clickedExportBundles;
  state.lastHyperAxisLabel = axisText;
  updateHyperClickHoverText(currentAxisLabel, currentAxisUnit);
  renderHyperPlotsFromState();
  renderHyperMarkers();
  const lineCount = new Set(currentTraceItems.filter((item) => item.kind === "line" && item.lineId).map((item) => item.lineId)).size;
  const pointCount = currentTraceItems.filter((item) => item.kind !== "line").length;
  const clickedSummary = [];
  if (pointCount) clickedSummary.push(`${pointCount} point`);
  if (lineCount) clickedSummary.push(`${lineCount} line`);
  if (clickedBundles.length) {
    const heatmapData = getHyperLineHeatmapData(currentTraceItems, clickedExportBundles);
    const modeText =
      state.hyperClickViewMode === "heatmap" && heatmapData
        ? `Heatmap • ${heatmapData.label} • ${state.hyperLineHeatmapNormalizeAxis === "none" ? "Raw" : `${state.hyperLineHeatmapNormalizeAxis.toUpperCase()} norm`} • ${getHeatmapRenderModeLabel(state.hyperLineHeatmapRenderMode)}${state.hyperLineHeatmapTranspose ? " • Transposed" : ""}`
        : `${clickedBundles.length} spectra • ${getHyperStatusText()}`;
    els.hyperClickSubtitle.textContent = `${clickedSummary.join(" + ")} • ${modeText}`;
  } else {
    els.hyperClickSubtitle.textContent = "Click on the image to add spectra.";
  }
  els.hyperClearButton.disabled = !clickedBundles.length;
  updateHyperPanelActionStates();
}

async function renderHyperPanel(run, renderToken = state.viewRenderToken) {
  if (renderToken !== state.viewRenderToken) return;
  const kind = document.getElementById("hyper-measurement-kind");
  const runKey = `${state.summary?.dataset_dir}:${run?.id}`;
  if (kind.dataset.runKey !== runKey) {
    kind.dataset.runKey = runKey;
    kind.value = run?.delay_plans?.length ? "delay" : "spectral";
  }
  kind.options[1].disabled = !run?.delay_plans?.length;
  document.getElementById("spectral-hyper-layout").hidden = kind.value === "delay";
  document.getElementById("delay-plan-panel").hidden = kind.value !== "delay";
  if (kind.value === "delay") {
    await renderDelayPlanPanel(run, renderToken);
    return;
  }
  const requestToken = state.hyperPanelRequestToken + 1;
  state.hyperPanelRequestToken = requestToken;
  els.hyperList.innerHTML = "";
  if (!run || !run.hyperspectral.length) {
    state.currentHyperPreview = null;
    els.hyperList.className = "spectrum-list empty";
    els.hyperList.textContent = "No hyperspectral data.";
    els.hyperTitle.textContent = "Hyper Image";
    els.hyperSubtitle.textContent = "Select a hyperspectral dataset.";
    const emptySize = getHyperRenderSize(null);
    els.hyperCanvasStage.style.height = `${emptySize.height}px`;
    const ctx = setCanvasSize(els.hyperCanvas, emptySize.width, emptySize.height);
    fillPlotBackground(ctx, emptySize.width, emptySize.height);
    els.hyperMarkerLayer.innerHTML = "";
    els.hyperSliderValue.textContent = "Slice 1 / 1";
    els.hyperSliceWavenumber.textContent = "Wavenumber: -";
    state.hyperClickPinnedGuides = [];
    updateHyperPanelActionStates();
    await renderHyperExtraPlots();
    return;
  }

  els.hyperList.className = "spectrum-list";
  for (const item of run.hyperspectral) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spectrum-item";
    if (item.path === state.selectedHyperPath) button.classList.add("active");
    button.innerHTML = `
      <strong>${item.display_name}</strong>
      <span>${item.slice_count} slices • ${formatBytes(item.size_bytes)}</span>
    `;
    button.addEventListener("click", () => {
      state.selectedHyperPath = item.path;
      state.hyperSlice = 0;
      state.hyperImageSelection = null;
      state.hyperAutoSelectPeakSlice = true;
      state.hyperLine = null;
      state.hyperLineDrag = null;
      clearHyperRangeAndHover();
      renderHyperPanel(run);
    });
    els.hyperList.appendChild(button);
  }

  const current = run.hyperspectral.find((item) => item.path === state.selectedHyperPath) || run.hyperspectral[0];
  state.selectedHyperPath = current.path;

  try {
    if (state.hyperAutoSelectPeakSlice) {
      const peakIndex = await getHyperMeanPeakIndex(current.path);
      if (requestToken !== state.hyperPanelRequestToken) return;
      setHyperPointSelection(peakIndex);
      state.hyperAutoSelectPeakSlice = false;
    }
    const selection = state.hyperImageSelection || { type: "point", targetIndex: state.hyperSlice || 0, startIndex: state.hyperSlice || 0, endIndex: state.hyperSlice || 0 };
    const payload = await getHyperPreviewPayload(current.path, selection);
    if (requestToken !== state.hyperPanelRequestToken) return;
    state.currentHyperPreview = { ...payload, path: current.path };
    refreshHyperAutoContrast(state.currentHyperPreview);
    updateHyperPanelActionStates();
    els.hyperTitle.textContent = current.display_name || "Hyper Image";
    const wavelength =
      payload.selection_type === "range"
        ? ` • Range ${formatNumber(payload.start_label, 2)}-${formatNumber(payload.end_label, 2)} ${payload.wavelength_unit}`
        : payload.wavelength_label == null
          ? ""
          : ` • ${formatNumber(payload.wavelength_label, 1)} ${payload.wavelength_unit}`;
    const signalUnit = payload.signal_unit ? ` • ${payload.signal_unit}` : "";
    els.hyperSubtitle.textContent = `${payload.slice_index + 1}/${payload.slice_count}${wavelength}${signalUnit}`;
    els.hyperSliderValue.textContent = `Slice ${payload.slice_index + 1} / ${payload.slice_count}`;
    const axisLabel = payload.wavelength_axis_label || "Index";
    els.hyperSliceWavenumber.textContent =
      payload.selection_type === "range"
        ? `${axisLabel}: ${formatNumber(payload.start_label, 2)} - ${formatNumber(payload.end_label, 2)} ${payload.wavelength_unit}`
        : payload.wavelength_label == null
          ? `${axisLabel}: -`
          : `${axisLabel}: ${formatNumber(payload.wavelength_label, 1)} ${payload.wavelength_unit}`;
    const range = getHyperRange();
    const renderSize = getHyperRenderSize(payload);
    els.hyperCanvasStage.style.height = `${renderSize.height}px`;
    renderHeatmapToCanvas(els.hyperCanvas, payload, renderSize.width, renderSize.height, range.low, range.high);
    if (payload.selection_type === "point") {
      setHyperPointSelection(payload.slice_index);
    }
    await renderHyperExtraPlots();
  } catch {
    if (requestToken !== state.hyperPanelRequestToken) return;
    state.currentHyperPreview = null;
    updateHyperPanelActionStates();
    els.hyperTitle.textContent = "Hyper Image";
    els.hyperSubtitle.textContent = "Failed to read slice data";
    const failedSize = getHyperRenderSize(null);
    els.hyperCanvasStage.style.height = `${failedSize.height}px`;
    els.hyperMarkerLayer.innerHTML = "";
    els.hyperSliderValue.textContent = "Slice 1 / 1";
    els.hyperSliceWavenumber.textContent = "Wavenumber: -";
    await renderHyperExtraPlots();
  }
}

async function renderNoDatasetSelectedState(message = "No folders selected. Browse Folder to open a dataset.") {
  els.primaryImages.className = "image-grid empty";
  els.primaryImages.textContent = message;
  els.hiddenImages.innerHTML = `<p class="muted compact">${message}</p>`;

  els.spectrumList.className = "spectrum-list empty";
  els.spectrumList.textContent = message;
  setSpectraControlsDisabled(true);
  els.seriesSelect.innerHTML = `<option value="">No signal</option>`;

  state.currentMarkerPreview = null;
  state.currentMarkerImageRecord = null;
  updateMarkerActionStates();
  els.markerView.className = "marker-view empty";
  els.markerView.textContent = message;
  els.markerSummary.textContent = "No folder selected";
  els.plotTitle.textContent = "Overlay Plot";
  clearPlot(message);

  state.currentHyperPreview = null;
  els.hyperList.className = "spectrum-list empty";
  els.hyperList.textContent = message;
  els.hyperTitle.textContent = "Hyper Image";
  els.hyperSubtitle.textContent = message;
  const emptySize = getHyperRenderSize(null);
  els.hyperCanvasStage.style.height = `${emptySize.height}px`;
  const ctx = setCanvasSize(els.hyperCanvas, emptySize.width, emptySize.height);
  fillPlotBackground(ctx, emptySize.width, emptySize.height);
  els.hyperMarkerLayer.innerHTML = "";
  els.hyperSliderValue.textContent = "Slice 1 / 1";
  els.hyperSliceWavenumber.textContent = "Wavenumber: -";
  state.hyperClickPinnedGuides = [];
  updateHyperPanelActionStates();
  await renderHyperExtraPlots();

  els.multiSummary.textContent = message;
  els.multiGroups.className = "multi-groups empty";
  els.multiGroups.textContent = message;

  if (els.galleryBrowserSummary) {
    els.galleryBrowserSummary.textContent = message;
  }
  if (els.galleryBrowserList) {
    els.galleryBrowserList.className = "gallery-browser-list empty";
    els.galleryBrowserList.textContent = message;
  }
}

async function renderAll() {
  const renderToken = ++state.viewRenderToken;
  renderRunList();
  updateRangeLabels();
  scheduleResourceMetaUpdate();
  const run = getSelectedRun();
  if (!run) {
    const noFoldersSelected = !state.summary && !state.recentDatasets.length;
    const emptyMessage = noFoldersSelected
      ? "No folders selected. Browse Folder to open a dataset."
      : "Select a run from the left.";
    els.runTitle.textContent = noFoldersSelected ? "No Folder Selected" : "No Selection";
    els.favoriteBadge.classList.add("hidden");
    els.runSummary.textContent = emptyMessage;
    updateRunGroupChecks(null);
    updateMultiRunButton();
    els.runNote.textContent = "";
    els.editRunNoteButton.disabled = true;
    if (noFoldersSelected) {
      els.runActivity.innerHTML = `<p class="muted compact">${emptyMessage}</p>`;
      await renderNoDatasetSelectedState(emptyMessage);
      saveSessionState();
      return;
    } else {
      renderRunActivity(null);
    }
    if (state.selectedTab === "gallery") {
      await renderGalleryBrowserPanel();
      saveSessionState();
      return;
    }
    if (state.selectedTab === "multi") {
      await renderMultiPanel();
      saveSessionState();
    }
    return;
  }

  els.runTitle.textContent = run.id;
  els.favoriteBadge.classList.toggle("hidden", !isFavoriteRun(run.id));
  const scan = run.scan || {};
  const summaryBits = [];
  if (run.recorded_at) {
    summaryBits.push(run.recorded_at);
  }
  if (scan.x_pixel && scan.y_pixel) {
    summaryBits.push(`Pixels ${scan.x_pixel} x ${scan.y_pixel}`);
  }
  if (scan.x_range || scan.y_range) {
    summaryBits.push(
      `Scan ${formatNumber(scan.x_range, 2)} ${scan.x_unit || ""} x ${formatNumber(scan.y_range, 2)} ${scan.y_unit || ""}`.replace(/\s+/g, " ").trim()
    );
  }
  if (scan.laser_wavenumber_cm1) {
    summaryBits.push(`${formatNumber(scan.laser_wavenumber_cm1, 1)} cm⁻¹`);
  }
  summaryBits.push(`Spectra ${run.spectrum_count}`);
  summaryBits.push(`Hyper ${run.hyperspectral_count}`);
  els.runSummary.textContent = summaryBits.join(" • ");
  updateRunGroupChecks(run);
  updateMultiRunButton();
  const noteText = getRunNoteText(run);
  els.runNote.textContent = noteText ? `Note: ${noteText}` : "";
  els.editRunNoteButton.disabled = false;
  renderRunActivity(run.id);

  if (state.selectedTab === "gallery") {
    await renderGalleryBrowserPanel();
    saveSessionState();
    return;
  }

  if (state.selectedTab === "multi") {
    await renderMultiPanel();
    saveSessionState();
    return;
  }

  await renderActiveTab(run, renderToken);
  saveSessionState();
}

function bindEvents() {
  document.getElementById("hyper-measurement-kind").addEventListener("change", () => renderAll());
  const flushOnExit = () => {
    void flushPersistentStateSave(true);
  };
  window.addEventListener("pagehide", flushOnExit);
  window.addEventListener("beforeunload", flushOnExit);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      void flushPersistentStateSave(true);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.folderManagerBox && !els.folderManagerBox.classList.contains("hidden")) {
      closeFolderManager();
    }
  });

  document.getElementById("run-sort-order").addEventListener("change", (event) => {
    state.runSortOrder = event.target.value;
    saveSessionState();
    refreshRunBrowserViews({ scrollToTop: true });
  });
  els.favoriteSortButton.addEventListener("click", () => {
    state.favoriteSort = !state.favoriteSort;
    refreshRunBrowserViews({ scrollToTop: true });
  });
  if (els.multiFilterButton) {
    els.multiFilterButton.addEventListener("click", () => {
      state.activeMultiFilter = !state.activeMultiFilter;
      refreshRunBrowserViews({ scrollToTop: true });
    });
  }
  els.groupFilterButtons.forEach((button, index) => {
    button.addEventListener("click", () => {
      const groupId = index + 1;
      state.activeGroupFilter = state.activeGroupFilter === groupId ? null : groupId;
      refreshRunBrowserViews({ scrollToTop: true });
    });
  });
  els.runGroupChecks.forEach((input, index) => {
    input.addEventListener("change", () => {
      const run = getSelectedRun();
      if (!run) return;
      const groupId = index + 1;
      setRunGroupSelection(run.id, groupId, input.checked);
      refreshRunBrowserViews();
    });
  });
  els.sidebarToggle.addEventListener("click", () => {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    document.body.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
    els.sidebarToggle.textContent = state.sidebarCollapsed ? "-" : "+";
  });
  els.imageColormapSelect.addEventListener("change", () => {
    state.selectedImageColormap = els.imageColormapSelect.value;
    try {
      localStorage.setItem("afm-image-colormap", state.selectedImageColormap);
    } catch (error) {
      console.warn("Failed to save image colormap", error);
    }
    renderAll();
  });
  els.spectrumColormapSelect.addEventListener("change", () => {
    state.selectedSpectrumColormap = els.spectrumColormapSelect.value;
    try {
      localStorage.setItem("afm-spectrum-colormap", state.selectedSpectrumColormap);
    } catch (error) {
      console.warn("Failed to save spectrum colormap", error);
    }
    renderAll();
  });
  els.themeSelect.addEventListener("change", () => {
    applyTheme(els.themeSelect.value);
  });
  els.plotBgSelect.addEventListener("change", async () => {
    state.selectedPlotBg = els.plotBgSelect.value;
    updatePlotCanvasSurface();
    try {
      localStorage.setItem("afm-plot-bg", state.selectedPlotBg);
    } catch (error) {
      console.warn("Failed to save plot background", error);
    }
    const run = getSelectedRun();
    if (run) await renderAll();
  });
  els.invertImageColormap.addEventListener("change", () => {
    state.invertImageColormap = els.invertImageColormap.checked;
    try {
      localStorage.setItem("afm-invert-image-colormap", state.invertImageColormap ? "1" : "0");
    } catch (error) {
      console.warn("Failed to save invert image colormap", error);
    }
    renderAll();
  });
  els.invertSpectrumColormap.addEventListener("change", () => {
    state.invertSpectrumColormap = els.invertSpectrumColormap.checked;
    try {
      localStorage.setItem("afm-invert-spectrum-colormap", state.invertSpectrumColormap ? "1" : "0");
    } catch (error) {
      console.warn("Failed to save invert spectrum colormap", error);
    }
    renderAll();
  });
  els.loadDatasetButton.addEventListener("click", async () => {
    try {
      const picked = await fetchJson("/api/pick-dataset");
      if (!picked?.dir) return;
      pushRecentDataset(picked.dir);
      await loadDataset(picked.dir, false);
      renderRecentDatasets();
      renderFolderManager();
    } catch (error) {
      console.warn("Failed to load dataset", error);
      els.datasetMeta.textContent = "Failed to load dataset.";
    }
  });
  els.folderManagerCloseButton.addEventListener("click", () => {
    closeFolderManager();
  });
  els.folderManagerBox.addEventListener("click", (event) => {
    if (event.target === els.folderManagerBox || event.target.classList.contains("folder-manager-backdrop")) {
      closeFolderManager();
    }
  });
  els.folderManagerAddButton.addEventListener("click", async () => {
    try {
      const picked = await fetchJson("/api/pick-dataset");
      if (!picked?.dir) return;
      pushRecentDataset(picked.dir);
      await loadDataset(picked.dir, false);
      renderRecentDatasets();
      renderFolderManager();
    } catch (error) {
      console.warn("Failed to load dataset", error);
      els.datasetMeta.textContent = "Failed to load dataset.";
    }
  });
  els.folderManagerRemoveButton.addEventListener("click", async () => {
    const checked = Array.from(els.folderManagerList.querySelectorAll('input[type="checkbox"]:checked')).map((input) => normalizeDatasetPath(input.value));
    if (!checked.length) return;
    const activeDataset = normalizeDatasetPath(state.summary?.dataset_dir || "");
    const removedActive = checked.some((path) => path === activeDataset);
    checked.forEach((path) => removeManagedDataset(path));
    if (removedActive) {
      const message = state.recentDatasets.length
        ? "Active folder removed from workspace. Select another folder to continue."
        : "No folders selected. Browse Folder to open a dataset.";
      await clearActiveDatasetState(message);
      return;
    }
    renderRecentDatasets();
    renderFolderManager();
    renderMultiDatasets();
    updateMultiRunButton();
    refreshRunBrowserViews();
    if (state.selectedTab === "multi") {
      await renderMultiPanel();
    }
  });
  els.multiChannelSelect.addEventListener("change", async () => {
    state.selectedMultiRepresentativeChannel = String(els.multiChannelSelect.value || "");
    saveSessionState();
    if (state.selectedTab === "multi") {
      await renderMultiPanel();
    }
  });
  els.multiAutoContrast.addEventListener("click", async () => {
    await applyMultiAutoContrast();
  });
  els.multiFullContrast.addEventListener("click", async () => {
    await applyMultiFullContrast();
  });
  if (els.galleryAutoContrast) {
    els.galleryAutoContrast.addEventListener("click", async () => {
      state.galleryAutoContrastEnabled = true;
      await refreshGalleryAutoContrast();
      if (state.selectedTab === "gallery") {
        await renderGalleryBrowserPanel();
      } else {
        refreshVisibleGalleryCardContrast();
      }
      saveSessionState();
    });
  }
  if (els.galleryFullContrast) {
    els.galleryFullContrast.addEventListener("click", async () => {
      state.galleryAutoContrastEnabled = false;
      state.galleryContrastRange = { low: 0, high: 100 };
      if (state.selectedTab === "gallery") {
        await renderGalleryBrowserPanel();
      } else {
        refreshVisibleGalleryCardContrast();
      }
      saveSessionState();
    });
  }
  els.multiRemoveAll.addEventListener("click", async () => {
    setMultiDatasets([]);
    renderMultiDatasets();
    updateMultiRunButton();
    refreshRunBrowserViews();
    saveSessionState();
    if (state.selectedTab === "multi") {
      await renderMultiPanel();
    }
  });
  els.addRunToMultiButton.addEventListener("click", async () => {
    const datasetDir = state.summary?.dataset_dir || "";
    const run = getSelectedRun();
    if (!datasetDir || !run) return;
    if (isMultiRunSelected(datasetDir, run.id)) {
      removeMultiDataset(datasetDir, run.id);
    } else {
      addMultiRunEntry(datasetDir, run.id);
    }
    renderMultiDatasets();
    updateMultiRunButton();
    refreshRunBrowserViews();
    saveSessionState();
    if (state.selectedTab === "multi") {
      await renderMultiPanel();
    }
  });
  els.saveLogButton.addEventListener("click", async () => {
    try {
      const payload = buildViewerLogPayload();
      const datasetPart = sanitizeDownloadPart(state.summary?.dataset_dir ? getDatasetLabel(state.summary.dataset_dir) : "", "dataset");
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      await downloadJsonFile(payload, `${datasetPart}_viewer_log_${stamp}.json`, els.saveLogButton);
    } catch (error) {
      console.warn("Failed to save viewer log", error);
    }
  });
  if (els.pickSaveDirectoryButton) {
    els.pickSaveDirectoryButton.addEventListener("click", async () => {
      await pickSaveDirectory();
    });
  }
  if (els.resetFolderStateButton) {
    els.resetFolderStateButton.addEventListener("click", async () => {
      await resetCurrentFolderState();
    });
  }
  els.loadLogButton.addEventListener("click", () => {
    if (!els.logFileInput) return;
    els.logFileInput.value = "";
    els.logFileInput.click();
  });
  els.logFileInput.addEventListener("change", async () => {
    const [file] = els.logFileInput.files || [];
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const payload = JSON.parse(text);
      if (!payload || typeof payload !== "object") {
        throw new Error("Invalid log file");
      }
      await applyViewerLogPayload(payload);
    } catch (error) {
      console.warn("Failed to load viewer log", error);
      els.datasetMeta.textContent = "Failed to load log file.";
    } finally {
      els.logFileInput.value = "";
    }
  });
  els.recentDatasets.addEventListener("change", async () => {
    const path = els.recentDatasets.value;
    if (!path) return;
    els.datasetPath.value = path;
    try {
      await loadDataset(path, false);
      renderRecentDatasets();
    } catch (error) {
      console.warn("Failed to load selected dataset", error);
      els.datasetMeta.textContent = "Failed to load dataset.";
    }
  });
  els.removeDatasetButton.addEventListener("click", async () => {
    const currentDataset = normalizeDatasetPath(els.recentDatasets.value || state.summary?.dataset_dir || "");
    if (!currentDataset) return;
    await removeDatasetFromWorkspace(currentDataset);
  });
  els.editRunNoteButton.addEventListener("click", () => {
    const run = getSelectedRun();
    editRunNote(run);
  });
  els.resetTabButton.addEventListener("click", async () => {
    await resetCurrentTab();
  });
  els.runSearch.addEventListener("input", () => {
    refreshRunBrowserViews();
  });
  els.seriesSelect.addEventListener("change", async (event) => {
    state.selectedSeriesName = event.target.value;
    snapshotCurrentRunSelections();
    const run = getSelectedRun();
    if (run) await renderSpectraPlot(run);
  });
  els.referenceToggle.addEventListener("change", async () => {
    const run = getSelectedRun();
    if (!run) return;
    snapshotCurrentRunSpectraSettings();
    updateReferenceControls(run);
    await renderSpectraPlot(run);
  });
  els.referenceSelect.addEventListener("change", async () => {
    snapshotCurrentRunSpectraSettings();
    const run = getSelectedRun();
    if (run) await renderSpectraPlot(run);
  });
  els.referenceOffset.addEventListener("input", async () => {
    snapshotCurrentRunSpectraSettings();
    const run = getSelectedRun();
    if (run) await renderSpectraPlot(run);
  });
  els.normalizeToggle.addEventListener("change", async () => {
    snapshotCurrentRunSpectraSettings();
    const run = getSelectedRun();
    if (run) await renderSpectraPlot(run);
  });
  els.savgolWindow.addEventListener("input", async () => {
    snapshotCurrentRunSpectraSettings();
    const run = getSelectedRun();
    if (run) await renderSpectraPlot(run);
  });
  els.savgolPoly.addEventListener("input", async () => {
    snapshotCurrentRunSpectraSettings();
    const run = getSelectedRun();
    if (run) await renderSpectraPlot(run);
  });
  els.lineWidth.addEventListener("input", async () => {
    renderSpectraPlotFromState();
  });
  els.lineAlpha.addEventListener("input", async () => {
    renderSpectraPlotFromState();
  });
  [els.xMin, els.xMax, els.yMin, els.yMax].forEach((input) => {
    input.addEventListener("input", () => {
      state.spectraPlotView = null;
      renderSpectraPlotFromState();
    });
  });
  els.showGuideLine.addEventListener("change", () => {
    state.hoverGuide = null;
    state.hoverPinnedGuides = [];
    updatePlotHoverText();
    scheduleSpectraPlotRender();
  });
  els.autoFitButton.addEventListener("click", () => {
    state.spectraPlotView = null;
    clearAxisInputs(els.xMin, els.xMax, els.yMin, els.yMax);
    renderSpectraPlotFromState();
  });
  els.offsetRange.addEventListener("input", async () => {
    const mapped = (Number(els.offsetRange.value) / 100) ** 2;
    els.offsetValue.textContent = `${mapped.toFixed(3)}x`;
    if (state.lastPlotBaseBundles.length) {
      renderSpectraPlotFromState();
    }
  });
  els.checkAllButton.addEventListener("click", () => {
    toggleCheckAllRegularSpectra();
  });
  els.plotExportCsvButton.addEventListener("click", async () => {
    await exportCurrentPlotCsv(els.plotExportCsvButton);
  });
  els.plotCopyButton.addEventListener("click", async () => {
    await copyCanvasToClipboard(els.plotCanvas, els.plotCopyButton);
  });
  els.plotExportPngButton.addEventListener("click", async () => {
    await downloadCanvasAsPng(
      els.plotCanvas,
      `${sanitizeDownloadPart(state.selectedRunId, "spectra")}_${sanitizeDownloadPart(state.selectedSeriesName, state.spectraViewMode === "heatmap" ? "heatmap" : "plot")}${state.spectraViewMode === "heatmap" ? "_heatmap" : ""}.png`,
      els.plotExportPngButton
    );
  });
  if (els.plotSpectraModeButton) {
    els.plotSpectraModeButton.addEventListener("click", () => {
      state.spectraViewMode = "spectra";
      snapshotCurrentRunSpectraSettings();
      renderSpectraPlotFromState();
      saveSessionState();
    });
  }
  if (els.plotHeatmapModeButton) {
    els.plotHeatmapModeButton.addEventListener("click", () => {
      state.spectraViewMode = "heatmap";
      snapshotCurrentRunSpectraSettings();
      renderSpectraPlotFromState();
      saveSessionState();
    });
  }
  if (els.plotHeatmapNormalize) {
    els.plotHeatmapNormalize.addEventListener("change", () => {
      state.spectraHeatmapNormalizeAxis = String(els.plotHeatmapNormalize.value || "none");
      snapshotCurrentRunSpectraSettings();
      renderSpectraPlotFromState();
      saveSessionState();
    });
  }
  if (els.plotHeatmapTransposeButton) {
    els.plotHeatmapTransposeButton.addEventListener("click", () => {
      state.spectraHeatmapTranspose = !state.spectraHeatmapTranspose;
      snapshotCurrentRunSpectraSettings();
      renderSpectraPlotFromState();
      saveSessionState();
    });
  }
  if (els.plotHeatmapRenderMode) {
    els.plotHeatmapRenderMode.addEventListener("change", () => {
      state.spectraHeatmapRenderMode = els.plotHeatmapRenderMode.value === "contourf" ? "contourf" : "pcolormesh";
      snapshotCurrentRunSpectraSettings();
      renderSpectraPlotFromState();
      saveSessionState();
    });
  }
  els.markerCopyButton.addEventListener("click", async () => {
    const canvas = createMarkerExportCanvas();
    await copyCanvasToClipboard(canvas, els.markerCopyButton);
  });
  els.markerExportPngButton.addEventListener("click", async () => {
    const canvas = createMarkerExportCanvas();
    await downloadCanvasAsPng(canvas, `${buildMarkerFileStem("measurement_map")}.png`, els.markerExportPngButton);
  });
  els.markerExportCsvButton.addEventListener("click", async () => {
    await exportMarkerImageCsv(els.markerExportCsvButton);
  });
  els.markerChannelSelect.addEventListener("change", async () => {
    state.selectedMarkerImagePath = els.markerChannelSelect.value;
    const run = getSelectedRun();
    state.preferredMarkerChannel = markerChannelKey(run?.images.find((item) => item.path === state.selectedMarkerImagePath));
    saveSessionState();
    if (run) await renderMarkerImage(run);
  });
  els.overviewAutoContrast.addEventListener("click", async () => {
    await applyOverviewAutoContrast();
  });
  els.overviewFullContrast.addEventListener("click", async () => {
    await applyOverviewFullContrast();
  });
  els.markerAutoContrast.addEventListener("click", async () => {
    await applyMarkerAutoContrast();
  });
  els.markerFullContrast.addEventListener("click", async () => {
    await applyMarkerFullContrast();
  });
  els.hyperAutoContrast.addEventListener("click", async () => {
    await applyHyperAutoContrast();
  });
  els.hyperFullContrast.addEventListener("click", async () => {
    await applyHyperFullContrast();
  });
  els.overviewLow.addEventListener("input", async () => {
    state.overviewAutoContrastEnabled = false;
    if (Number(els.overviewLow.value) >= Number(els.overviewHigh.value)) {
      els.overviewHigh.value = String(Number(els.overviewLow.value) + 1);
    }
    updateRangeLabels();
    saveSessionState();
    const run = getSelectedRun();
    if (run) {
      await renderOverview(run);
      await renderMarkerImage(run);
    }
  });
  els.multiLow.addEventListener("input", () => {
    state.multiAutoContrastEnabled = false;
    if (Number(els.multiLow.value) >= Number(els.multiHigh.value)) {
      els.multiHigh.value = String(Number(els.multiLow.value) + 1);
    }
    updateRangeLabels();
  });
  els.multiLow.addEventListener("change", () => {
    state.multiAutoContrastEnabled = false;
    updateRangeLabels();
    saveSessionState();
    if (state.selectedTab === "multi") {
      refreshVisibleMultiCardContrast();
    }
  });
  els.showFwd.addEventListener("change", () => {
    if (els.showFwd.checked) state.visibleDirections.add("Fwd");
    else state.visibleDirections.delete("Fwd");
    if (!state.visibleDirections.size) {
      state.visibleDirections.add("Fwd");
      els.showFwd.checked = true;
    }
    renderAll();
  });
  els.showBwd.addEventListener("change", () => {
    if (els.showBwd.checked) state.visibleDirections.add("Bwd");
    else state.visibleDirections.delete("Bwd");
    if (!state.visibleDirections.size) {
      state.visibleDirections.add("Fwd");
      els.showFwd.checked = true;
    }
    renderAll();
  });
  els.flattenTopo.addEventListener("change", () => {
    saveSessionState();
    renderAll();
  });
  els.markerLow.addEventListener("input", async () => {
    state.markerAutoContrastEnabled = false;
    if (Number(els.markerLow.value) >= Number(els.markerHigh.value)) {
      els.markerHigh.value = String(Number(els.markerLow.value) + 1);
    }
    updateRangeLabels();
    saveSessionState();
    const run = getSelectedRun();
    if (run) await renderMarkerImage(run);
  });
  els.markerScale.addEventListener("input", async () => {
    els.markerScaleValue.textContent = `${Math.round(Number(els.markerScale.value || 35))}%`;
    snapshotCurrentRunSpectraSettings();
    const run = getSelectedRun();
    if (run) await renderMarkerImage(run);
  });
  els.markerHigh.addEventListener("input", async () => {
    state.markerAutoContrastEnabled = false;
    if (Number(els.markerHigh.value) <= Number(els.markerLow.value)) {
      els.markerLow.value = String(Number(els.markerHigh.value) - 1);
    }
    updateRangeLabels();
    saveSessionState();
    const run = getSelectedRun();
    if (run) await renderMarkerImage(run);
  });
  els.multiHigh.addEventListener("input", () => {
    state.multiAutoContrastEnabled = false;
    if (Number(els.multiHigh.value) <= Number(els.multiLow.value)) {
      els.multiLow.value = String(Number(els.multiHigh.value) - 1);
    }
    updateRangeLabels();
  });
  els.multiHigh.addEventListener("change", () => {
    state.multiAutoContrastEnabled = false;
    updateRangeLabels();
    saveSessionState();
    if (state.selectedTab === "multi") {
      refreshVisibleMultiCardContrast();
    }
  });
  els.overviewHigh.addEventListener("input", async () => {
    state.overviewAutoContrastEnabled = false;
    if (Number(els.overviewHigh.value) <= Number(els.overviewLow.value)) {
      els.overviewLow.value = String(Number(els.overviewHigh.value) - 1);
    }
    updateRangeLabels();
    saveSessionState();
    const run = getSelectedRun();
    if (run) {
      await renderOverview(run);
      await renderMarkerImage(run);
    }
  });
  els.hyperLow.addEventListener("input", async () => {
    state.hyperAutoContrastEnabled = false;
    if (Number(els.hyperLow.value) >= Number(els.hyperHigh.value)) {
      els.hyperHigh.value = String(Number(els.hyperLow.value) + 1);
    }
    updateRangeLabels();
    saveSessionState();
    const run = getSelectedRun();
    if (run) await renderHyperPanel(run);
  });
  els.hyperHigh.addEventListener("input", async () => {
    state.hyperAutoContrastEnabled = false;
    if (Number(els.hyperHigh.value) <= Number(els.hyperLow.value)) {
      els.hyperLow.value = String(Number(els.hyperHigh.value) - 1);
    }
    updateRangeLabels();
    saveSessionState();
    const run = getSelectedRun();
    if (run) await renderHyperPanel(run);
  });
  els.hyperNormalizeToggle.addEventListener("change", async () => {
    snapshotCurrentRunHyperSettings();
    await renderHyperExtraPlots();
  });
  els.hyperReferenceToggle.addEventListener("change", async () => {
    snapshotCurrentRunHyperSettings();
    updateHyperReferenceControls();
    await renderHyperExtraPlots();
  });
  els.hyperReferenceSelect.addEventListener("change", async () => {
    snapshotCurrentRunHyperSettings();
    await renderHyperExtraPlots();
  });
  els.hyperReferenceOffset.addEventListener("input", async () => {
    snapshotCurrentRunHyperSettings();
    await renderHyperExtraPlots();
  });
  els.hyperSavgolWindow.addEventListener("input", async () => {
    snapshotCurrentRunHyperSettings();
    await renderHyperExtraPlots();
  });
  els.hyperSavgolPoly.addEventListener("input", async () => {
    snapshotCurrentRunHyperSettings();
    await renderHyperExtraPlots();
  });
  els.hyperOffsetRange.addEventListener("input", async () => {
    const mapped = (Number(els.hyperOffsetRange.value) / 100) ** 2;
    els.hyperOffsetValue.textContent = `${mapped.toFixed(3)}x`;
    await renderHyperExtraPlots();
  });
  els.hyperLineWidth.addEventListener("input", async () => {
    renderHyperPlotsFromState();
  });
  els.hyperLineAlpha.addEventListener("input", async () => {
    renderHyperPlotsFromState();
  });
  [els.hyperXMin, els.hyperXMax, els.hyperYMin, els.hyperYMax].forEach((input) => {
    input.addEventListener("input", () => {
      state.hyperPlotView = null;
      renderHyperPlotsFromState();
    });
  });
  els.hyperShowGuideLine.addEventListener("change", async () => {
    state.hyperClickHoverGuide = null;
    state.hyperClickPinnedGuides = [];
    updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
    scheduleHyperPlotRender();
  });
  els.hyperAutoFitButton.addEventListener("click", () => {
    state.hyperPlotView = null;
    clearAxisInputs(els.hyperXMin, els.hyperXMax, els.hyperYMin, els.hyperYMax);
    renderHyperPlotsFromState();
  });
  els.hyperImageCopyButton.addEventListener("click", async () => {
    const canvas = createHyperImageExportCanvas();
    await copyCanvasToClipboard(canvas, els.hyperImageCopyButton);
  });
  els.hyperImageExportPngButton.addEventListener("click", async () => {
    const canvas = createHyperImageExportCanvas();
    await downloadCanvasAsPng(canvas, `${buildHyperPanelFileStem("image")}.png`, els.hyperImageExportPngButton);
  });
  els.hyperImageExportCsvButton.addEventListener("click", async () => {
    await exportHyperImageCsv(els.hyperImageExportCsvButton);
  });
  els.hyperMeanCopyButton.addEventListener("click", async () => {
    await copyCanvasToClipboard(els.hyperMeanCanvas, els.hyperMeanCopyButton);
  });
  els.hyperMeanExportPngButton.addEventListener("click", async () => {
    await downloadCanvasAsPng(els.hyperMeanCanvas, `${buildHyperPanelFileStem("mean_spectrum")}.png`, els.hyperMeanExportPngButton);
  });
  els.hyperMeanExportCsvButton.addEventListener("click", async () => {
    await exportHyperMeanCsv(els.hyperMeanExportCsvButton);
  });
  els.hyperClickCopyButton.addEventListener("click", async () => {
    await copyCanvasToClipboard(els.hyperClickCanvas, els.hyperClickCopyButton);
  });
  els.hyperClickExportPngButton.addEventListener("click", async () => {
    await downloadCanvasAsPng(els.hyperClickCanvas, `${buildHyperPanelFileStem("clicked_spectra")}.png`, els.hyperClickExportPngButton);
  });
  els.hyperClickExportCsvButton.addEventListener("click", async () => {
    await exportHyperClickCsv(els.hyperClickExportCsvButton);
  });
  els.hyperClickSpectraModeButton.addEventListener("click", () => {
    state.hyperClickViewMode = "spectra";
    snapshotCurrentRunHyperSettings();
    updateHyperClickViewControls();
    renderHyperPlotsFromState();
  });
  els.hyperClickHeatmapModeButton.addEventListener("click", () => {
    state.hyperClickViewMode = "heatmap";
    snapshotCurrentRunHyperSettings();
    updateHyperClickViewControls();
    renderHyperPlotsFromState();
  });
  els.hyperLineHeatmapSource.addEventListener("change", () => {
    state.hyperLineHeatmapSource = String(els.hyperLineHeatmapSource.value || "");
    snapshotCurrentRunHyperSettings();
    renderHyperPlotsFromState();
  });
  els.hyperLineHeatmapNormalize.addEventListener("change", () => {
    state.hyperLineHeatmapNormalizeAxis = String(els.hyperLineHeatmapNormalize.value || "none");
    snapshotCurrentRunHyperSettings();
    renderHyperPlotsFromState();
  });
  if (els.hyperLineHeatmapRenderMode) {
    els.hyperLineHeatmapRenderMode.addEventListener("change", () => {
      state.hyperLineHeatmapRenderMode = els.hyperLineHeatmapRenderMode.value === "contourf" ? "contourf" : "pcolormesh";
      snapshotCurrentRunHyperSettings();
      renderHyperPlotsFromState();
    });
  }
  if (els.hyperLineHeatmapTransposeButton) {
    els.hyperLineHeatmapTransposeButton.addEventListener("click", () => {
      state.hyperLineHeatmapTranspose = !state.hyperLineHeatmapTranspose;
      snapshotCurrentRunHyperSettings();
      renderHyperPlotsFromState();
    });
  }
  els.hyperPointModeButton.addEventListener("click", () => {
    state.hyperMode = "point";
    state.hyperLineDrag = null;
    renderHyperMarkers();
  });
  els.hyperLineModeButton.addEventListener("click", () => {
    state.hyperMode = state.hyperMode === "line" ? "point" : "line";
    if (state.hyperMode === "line") {
      ensureHyperLine();
    } else {
      state.hyperLineDrag = null;
    }
    renderHyperMarkers();
  });
  if (els.hyperLineThickness) {
    els.hyperLineThickness.addEventListener("change", () => {
      els.hyperLineThickness.value = String(getHyperLineThickness());
      snapshotCurrentRunHyperSettings();
    });
  }
  els.hyperLineExtractButton.addEventListener("click", async () => {
    const current = state.currentHyperPreview;
    const line = state.hyperLine;
    if (!current?.path || !line || state.hyperMode !== "line") return;
    await appendHyperLineTrace(
      current.path,
      { x: Math.round(line.x1), y: Math.round(line.y1) },
      { x: Math.round(line.x2), y: Math.round(line.y2) },
      getHyperLineThickness()
    );
  });
  els.hyperMarkerLayer.addEventListener("mousedown", (event) => {
    if (state.hyperMode !== "line") return;
    const dragType = event.target?.dataset?.drag;
    if (!dragType || !state.hyperLine) return;
    const layout = getHyperStageLayout(state.currentHyperPreview);
    if (!layout) return;
    const localX = event.clientX - layout.stageRect.left;
    const localY = event.clientY - layout.stageRect.top;
    state.hyperLineDrag = {
      type: dragType,
      startLocalX: localX,
      startLocalY: localY,
      startLine: { ...state.hyperLine },
    };
    state.hyperSuppressNextCanvasClick = true;
    event.preventDefault();
    event.stopPropagation();
  });
  window.addEventListener("mousemove", (event) => {
    if (state.hyperLineDrag && state.hyperMode === "line") {
      const current = state.currentHyperPreview;
      const layout = getHyperStageLayout(current);
      if (current && layout && state.hyperLine) {
        const localX = event.clientX - layout.stageRect.left;
        const localY = event.clientY - layout.stageRect.top;
        const drag = state.hyperLineDrag;
        if (drag.type === "start" || drag.type === "end") {
          const point = getHyperPixelFromLocal(localX, localY, current, layout);
          if (drag.type === "start") {
            state.hyperLine = { ...state.hyperLine, x1: point.x, y1: point.y };
          } else {
            state.hyperLine = { ...state.hyperLine, x2: point.x, y2: point.y };
          }
          renderHyperMarkers();
        } else if (drag.type === "line") {
          const deltaXStage = localX - drag.startLocalX;
          const deltaYStage = localY - drag.startLocalY;
          const deltaXSource = Math.round((deltaXStage / Math.max(1, layout.drawWidth)) * Math.max(0, current.source_width - 1));
          const deltaYSource = Math.round((deltaYStage / Math.max(1, layout.drawHeight)) * Math.max(0, current.source_height - 1));
          const maxX = Math.max(0, current.source_width - 1);
          const maxY = Math.max(0, current.source_height - 1);
          const start = drag.startLine;
          const minShiftX = -Math.min(start.x1, start.x2);
          const maxShiftX = maxX - Math.max(start.x1, start.x2);
          const minShiftY = -Math.min(start.y1, start.y2);
          const maxShiftY = maxY - Math.max(start.y1, start.y2);
          const safeDx = Math.max(minShiftX, Math.min(maxShiftX, deltaXSource));
          const safeDy = Math.max(minShiftY, Math.min(maxShiftY, deltaYSource));
          state.hyperLine = {
            x1: start.x1 + safeDx,
            y1: start.y1 + safeDy,
            x2: start.x2 + safeDx,
            y2: start.y2 + safeDy,
          };
          renderHyperMarkers();
        }
      }
    }
    if (state.spectraAxisZoomDrag && state.spectraPlotGeometry) {
      const point = getPlotPointFromEvent(event, state.spectraPlotGeometry);
      if (point) {
        state.spectraAxisZoomDrag.currentPx = state.spectraAxisZoomDrag.axis === "x" ? point.x : point.y;
        scheduleSpectraPlotRender();
      }
    }
    if (state.hyperAxisZoomDrag) {
      const geometry =
        state.hyperAxisZoomDrag.target === "hyper-mean" ? state.hyperMeanPlotGeometry : state.hyperClickPlotGeometry;
      const point = getPlotPointFromEvent(event, geometry);
      if (point) {
        state.hyperAxisZoomDrag.currentPx = state.hyperAxisZoomDrag.axis === "x" ? point.x : point.y;
        scheduleHyperPlotRender();
      }
    }
    if (state.spectraRangeDrag && state.spectraPlotGeometry && !state.spectraAxisZoomDrag) {
      state.spectraRangeDrag = updateRangeDrag(event, state.spectraPlotGeometry, state.spectraRangeDrag);
      updatePlotHoverText();
      scheduleSpectraPlotRender();
    }
    if (state.hyperRangeDrag && !state.hyperAxisZoomDrag) {
      const geometry = resolveHyperRangeGeometry(event);
      if (geometry) {
        state.hyperRangeDrag = updateRangeDrag(event, geometry, state.hyperRangeDrag);
        state.hyperMeanHoverGuide = null;
        state.hyperClickHoverGuide = null;
        updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
        scheduleHyperPlotRender();
      }
    }
  });
  window.addEventListener("mouseup", () => {
    if (state.hyperLineDrag) {
      state.hyperLineDrag = null;
      setTimeout(() => {
        state.hyperSuppressNextCanvasClick = false;
      }, 0);
    }
    if (state.spectraAxisZoomDrag && state.spectraPlotGeometry) {
      state.spectraPlotView = applyAxisZoom(state.spectraAxisZoomDrag, state.spectraPlotGeometry, state.spectraPlotView);
      syncAxisInputs(state.spectraPlotView, els.xMin, els.xMax, els.yMin, els.yMax);
      state.spectraAxisZoomDrag = null;
      renderSpectraPlotFromState();
    }
    if (state.hyperAxisZoomDrag) {
      const geometry =
        state.hyperAxisZoomDrag.target === "hyper-mean" ? state.hyperMeanPlotGeometry : state.hyperClickPlotGeometry;
      if (state.hyperAxisZoomDrag.target === "hyper-mean") {
        state.hyperSuppressNextMeanCanvasClick = true;
      } else {
        state.hyperSuppressNextClickCanvasClick = true;
      }
      state.hyperPlotView = applyAxisZoom(state.hyperAxisZoomDrag, geometry, state.hyperPlotView);
      syncAxisInputs(state.hyperPlotView, els.hyperXMin, els.hyperXMax, els.hyperYMin, els.hyperYMax);
      state.hyperAxisZoomDrag = null;
      renderHyperPlotsFromState();
    }
    if (state.spectraRangeDrag) {
      const rangeDrag = state.spectraRangeDrag;
      state.spectraRangeDrag = null;
      if (rangeDrag.moved) {
        state.spectraRangeSelection = finalizeRangeDrag(rangeDrag);
        updatePlotHoverText();
        renderSpectraPlotFromState();
      }
    }
    if (state.hyperRangeDrag) {
      const rangeDrag = state.hyperRangeDrag;
      state.hyperRangeDrag = null;
      if (rangeDrag.moved) {
        const finalizedRange = finalizeRangeDrag(rangeDrag);
        updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
        if (setHyperRangeSelectionFromValues(finalizedRange)) {
          state.hyperSuppressNextMeanCanvasClick = true;
          state.hyperSuppressNextClickCanvasClick = true;
          const run = getSelectedRun();
          if (run) {
            void renderHyperPanel(run);
          } else {
            renderHyperPlotsFromState();
          }
        } else {
          renderHyperPlotsFromState();
        }
      }
    }
  });
  els.hyperCanvas.addEventListener("click", async (event) => {
    if (state.hyperSuppressNextCanvasClick) return;
    if (state.hyperMode === "line") return;
    const picked = getHyperPixelFromEvent(event);
    if (!picked) return;
    await appendHyperPixelTrace(picked.path, picked.x, picked.y);
  });
  els.hyperMeanCanvas.addEventListener("click", async (event) => {
    if (state.hyperSuppressNextMeanCanvasClick) {
      state.hyperSuppressNextMeanCanvasClick = false;
      return;
    }
    await selectHyperSliceFromMeanCanvas(event);
  });
  els.hyperMeanCanvas.addEventListener("dblclick", (event) => {
    if (!axisZoomHit(event, state.hyperMeanPlotGeometry, "hyper-mean")) return;
    state.hyperPlotView = null;
    state.hyperAxisZoomDrag = null;
    clearAxisInputs(els.hyperXMin, els.hyperXMax, els.hyperYMin, els.hyperYMax);
    renderHyperPlotsFromState();
  });
  els.hyperMeanCanvas.addEventListener("mousemove", (event) => {
    if (state.hyperRangeDrag || state.hyperAxisZoomDrag) return;
    const geometry = state.hyperMeanPlotGeometry;
    if (!geometry || !plotBodyHit(event, geometry)) {
      if (state.hyperMeanHoverGuide) {
        state.hyperMeanHoverGuide = null;
        scheduleHyperPlotRender();
      }
      return;
    }
    const point = getPlotPointFromEvent(event, geometry);
    state.hyperMeanHoverGuide = {
      xValue: Math.max(geometry.xMin, Math.min(geometry.xMax, geometry.invX(point.x))),
    };
    scheduleHyperPlotRender();
  });
  els.hyperMeanCanvas.addEventListener("mouseleave", () => {
    if (!state.hyperMeanHoverGuide || state.hyperRangeDrag) return;
    state.hyperMeanHoverGuide = null;
    scheduleHyperPlotRender();
  });
  els.hyperMeanCanvas.addEventListener("mousedown", (event) => {
    const drag = axisZoomHit(event, state.hyperMeanPlotGeometry, "hyper-mean");
    if (drag) {
      state.hyperAxisZoomDrag = drag;
      event.preventDefault();
      return;
    }
    const rangeDrag = startRangeDrag(event, state.hyperMeanPlotGeometry, state.hyperRangeSelection);
    if (!rangeDrag) return;
    state.hyperRangeDrag = rangeDrag;
    state.hyperMeanHoverGuide = null;
    state.hyperClickHoverGuide = null;
    updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
    scheduleHyperPlotRender();
    event.preventDefault();
  });
  els.hyperClickCanvas.addEventListener("mousedown", (event) => {
    if (state.hyperClickViewMode === "heatmap") return;
    const drag = axisZoomHit(event, state.hyperClickPlotGeometry, "hyper-click");
    if (drag) {
      state.hyperAxisZoomDrag = drag;
      event.preventDefault();
      return;
    }
    const rangeDrag = startRangeDrag(event, state.hyperClickPlotGeometry, state.hyperRangeSelection);
    if (!rangeDrag) return;
    state.hyperRangeDrag = rangeDrag;
    state.hyperMeanHoverGuide = null;
    state.hyperClickHoverGuide = null;
    updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
    scheduleHyperPlotRender();
    event.preventDefault();
  });
  els.hyperClickCanvas.addEventListener("mousemove", (event) => {
    if (state.hyperClickViewMode === "heatmap") return;
    if (state.hyperRangeDrag) return;
    updateHyperClickHoverFromEvent(event);
  });
  els.hyperClickCanvas.addEventListener("click", async (event) => {
    if (state.hyperClickViewMode === "heatmap") return;
    if (state.hyperSuppressNextClickCanvasClick) {
      state.hyperSuppressNextClickCanvasClick = false;
      return;
    }
    await selectHyperSliceFromClickedCanvas(event);
  });
  els.hyperClickCanvas.addEventListener("mouseleave", () => {
    if (state.hyperClickViewMode === "heatmap") return;
    if (state.hyperRangeDrag) return;
    state.hyperClickHoverGuide = null;
    updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
    scheduleHyperPlotRender();
  });
  els.hyperClickCanvas.addEventListener("dblclick", async (event) => {
    if (state.hyperClickViewMode === "heatmap") return;
    if (axisZoomHit(event, state.hyperClickPlotGeometry, "hyper-click")) {
      state.hyperPlotView = null;
      state.hyperAxisZoomDrag = null;
      clearAxisInputs(els.hyperXMin, els.hyperXMax, els.hyperYMin, els.hyperYMax);
      renderHyperPlotsFromState();
      return;
    }
    if (state.hyperRangeSelection && plotBodyHit(event, state.hyperClickPlotGeometry)) {
      setHyperPointSelection(state.hyperSlice || 0);
      updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
      const run = getSelectedRun();
      if (run) {
        void renderHyperPanel(run);
      } else {
        renderHyperPlotsFromState();
      }
      return;
    }
    updateHyperClickHoverFromEvent(event);
    if (state.hyperClickHoverGuide?.xValue != null) {
      const xValue = state.hyperClickHoverGuide.xValue;
      state.hyperClickPinnedGuides.push({
        xValue,
        label: `${formatNumber(xValue, 2)}${state.currentHyperPreview?.wavelength_unit && state.currentHyperPreview?.wavelength_unit !== "Index" ? ` ${state.currentHyperPreview.wavelength_unit}` : ""}`,
      });
      updateHyperClickHoverText(state.currentHyperPreview?.wavelength_axis_label || "Axis", state.currentHyperPreview?.wavelength_unit || "");
      renderHyperPlotsFromState();
    }
  });
  els.hyperClearButton.addEventListener("click", async () => {
    const current = state.currentHyperPreview;
    if (!current?.path) return;
    state.hyperClickedTraces = state.hyperClickedTraces.filter((item) => item.path !== current.path);
    snapshotCurrentRunHyperClickedTraces();
    await renderHyperExtraPlots();
  });
  window.addEventListener("resize", () => {
    if (hyperResizeTimer) {
      clearTimeout(hyperResizeTimer);
    }
    hyperResizeTimer = setTimeout(async () => {
      const run = getSelectedRun();
      if (run && state.selectedTab === "hyper") {
        if (document.getElementById("hyper-measurement-kind").value === "delay" && delayPlanView.redraw) {
          delayPlanView.redraw();
          return;
        }
        await renderHyperPanel(run);
        return;
      }
      renderHyperMarkers();
    }, 120);
  });
  els.tabButtons.forEach((button) => {
    button.addEventListener("click", () => setTab(button.dataset.tab));
  });
  els.plotCanvas.addEventListener("mousedown", (event) => {
    if (state.spectraViewMode === "heatmap") return;
    const drag = axisZoomHit(event, state.spectraPlotGeometry, "spectra");
    if (drag) {
      state.spectraAxisZoomDrag = drag;
      event.preventDefault();
      return;
    }
    const rangeDrag = startRangeDrag(event, state.spectraPlotGeometry, state.spectraRangeSelection);
    if (!rangeDrag) return;
    state.spectraRangeDrag = rangeDrag;
    state.hoverGuide = null;
    updatePlotHoverText();
    scheduleSpectraPlotRender();
    event.preventDefault();
  });
  els.plotCanvas.addEventListener("mousemove", (event) => {
    if (state.spectraViewMode === "heatmap") return;
    const geometry = state.spectraPlotGeometry;
    if (!state.lastPlotBundles.length || !geometry || state.spectraAxisZoomDrag || state.spectraRangeDrag) return;
    if (!plotBodyHit(event, geometry)) {
      if (state.hoverGuide) {
        state.hoverGuide = null;
        updatePlotHoverText();
        scheduleSpectraPlotRender();
      }
      return;
    }
    const point = getPlotPointFromEvent(event, geometry);
    state.hoverGuide = {
      xValue: Math.max(geometry.xMin, Math.min(geometry.xMax, geometry.invX(point.x))),
    };
    updatePlotHoverText();
    scheduleSpectraPlotRender();
  });
  els.plotCanvas.addEventListener("mouseleave", () => {
    if (state.spectraViewMode === "heatmap") return;
    if (state.spectraRangeDrag) return;
    if (!state.hoverGuide) return;
    state.hoverGuide = null;
    updatePlotHoverText();
    if (state.lastPlotBundles.length) scheduleSpectraPlotRender();
  });
  els.plotCanvas.addEventListener("dblclick", (event) => {
    if (state.spectraViewMode === "heatmap") return;
    const geometry = state.spectraPlotGeometry;
    if (!state.lastPlotBundles.length || !geometry) return;
    if (axisZoomHit(event, geometry, "spectra")) {
      state.spectraPlotView = null;
      state.spectraAxisZoomDrag = null;
      clearAxisInputs(els.xMin, els.xMax, els.yMin, els.yMax);
      renderSpectraPlotFromState();
      return;
    }
    if (state.spectraRangeSelection && plotBodyHit(event, geometry)) {
      state.spectraRangeSelection = null;
      updatePlotHoverText();
      renderSpectraPlotFromState();
      return;
    }
    if (!plotBodyHit(event, geometry)) return;
    const point = getPlotPointFromEvent(event, geometry);
    const xValue = Math.max(geometry.xMin, Math.min(geometry.xMax, geometry.invX(point.x)));
    state.hoverPinnedGuides.push({
      xValue,
      label: `${formatNumber(xValue, 2)} ${curveAxisUnit()}`,
    });
    updatePlotHoverText();
    scheduleSpectraPlotRender();
  });
  const resizeObserver = new ResizeObserver(async () => {
    if (state.selectedTab === "spectra" && state.lastPlotBaseBundles.length) {
      renderSpectraPlotFromState();
    }
  });
  resizeObserver.observe(els.plotResizer);
  document.addEventListener("keydown", async (event) => {
    if (document.getElementById("gallery-lightbox")?.open) return;
    if (shouldHandleHyperSliceKey(event)) {
      event.preventDefault();
      queueHyperSliceNavigation(event.key === "ArrowRight" ? 1 : -1);
      return;
    }
    if (!shouldHandleGlobalShortcut(event)) {
      return;
    }
    if (event.key === "1") {
      setTab("overview");
      return;
    }
    if (event.key === "2") {
      setTab("gallery");
      return;
    }
    if (event.key === "3") {
      setTab("multi");
      return;
    }
    if (event.key === "4") {
      setTab("spectra");
      return;
    }
    if (event.key === "5") {
      setTab("hyper");
      return;
    }
    if (event.key.toLowerCase() === "a") {
      event.preventDefault();
      toggleCheckAllRegularSpectra();
      return;
    }
    if (event.key.toLowerCase() === "f") {
      event.preventDefault();
      if (state.selectedTab === "spectra") {
        state.spectraPlotView = null;
        clearAxisInputs(els.xMin, els.xMax, els.yMin, els.yMax);
        renderSpectraPlotFromState();
      } else if (state.selectedTab === "hyper") {
        state.hyperPlotView = null;
        clearAxisInputs(els.hyperXMin, els.hyperXMax, els.hyperYMin, els.hyperYMax);
        renderHyperPlotsFromState();
      }
      return;
    }
    if (event.key.toLowerCase() === "c") {
      event.preventDefault();
      if (state.selectedTab === "overview") await applyOverviewAutoContrast();
      else if (state.selectedTab === "spectra") await applyMarkerAutoContrast();
      else if (state.selectedTab === "hyper") await applyHyperAutoContrast();
      return;
    }
    if (event.key.toLowerCase() === "v") {
      event.preventDefault();
      if (state.selectedTab === "spectra") {
        els.showGuideLine.checked = !els.showGuideLine.checked;
        els.showGuideLine.dispatchEvent(new Event("change"));
      } else if (state.selectedTab === "hyper") {
        els.hyperShowGuideLine.checked = !els.hyperShowGuideLine.checked;
        els.hyperShowGuideLine.dispatchEvent(new Event("change"));
      }
      return;
    }
    if (event.key.toLowerCase() === "x") {
      event.preventDefault();
      if (state.selectedTab === "overview") await applyOverviewFullContrast();
      else if (state.selectedTab === "spectra") await applyMarkerFullContrast();
      else if (state.selectedTab === "hyper") await applyHyperFullContrast();
    }
  });
}

async function init() {
  bindEvents();
  const startupSession = loadSessionState();
  loadPromotedChannels();
  loadRunNotes();
  loadRunGroups();
  if (startupSession) {
    applySessionState(startupSession);
  }
  renderRecentDatasets();
  renderFolderManager();
  renderMultiDatasets();
  updateResourceMeta();
  updateGroupFilterButtons();
  try {
    const savedTheme = localStorage.getItem("afm-theme");
    if (savedTheme) {
      state.selectedTheme = savedTheme;
    }
  } catch (error) {
    console.warn("Failed to load theme", error);
  }
  els.themeSelect.value = state.selectedTheme;
  applyTheme(state.selectedTheme);
  try {
    const savedPlotBg = localStorage.getItem("afm-plot-bg");
    if (savedPlotBg && PLOT_BACKGROUNDS[savedPlotBg]) {
      state.selectedPlotBg = savedPlotBg;
    }
  } catch (error) {
    console.warn("Failed to load plot background", error);
  }
  els.plotBgSelect.value = state.selectedPlotBg;
  updatePlotCanvasSurface();
  try {
    const legacy = localStorage.getItem("afm-colormap");
    const savedImage = localStorage.getItem("afm-image-colormap") || legacy;
    const savedSpectrum = localStorage.getItem("afm-spectrum-colormap") || legacy;
    if (savedImage) {
      state.selectedImageColormap = savedImage === "berlin" ? "sky" : savedImage;
    }
    if (savedSpectrum) {
      state.selectedSpectrumColormap = savedSpectrum === "berlin" ? "sky" : savedSpectrum;
    }
    if (Array.from(els.imageColormapSelect.options).some((item) => item.value === state.selectedImageColormap)) {
      els.imageColormapSelect.value = state.selectedImageColormap;
    }
    if (Array.from(els.spectrumColormapSelect.options).some((item) => item.value === state.selectedSpectrumColormap)) {
      els.spectrumColormapSelect.value = state.selectedSpectrumColormap;
    }
  } catch (error) {
    console.warn("Failed to load colormap", error);
  }
  try {
    const legacyInvert = localStorage.getItem("afm-invert-colormap") === "1";
    state.invertImageColormap = localStorage.getItem("afm-invert-image-colormap")
      ? localStorage.getItem("afm-invert-image-colormap") === "1"
      : legacyInvert;
    state.invertSpectrumColormap = localStorage.getItem("afm-invert-spectrum-colormap") === "1";
    els.invertImageColormap.checked = state.invertImageColormap;
    els.invertSpectrumColormap.checked = state.invertSpectrumColormap;
  } catch (error) {
    console.warn("Failed to load invert colormap", error);
  }
  els.sidebarToggle.textContent = "-";
  els.offsetValue.textContent = `${((Number(els.offsetRange.value) / 100) ** 2).toFixed(3)}x`;
  els.hyperOffsetValue.textContent = `${((Number(els.hyperOffsetRange.value) / 100) ** 2).toFixed(3)}x`;
  els.markerScaleValue.textContent = `${Math.round(Number(els.markerScale.value || 35))}%`;
  updatePlotHoverText();
  updateRangeLabels();
  updateHyperPanelActionStates();

  const ctx = setCanvasSize(els.plotCanvas, 960, 360);
  fillPlotBackground(ctx, 960, 360);
  const hyperCtx = setCanvasSize(els.hyperCanvas, 960, 280);
  fillPlotBackground(hyperCtx, 960, 280);
  const hyperMeanCtx = setCanvasSize(els.hyperMeanCanvas, 960, 220);
  fillPlotBackground(hyperMeanCtx, 960, 220);
  const hyperClickCtx = setCanvasSize(els.hyperClickCanvas, 960, 280);
  fillPlotBackground(hyperClickCtx, 960, 280);

  try {
    await loadPalette();
  } catch (error) {
    console.warn("Failed to load gwyddion palette", error);
  }
  const startupDatasetDir = normalizeDatasetPath(startupSession?.datasetDir || "");
  if (startupDatasetDir) {
    try {
      await fetchJson(`/api/set-dataset?dir=${encodeURIComponent(startupDatasetDir)}`);
    } catch (error) {
      console.warn("Failed to restore last dataset", error);
    }
  }
  await loadSummary(String(startupSession?.selectedRunId || "") || null, { restoreWorkspaceState: true });
  if (startupSession) {
    applySessionState(startupSession);
  }
  const initialTab =
    startupSession?.selectedTab && els.tabPanels[startupSession.selectedTab]
      ? startupSession.selectedTab
      : state.selectedTab && els.tabPanels[state.selectedTab]
        ? state.selectedTab
        : "overview";
  setTab(initialTab);
  renderRecentDatasets();
  renderFolderManager();
  renderMultiDatasets();
  updateMultiRunButton();
  updateRangeLabels();
}

init().catch((error) => {
  console.error(error);
  els.datasetMeta.textContent = "Failed to load data.";
});
