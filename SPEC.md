# Asset Passport

## Purpose

A Cognite Flows app that lists assets from CDF, shows the properties of an
asset and of the equipment linked to it, and lets users add, edit and delete notes on an asset,
create cases on it from its time series, and upload, view and delete documents for it. Notes,
cases and documents are the only data the app writes. It shows only data read from CDF. Dummy
data appears only in the opt-in mock mode below, which is off by default and
labelled on screen.

Assets, equipment, timeseries, notes, cases and documents are all read through one solution data
model, `dm_idi_asset_passport` (space `sp-asset-passport`, version `v1`). It references
the `Asset`, `Equipment` and `PI_Timeseries` views of the RMDM model and defines the `Note`,
`Case` and `Document` views.

## Assets page: 3D and List

- The assets page has a segmented switch "List" | "3D" in its header. List is the
  default and is today's register (see "Asset register" below), with an extra
  "3D" column whose "Show in 3D" button opens that asset in the 3D view.
- The active view is host-synced (`assetsView`, stored only when it is 3D), so
  reloads and shared links open the same view.

### 3D view

- A Cognite Reveal 3D twin of a CDF scene. The Reveal viewer is a lazy chunk
  that loads only when the 3D view is shown. The header has a "Scene" dropdown
  with the project's CDF scenes (first scene by default, up to 2,000 scenes, sorted by name). The scene list is read again from CDF
  when the user comes back to the app more than a minute after it was last read, so scenes
  added or deleted in Fusion show up without a reload; if the open scene was deleted, the first
  remaining scene opens. "No scenes found" and a
  scene without CAD models show their own states; load errors show the reason
  and Retry.
- A scene opens on the camera saved in Fusion. If that camera leaves the models off screen or
  smaller than 5% of the view, the view fits the camera to the models instead; fitting the scene
  from the toolbar does the same. Both the check and the fit use where most of the models'
  geometry is, so stray parts far from the plant do not shrink it to a dot. Framing waits until the
  viewport has a size, and runs once more after the view has had a size for two frames (zooming to
  the selected asset instead when there is one), so a viewer laid out late is still framed.
- The plant comes from the open scene; there is no plant picker and the panel does not name the
  plant. It is the plant named like the scene (same name ignoring case and punctuation, else a
  plant whose name holds the scene name or the other way round, so the "Ruwais" scene shows the
  Ruwais assets), read from the register's distinct `plantName` values counted by the server.
  With no such plant, or when the plants cannot be read, it lists the whole register.
  The list waits while the plants load. The tree and the search read only that plant's assets,
  filtered on the server.
- A left side panel, "Assets", shows the register as a tree along each asset's `parent` relation.
  The top level is where the plant's hierarchy starts: the assets without a parent when the
  plant has any; otherwise the app reads one asset of the plant and follows its `parent` up
  (one-node lookups by id, at most 20 steps) until the parent is outside the plant or the Asset
  view (for example a site node), and the top level is that parent's children. It is listed 50 at a time, read by cursor without a sort (so
  CDF never sorts the whole register). Each page of rows (top level or children) is followed by one aggregate grouped by `parent`,
  filtered to that page's rows, so every row knows how many child assets it has (CDF's aggregate
  has no cursor and returns at most 1,000 groups, so the grouping runs per page of 50 rather than
  over the whole tree). A row with children shows the count next to its name; a row without
  children has no chevron and does not expand. Each row with children has a chevron button
  ("Show child assets of …",
  "Hide child assets of …") that expands it in place; clicking anywhere else on the row also expands or collapses it,
  besides finding the asset in 3D (search matches are only found, not expanded): its children are read only then, 50 at a
  time by cursor with an equality filter on `parent`, and are indented under it with their own
  chevrons. An expanded row says "Loading child assets…", "No child assets", or that the child
  assets could not be loaded with the reason and Retry. "See more" at the end of each level reads
  only the next 50 of that level and adds them below; when that read fails, the loaded assets
  stay with the reason and Retry (for the top level under the list, always in view), which reads that page again. If the Asset view has no `parent`
  property, every asset is top level and no row has children. For speed, CDF should have a B-tree
  index on `parent` (and on `plantName`). It shares the List view's "Search assets" search (it
  runs once typing pauses or on Enter and shows the first 100 matches as a flat list without
  chevrons or "See more", saying so when there are more), so switching between List and 3D keeps
  the search. Each row shows the asset's name (its functional location when it has no name), and
  under it the plant with a factory icon only when the list is not already narrowed to the
  scene's plant (no functional location line, no status);
  arrow keys move between the asset rows. Loading, a failed first read (with the reason and
  Retry), an empty register and no matches have their own states. The row of the asset being
  found, or of the register asset of the picked 3D object, is highlighted.
- An "Only assets in 3D" switch above the search (off by default) narrows the tree to the register
  assets linked to the open scene's 3D models, kept under their parents so the hierarchy still
  reads top-down. A register asset counts as in 3D the same way finding it in 3D works: it is the
  same instance as a 3D-linked asset, or its name or external ID equals a 3D asset's name,
  external ID or tag, ignoring case and punctuation. When it is on, the app reads the same
  instances by instance reference (batches of 1,000), then reads the register of the scene's plant
  (the whole register when the scene has no plant) 1,000 assets a page by cursor, filtered only on
  `plantName`, at most 100 pages, one request at a time, and matches the names in the browser (no
  name filter is sent to CDF, so no query scans the register for names), then the parents level by
  level by instance reference (at most 20 levels, each parent read once) until it reaches the top; the
  tree is built in the browser, sorted by name, 50 rows at a time per level with "See more", and
  the tree's rows are not paged from CDF. The plant narrows only the name matches; assets that are the same instance as a 3D-linked asset always count. Search, while it is on, finds
  the matching assets of that tree by name, functional location or plant, as a flat list. It is
  loading while the scene's 3D model is read; a failed read shows the reason and Retry; with no
  linked asset it says "No register asset is linked to the 3D model of this scene."
