import { IconFilePlus } from '@tabler/icons-react';

import { formatAddDiagramsLabel } from '../../../constants/diagrams';
import { TwinCanvas } from '../../../enums/twinCanvas';
import { useAddAssetDiagramsViewModel } from '../../../hooks/assets/diagrams/view-models/useAddAssetDiagramsViewModel';
import { useNavigationState } from '../../../hooks/general/useNavigationState';
import type { AssetIdentifier } from '../../../types/asset';
import { IconActionButton } from '../../general';

type AddAssetDiagramsButtonProps = {
  asset: AssetIdentifier;
  name: string;
};

export function AddAssetDiagramsButton(props: AddAssetDiagramsButtonProps) {
  const isPidCanvas = useNavigationState(
    (store) => store.navigationState.twinCanvas === TwinCanvas.PID,
  );

  return isPidCanvas ? <AddAssetDiagramsAction {...props} /> : null;
}

function AddAssetDiagramsAction({ asset, name }: AddAssetDiagramsButtonProps) {
  const { isAdding, add } = useAddAssetDiagramsViewModel(asset, name);

  function handleClick(): void {
    void add();
  }

  return (
    <IconActionButton
      label={formatAddDiagramsLabel(name)}
      icon={<IconFilePlus aria-hidden className="size-4" />}
      isDisabled={isAdding}
      onClick={handleClick}
      className="mr-3 self-center"
    />
  );
}
