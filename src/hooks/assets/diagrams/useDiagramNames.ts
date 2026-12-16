import { skipToken, useQuery } from '@tanstack/react-query';

import { DIAGRAM_QUERY_STALE_TIME_MS } from '../../../constants/diagrams';
import { getInstanceKey } from '../../../lib/instanceKey';
import { toQueryState } from '../../../lib/queryState';
import type { TwinCanvasDiagram } from '../../../types/navigation';
import { useAssetClient } from '../useAssetClient';

import { useDiagramContext } from './useDiagramContext';

export function useDiagramNames(diagrams: TwinCanvasDiagram[]) {
  const { repository } = useDiagramContext();
  const { project } = useAssetClient();

  const query = useQuery({
    queryKey: ['diagram-names', project, ...diagrams.map(getInstanceKey)],
    queryFn:
      diagrams.length > 0
        ? () =>
            repository.nameDiagrams(
              diagrams.map(({ space, externalId, pages }) => ({
                file: { space, externalId },
                pages,
              })),
            )
        : skipToken,
    staleTime: DIAGRAM_QUERY_STALE_TIME_MS,
  });

  return toQueryState(query);
}
