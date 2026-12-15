import { describe, expect, it } from 'vitest';

import { MOCK_ASSETS } from '../mockAssetData';
import {
  makeMockDiagramRepository,
  makeMockDrawings,
  MOCK_DIAGRAM_FOLDER,
  MOCK_DIAGRAM_NOT_FOUND_MESSAGE,
} from '../mockAssetDiagrams';

const SERVED_SVGS = import.meta.glob<string>('../../../public/mock-diagrams/*.svg', {
  query: '?raw',
  import: 'default',
});

const FIRST_ASSET = toIdentifier(0);
const LEFT_OFF_ASSET = toIdentifier(6);

describe(makeMockDiagramRepository.name, () => {
  it('finds every drawing an asset is on, the overview first', async () => {
    const diagrams = await makeMockDiagramRepository().findAssetDiagrams([FIRST_ASSET]);

    expect(diagrams.map((diagram) => diagram.name)).toEqual([
      'P&ID 0001 · Utility overview',
      'P&ID G307 · North Plant process',
    ]);
    expect(diagrams[0]?.pages).toEqual([1]);
  });

  it('finds no drawing for an asset left off every P&ID', async () => {
    const diagrams = await makeMockDiagramRepository().findAssetDiagrams([LEFT_OFF_ASSET]);

    expect(diagrams).toEqual([]);
  });

  it('loads a drawing as an SVG with a box for each asset on it', async () => {
    // Arrange
    const repository = makeMockDiagramRepository();
    const [diagram] = await repository.findAssetDiagrams([FIRST_ASSET]);

    // Act
    const drawing = await repository.loadDiagram(diagram?.file ?? FIRST_ASSET);

    // Assert
    expect(drawing.source).toMatchObject({ type: 'url', mimeType: 'image/svg+xml' });
    expect(drawing.boxes.map((box) => box.asset.externalId)).toEqual([
      'FLOC-1001',
      'FLOC-1002',
      'FLOC-1003',
      'FLOC-1004',
    ]);
  });

  it('fails to load a drawing it does not have', async () => {
    await expect(
      makeMockDiagramRepository().loadDiagram({ space: 'x', externalId: 'y' }),
    ).rejects.toThrow(MOCK_DIAGRAM_NOT_FOUND_MESSAGE);
  });
});

describe(makeMockDrawings.name, () => {
  it('keeps every box on the page', () => {
    const boxes = makeMockDrawings().flatMap(({ drawing }) => drawing.boxes);

    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(1);
      expect(box.y + box.height).toBeLessThanOrEqual(1);
    }
  });

  it('escapes the drawing names in the SVG', () => {
    const [overview] = makeMockDrawings();

    expect(overview?.svg).toContain('P&amp;ID 0001');
  });

  it('serves each drawing from the mock P&ID folder, which holds its current SVG', async () => {
    for (const { diagram, drawing, svg } of makeMockDrawings()) {
      const fileName = `${diagram.file.externalId}.svg`;

      expect(drawing.source).toEqual({
        type: 'url',
        url: `/${MOCK_DIAGRAM_FOLDER}/${fileName}`,
        mimeType: 'image/svg+xml',
      });
      const loadServedSvg = SERVED_SVGS[`../../../public/${MOCK_DIAGRAM_FOLDER}/${fileName}`];

      expect(await loadServedSvg?.()).toBe(svg);
    }
  });
});

function toIdentifier(index: number) {
  const asset = MOCK_ASSETS[index];

  return { space: asset?.space ?? '', externalId: asset?.externalId ?? '' };
}
