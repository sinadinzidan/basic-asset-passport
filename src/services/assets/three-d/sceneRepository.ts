import type { NodeOrEdge, QueryRequest, ViewReference } from '@cognite/sdk';

import { SCENE_MODEL } from '../../../config/scene';
import { SCENE } from '../../../constants/threeD';
import { getInstanceKey } from '../../../lib/instanceKey';
import { sortScenesByName, toSceneCamera, toSceneModel } from '../../../lib/twin/sceneRules';
import { ScenePropertiesSchema, SceneRevisionPropertiesSchema } from '../../../schemas/twin';
import type { TwinScene, TwinSceneModel } from '../../../types/scene';
import type { SceneClient } from '../../../types/threeDContext';

export interface SceneRepository {
  listScenes(): Promise<TwinScene[]>;
}

const sceneView = (externalId: string): ViewReference => ({
  type: 'view',
  space: SCENE_MODEL.space,
  externalId,
  version: SCENE_MODEL.version,
});

const SCENE_VIEW = sceneView(SCENE_MODEL.views.scene);
const REVISION_VIEW = sceneView(SCENE_MODEL.views.revision);
const REQUIRED_VIEWS = [SCENE_VIEW, REVISION_VIEW];

const readView = (instance: NodeOrEdge, view: ViewReference): unknown =>
  instance.properties?.[view.space]?.[`${view.externalId}/${view.version}`];

const buildSceneQuery = (cursors: Record<string, string> | undefined): QueryRequest => ({
  with: {
    scenes: { nodes: { filter: { hasData: [SCENE_VIEW] } }, limit: SCENE.PAGE_LIMIT },
    sceneModels: {
      edges: {
        from: 'scenes',
        maxDistance: 1,
        direction: 'outwards',
        filter: {
          equals: {
            property: ['edge', 'type'],
            value: { space: SCENE_MODEL.space, externalId: SCENE_MODEL.modelEdgeType },
          },
        },
      },
      limit: SCENE.MODEL_PAGE_LIMIT,
    },
  },
  select: {
    scenes: { sources: [{ source: SCENE_VIEW, properties: [...SCENE_MODEL.sceneProperties] }] },
    sceneModels: {
      sources: [{ source: REVISION_VIEW, properties: [...SCENE_MODEL.revisionProperties] }],
    },
  },
  ...(cursors ? { cursors } : {}),
});

const nextPageCursor = (
  items: NodeOrEdge[] | undefined,
  cursor: string | undefined,
  limit: number,
): string | undefined => ((items?.length ?? 0) < limit ? undefined : cursor);

const toCursors = (step: string, cursor: string | undefined) =>
  cursor === undefined ? undefined : { [step]: cursor };

const readModelLink = (link: NodeOrEdge): [string, TwinSceneModel] | undefined => {
  if (!('startNode' in link)) {
    return undefined;
  }

  const properties = SceneRevisionPropertiesSchema.safeParse(readView(link, REVISION_VIEW));

  const model = properties.success
    ? toSceneModel(link.endNode.externalId, properties.data)
    : undefined;

  return model ? [getInstanceKey(link.startNode), model] : undefined;
};

const toScene = (scene: NodeOrEdge, models: TwinSceneModel[]): TwinScene => {
  const properties = ScenePropertiesSchema.parse(readView(scene, SCENE_VIEW));

  return {
    key: getInstanceKey(scene),
    instanceId: { space: scene.space, externalId: scene.externalId },
    name: properties.name ?? scene.externalId,
    models,
    camera: toSceneCamera(properties),
  };
};

class CdfSceneRepository implements SceneRepository {
  constructor(private readonly client: SceneClient) {}

  async listScenes(): Promise<TwinScene[]> {
    if (!(await this.hasSceneDataModel())) {
      return [];
    }

    const scenes: NodeOrEdge[] = [];
    const modelsByScene = new Map<string, TwinSceneModel[]>();
    let sceneCursor: string | undefined;

    do {
      const page = await this.client.instances.query(
        buildSceneQuery(toCursors('scenes', sceneCursor)),
      );

      scenes.push(...(page.items.scenes ?? []));
      this.collectModels(page.items.sceneModels, modelsByScene);
      let modelCursor = nextPageCursor(
        page.items.sceneModels,
        page.nextCursor?.sceneModels,
        SCENE.MODEL_PAGE_LIMIT,
      );

      while (modelCursor) {
        const modelPage = await this.client.instances.query(
          buildSceneQuery({ ...toCursors('scenes', sceneCursor), sceneModels: modelCursor }),
        );

        this.collectModels(modelPage.items.sceneModels, modelsByScene);

        modelCursor = nextPageCursor(
          modelPage.items.sceneModels,
          modelPage.nextCursor?.sceneModels,
          SCENE.MODEL_PAGE_LIMIT,
        );
      }

      sceneCursor = nextPageCursor(page.items.scenes, page.nextCursor?.scenes, SCENE.PAGE_LIMIT);
    } while (sceneCursor);

    return sortScenesByName(
      scenes.map((scene) => toScene(scene, modelsByScene.get(getInstanceKey(scene)) ?? [])),
    );
  }

  private async hasSceneDataModel(): Promise<boolean> {
    const { items } = await this.client.views.retrieve(
      REQUIRED_VIEWS.map(({ space, externalId, version }) => ({ space, externalId, version })),
    );

    return REQUIRED_VIEWS.every((view) =>
      items.some((found) => found.externalId === view.externalId),
    );
  }

  private collectModels(
    links: NodeOrEdge[] | undefined,
    modelsByScene: Map<string, TwinSceneModel[]>,
  ): void {
    for (const link of links ?? []) {
      const entry = readModelLink(link);

      if (entry) {
        const [sceneKey, model] = entry;
        const models = modelsByScene.get(sceneKey);

        if (models) {
          models.push(model);
        } else {
          modelsByScene.set(sceneKey, [model]);
        }
      }
    }
  }
}

export const createSceneRepository = (client: SceneClient): SceneRepository =>
  new CdfSceneRepository(client);
