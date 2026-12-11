import {
  ASSETS_EMPTY_DESCRIPTION,
  ASSETS_EMPTY_TITLE,
  ASSETS_NO_MATCH_TITLE,
} from '../../constants/assets';
import { formatNoAssetsAtSiteMessage, formatNoMatchingAssetsMessage } from '../../lib/assetMessage';
import { EmptyStateMessage } from '../general';

type AssetTableEmptyStateProps = {
  searchQuery: string;
  site?: string;
};

export function AssetTableEmptyState({ searchQuery, site = '' }: AssetTableEmptyStateProps) {
  if (searchQuery !== '') {
    return (
      <div role="row">
        <div role="gridcell">
          <EmptyStateMessage
            title={ASSETS_NO_MATCH_TITLE}
            description={formatNoMatchingAssetsMessage(searchQuery, site)}
          />
        </div>
      </div>
    );
  }

  if (site !== '') {
    return (
      <div role="row">
        <div role="gridcell">
          <EmptyStateMessage
            title={ASSETS_NO_MATCH_TITLE}
            description={formatNoAssetsAtSiteMessage(site)}
          />
        </div>
      </div>
    );
  }

  return (
    <div role="row">
      <div role="gridcell">
        <EmptyStateMessage title={ASSETS_EMPTY_TITLE} description={ASSETS_EMPTY_DESCRIPTION} />
      </div>
    </div>
  );
}
