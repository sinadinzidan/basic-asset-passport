import type { CaseSeries } from '../../../types/caseSeries';

type CaseSeriesNamesProps = {
  series: readonly CaseSeries[];
};

export function CaseSeriesNames({ series }: CaseSeriesNamesProps) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {series.map(({ key, name }) => (
        <li key={key}>{name}</li>
      ))}
    </ul>
  );
}
