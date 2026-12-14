import { describe, expect, it } from 'vitest';

import {
  CadNodePropertiesSchema,
  DescribablePropertiesSchema,
  InstanceReferenceSchema,
  LinkedAssetPropertiesSchema,
} from '../twin';

const REVISION = { space: 'cdf_cdm_3d', externalId: 'cog_3d_revision_11' };
const OBJECT = { space: 'energy_instances', externalId: 'object-60' };

describe('InstanceReferenceSchema', () => {
  it('keeps only the space and external id', () => {
    expect(InstanceReferenceSchema.parse({ ...OBJECT, version: 3 })).toEqual(OBJECT);
  });

  it('refuses a reference without an external id', () => {
    expect(InstanceReferenceSchema.safeParse({ space: OBJECT.space }).success).toBe(false);
  });
});

describe('CadNodePropertiesSchema', () => {
  it('reads the node id from its text reference and keeps each revision at its position', () => {
    const properties = CadNodePropertiesSchema.parse({
      object3D: OBJECT,
      cadNodeReference: '60',
      revisions: ['not a reference', REVISION],
      treeIndexes: [7, 100],
      subTreeSizes: [1, 10],
    });

    expect(properties.cadNodeReference).toBe(60);
    expect(properties.revisions).toEqual([undefined, REVISION]);
  });

  it('refuses a node without a whole-number node reference', () => {
    expect(
      CadNodePropertiesSchema.safeParse({ object3D: OBJECT, cadNodeReference: 'node-60' }).success,
    ).toBe(false);
  });

  it('reads missing lists as empty', () => {
    const properties = CadNodePropertiesSchema.parse({ object3D: OBJECT, cadNodeReference: 60 });

    expect(properties.revisions).toEqual([]);
    expect(properties.treeIndexes).toEqual([]);
  });
});

describe('DescribablePropertiesSchema', () => {
  it('keeps the text tags and aliases and reads a blank name as none', () => {
    const properties = DescribablePropertiesSchema.parse({
      name: '   ',
      description: '',
      tags: ['P-201A', 4],
      aliases: 'pump',
    });

    expect(properties).toEqual({ name: undefined, description: '', tags: ['P-201A'], aliases: [] });
  });

  it('refuses properties that are not a record', () => {
    expect(DescribablePropertiesSchema.safeParse('VPH-23-PA-001').success).toBe(false);
  });
});

describe('LinkedAssetPropertiesSchema', () => {
  it('refuses an asset with no 3D object', () => {
    expect(LinkedAssetPropertiesSchema.safeParse({ name: 'Pump' }).success).toBe(false);
  });
});
