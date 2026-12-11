import { IconCube3dSphere } from '@tabler/icons-react';
import type { MouseEvent } from 'react';

import { SHOW_IN_THREE_D_LABEL } from '../../constants/threeD';
import { useNavigationState } from '../../hooks/general/useNavigationState';
import type { AssetIdentifier } from '../../types/asset';
import { IconActionButton } from '../general';

type ShowInThreeDButtonProps = {
  asset: AssetIdentifier;
};

export function ShowInThreeDButton({ asset }: ShowInThreeDButtonProps) {
  const showAssetInThreeD = useNavigationState((store) => store.actions.showAssetInThreeD);

  function handleClick(event: MouseEvent<HTMLButtonElement>): void {
    event.stopPropagation();
    showAssetInThreeD({ space: asset.space, externalId: asset.externalId });
  }

  return (
    <IconActionButton
      label={SHOW_IN_THREE_D_LABEL}
      icon={<IconCube3dSphere aria-hidden className="size-4" />}
      onClick={handleClick}
    />
  );
}
