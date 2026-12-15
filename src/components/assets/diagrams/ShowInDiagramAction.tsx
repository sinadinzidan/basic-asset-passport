import { IconSchema } from '@tabler/icons-react';
import { lazy, Suspense } from 'react';

import { SHOW_IN_DIAGRAM_LABEL } from '../../../constants/diagrams';
import { useThreeDDiagramViewModel } from '../../../hooks/assets/diagrams/view-models/useThreeDDiagramViewModel';
import type { AssetIdentifier } from '../../../types/asset';
import { GeneralButton } from '../../general';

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
      <GeneralButton
        type="button"
        variant="outline"
        disabled={!diagram.canShow}
        aria-busy={diagram.isLookingUp}
        title={diagram.hint}
        onClick={diagram.open}
        className={className ? `w-full ${className}` : 'w-full'}
      >
        <IconSchema aria-hidden className="size-4" />
        {SHOW_IN_DIAGRAM_LABEL}
      </GeneralButton>
      {diagram.isOpen ? (
        <Suspense fallback={null}>
          <AssetDiagramDialog
            assetName={assetName}
            diagrams={diagram.diagrams}
            activeKey={diagram.activeKey}
            title={diagram.title}
            page={diagram.page}
            drawing={diagram.drawing}
            isLoadingDrawing={diagram.isLoadingDrawing}
            drawingError={diagram.drawingError}
            fileClient={diagram.fileClient}
            isSelectedAsset={diagram.isSelectedAsset}
            onRetry={diagram.retryDrawing}
            onDiagramChange={diagram.changeDiagram}
            onPageChange={diagram.changePage}
            onOpenAsset={diagram.openAsset}
            onClose={diagram.close}
          />
        </Suspense>
      ) : null}
    </>
  );
}
