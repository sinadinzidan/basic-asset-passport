import { PLANT_ASSET_MAX_PAGES, PLANT_DIAGRAM_BATCH_SIZE } from '../../../constants/diagrams';
import { getInstanceKey } from '../../../lib/instanceKey';
import type { AssetIdentifier } from '../../../types/asset';
import type { AssetDiagram, DiagramPages } from '../../../types/assetDiagram';
import type { AssetService } from '../asset';

import type { AssetDiagramRepository } from './assetDiagramRepository';

export interface PlantDiagramService {
  listPlantDiagrams(
    plantName: string | undefined,
    sceneAssets: AssetIdentifier[],
  ): Promise<AssetDiagram[]>;
}

export type PlantDiagramDeps = {
  assetService: Pick<AssetService, 'listAssets'>;
  diagramRepository: Pick<AssetDiagramRepository, 'findDiagramPages' | 'nameDiagrams'>;
};

class CdfPlantDiagramService implements PlantDiagramService {
  constructor(private readonly deps: PlantDiagramDeps) {}

  listPlantDiagrams = async (
    plantName: string | undefined,
    sceneAssets: AssetIdentifier[],
  ): Promise<AssetDiagram[]> => {
    const plantAssets = plantName ? await this.listPlantAssets(plantName) : [];
    const assets = uniqueAssets([...plantAssets, ...sceneAssets]);
    const diagrams = new Map<string, DiagramPages>();

    for (let start = 0; start < assets.length; start += PLANT_DIAGRAM_BATCH_SIZE) {
      const found = await this.deps.diagramRepository.findDiagramPages(
        assets.slice(start, start + PLANT_DIAGRAM_BATCH_SIZE),
      );

      found.forEach((diagram) => {
        const key = getInstanceKey(diagram.file);

        diagrams.set(key, mergePages(diagrams.get(key), diagram));
      });
    }

    return this.deps.diagramRepository.nameDiagrams([...diagrams.values()]);
  };

  private async listPlantAssets(plantName: string): Promise<AssetIdentifier[]> {
    const assets: AssetIdentifier[] = [];
    let cursor: string | undefined;

    for (let page = 0; page < PLANT_ASSET_MAX_PAGES; page += 1) {
      const result = await this.deps.assetService.listAssets(
        cursor,
        PLANT_DIAGRAM_BATCH_SIZE,
        plantName,
      );

      assets.push(...result.items.map(({ space, externalId }) => ({ space, externalId })));
      cursor = result.nextCursor ?? undefined;

      if (!cursor) break;
    }

    return assets;
  }
}

export function createPlantDiagramService(deps: PlantDiagramDeps): PlantDiagramService {
  return new CdfPlantDiagramService(deps);
}

function uniqueAssets(assets: AssetIdentifier[]): AssetIdentifier[] {
  return [...new Map(assets.map((asset) => [getInstanceKey(asset), asset])).values()];
}

function mergePages(known: DiagramPages | undefined, found: DiagramPages): DiagramPages {
  if (!known) return found;

  const pages = [...new Set([...known.pages, ...found.pages])].sort((left, right) => left - right);

  return { ...known, pages };
}
