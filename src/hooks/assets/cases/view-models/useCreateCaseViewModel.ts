import { chartWindowOf, type ChartConfiguration } from '@flows/trend-chart';

import { isNewAssetCaseValid } from '../../../../lib/caseInput';
import { formatCaseRange } from '../../../../lib/caseRange';
import { getTimeseriesKey, getTimeseriesName } from '../../../../lib/timeseriesProperties';
import type { AssetIdentifier, AssetInstanceDetails } from '../../../../types/asset';
import type { NewAssetCase } from '../../../../types/case';
import type { CaseDraft } from '../../../../types/caseDraft';
import { useAddAssetCase } from '../useAddAssetCase';

export function useCreateCaseViewModel(
  assetIdentifier: AssetIdentifier,
  series: readonly AssetInstanceDetails[],
  configuration: ChartConfiguration,
  nowMs: number,
) {
  const { addCase, isAdding, error, discardError } = useAddAssetCase(assetIdentifier);

  const seriesByKey = new Map(
    series.map((timeseries) => [getTimeseriesKey(timeseries), timeseries]),
  );
  const shownSeries = configuration.series.flatMap(({ seriesId, isVisible }) => {
    const timeseries = seriesByKey.get(seriesId);

    return isVisible && timeseries ? [timeseries] : [];
  });
  const window = chartWindowOf(configuration, nowMs);
  const rangeStart = Date.parse(window.from);
  const rangeEnd = Date.parse(window.to);

  function toNewCase(draft: CaseDraft): NewAssetCase {
    return {
      ...draft,
      timeseries: shownSeries.map(({ space, externalId }) => ({ space, externalId })),
      rangeStart,
      rangeEnd,
    };
  }

  function canSave(draft: CaseDraft): boolean {
    return isNewAssetCaseValid(toNewCase(draft)) && !isAdding;
  }

  function save(draft: CaseDraft, onSaved: () => void): void {
    if (!canSave(draft)) return;

    void addCase(toNewCase(draft)).then(onSaved, () => undefined);
  }

  return {
    seriesNames: shownSeries.map(getTimeseriesName),
    hasSeries: shownSeries.length > 0,
    rangeLabel: formatCaseRange(rangeStart, rangeEnd),
    isSaving: isAdding,
    saveErrorMessage: error?.message ?? null,
    canSave,
    save,
    discardSaveError: discardError,
  };
}
