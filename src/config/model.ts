function fromEnvironment(value: string | undefined, fallback: string): string {
  return value !== undefined && value.trim() !== '' ? value.trim() : fallback;
}

export const MODEL = {
  space: fromEnvironment(import.meta.env.VITE_DM_SPACE, 'sp-asset-passport'),
  externalId: fromEnvironment(import.meta.env.VITE_DM_EXTERNAL_ID, 'Asset_Passport'),
  version: fromEnvironment(import.meta.env.VITE_DM_VERSION, '1'),
  instanceSpace: fromEnvironment(import.meta.env.VITE_DM_INSTANCE_SPACE, 'sp-asset-passport-data'),
  views: {
    asset: 'Asset',
    equipment: 'Equipment',
    timeseries: 'PI_Timeseries',
    note: 'Note',
    document: 'Document',
  },
  filesView: {
    space: 'sp-dm-idi-rmdm',
    externalId: 'Files',
    version: 'v1',
  },
  properties: {
    assetRelation: 'asset',
    asset: {
      name: 'name',
      description: 'description',
      plantName: 'plantName',
      status: 'flocStatus',
      criticality: 'abcIndicatorName',
    },
    note: {
      title: 'title',
      body: 'body',
      author: 'author',
      authorId: 'authorId',
      createdAt: 'createdAt',
    },
    document: {
      name: 'name',
      mimeType: 'mimeType',
      isUploaded: 'isUploaded',
      uploadedTime: 'uploadedTime',
    },
    files: {
      assets: 'assets',
    },
    timeseries: {
      assets: 'assets',
      type: 'type',
      unit: 'engunits',
      oweLimitMin: 'oweLimitMin',
      oweLimitMax: 'oweLimitMax',
      dleLimitMin: 'dleLimitMin',
      dleLimitMax: 'dleLimitMax',
      tripLimitMin: 'tripLimitMin',
      tripLimitMax: 'tripLimitMax',
    },
  },
} as const;
