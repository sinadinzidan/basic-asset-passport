export const CDM = {
  space: 'cdf_cdm',
  version: 'v1',
  views: {
    cadNode: 'CogniteCADNode',
    asset: 'CogniteAsset',
    describable: 'CogniteDescribable',
  },
  containerSpace: 'cdf_cdm_3d',
  containers: {
    cadNode: 'CogniteCADNode',
    object3D: 'Cognite3DObject',
  },
  revisionExternalIdPrefix: 'cog_3d_revision_',
  instanceExternalIdProperty: ['node', 'externalId'],
  properties: {
    cadNode: {
      object3D: 'object3D',
      cadNodeReference: 'cadNodeReference',
      revisions: 'revisions',
      treeIndexes: 'treeIndexes',
      subTreeSizes: 'subTreeSizes',
    },
    asset: {
      name: 'name',
      description: 'description',
      tags: 'tags',
      aliases: 'aliases',
      object3D: 'object3D',
    },
  },
} as const;
