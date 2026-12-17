import { describe, expect, it } from 'vitest';

import {
  CadNodePropertiesSchema,
  DescribablePropertiesSchema,
  LinkedAssetPropertiesSchema,
} from '../twin';

const REVISION = { space: 'cdf_cdm_3d', externalId: 'cog_3d_revision_11' };
const OBJECT = { space: 'energy_instances', externalId: 'object-60' };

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
  it('reads a name that is not text as none', () => {
    expect(DescribablePropertiesSchema.parse({ name: 42 }).name).toBeNull();
  });

  it('keeps the text tags and aliases and reads a blank name as none', () => {
    const properties = DescribablePropertiesSchema.parse({
      name: '   ',
      description: '',
      tags: ['P-201A', 4],
      aliases: 'pump',
    });

    expect(properties).toEqual({ name: null, description: '', tags: ['P-201A'], aliases: [] });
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
