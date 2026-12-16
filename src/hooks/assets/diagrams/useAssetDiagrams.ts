import { useQuery } from '@tanstack/react-query';

import { DIAGRAM_QUERY_STALE_TIME_MS } from '../../../constants/diagrams';
import { getInstanceKey } from '../../../lib/instanceKey';
import { toQueryState } from '../../../lib/queryState';
import type { AssetIdentifier } from '../../../types/asset';
import { useAssetClient } from '../useAssetClient';

import { useDiagramContext } from './useDiagramContext';

export function getAssetDiagramsQueryKey(project: string, assets: AssetIdentifier[]) {
  return ['asset-diagrams', project, ...assets.map(getInstanceKey)];
}

export function useAssetDiagrams(assets: AssetIdentifier[]) {
  const { repository } = useDiagramContext();
  const { project } = useAssetClient();

  const query = useQuery({
    queryKey: getAssetDiagramsQueryKey(project, assets),
    queryFn: () => repository.findAssetDiagrams(assets),
    staleTime: DIAGRAM_QUERY_STALE_TIME_MS,
  });

  return toQueryState(query);
}