- Criticality pins: when the 3D view opens, each register asset of high criticality (class A of its
  criticality, for example "A - High criticality") that is in the open scene gets a pin over its 3D
  object: a label with the asset's name and the same criticality pill as the asset page, above a short
  leader line ending in a small diamond at the centre of the object. A register asset is in the scene
  the same way as for "Only assets in 3D" (same instance as a 3D-linked asset, or a name or external ID
  equal to a 3D asset's name, external ID or tag, ignoring case and punctuation), and the data is read
  the same cheap way: the 3D-linked instances by instance reference (batches of 1,000), then the
  scene's plant 1,000 assets a page by cursor filtered only on `plantName` (at most 100 pages, one
  request at a time), matching names and criticality in the browser; no name or criticality filter is
  sent to CDF. It is kept for 5 minutes. When several 3D objects match one asset the largest is
  pinned, and an object gets one pin. The object boxes are read once per pin, 1,000 a request.
  To keep the model readable at most 40 pins show at once: of the pins whose object is in front of the
  camera and inside the view, the nearest to the camera come first, and a pin whose label would cover
  one already placed is skipped. They are laid out again whenever the camera or the view size changes.
  The pin of the picked asset is hidden while its callout is open. A pin is a button ("Open <name>,
  <criticality>"), reachable with the keyboard; clicking it picks that asset exactly like clicking it in
  the model (highlight, zoom, callout). A "Criticality" switch in the viewer's tools (next to X-ray,
  pressed while on) shows or hides the pins; it is on by default. While the pins load nothing shows;
  when they cannot be read, a small "Criticality pins unavailable" notice with the reason and Retry
  sits in the bottom-left corner of the viewer and the 3D view stays usable. The asset page's 3D tab
  has no pins.
- Host-synced: the scene, the pick, the expanded asset rows (cleared when the scene changes), the
  "Only assets in 3D" switch, the asset being found, X-ray, the criticality pins switch (stored only
  when the pins are hidden), the trend chart opened from the
  callout (with its setup; it reopens once the picked asset is found in the register) and the open P&ID with its page, which a reload or a shared link reopens only
  together with the pick or the asset being found.
- Mock mode: no 3D scene is faked. The scene "Mock scene (no 3D model)" holds the
  mock passport assets except every fifth one (FLOC-1005, 1010, 1015, 1020 and 1025), which
  shows the not-in-scene card; the viewport says "3D view unavailable"
  with the reason, and a picked asset's callout is docked in the viewport (so no criticality pin shows;
  every third mock asset is "A - High criticality"). "Show in P&ID" uses four mock
  drawings served by the app (`public/mock-diagrams/`): "P&ID 0001 · Utility overview" with the first four
  assets on a P&ID, and one per plant ("P&ID G307 · North Plant process" and so on) with that plant's assets.
  Every seventh asset (Gas Compressor 7, Separator Vessel 14 and Cooling Water Pump 21) is on no P&ID.

### Experimental: Reveal widget engine

- A removable spike. The Assets page header's view switch has a third option, "3D (Reveal widget)",
  after "List" and "3D". It shows the same 3D view as "3D" (asset list, scene picker, callout, hover label,
  X-ray, criticality pins and list-to-3D sync), but its 3D canvas is Cognite's `@cognite/reveal-widget`, and
  the selected scene is loaded as a whole scene (skybox and ground plane included). "3D" keeps the current
  viewer and is unchanged; "Show in 3D" from an asset page still opens "3D".
- Host-synced like "3D": the chosen view, with its scene and pick, survives a reload and a shared link.
- The widget's code loads only when its view is first opened. Its usage tracking (Mixpanel) is off.
- In mock mode the view shows "3D view unavailable", like "3D".
- How it is built and how to remove it: `src/features/reveal-widget/README.md`.

## Asset register

- The first screen lists assets from the `Asset` view of the `dm_idi_asset_passport`
  data model, in pages of 10, with columns Plant, Functional
  location (external ID), Asset name, Description, Status and Criticality.
  Missing values show an explicit label ("Not provided", "Unnamed asset",
  "No description") rather than a blank cell.
- Three summary cards above the table give the whole register: **Assets** (all
  assets), **Operating** (assets with an Operating status) and **Equipment**
  (all equipment). Each is counted by the server in a request of its own (an
  aggregate over the `Asset` or `Equipment` view, not by reading rows), so the
  figures ignore the page and the search, and the table never waits for them.
  A card shows a dash while its count loads and when it could not be read, and
  the others still show. When a count could not be read, "Some counts could not
  be loaded" shows above the cards with the reason and Retry, which reads the
  failed counts again. Counts are kept for 30 seconds. Each card's figure is
  grouped under its label for assistive technology. Operating is the sum of the
  per-status counts (the server groups by status) whose status reads Operating,
  matched case-insensitively on the trimmed text. A count may trail a
  just-made change slightly (the server indexes with a short lag), and the
  per-status grouping reads up to 1,000 distinct statuses.
- Columns can be sorted. Selecting a row opens that asset.
- Previous and Next controls page through the results using the cursors
  returned by CDF (never inferred from item counts). Both are disabled while a
  page loads, and Previous is disabled on the first page.
- The page is host-synced as the trail of cursors that leads to it (one cursor
  for each page after the first, nothing on the first page), so a reload or a
  shared link opens the same page, Previous still works from there, and the
  page is kept when an asset is opened and the user returns to the register.
  When a page after the first cannot be loaded (for example a link whose
  cursor is no longer valid), the error reads "This page may no longer exist.
  Try again, or go back to the first page." and offers "Go to first page"
  beside Retry; the reason CDF gave shows under it, as for any failed load of
  the register.
- A search box above the table searches the Asset view's name, description and
  plant with CDF's full-text search. What is typed shows at once and is applied
  after a short pause (300 ms), on Enter, or when cleared with the clear button;
  a blank search lists every asset again. The box follows the applied search
  when that changes from elsewhere (for example a restored link). A search is
  one page of at most 100 matches with no paging; when more than 100 assets
  match (the app asks for one more than it shows to find out) the table says
  "Showing the first 100 matches. Refine the search to narrow them." Exactly
  100 matches show without that notice. Changing the search
  returns to the first page. The summary cards keep counting the whole register. The
  applied search is host-synced with the rest of the navigation state, so a
  reload or shared link restores it, and it is kept when an asset is opened and
  the user returns to the register.
- Loading a page for the first time shows grid skeleton rows; when a page
  already on screen is read again in the background its rows stay. An empty
  view shows "No assets found"; a
  search without matches shows "No matching assets" with the text searched for.
  A failed load shows "Assets could not be loaded" with a Retry action inside
  the table panel (the search box stays usable); it is never shown as an empty
  list. Under "Check access to the Asset view, then try again." the alert gives
  the reason the load failed, as "Reason: ..." (see "Load errors" below), for
  example "Reason: The dm_idi_asset_passport data model was not found in
  sp-asset-passport."

