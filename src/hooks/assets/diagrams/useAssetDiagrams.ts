import { useQuery } from '@tanstack/react-query';

import { DIAGRAM_QUERY_STALE_TIME_MS } from '../../../constants/diagrams';
import { getInstanceKey } from '../../../lib/instanceKey';
import { toQueryState } from '../../../lib/queryState';
import type { AssetIdentifier } from '../../../types/asset';
import { useAssetClient } from '../useAssetClient';

import { useDiagramContext } from './useDiagramContext';

export function useAssetDiagrams(assets: AssetIdentifier[]) {
  const { repository } = useDiagramContext();
  const { project } = useAssetClient();

  const query = useQuery({
    queryKey: ['asset-diagrams', project, ...assets.map(getInstanceKey)],
    queryFn: () => repository.findAssetDiagrams(assets),
    staleTime: DIAGRAM_QUERY_STALE_TIME_MS,
  });

  return toQueryState(query);
}
