import { skipToken, useQuery } from '@tanstack/react-query';

import { DIAGRAM_QUERY_STALE_TIME_MS } from '../../../constants/diagrams';
import { toQueryState } from '../../../lib/queryState';
import type { AssetIdentifier } from '../../../types/asset';
import { useAssetClient } from '../useAssetClient';

import { useDiagramContext } from './useDiagramContext';

export function useDiagramDrawing(file: AssetIdentifier | undefined) {
  const { repository } = useDiagramContext();
  const { project } = useAssetClient();

  const query = useQuery({
    queryKey: ['diagram-drawing', project, file?.space, file?.externalId],
    queryFn: file ? () => repository.loadDiagram(file) : skipToken,
    staleTime: DIAGRAM_QUERY_STALE_TIME_MS,
  });

  return toQueryState(query);
}
