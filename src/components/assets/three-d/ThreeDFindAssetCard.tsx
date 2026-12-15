import { IconCube, IconSearch } from '@tabler/icons-react';

import {
  CLOSE_FIND_ASSET_LABEL,
  FIND_ASSET_LABEL,
  OPEN_ASSET_LABEL,
} from '../../../constants/threeD';
import { FindAssetStatus } from '../../../enums/findAssetStatus';
import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import { formatFindingAssetMessage, formatNotInSceneMessage } from '../../../lib/twin/twinMessage';
import type { AssetIdentifier } from '../../../types/asset';
import { GeneralButton, LoadingNotice } from '../../general';
import { ShowInDiagramAction } from '../diagrams/ShowInDiagramAction';

type ThreeDFindAssetCardProps = {
  asset: AssetIdentifier;
  name: string;
  status: FindAssetStatus;
  onOpenAsset: () => void;
  onClose: () => void;
};

export function ThreeDFindAssetCard({
  asset,
  name,
  status,
  onOpenAsset,
  onClose,
}: ThreeDFindAssetCardProps) {
  if (status === FindAssetStatus.FINDING) {
    return (
      <div role="status" aria-label={FIND_ASSET_LABEL} className="pointer-events-auto">
        <LoadingNotice
          message={formatFindingAssetMessage(name)}
          variant={LoadingNoticeVariant.CARD}
        />
      </div>
    );
  }

  return (
    <article
      aria-label={FIND_ASSET_LABEL}
      className="data-card data-card--solid pointer-events-auto flex w-full max-w-[26rem] flex-col"
    >
      <header className="data-card__header twin-callout__header">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="icon-chip size-9">
            <IconCube className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col">
            <h3 className="font-display min-w-0 break-words text-base font-semibold tracking-wide">
              {name}
            </h3>
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <IconSearch aria-hidden className="size-4 shrink-0" />
              {formatNotInSceneMessage(name)}
            </p>
          </div>
        </div>
      </header>
      <footer className="grid grid-cols-2 gap-2 px-4 py-3">
        <ShowInDiagramAction assets={[asset]} assetName={name} className="col-span-2" />
        <GeneralButton type="button" onClick={onOpenAsset} className="w-full">
          {OPEN_ASSET_LABEL}
        </GeneralButton>
        <GeneralButton type="button" variant="outline" onClick={onClose} className="w-full">
          {CLOSE_FIND_ASSET_LABEL}
        </GeneralButton>
      </footer>
    </article>
  );
}