## Asset details

- Opening an asset shows its name (or external ID when unnamed) as the page
  title, plus status and criticality badges when present.
  Pill colours follow the data: an Operating status is blue with a check
  icon, a maintenance status is amber and any other status is grey.
  Criticality is shown as its own value (for example "A - High criticality")
  with a colour by class: A red, B amber, C green, anything else grey.
- Seven tabs: Properties ("Asset ID: <external ID>", exactly as stored, then the
  asset's properties in the same grid of label and value cells as each equipment), Equipment (the
  `Equipment` nodes whose `asset` relation points to the asset, sorted by name on the server, the first 1000,
  loaded when the tab opens, with a count badge on the tab; when the asset has more than 1,000, the tab says "Showing the
  first 1,000 equipment, sorted by name. This asset has more."), Timeseries (see below), Notes, Cases, Documents (see below) and 3D (see below). Each equipment is a card with its name,
  "Equipment ID: <external ID>" and its properties as a grid of label and value
  cells. With no linked equipment the tab shows
  "No equipment linked"; a failed load shows "Equipment could not be loaded" with the reason and Retry. The Timeseries, Notes, Cases and Documents tabs carry a count badge too. The server counts all five lists (an aggregate request per list, with the same filter the list uses and no row read), so each badge is the whole number, with a thousands separator and no "+": the equipment of the asset, the series linked to it, the notes, the cases, and the uploaded documents plus the files already linked to the asset. The counts start together with the request for the asset itself, without waiting for it. While a tab's list is being counted the tab is disabled and shows no badge, except the tab that is open (Properties is never disabled). A list that could not be counted shows no badge and its tab stays open; a list with nothing in it shows "0". Adding, editing or deleting a note or document, or creating a case, counts again.
- The 3D tab, the last, shows the asset in the 3D view's open scene (the same scene dropdown and saved
  scene as the 3D view, first by name until one is chosen). When the tab opens it loads the scene's models
  and the assets contextualized to them, finds the asset among them as "See more details" does in reverse
  (same space and external ID, else its name or tag), then zooms to the asset and highlights it in Reveal.
  The card's head reads "<asset> in <scene>". When the scene does not have the asset it reads "<asset> is
  not in <scene>. Pick another scene." and shows the whole scene. The viewer keeps the 3D view's hover
  label and tools (zoom to the asset again, fit the scene, X-ray, shared with the 3D view); clicking the
  model does not change what is highlighted, and there is no callout. Loading, no scenes, a scene with no
  model and failures show the 3D view's own states. The viewer is created only while the tab is open.
- The asset request reads only the asset. Each tab loads its own list when it is opened (or on load, when a shared link restores that tab).
- Properties are every non-relation, non-JSON property the view defines and
  that has a value, labelled with the view property name. System and
  source-tracking properties (for example `source`, `sourceId`, `uid`,
  `createdByUser`) are hidden.
- Loading shows a skeleton of the page (kicker, title with badges, tab bar and a card of property cells,
  announced as "Loading asset and equipment properties..."). A failed
  load shows "Asset details could not be loaded" with the reason (see "Load errors" below) and Retry; the page is never shown with partial or fabricated data.

## Asset timeseries

- The Timeseries tab, between Equipment and Notes, lists the time series linked to the open asset: the
  `PI_Timeseries` nodes (`sp-dm-idi-rmdm`, `v1`, referenced by the `dm_idi_asset_passport` model) whose `assets`
  relation list contains the asset, sorted by name on the server, 200 at a time: when the asset has more, a
  "Show more timeseries" button under the cards reads the next 200 while the cards already shown stay.
- The cards are laid out two to a row (one on a narrow screen). Each series is a card with its name (or its
  external ID if it has none), a preview of its last 6 months, and its properties
  as a grid of label and value cells, labelled with the view property name. The published view carries
  around fifty PI point settings (compression, exception, scan...), so the card shows only: description, tag,
  engineering units, type, step series, plant, unit and train name, equipment type, typical value, zero, span
  and the OWE, DLE and trip limits, whichever have a value. A view that holds none of these shows every
  property instead.
- The preview is a glowing area chart of the series' average per 2 days over the last 6 months (the datapoints
  API, one request per 50 series), with "6 months ago" and "Now" under it and four readings beneath: Latest, Min,
  Max and Avg, each with the series' engineering unit (`engunits`) when it has one. While the readings load it
  shows a placeholder. A series whose `type` is `string` or `state` is not requested and shows "Not a numeric
  series: there is no trend to draw."; a series with no `type` is treated as numeric; a series with no readings in the window shows "No readings in the last 6 months."; if the
  readings cannot be loaded the preview says "The preview could not be loaded." and the rest of the card
  stays. When only one of the requests fails, the series of that request say so and the others show their
  readings; a failed read is never shown as a series without readings. The chart has a text alternative giving the latest, lowest and highest reading.
- Clicking a series' preview (a hover hint reads "Open chart"; non-numeric series have no preview to click) opens that
  series in the trend chart over the whole screen, showing the last 6 months until another range is picked in the
  chart. The chart is the shared `@flows/trend-chart` package
  (`packages/trend-chart`, linked as an npm workspace, shared as source): it adds series, sets the window,
  axes and layers, shows statistics and exports CSV and PNG. Only the numeric series of the open asset can be
  added, up to the chart's limit. Readings are averages at a step chosen from the window so a window never
  exceeds 1000 points (1 minute up to 1 day). A series' own limits are drawn as lines, labelled with the
  source's term: `tripLimitMax` and `tripLimitMin` as danger lines (Trip high / Trip low), `oweLimit*` and
  `dleLimit*` as alert lines (OWE / DLE high / low); a limit with no value is not drawn. The Asset Passport
  model has no alerts, connected files or events, so the chart shows none. A series whose readings cannot be
  loaded shows the error with a Retry in the series table, and the other series stay; a failed read is never shown
  as a series without data. Live mode is off.
