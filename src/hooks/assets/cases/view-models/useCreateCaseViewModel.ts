import { chartWindowOf, type ChartConfiguration } from '@flows/trend-chart';

import { formatCaseRange } from '../../../../lib/caseRange';
import { getTimeseriesKey, getTimeseriesName } from '../../../../lib/timeseriesProperties';
import type { AssetIdentifier, AssetInstanceDetails } from '../../../../types/asset';
import type { NewAssetCase } from '../../../../types/case';
import type { CaseDraft } from '../../../../types/caseDraft';
import { useSaveAssetCase } from '../useSaveAssetCase';

export function useCreateCaseViewModel(
  assetIdentifier: AssetIdentifier,
  series: readonly AssetInstanceDetails[],
  configuration: ChartConfiguration,
  nowMs: number,
) {
  const saveCase = useSaveAssetCase(assetIdentifier);

  const seriesByKey = new Map(
    series.map((timeseries) => [getTimeseriesKey(timeseries), timeseries]),
  );
  const shownSeries = configuration.series.flatMap(({ seriesId, isVisible }) => {
    const timeseries = seriesByKey.get(seriesId);

    return isVisible && timeseries ? [timeseries] : [];
  });
  const chartWindow = chartWindowOf(configuration, nowMs);
  const rangeStart = Date.parse(chartWindow.from);
  const rangeEnd = Date.parse(chartWindow.to);

  function toNewCase(draft: CaseDraft): NewAssetCase {
    return {
      ...draft,
      timeseries: shownSeries.map(({ space, externalId }) => ({ space, externalId })),
      rangeStart,
      rangeEnd,
    };
  }

  function canSave(draft: CaseDraft): boolean {
    return saveCase.canSave(toNewCase(draft));
  }

  function save(draft: CaseDraft, onSaved: () => void): void {
    saveCase.save(toNewCase(draft), onSaved);
  }

  return {
    series: shownSeries.map((timeseries) => ({
      key: getTimeseriesKey(timeseries),
      name: getTimeseriesName(timeseries),
    })),
    hasSeries: shownSeries.length > 0,
    rangeLabel: formatCaseRange(rangeStart, rangeEnd),
    isSaving: saveCase.isSaving,
    hasSaveFailed: saveCase.hasSaveFailed,
    saveErrorReason: saveCase.saveErrorReason,
    canSave,
    save,
    discardSaveError: saveCase.discardSaveError,
  };
}
