import {
  formatChildAssetCount,
  formatChildAssetsToggleLabel,
  formatCriticalityPinLabel,
  formatFindingAssetMessage,
  formatNoAssetMatchMessage,
  formatAssetInSceneMessage,
  formatAssetNotInSceneMessage,
  formatNotInSceneMessage,
  formatOpenChartLabel,
  formatReadingAgeMessage,
  formatSceneSummaryMessage,
} from '../twinMessage';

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

describe(formatNoAssetMatchMessage.name, () => {
  it('quotes the trimmed search', () => {
    expect(formatNoAssetMatchMessage(' pump ')).toBe('No assets match “pump”.');
  });
});

describe(formatFindingAssetMessage.name, () => {
  it('names the asset it is looking for', () => {
    expect(formatFindingAssetMessage('Pump 1')).toBe('Finding Pump 1 in the 3D scene…');
  });
});

describe(formatChildAssetsToggleLabel.name, () => {
  it('offers to show the children of a collapsed asset', () => {
    expect(formatChildAssetsToggleLabel('Pump station', false)).toBe(
      'Show child assets of Pump station',
    );
  });

  it('offers to hide the children of an expanded asset', () => {
    expect(formatChildAssetsToggleLabel('Pump station', true)).toBe(
      'Hide child assets of Pump station',
    );
  });
});

describe(formatChildAssetCount.name, () => {
  it('names one child asset', () => {
    expect(formatChildAssetCount(1)).toBe('1 child asset');
  });

  it('names several child assets', () => {
    expect(formatChildAssetCount(3)).toBe('3 child assets');
  });
});

describe(formatCriticalityPinLabel.name, () => {
  it('names the asset and its criticality', () => {
    expect(formatCriticalityPinLabel('Feed pump', 'A - High criticality')).toBe(
      'Open Feed pump, A - High criticality',
    );
  });
});