- The chart's Thresholds panel lists every series on the chart with its limits from CDF, and under each series an
  "Add threshold" button that opens a small form for that series: a level (Alert
  or Danger), a side (High limit or Low limit) and a value in the unit the series is shown in. An added threshold is
  drawn and counted like the others, can be removed from its row (limits from CDF cannot), and follows the series
  when its display unit changes. The same threshold cannot be added twice; a chart takes up to 12; an empty or
  non-numeric value is refused with a message. Removing a series removes its added thresholds.
- The open chart is host-synced: its setup (series, window, title, layers, styles, added thresholds) is stored with the page state,
  so a reload or shared link reopens the same chart. It is dropped when the asset or the tab changes or the chart
  is closed. In mock mode the readings are generated and the chart marks the source as simulated.
- Loading shows "Loading timeseries..." in a plain card; a failed load shows "Timeseries could not be loaded"
  with the reason and Retry; no series shows "No timeseries linked".
- The relation and fields follow RMDM's published schema (`end-to-end-asset-passport/schema.graphql`):
  `PI_Timeseries.assets` is the direct relation list to `Asset` (its reverse is `Asset.timeSeries`), `type` is
  `numeric`, `string` or `state`, and the unit is `engunits`. `unitName` is the plant unit the point belongs to,
  not a measurement unit. The `Files` view of the same schema links to assets through its own `assets` list (reverse
  `Asset.files`); it is a different view from the app's `Document`, and its files are listed under Documents
  read-only (see Asset documents).

## Asset notes

- The Notes tab lists the notes written against the open asset, newest first. The order comes from the
  note's own `createdAt` property in the Note view, which the app sets when a note is added and CDF sorts by (CDF
  cannot sort by its built-in created time). A note without `createdAt`, written before the property existed, comes
  after the dated ones and shows the time CDF stored it.
  The list is sorted on the server and read 100 at a time: when the asset has
  more, a "Show more notes" button under the list reads the next 100 while the
  notes already shown stay. Each note shows its title, text, author (or "Unknown author") and
  the date it was added. Loading shows a status message; a failed load shows
  "Notes could not be loaded" with the reason and Retry; no notes shows "No notes yet".
- An "Add note" bar sits above the list, laid out like the document upload bar:
  a short hint on the left and an "Add note" button on the right. The button
  opens an "Add note" dialog with a required Title (up to 100 characters) and
  an optional Note text (up to 2000 characters), and Cancel and "Save note"
  buttons. While empty, the Title field hints "Give the note a short title" and the Note field "Write what you found",
  in the same faint ink as the other fields' hints; the edit form has the same hints. "Save note" is disabled while the title is empty or while saving.
  A saved note closes the dialog and appears in the list at once. A failed
  save shows "The note could not be saved" with the reason inside the dialog,
  keeps what was typed, and never shows the note in the list. Cancelling or
  closing the dialog drops what was typed. While the note is saving, both
  dialog buttons are disabled.
- A toast confirms each change to a note, as it does for an upload: "Note added.", "Note updated." or
  "Note deleted.". A change that fails shows its error and no toast.
- A note is a node of the `Note` view (`sp-asset-passport`, `v1`) written to
  the instance space `sp-asset-passport-data` with a generated external ID
  (`note-<uuid>`). Its `asset` property is a direct relation to the asset
  node. Missing target nodes are never auto-created, so a wrong asset
  reference fails instead of creating an empty asset. A note saved without text
  is written with an empty text, the same as a note whose text was emptied in
  an edit.
- The author and author ID come from the signed-in user's profile. If the
  profile cannot be read the note is still saved, without an author.
- Each note has an Edit and a Delete icon button, named "Edit <title>" and "Delete <title>".
  Edit turns the note into a form in place, with the Title (required, up to 100 characters) and Note text (up to
  2000) filled in, and Save and Cancel. Save is disabled while the title is empty or while saving; a saved edit
  goes back to the note and the list is reloaded. Only the title and text are written, so the note keeps its
  asset, author and date; an emptied text is saved as an empty string and shows as no text. A failed save shows
  "The note could not be saved" with the reason inside the form and keeps what was typed; Cancel drops the edit.
- Delete asks "Delete note?" with Cancel and a destructive "Delete note" button, then removes the note node
  permanently. A failure shows "The note could not be deleted" with the reason and keeps the note. Any signed-in
  user who can open the asset sees both buttons; whether the write is allowed is decided by CDF access, and a
  refusal is shown as the failure above.

## Asset cases

- A case asks someone to look into what a time series of the asset shows over a time range.
  It is created from the 3D view's callout, either from its trend chart or from the callout
  itself (below). From the trend chart opened from a time series in the callout: the
  chart's header has a "Create case" button next to "Add data", shown only when the picked
  asset is in the register and disabled (with the hint "Show at least one series in the
  chart to create a case.") while every series is hidden.
- The button opens a "Create case" dialog over the chart. It says "The case references the
  series shown in the chart and its visible time range. Change them in the chart first.", then
  lists the series shown (hidden series are left out) and the visible range in UTC to the
  minute ("1 Nov 2026, 00:00 UTC – 2 Nov 2026, 00:00 UTC"; a preset range such as the last
  24 hours is resolved against the chart's time). The fields are a required Title (up to 100
  characters, hint "Say what needs looking into"), a required "Assign to" (a free-text name
  of up to 100 characters, hint "Name of the person who takes the case") and an optional
  Description (up to 2000, hint "Describe what you see in the data"). Cancel and "Create
  case" close it; "Create case" is disabled until the title and assignee are filled in and
  while saving ("Saving..."). A created case closes the dialog, toasts "Case created." and
  leaves the chart open. A failed save shows "The case could not be saved" with the reason in
  the dialog and keeps what was typed. The form is not host-synced.
- A case can also be created straight from the callout: when the picked asset is in the
  register, the callout's footer holds "Create case" next to "Show in P&ID", each half the
  footer's width, with "See more details" under them (see 3D view). "Create case" is disabled, with the hint "This asset has no numeric
  time series to raise a case on.", when none of the callout's series is numeric. It opens
  the same "Create case" dialog with "Pick the time series and the time range the case is
  about, then who should look into it.", then:
  - "Time series": a multi-select dropdown of the callout's numeric series (the first four of
    the asset), all picked to start; the field lists the picked names, or "Pick the time
    series" when none is picked.
  - "Time range (UTC)": the same date-time range picker as the trend chart's header, filled
    with the last 24 hours, with the shortcuts Last 24 hours, Last 7 days and Last 30 days
    (each ending now) beside its calendar and 24-hour time columns. A range that does not end
    after it starts shows "The range must end after it starts.".
  - Title, "Assign to" and Description as above.

  Every field, the dropdown and the range picker included, has the app's field look: cut
  corners, the gradient fill and the lit bottom line. "Create case" is disabled until a
  series is picked, the range is valid and the title and assignee are filled in. Saving,
  failure and the toast work as above.
