import { describe, expect, it, vi } from 'vitest';

import { makeAssetListItem, makeAssetPage } from '../../../../__mocks__/assets';
import type { AssetIdentifier } from '../../../../types/asset';
import type { AssetDiagram, DiagramPages } from '../../../../types/assetDiagram';
import { createPlantDiagramService, type PlantDiagramDeps } from '../plantDiagrams';

const PUMP = makeAssetListItem({ space: 'plant', externalId: 'PUMP-1' });
const VALVE = makeAssetListItem({ space: 'plant', externalId: 'VALVE-1' });
const CAD_PUMP = { space: 'cad', externalId: 'PUMP-1' };

describe('listPlantDiagrams', () => {
  it("reads every page of the plant's assets and finds the P&IDs that show them or the 3D assets", async () => {
    // Arrange
    const deps = makeDeps();

    vi.mocked(deps.assetService.listAssets)
      .mockResolvedValueOnce(makeAssetPage([PUMP], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([VALVE]));

    // Act
    await createPlantDiagramService(deps).listPlantDiagrams('Ruwais', [CAD_PUMP, toId(PUMP)]);

    // Assert
    expect(deps.assetService.listAssets).toHaveBeenNthCalledWith(1, undefined, 1000, 'Ruwais');
    expect(deps.assetService.listAssets).toHaveBeenNthCalledWith(2, 'cursor-2', 1000, 'Ruwais');
    expect(deps.diagramRepository.findDiagramPages).toHaveBeenCalledWith([
      toId(PUMP),
      toId(VALVE),
      CAD_PUMP,
    ]);
  });

  it('looks up the P&IDs 1,000 assets at a time', async () => {
    const deps = makeDeps();
    const assets = Array.from({ length: 1001 }, (_value, index) => ({
      space: 'cad',
      externalId: `A-${index}`,
    }));

    await createPlantDiagramService(deps).listPlantDiagrams(undefined, assets);

    expect(deps.assetService.listAssets).not.toHaveBeenCalled();
    expect(deps.diagramRepository.findDiagramPages).toHaveBeenCalledTimes(2);
    expect(vi.mocked(deps.diagramRepository.findDiagramPages).mock.calls[1]?.[0]).toHaveLength(1);
  });

  it('merges the pages of a P&ID found in several batches and names the P&IDs once', async () => {
    const deps = makeDeps();
    const assets = Array.from({ length: 1001 }, (_value, index) => ({
      space: 'cad',
      externalId: `A-${index}`,
    }));

    vi.mocked(deps.diagramRepository.findDiagramPages)
      .mockResolvedValueOnce([pages('PID-0010', [2]), pages('PID-0002', [1])])
      .mockResolvedValueOnce([pages('PID-0010', [1, 2])]);

    await createPlantDiagramService(deps).listPlantDiagrams(undefined, assets);

    expect(deps.diagramRepository.nameDiagrams).toHaveBeenCalledTimes(1);
    expect(deps.diagramRepository.nameDiagrams).toHaveBeenCalledWith([
      pages('PID-0010', [1, 2]),
      pages('PID-0002', [1]),
    ]);
  });

  it('does not look up P&IDs when there are no assets', async () => {
    const deps = makeDeps();

    await expect(createPlantDiagramService(deps).listPlantDiagrams(undefined, [])).resolves.toEqual(
      [],
    );
    expect(deps.diagramRepository.findDiagramPages).not.toHaveBeenCalled();
  });

  it('propagates failures', async () => {
    const deps = makeDeps();

    vi.mocked(deps.diagramRepository.findDiagramPages).mockRejectedValue(new Error('429'));

    await expect(
      createPlantDiagramService(deps).listPlantDiagrams(undefined, [CAD_PUMP]),
    ).rejects.toThrow('429');
  });
});

function makeDeps(): PlantDiagramDeps {
  return {
    assetService: { listAssets: vi.fn(() => Promise.resolve(makeAssetPage([]))) },
    diagramRepository: {
      findDiagramPages: vi.fn(() => Promise.resolve([])),
      nameDiagrams: vi.fn((found: DiagramPages[]) => Promise.resolve(found.map(toDiagram))),
    },
  };
}

function pages(externalId: string, pageNumbers: number[]): DiagramPages {
  return { file: { space: 'files', externalId }, pages: pageNumbers };
}

function toDiagram({ file, pages: pageNumbers }: DiagramPages): AssetDiagram {
  return { key: `files:${file.externalId}`, file, name: file.externalId, pages: pageNumbers };
}

function toId({ space, externalId }: AssetIdentifier): AssetIdentifier {
  return { space, externalId };
}
