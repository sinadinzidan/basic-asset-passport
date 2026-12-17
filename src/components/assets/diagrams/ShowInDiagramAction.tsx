import { IconSchema } from '@tabler/icons-react';
import { lazy, Suspense } from 'react';

import { SHOW_IN_DIAGRAM_LABEL } from '../../../constants/diagrams';
import { useThreeDDiagramViewModel } from '../../../hooks/assets/diagrams/view-models/useThreeDDiagramViewModel';
import { cn } from '../../../lib/utils';
import type { AssetIdentifier } from '../../../types/asset';
import { ActionHint, GeneralButton } from '../../general';

const AssetDiagramDialog = lazy(() =>
  import('./AssetDiagramDialog').then((module) => ({ default: module.AssetDiagramDialog })),
);

type ShowInDiagramActionProps = {
  assets: AssetIdentifier[];
  assetName: string;
  className?: string;
};

export function ShowInDiagramAction({ assets, assetName, className }: ShowInDiagramActionProps) {
  const diagram = useThreeDDiagramViewModel(assets);

  return (
    <>
      <ActionHint hint={diagram.hint} className={cn('w-full', className)}>
        {(hintId) => (
          <GeneralButton
            type="button"
            variant="outline"
            disabled={!diagram.canShow}
            aria-busy={diagram.isLookingUp}
            aria-describedby={hintId}
            onClick={diagram.open}
            className="w-full"
          >
            <IconSchema aria-hidden className="size-4" />
            {SHOW_IN_DIAGRAM_LABEL}
          </GeneralButton>
        )}
      </ActionHint>
      {diagram.isOpen ? (
        <Suspense fallback={null}>
          <AssetDiagramDialog assetName={assetName} diagram={diagram} />
        </Suspense>
      ) : null}
    </>
  );
}