- The Cases tab, after Notes, lists the asset's cases newest first by `createdAt`, the first
  100, with "Show more cases" for the next 100. Each case is a card with its title, creator
  and date ("<author or Unknown author> · <date>"), a status pill (Open, In progress or
  Closed), "Assigned to" (or "Unassigned"), "Time range" (or "No time range") and the names
  of its time series (a series no longer linked to the asset shows its external ID), then
  the description. Loading shows "Loading cases..."; a failed load shows "Cases could not be
  loaded" with the reason and Retry; none shows "No cases yet". Cases cannot be edited or
  deleted in the app yet.
- Cases are mock data for now: they are kept in memory in the app, in live and mock mode
  alike, and never read from or written to CDF. A created case is open, gets a generated ID
  (`case-<uuid>`) and the signed-in user's name as its creator (from their profile; left
  out when it cannot be read), and stays until the page is reloaded. Every view of the app
  (the callout, the trend chart, the Cases tab and its count) shares the same cases.
- The `Case` container and view for CDF (`sp-asset-passport`, `v1`; properties `title`,
  `description`, `status`, `assignee`, `createdBy`, `createdById`, `createdAt`,
  `rangeStart`, `rangeEnd`, `timeseries` and `asset`) are kept in `cdf/data-modeling/` for
  when cases move to the data model; the app does not use them yet.

## Asset documents

- The Documents tab lists the documents uploaded against the open asset, newest
  upload first (a document whose upload has not finished stands above them), and after them the files that already
  exist for the asset in RMDM (the `Files` view, matched through its `assets` relation, newest upload first). Both
  lists are sorted on the server and read 100 at a time: when the asset has more, a "Show more uploaded documents"
  or "Show more existing files" button under that list reads the next 100 while the rows already shown stay. The app reads RMDM's `Files` view `sp-dm-idi-rmdm` `v1`
  directly by reference; it is not part of the `dm_idi_asset_passport` model. An existing file shows an "Existing file" pill and can
  be viewed but not deleted, and it cannot be replaced or renamed here; uploads always create a `Document`. A
  file linked to equipment only, not to the asset, is not listed. The existing files are read separately: if they
  cannot be read, "Existing files could not be loaded" with Retry shows above the list and the uploaded
  documents stay; nothing at all shows "No documents yet" only when both are empty and both loaded. Each row shows an icon for the kind of file (PDF, image,
  spreadsheet, document, presentation, data or a generic file), its name, a type
  pill (PDF, PNG, Word and so on, otherwise "File") and "Uploaded <date>", or an
  amber "Upload incomplete" pill when the file content never arrived. Loading shows a status message; a failed load shows
  "Documents could not be loaded" with Retry; none shows "No documents yet".
- An "Upload documents" control sits above the list. One or more files can be
  chosen at once, each up to 50 MB and not empty. Files are uploaded in
  parallel; afterwards a toast confirms "N document(s) uploaded." and the tab
  lists each file that failed with the reason ("Some documents could not be
  uploaded"), which stays on screen until the next upload. "Try again" beside
  that list uploads only the files that failed. The list refreshes
  whether or not every file succeeded. While files are uploading, each one shows
  at the top of the list as a card with its name and an "Uploading..." status; it
  is replaced by the real document once the list has been re-read, and it stays
  visible if the user leaves the tab and comes back. CDF marks a file as
  uploaded a moment after its content arrives, so a document created in the last
  two minutes that is not yet marked uploaded shows "Processing..." and is re-read
  until it is, every 2 seconds at first and less often the longer it takes (4, 8, then every 16 seconds); View then enables on its own, with no reload. Only
  a document older than that which was never marked shows "Upload incomplete"
  (and is no longer re-read).
- A document is a node of the `Document` view (`sp-asset-passport`, `v1`, a
  `CogniteFile` extension) written to `sp-asset-passport-data` with a generated
  external ID (`doc-<uuid>`). Its `asset` property is a direct relation to the
  asset node. The file content is sent with the Files API upload link for that
  node (`POST /files/uploadlink`, then a `PUT` of the bytes). If the content
  cannot be uploaded the node is removed again, so no empty documents remain.
- Row actions are small icon-only buttons, each with a tooltip and an
  accessible name that includes the file name: View (outlined) and Delete (the
  red destructive style, the same as the confirmation button).
- View opens the document in a large dialog titled with the file name, so the
  user stays on the asset. The file viewer shows PDFs, images, Office
  documents and text files. Below the page are Zoom out, a percentage button
  (Reset zoom, back to 100%) and Zoom in, in steps of 25% between 25% and 500%;
  pinch and Ctrl/Cmd plus the wheel zoom too and keep the percentage in step.
  Pressing the left (or middle) mouse button on the page and moving drags it: it pans a zoomed-in page and
  scrolls a page at 100% or less. Zooming never resizes the dialog or moves these controls.
  A PDF or document with several pages also gets Previous and Next buttons and
  a "Page 1 of 3" label. The viewer highlights the diagram annotations of a
  file that has them, such as the P&ID boxes of a contextualised drawing
  (read from `CogniteDiagramAnnotation` edges); a file without them shows no
  boxes. Clicking anywhere inside a box that links to an asset opens a popover
  pointing at that box, in chamfered glass with a lit edge. It shows the asset's name, status and
  criticality, functional location, plant and description, and an "Open asset" button that closes the preview and
  opens that asset in the register. Pressing the box again keeps it open; the close button, Escape, a press elsewhere,
  a zoom or a page change closes it. While the asset loads it says so, and a failed load offers Retry. A box that
  links to something else does nothing when clicked. The viewer reads the
  file through CDF by the document's instance ID and is only downloaded the
  first time a document is viewed. View is disabled for a document whose
  upload is incomplete. A file the viewer cannot show, or cannot read, shows
  the viewer's own message in the dialog.
- Delete asks "Delete document?" with Cancel and a destructive "Delete
  document" button. Deleting the node also deletes the file content. A failure
  shows "The document could not be deleted" with the reason and keeps the row.
- Documents cannot be renamed or edited. In mock mode there is no CDF client
  to read files with, so the preview dialog says "Preview is not available
  here.", centred in a padded section of its own under a crossed-out eye
  icon; the document list, upload and delete still work.

## Agent helper

- A small robot mascot floats in the bottom-left corner of every screen (it is
  hidden on phone-width screens): the ADNOC field robot, in a white ADNOC hard
  hat and coverall, with a glowing face on a dark visor. Its size follows the
  window width: 6.5rem up to a 1280px window, growing to 8rem on wide screens.
  It bobs gently and its
  smiling eyes blink every few seconds; while hovered or focused it raises its
  arm softly and tilts its hand a little from side to side at the wrist, each
  tilt smaller than the one before (about two seconds, only the arm moves), then
  holds the hand up until the pointer or focus leaves and lowers it just as
  softly; with reduced motion the arm stays down. While an agent is answering its eyes turn round and look from
  side to side. It is decoration for assistive technology; the button around it
  is named "Dalil AI assistant".
- The assistant is called Dalil AI (`ASSISTANT_NAME` in `src/constants/agents.ts`).
  The helper uses that name everywhere: the button and the panel are named
  "Dalil AI assistant", the panel's header reads "Dalil AI" (not the name the
  agent has in CDF) and an empty chat says "Ask Dalil AI something.".
