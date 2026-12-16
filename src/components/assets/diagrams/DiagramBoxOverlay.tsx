import { useEffect, useRef, type MouseEvent } from 'react';

import { DIAGRAM_SELECTED_ASSET_LABEL } from '../../../constants/diagrams';
import { PERCENT_FACTOR } from '../../../constants/number';
import type { AssetIdentifier } from '../../../types/asset';
import type { DiagramBox } from '../../../types/assetDiagram';

type DiagramBoxOverlayProps = {
  boxes: readonly DiagramBox[];
  page: number;
  isSelectedAsset: (asset: AssetIdentifier) => boolean;
  onBoxClick: (box: DiagramBox, anchor: Element) => void;
  shouldScrollToSelected?: boolean;
};

const SCROLL_OPTIONS: ScrollIntoViewOptions = { block: 'center', inline: 'center' };

export function DiagramBoxOverlay({
  boxes,
  page,
  isSelectedAsset,
  onBoxClick,
  shouldScrollToSelected = true,
}: DiagramBoxOverlayProps) {
  const selectedReference = useRef<HTMLButtonElement | null>(null);
  const pageBoxes = boxes.filter((box) => box.page === page);
  const firstSelectedKey = pageBoxes.find((box) => isSelectedAsset(box.asset))?.key;

  useEffect(() => {
    if (shouldScrollToSelected) selectedReference.current?.scrollIntoView(SCROLL_OPTIONS);
  }, [firstSelectedKey, page, shouldScrollToSelected]);

  function handleClick(event: MouseEvent<HTMLButtonElement>): void {
    const box = pageBoxes.find((candidate) => candidate.key === event.currentTarget.dataset.key);

    if (box) onBoxClick(box, event.currentTarget);
  }

  return (
    <div className="diagram-overlay">
      {pageBoxes.map((box) => {
        const isSelected = isSelectedAsset(box.asset);
        const name = box.text ?? box.asset.externalId;

        return (
          <button
            key={box.key}
            ref={box.key === firstSelectedKey ? selectedReference : undefined}
            type="button"
            data-key={box.key}
            aria-label={isSelected ? `${name}, ${DIAGRAM_SELECTED_ASSET_LABEL}` : name}
            aria-pressed={isSelected}
            className={isSelected ? 'diagram-box diagram-box--selected' : 'diagram-box'}
            style={{
              left: `${box.x * PERCENT_FACTOR}%`,
              top: `${box.y * PERCENT_FACTOR}%`,
              width: `${box.width * PERCENT_FACTOR}%`,
              height: `${box.height * PERCENT_FACTOR}%`,
            }}
            onClick={handleClick}
          />
        );
      })}
    </div>
  );
}
