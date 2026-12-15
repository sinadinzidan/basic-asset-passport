# Case schema

The app reads and writes cases through a `Case` view in the `dm_idi_asset_passport`
data model (`sp-asset-passport`, `v1`). Until the view is in the model, the Cases tab
shows "Cases could not be loaded" and creating a case fails with
"The Case view was not found in the dm_idi_asset_passport data model.".

To deploy it:

1. Create the `Case` container from `Case.Container.yaml`.
2. Create the `Case` view (`v1`) from `Case.View.yaml`.
3. Add `{ type: view, space: sp-asset-passport, externalId: Case, version: v1 }` to the
   `views` list of `dm_idi_asset_passport`, keeping the views already in it.

The files use the Cognite Toolkit layout and the same fields as the DMS API, so they can
be deployed with the Toolkit or sent to the API as they are. Cases are written to the
instance space `sp-asset-passport-data`, like notes, so users need write access to that
space and read access to the model.