- The mascot introduces itself in a small speech bubble beside it, with a tail
  pointing at it: "Hi, I'm Dalil AI, your assistant". The bubble shows while the
  mascot is hovered or has keyboard focus, together with the wave, and goes when
  the pointer or focus leaves. It also shows once by itself, with the wave, about
  a second after the app opens, for about five seconds (longer if the pointer is
  on the mascot by then); it does not come back by itself afterwards. Opening
  the panel hides it, and it is never shown while the panel is open or on
  phone-width screens. With reduced motion it appears without the fade and the
  arm stays down.
- Choosing the button opens a panel that grows out of the corner, up to the
  full height of the corner (22rem while loading, 34rem for the chat, never taller
  than the window). The mascot flies up into the panel's header corner, small,
  so the panel uses the space it took; closing (the mascot, the close button or
  Escape) shrinks the panel away and the mascot flies back. Animations are
  skipped with reduced motion. The panel is a dialog that does not block the
  page behind it: keyboard focus moves into it when it is opened and returns to
  the mascot's button when it is closed. A panel that a reload or a shared link
  brings back open does not take focus.
- Whether the panel is open is host-synced with the rest of the screen
  (`isAssistantOpen`): a reload or a shared link brings back the panel open, and
  it stays open while the reader moves between assets and tabs. The chat inside
  it starts fresh after a reload (see below).
- The helper talks to one CDF agent only, the one with external ID
  `FOCUSED_AGENT_EXTERNAL_ID` (`src/constants/agents.ts`); other agents of the
  project are neither listed nor fetched. The panel looks up just that agent (`POST /ai/agents/byids`) when it
  is first opened, and keeps what it found while the app is open: loading
  shows "Loading assistant..."; a failed load shows "The assistant could not be
  loaded" with Retry and, under "Check access to the agents of this project,
  then try again.", the reason CDF gave (for example "Reason: Insufficient
  access rights. Required capabilities groupsAcl:LIST, projectsAcl:LIST not
  present on token (HTTP 403)"); if the project has no such agent it says "The assistant is
  not available in this project.". Once found, the chat opens by itself.
- The chat is shown in the same panel. It is not handed over to the Atlas panel in Fusion and works the same
  outside Fusion. A message box with the button shape (cut corners, lit bottom line;
  Enter sends, Shift+Enter adds a line, and the Enter that confirms a character
  being composed with an input method does not send), labelled "Message" above it, and a
  Send button sit under the conversation; while the agent answers the box
  cannot send and a thinking line shows: a spinner and a playful plant-floor phrase that
  changes every couple of seconds ("Reading the gauges...", "Checking the valves...").
  Screen readers hear "Thinking..." once. New chat
  starts the conversation over. An empty chat suggests four sample questions
  (for example "Which assets have high criticality?"); choosing one sends it and
  they disappear once the conversation has started. A microphone button next to
  Send dictates the question: while it is on it shows a stop sign instead of the microphone ("Stop dictation", pressed, with a light running around its outline)
  the spoken words are typed into the message box as they are recognised, after
  anything already typed; pressing it again or sending stops it, and so does
  editing the message by hand (the recogniser would otherwise overwrite the edit
  with its next words), after which the text can be changed freely before sending. It uses the browser's speech recognition in the browser's
  language, so it is hidden where the browser has none (for example Firefox),
  and in Chrome and Edge the audio is sent to the browser vendor's speech service.
  A blocked microphone shows "Microphone access is blocked. Allow it in the
  browser to dictate."; Fusion must allow the microphone for the app's frame. A failed answer shows "The agent could not
  answer" with the reason and keeps the question; "Retry" asks that question
  again without adding it to the conversation a second time.
- Each agent reply ends with a small copy icon button (its tooltip reads "Copy response"). It copies the reply's text, then shows a check
  ("Copied") for about two seconds; if the browser refuses the clipboard it shows "Could not copy". Your own
  questions have no copy icon.
- The conversation is kept while the app is open (it is not synced
  to the URL and is gone after a reload). Replies are shown as plain text.
- An agent that needs approval to run a tool cannot be answered: the chat says
  "This agent needs approval to run a tool, which this chat cannot give." Tools
  that run without approval work as usual.
- The agent is looked up and asked through the Agents API (`POST /ai/agents/byids`
  and `POST /ai/agents/chat`, beta) with the SDK client, following the conversation
  by the reply's cursor. The signed-in user needs access to the agents in the
  project. The mascot is the reusable `@adnoc/agent-mascot` workspace package
  (`packages/agent-mascot`, shared as source like `@flows/trend-chart`; its README
  says how another app uses it). It is five PNG layers in the package's `src/assets`
  (the robot at rest, the same robot with its arm raised up to the wrist, the
  raised hand by itself so it can turn at the wrist, its smiling
  eyes and its round thinking eyes), bundled with the app and served from the app itself,
  so `manifest.json` keeps `permissions.network` empty. Mock mode has no
  agent (see Mock mode).

