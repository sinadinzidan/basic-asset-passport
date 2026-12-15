import { describe, expect, it } from 'vitest';

import { makeInstanceDetails } from '../../__mocks__/assets';
import { getAssetFacts, getPropertyValue } from '../assetProperties';

describe(getPropertyValue.name, () => {
  it('returns the value of the matching property', () => {
    const instance = makeInstanceDetails();

    expect(getPropertyValue(instance, 'plantId')).toBe('G307');
  });

  it('returns undefined when the property is missing', () => {
    const instance = makeInstanceDetails();

    expect(getPropertyValue(instance, 'unknown')).toBeUndefined();
  });

  it('returns undefined when there is no instance', () => {
    expect(getPropertyValue(undefined, 'name')).toBeUndefined();
  });
});

describe(getAssetFacts.name, () => {
  it('lists the functional location, then the shown properties in the given order', () => {
    const instance = makeInstanceDetails({
      properties: [
        { identifier: 'description', label: 'Description', value: 'Pump' },
        { identifier: 'plantName', label: 'Plant', value: 'North' },
      ],
    });

    expect(getAssetFacts(ASSET, instance, ['plantName', 'description'])).toEqual([
      { identifier: 'externalId', label: 'Functional location', value: 'FLOC-1' },
      { identifier: 'plantName', label: 'Plant', value: 'North' },
      { identifier: 'description', label: 'Description', value: 'Pump' },
    ]);
  });

  it('lists only the functional location while the details are not read', () => {
    expect(getAssetFacts(ASSET, undefined, ['plantName'])).toEqual([
      { identifier: 'externalId', label: 'Functional location', value: 'FLOC-1' },
    ]);
  });
});

const ASSET = { space: 'reg', externalId: 'FLOC-1' };
