import {
  formatAssetSearchMessage,
  formatAssetInSceneMessage,
  formatAssetNotInSceneMessage,
  formatMappedPartsMessage,
  formatMoreFieldsMessage,
  formatNotInSceneMessage,
  formatOpenChartLabel,
  formatReadingAgeMessage,
  formatSceneSummaryMessage,
} from '../twinMessage';

describe(formatMoreFieldsMessage.name, () => {
  it('counts one field left off the card', () => {
    expect(formatMoreFieldsMessage(1)).toBe('+1 more field');
  });

  it('counts several fields left off the card', () => {
    expect(formatMoreFieldsMessage(4)).toBe('+4 more fields');
  });
});

describe(formatAssetSearchMessage.name, () => {
  it('says how many of the model assets are listed before a search', () => {
    expect(
      formatAssetSearchMessage({
        shownCount: 50,
        matchCount: 1240,
        assetCount: 1240,
        hasSearch: false,
        qualifier: 'contextualized',
      }),
    ).toBe('First 50 of 1,240 contextualized assets');
  });

  it('counts the model assets when all are listed', () => {
    expect(
      formatAssetSearchMessage({
        shownCount: 1,
        matchCount: 1,
        assetCount: 1,
        hasSearch: false,
        qualifier: 'contextualized',
      }),
    ).toBe('1 contextualized asset');
  });

  it('says how many matches are listed', () => {
    expect(
      formatAssetSearchMessage({
        shownCount: 50,
        matchCount: 70,
        assetCount: 1240,
        hasSearch: true,
        qualifier: 'contextualized',
      }),
    ).toBe('50 of 70 matches · 1,240 contextualized assets');
  });

  it('counts the matches when all are listed', () => {
    expect(
      formatAssetSearchMessage({
        shownCount: 1,
        matchCount: 1,
        assetCount: 1240,
        hasSearch: true,
        qualifier: 'contextualized',
      }),
    ).toBe('1 match · 1,240 contextualized assets');
  });
});

describe(formatMappedPartsMessage.name, () => {
  it('counts the mapped parts', () => {
    expect(formatMappedPartsMessage(1)).toBe('1 mapped part');
    expect(formatMappedPartsMessage(3)).toBe('3 mapped parts');
  });
});

describe(formatSceneSummaryMessage.name, () => {
  it('counts the models and assets of a scene', () => {
    expect(formatSceneSummaryMessage(2, 1234)).toBe('2 models · 1,234 assets');
  });

  it('names a single model and asset', () => {
    expect(formatSceneSummaryMessage(1, 1)).toBe('1 model · 1 asset');
  });
});

describe(formatNotInSceneMessage.name, () => {
  it('names the asset that is not in the open scene', () => {
    expect(formatNotInSceneMessage('Pump P-101')).toBe(
      'Pump P-101 is not contextualized in the open 3D scene.',
    );
  });
});

describe(formatAssetInSceneMessage.name, () => {
  it('names the asset and the scene it is shown in', () => {
    expect(formatAssetInSceneMessage('Pump P-101', 'Platform')).toBe('Pump P-101 in Platform');
  });
});

describe(formatAssetNotInSceneMessage.name, () => {
  it('names the asset and the scene it is missing from, and what to do', () => {
    expect(formatAssetNotInSceneMessage('Pump P-101', 'Platform')).toBe(
      'Pump P-101 is not in Platform. Pick another scene.',
    );
  });
});

describe(formatOpenChartLabel.name, () => {
  it('names the series that opens in the trend chart', () => {
    expect(formatOpenChartLabel('Discharge pressure')).toBe(
      'Open Discharge pressure in the trend chart',
    );
  });
});

describe(formatReadingAgeMessage.name, () => {
  const NOW = 1_800_000_000_000;

  it.each([
    [0, 'just now'],
    [59_000, 'just now'],
    [60_000, '1 min ago'],
    [29 * 60_000, '29 min ago'],
    [3_600_000, '1 h ago'],
    [5 * 3_600_000, '5 h ago'],
    [86_400_000, '1 d ago'],
    [3 * 86_400_000, '3 d ago'],
  ])('reads an age of %i ms as %s', (age, expected) => {
    expect(formatReadingAgeMessage(NOW - age, NOW)).toBe(expected);
  });

  it('treats a reading from the future as just now', () => {
    expect(formatReadingAgeMessage(NOW + 5000, NOW)).toBe('just now');
  });
});
