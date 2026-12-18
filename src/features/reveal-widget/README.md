# Reveal widget engine (spike)

A removable spike that runs the Assets page's 3D view on Cognite's
[`@cognite/reveal-widget`](https://www.npmjs.com/package/@cognite/reveal-widget) instead of the app's
own direct `Cognite3DViewer`. The current viewer stays the default and is not changed.

## Try it

The Assets page header has a third view next to **List** and **3D**:

- **3D**: the existing view, unchanged. "Show in 3D" still opens this one.
- **3D (Reveal widget)**: the same `ThreeDView` (asset list, scene picker, callout, hover label, X-ray,
  criticality pins, list-to-3D sync), with only the 3D canvas swapped for the widget.

There is no build flag. The view is lazy-loaded, so the widget code is downloaded only when someone opens
it. Only the open view is mounted, so only one WebGL viewer runs at a time. The chosen view is host-synced
like "3D" (it is an `AssetsView` value), so reload and shared links restore it.

In dev Fusion:

1. `npm run dev` and open the app in Fusion through `https://localhost:3001` (or `npm run deploy` to a dev
   project).
2. Go to **Assets**, choose **3D (Reveal widget)** in the header, pick a scene.
3. Compare with **3D**: model loading, click to select, hover label, callout, X-ray, pins.

In mock mode the view shows "3D view unavailable", like "3D".

## How it works

The existing view talks to its 3D engine only through `ThreeDClientContext.createViewer(container)`,
which returns a `TwinViewerPort` (`src/types/twinViewer.ts`) that the existing `TwinRuntime` drives. The
widget view wraps the unchanged `ThreeDView` in `WidgetThreeDClientProvider`, which supplies the same
3D client with one change: `createViewer` opens the widget instead.

| Piece                                                 | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/RevealWidgetThreeDView.tsx`               | What `AssetsWorkspace` renders for "3D (Reveal widget)". Lazy-loads the view.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `components/WidgetThreeDView.tsx`                     | `ThreeDView` inside the widget provider. In mock mode it keeps the mock 3D client, so it shows "3D view unavailable" like "3D".                                                                                                                                                                                                                                                                                                                                                                                                       |
| `providers/WidgetThreeDClientProvider.tsx`            | Supplies the widget-backed 3D client to its children.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `hooks/useWidgetThreeDClient.ts`                      | Builds that client: the parent client plus a `createViewer` that lazy-loads the engine. Passes the signed-in `sdk`, `useCoreDm` (injected, `true` by default because the project uses DM scenes) and the currently selected scene.                                                                                                                                                                                                                                                                                                  |
| `services/revealWidgetEngine.ts`                      | The only module that imports `@cognite/reveal-widget` and `@cognite/reveal-components`. Wiring only: the packages do not load under Vitest (they import JSON without an import attribute), so every other module gets them injected and is tested with fakes (`__mocks__/FakeRevealWidget.tsx`).                                                                                                                                                                                                                                    |
| `services/mountWidgetViewer.ts`                       | Mounts `<RevealWidget viewerOptions={{ sdk, useCoreDm }} appIdentifier="asset-passport" tracking={{ disabled: true }}>` in its own React root, in a host element that fills the viewport container (which has an explicit height). Resolves once the widget has handed over both its controller (`setControllerRef`) and its viewer. A failure while the widget starts (for example no WebGL) is caught by `WidgetErrorBoundary` and rejects, so the view shows the usual "3D view unavailable" with the reason. Unmounting is deferred past the current render. |
| `components/WidgetViewerBridge.tsx`                   | A child of `RevealWidget` that reads the widget's own `Cognite3DViewer` with `useReveal()` (the escape hatch).                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `services/widgetControllerSession.ts`                 | Wraps `RevealWidgetController`: adds scenes and CAD models, tracks every `Reveal3DResourceHandle` and removes them all on dispose (also one that finishes loading after dispose).                                                                                                                                                                                                                                                                                                                                                      |
| `services/widgetTwinViewer.ts`                        | The adapter: implements `TwinViewerPort` / `TwinModelPort` on the widget's viewer (it mirrors `revealTwinViewer.ts`). It never creates a `Cognite3DViewer` and never disposes the widget's one: `dispose()` removes its resources and unmounts the widget, which disposes its own viewer.                                                                                                                                                                                                                                           |

### Scene loading

`loadCadModel` loads the selected scene with `addResource({ type: 'scene', externalId, space })` once for
all its models (so the widget applies the scene's own transforms, skybox and ground plane), then waits for
each model's `CogniteCadModel` to appear in the widget's viewer (polling every 250 ms, giving up after
60 s with "The Reveal widget did not show the CAD model of revision N."). A model that is not in the
selected scene falls back to `addResource({ type: 'cad', sourceType: 'classic', modelId, revisionId })`
and is placed with the scene transform the way the current viewer does it. The scene camera, fit and
selection zoom are still applied by `TwinRuntime`.

### Camera

The scene camera is read and set through the widget's public `controller.cameraController`
(`getCameraState` / `setCameraState`), which passes straight through to the viewer's camera manager.
Fitting to models and to a selected asset's box still uses the viewer: the controller only fits to one
whole model (`focusModel`) or to everything (`focusCameraAll`), not to a box with the app's padding and
animation.

### Picking, hover, X-ray, selection

The widget's public controller has no pick, hover, node-tree-index styling, X-ray, background,
camera-change events or bounding boxes, so these go through the real viewer from `useReveal()`:
`getIntersectionFromPixel`, `TreeIndexNodeCollection` styling, `setDefaultNodeAppearance`,
`worldToScreen`, the `cameraChange` event and the model's bounding boxes. The widget creates its viewer
with `hasEventListeners: false`, so clicks and hover are read from DOM pointer events on the host element;
a press and release more than 4 px apart is a camera drag, not a click.

### Criticality pins and callout

The callout keeps its existing anchoring. The criticality pins are still placed by `TwinRuntime` (nearest
40 in view, no overlaps), from the same node boxes as the current viewer. They were **not** moved to
`controller.htmlOverlays`: the pins are rendered by the shared `TwinViewport`, so moving them would mean
changing the current viewer, which the spike must not do. If they move later, the position is the centre
of the `Cognite3DObject` bounding box (`xMin`..`zMax` of `cdf_cdm/Cognite3DObject/v1`, already in CDF
coordinates), and note that `htmlOverlays` has no overlap culling and no nearest-40 limit, so a dense
scene would show every pin at once.

## Compared with the recommended setup

The `reveal-3d` skill (`.claude/skills/reveal-3d`) describes the recommended way to embed the widget.
The spike follows it for mounting (`viewerOptions={{ sdk, useCoreDm }}`, `appIdentifier`,
`setControllerRef`, an explicit-height container, no extra Reveal provider), for the controller wrapper
that tracks and removes every resource handle, for `addResource`, the camera, the Vite dedupe, the
`img-src` allowance, lazy loading, and for running without `React.StrictMode` (removed from
`src/main.tsx`, because in dev it tears the widget's viewer down mid-load).

It departs from it on purpose in one way: it reads the widget's viewer with `useReveal()` from
`@cognite/reveal-components`. The widget's public API, up to `1.53706.0`, has no click, pick, hover or
camera-change event, so click-to-select and the hover label cannot be built without it. Highlight, X-ray
and the pin and callout positions use the viewer for the same reason: the shared 3D view works in CAD
tree indices and node ids, while `styleByInstance` and `htmlOverlays` work in asset/instance ids and
would need the current viewer's code changed. Mixing the widget's own styling with direct viewer styling
on the same model would also let one overwrite the other.

## Versions

`@cognite/reveal-widget`, `@cognite/reveal-components` and `@cognite/aura` are pinned to `1.53555.0`, so
one Aura is installed (`npm ls @cognite/aura` shows a single copy). The widget's peers (`@cognite/reveal`
4.39.2, `@cognite/sdk` 10.20.0, React 18, `three` 0.186.1) already matched the app.

`1.53706.0` was the latest at the time, but it was under a day old and `.npmrc` sets `min-release-age=1`,
so npm refused it. Once it is a day old, bump all three together:

```bash
npm install --save-exact @cognite/reveal-widget@1.53706.0 @cognite/reveal-components@1.53706.0 @cognite/aura@1.53706.0
```

## What has not been verified

This was built in a container with no WebGL and no CDF access. The unit and integration tests use fakes
for the widget, its controller and its viewer. Nothing here has been run against a real scene: scene
loading, the timing of models appearing after `addResource`, picking through the widget's canvas, the
camera and the scene background are all unverified.

## Known risks

- The widget renders its own tool UI (`ToolUI`) and may react to clicks with its own selection. That
  can clash with the app's callout and highlight.
- `useReveal()` is exported by `@cognite/reveal-components` but not documented for widget users. A
  widget update may change or remove it.
- The widget's own UI may need styles from `@cognite/reveal-components` that the app does not import.
- A failure after the widget has started (rather than while it starts) is not reported to the view.
- Bundle size (`npm run build`): a lazy `revealWidgetEngine` chunk of 753.6 kB (209.4 kB gzip) and a lazy
  `WidgetThreeDView` chunk of 1.4 kB. Reveal is a lazy chunk shared by both engines (1,855.8 kB,
  545.8 kB gzip). The main chunk grows from 1,418.9 kB on `main` to 1,437.1 kB (7.6 kB of it from the
  Aura bump). `dist/` is 6.5 MB.
- Mixpanel usage tracking is off (`tracking={{ disabled: true }}`).

## Remove this spike

1. Delete the folder:

   ```bash
   git rm -r src/features/reveal-widget
   ```

2. `src/components/assets/AssetsWorkspace.tsx`: delete the `RevealWidgetThreeDView` import and the
   `THREE_D_WIDGET` line, leaving:

   ```tsx
   return assetsView === AssetsView.LIST ? <AssetTable /> : <ThreeDView />;
   ```

3. `src/enums/assetsView.ts`: delete `THREE_D_WIDGET` and its label, and restore `isAssetsView` to:

   ```ts
   return value === AssetsView.THREE_D || value === AssetsView.LIST;
   ```

4. `src/lib/navigationState.ts`: delete the `isThreeDView` helper at the end and put back the three checks
   that used it: `assetsView === AssetsView.THREE_D` in `hasThreeDPick` and in the compacted `assetsView`,
   and `(assetsView ?? DEFAULT_ASSETS_VIEW) === AssetsView.THREE_D` in `isFindingAsset`.

5. Tests: in `src/enums/__tests__/assetsView.test.ts` delete the `THREE_D_WIDGET` label line; in
   `src/components/assets/__tests__/AssetsViewSwitch.test.tsx` change the expected tabs back to
   `['List', '3D']`.

6. `vite.config.ts`: delete `dedupe: ['three', '@cognite/reveal'],` under `resolve`, and the
   `include: [...]` line under `optimizeDeps` (it makes the dev server pre-bundle the widget packages at
   start-up; without it the lazy view fails with "Failed to fetch dynamically imported module").

7. `manifest.json`: delete the `{ "sources": ["https://*.cognitedata.com"], "directives": ["img-src"] }`
   entry, leaving `"network": []`.

8. `eslint.config.mjs`: delete `'useCoreDm',` from `EXTERNAL_BOOLEAN_NAMES`.

9. `SPEC.md`: delete the "Experimental: Reveal widget engine" section.

10. `src/main.tsx`: optionally wrap the app in `<React.StrictMode>` again (and add `import React from
    'react';`). It was removed for the widget; nothing else depends on it.

11. Dependencies:

    ```bash
    npm uninstall @cognite/reveal-widget @cognite/reveal-components
    ```

    Keep `@cognite/aura` at `1.53555.0` (the app's tests pass on it), or return it to `^1.49537.0` with
    `npm install @cognite/aura@^1.49537.0` if the bump is not wanted.

12. Run `npm run lint`, `npx prettier --check .`, `npx tsc --noEmit -p .`, `npm run build` and
    `npx vitest run`.