## Shared state and look

- A disabled action that says why ("Show in P&ID", "Create case") shows the reason as a
  tooltip on hover and gives it to screen readers as the button's description. In the 3D
  callout, the register lookup, the details and the time series each show the shared loading
  notice, and a failure shows the shared alert with the reason and Retry ("The asset could not
  be looked up in the register.", "The time series could not be loaded."). A viewer that cannot
  start shows "3D view unavailable" with the reason and no Retry.
- The selected asset, the active tab, the register's search, the
  register's page and whether the assistant's panel is open are host-synced: they are restored
  from the Fusion `initialState` and pushed with `syncInternalState` on every
  change, so reloads and shared links open the same screen. Tab values are
  `PROPERTIES`, `EQUIPMENTS`, `TIMESERIES`, `NOTES` and `DOCUMENTS`; unknown or malformed state falls back to the
  register on the Properties tab. A failed sync is logged and does not block
  navigation.
- The topbar shows the white ADNOC Gas logo (the app name "Asset Passport" is
  shown instead if the image cannot load) and, when an asset is open, a
  breadcrumb: "Assets" (a button that returns to the register; it is the only
  way back, there is no separate back button), a separator, then the asset name (or its external ID while the
  name loads) as the current page, which is not clickable. The current page
  reads in the header's plain ink, without a glow. On its right side is the theme switch: one
  button that turns the app from dark to light and back, showing a sun in dark
  mode and a moon in light mode, labelled "Switch to light mode" or "Switch to
  dark mode".
- The app has a dark mode and a light mode, both with the control-room HUD
  look in the colours of the assistant's mascot. It opens in dark mode. The
  chosen mode is saved in the browser, so it is kept across reloads on that
  device; it is not part of the host-synced state, so a shared link opens in
  the reader's own mode. If the browser cannot save it, the switch still works
  for the visit.
  - Dark mode: the mascot's own royal blue on a navy mixed from that blue,
    with near-white text and blue-tinted quiet text and hairlines rather than
    grey ones.
  - Light mode: white panels on a page faintly tinted with the mascot's blue,
    navy text mixed from that blue, and the mascot's royal blue itself for
    lines, lit edges and primary buttons. Status and criticality pills keep
    their meaning with darker inks on pale fills.
  - In both modes: an engineering grid behind the page with a few short lights
    running along its lines, a kicker line above each page title, and gold
    trim like the band on the mascot's hat: a thin band under the topbar, the
    diamond and hairline of the page kicker, the bar in the top notch of
    the large panels and the dialogs, and the slanted bars of a dialog's
    vent. The topbar itself stays navy in both
    modes, because the logo is white.

## Mock mode

- `VITE_MOCK_MODE=true` (default `false`; see `.env.example`) serves dummy data
  instead of calling CDF, for local development outside Fusion. It skips the
  Fusion host connection, so no authentication is needed and the selected
  asset and tab are not synced to the URL.
- The dummy data lives in `src/__mocks__/` and answers the same requests the app
  sends (data model lookup, the paged `assets` query, the `asset` details query, the
  `equipment` list query, the `notes`, `documents` and `timeseries` queries, the counts of
  those lists (aggregate requests), the
  timeseries datapoints (smooth, deterministic dummy readings), note
  creation, document upload and deletion and the user profile) with CDF-shaped
  responses, so the real services and UI run unchanged. Notes and documents
  added in mock mode are kept in memory only; mock file links are local. With the flag off the app behaves exactly as before.
- The assistant has no mock mode: it needs a CDF project and the Fusion host. The
  mascot is still shown, and its panel says the assistant is not available.
- A banner states that the data is dummy data. The dummy data is loaded on
  demand and is not part of a build made without the flag.

## Design

- Build the UI from Aura components and Aura colour ramps (fjord, blue, sky,
  amber, red, green, dusk, mountain); no raw hex, with one exception: the
  mascot's royal blue, which no Aura ramp has, is defined once as
  `--mascot-blue`. The HUD theme lives in `src/styles.css`, where the palette
  tokens at the top carry the mascot's colours once for each mode: dark on
  `:root` and `.dark`, light on `:root:not(.dark)`. The rules below read those
  tokens (`--neon-*` for the palette, `--hud-*` for what a colour is used for:
  ink, lines, fills, tone pills, primary buttons, shadows), so a rule is
  written once and serves both modes. The mode is the `dark` class on `<html>`,
  the same switch Aura's own tokens follow. The topbar carries `dark` itself,
  which keeps it and everything in it on the dark palette.
  - Dark: the mascot's blue as it is for primary fills and glows, mixed into
    Aura's darkest fjord for the navy surfaces, and the same hue at a higher
    lightness for the accent used by text and lines (the blue itself is too
    dark to read on navy); sky for lit details, amber for the gold trim. The
    blue stays rich but not bright: surfaces hold about half the mascot's blue
    and the accent keeps at least 4.5:1 contrast on them.
  - Light: white surfaces and a page tint holding a little of the mascot's
    blue; the blue as it is for the accent, lines and primary fills (it reads
    on white at about 9:1); text in navy mixed from the blue and the darkest
    fjord; the deeper steps of sky, amber and red for coloured text and lines,
    each at 4.5:1 or more on the page. Tone pills use pale fills with the
    darkest inks of their ramp. The chart's series use the deeper steps of
    their hues so each line reads on white.
  - In both: Aura's neutral grey tokens for quiet text, hairlines and muted
    backgrounds are remapped to tints of the same blue. Gold is trim only; in
    the content amber still means a warning.

  Custom components live in `src/components/general/`.
- Panels (`HudPanel`) have cut corners, a lit gradient edge, a glow and a
  light that travels along the border. Tabs in a panel sit on a full-width
  header strip with a lit active tab. The register's table sits on a deeper
  shade than its panel, with the header row a shade deeper again (darker navy in dark mode, a blue-tinted white
  in light mode). The register's summary cards (`StatTile`) are
  notched panels, a control panel's outline: the four corners cut, a notch dipping into the top edge with the lit
  bar on its floor, and the lower left cut away, with a vent of four slanted bars standing in the gap. The tile's
  label heads it as a kicker with a diamond, a hairline runs from the label to the icon, and the figure sits under
  it, clear of the cut-away. Every other card takes the same outline, quietly. The large panels (the register's
  table, the asset page's tabs) have a shallow notch and a narrow cut-away that takes only the foot of the left
  side, with no vent. The cards inside them (properties, equipment, time series, notes, documents and their add
  rows) have it smaller again, with a faint edge and nothing lit. An empty state ("No notes yet", "No assets
  found") takes that same card outline, so it lines up with the cards it stands beside and follows its panel's
  shape. The register's pager is the foot of its table: a band as wide as the table, in the header row's tint
  and under the header row's line. On the band stands a console holding Previous, the page number and Next. Its
  sides are the buttons' own, straight with the top left corner cut; its foot is the band's foot, with no line
  or cut along the bottom. It is drawn on the band itself, as a hairline over a faint wash that both fade out
  towards the foot, rather than as a separate darker plate. Notices have a
  lit left bar and the buttons' own shape, two opposite corners cut (top left and bottom right); the chart's empty, error and no-access boxes do too. A page's kicker is a label row: a gold diamond, the label and a gold
  hairline that fades out. Tabs, pills, buttons and fields keep their own shape, two opposite corners cut. Type is Chakra Petch
  throughout, with
  Source Code Pro for IDs. Status and criticality pills use the same lit-tab look (cut
  corners, gradient fill, bright bottom line, capitals) with a colour taken
  from the data: Operating is blue, maintenance amber, other statuses grey;
  criticality A is red, B amber and C green. The register's Criticality column
  uses the same pill. Pills are small (22px high, 10px type). Text buttons (Add note, Retry, Previous, Next) have the pill look at
  their normal size. The page sits on
  `NeonStage` (grid, rings and short lights that run along the grid lines from one crossing to another, slowly and
  one or two at a time; they are decoration and are hidden with reduced motion).
- Every notice (load errors, the connection error, the mock-mode banner) uses
  one app-owned alert, `AppAlert`: a tinted, bordered row with an icon, an
  optional title, a message and an optional action. Variants are error,
  warning, info and success, taken from Aura's semantic colour tokens. Errors
  and warnings are announced as alerts; info and success as status.
- Load errors: every failed load (the register, an asset, its equipment, timeseries, notes, documents and
  existing files, a linked asset, the summary counts and the assistant) shows why it failed
  on a second, muted line under the hint, as "Reason: ...". The reason is the
  message of the failure: what CDF answered, followed by the HTTP status in
  brackets when there is one (the request ID the SDK appends is left out), or
  the app's own message when it could not find the data model or a view. When
  the failure carries no message the line is left out. Tokens and other
  credentials are never part of it.
- Toasts (short confirmations such as "1 document uploaded.") use the same
  glass, chamfered look and appear bottom-right; errors stay inline.
- Dialogs take the summary card's outline on the panels' own bright blue glass, with a lit cyan edge: four cut
  corners, a shallow notch in the top edge with a gold bar on its floor, and the foot of the left side cut away
  with the vent's four slanted bars, in gold, standing in the gap, however tall the dialog grows. Full-width
  dividers split it into a header (title), a body and a footer of actions. The title and the content keep the
  dialog's own padding, the same on the left as on the right; only what stands at the foot starts clear of the
  cut-away: the actions, or the content of a dialog that has none.
  Their close button and action buttons use the same pill shape and
  type as the rest of the app; a destructive action is the red pill.
- Stack panels on small screens without page overflow.
- Cards, tiles and page headers are still: they appear at once and nothing on them moves (no entrance, no sweeping
  scan line, no hover lift, no travelling border light, no pulsing dot). The motion on a page is the lights on the
  background grid, plus the agent helper.
- The agent helper's panel is a chamfered glass panel like the tooltips and toasts.

## CDF data and host

- Use the existing `CogniteSdkProvider` for authentication; never hardcode the
  project, base URL or token.
- Resolve the `Asset`, `Equipment`, `PI_Timeseries`, `Note` and `Document` views from the `dm_idi_asset_passport`
  data model (`sp-asset-passport`, version `1`, views inlined) at run time and query
  through `client.instances.query()` with TanStack Query. The tab badges are counted by the server
  through `client.instances.aggregate()` (a `count` of the nodes the list's filter matches), with the
  count's query key under the list's own so that whatever refreshes a list counts it again. Query keys include
  the project, data model, view and cursor or asset identity.
- What CDF and the host return is checked where it enters the app (Zod schemas in `src/schemas/`). A
  listed property that is not of the expected type fails the load, which shows the usual error with Retry,
  rather than appearing as a missing value. A note is checked the same way before it is written. The space,
  model, view and property names are kept in one place, `src/config/model.ts`.
- At most 15 requests to CDF run at once; further ones wait their turn in the order they were made.
- Throttled (429) and temporary gateway (502, 503, 504) responses are retried
  up to 3 times with exponential backoff and jitter, capped at 15 seconds, waiting at least as long as a
  `Retry-After` header asks when the failure carries one;
  other errors are shown at once.
- An unexpected rendering error shows "Something went wrong" with a Retry
  action instead of a blank page, on the same themed background as the rest of
  the app.
- The only writes are note and document instances in `sp-asset-passport-data`
  (and the file content of documents); never create views, spaces or
  containers. Document content is sent to a temporary upload link on a
  `cognitedata.com` storage host, and read through temporary download links
  on `cognitedata.com` hosts; the baseline Content Security Policy already
  allows both, and the PDF worker is bundled with the app, so
  `manifest.json` keeps `permissions.network` empty. The
  signed-in user needs `dataModelsAcl` read on
  `sp-asset-passport` and `sp-dm-idi-rmdm`, `dataModelInstancesAcl` read on
  the spaces holding the asset and equipment nodes, and `dataModelInstancesAcl`
  write on `sp-asset-passport-data`.

## Engineering and acceptance

- Follow `PROJECT_CONVENTIONS.md`.
- Mock CDF boundaries in tests; never require live services in automated tests.
- Run lint, type-check, build and tests before release.

## Out of scope

CDF writes other than adding, editing and deleting notes and uploading or deleting documents
(notes or documents on equipment or TFN row items,
renaming documents), search beyond the asset register (equipment, notes, documents), signals and time series,
SAP integration, health or risk scoring, reports, and P&ID drawings beyond showing a 3D asset on its P&IDs.
