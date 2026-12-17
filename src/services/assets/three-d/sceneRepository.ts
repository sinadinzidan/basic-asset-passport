import type { NodeOrEdge, QueryRequest, ViewReference } from '@cognite/sdk';

import { SCENE_MODEL } from '../../../config/scene';
import { EDGE_TYPE_PROPERTY } from '../../../constants/cdfApi';
import { SCENE } from '../../../constants/threeD';
import { getInstanceKey } from '../../../lib/instanceKey';
import { nextPageCursor, toCursors } from '../../../lib/queryCursors';
import { sortScenesByName, toSceneCamera, toSceneModel } from '../../../lib/twin/sceneRules';
import { ScenePropertiesSchema, SceneRevisionPropertiesSchema } from '../../../schemas/twin';
import type { TwinScene, TwinSceneModel } from '../../../types/scene';
import type { SceneClient } from '../../../types/threeDContext';
import { getNodeViewProperties, toViewReference } from '../viewHelpers';

export interface SceneRepository {
  listScenes(): Promise<TwinScene[]>;
}

const SCENE_RESULT = 'scenes';
const SCENE_MODEL_RESULT = 'sceneModels';

const sceneView = (externalId: string): ViewReference =>
  toViewReference({ space: SCENE_MODEL.space, externalId, version: SCENE_MODEL.version });

const SCENE_VIEW = sceneView(SCENE_MODEL.views.scene);
const REVISION_VIEW = sceneView(SCENE_MODEL.views.revision);
const REQUIRED_VIEWS = [SCENE_VIEW, REVISION_VIEW];

const buildSceneQuery = (cursors: Record<string, string> | undefined): QueryRequest => ({
  with: {
    [SCENE_RESULT]: { nodes: { filter: { hasData: [SCENE_VIEW] } }, limit: SCENE.PAGE_LIMIT },
    [SCENE_MODEL_RESULT]: {
      edges: {
        from: SCENE_RESULT,
        maxDistance: 1,
        direction: 'outwards',
        filter: {
          equals: {
            property: EDGE_TYPE_PROPERTY,
            value: { space: SCENE_MODEL.space, externalId: SCENE_MODEL.modelEdgeType },
          },
        },
      },
      limit: SCENE.MODEL_PAGE_LIMIT,
    },
  },
  select: {
    [SCENE_RESULT]: {
      sources: [{ source: SCENE_VIEW, properties: [...SCENE_MODEL.sceneProperties] }],
    },
    [SCENE_MODEL_RESULT]: {
      sources: [{ source: REVISION_VIEW, properties: [...SCENE_MODEL.revisionProperties] }],
    },
  },
  ...(cursors ? { cursors } : {}),
});

const readModelLink = (link: NodeOrEdge): [string, TwinSceneModel] | undefined => {
  if (!('startNode' in link)) {
    return undefined;
  }

  const properties = SceneRevisionPropertiesSchema.safeParse(
    getNodeViewProperties(link, REVISION_VIEW),
  );

  const model = properties.success
    ? toSceneModel(link.endNode.externalId, properties.data)
    : undefined;

  return model ? [getInstanceKey(link.startNode), model] : undefined;
};

const toScene = (scene: NodeOrEdge, models: TwinSceneModel[]): TwinScene => {
  const properties = ScenePropertiesSchema.parse(getNodeViewProperties(scene, SCENE_VIEW));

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

    for (let pageNumber = 0; pageNumber < SCENE.MAX_PAGES; pageNumber += 1) {
      const page = await this.client.instances.query(
        buildSceneQuery(toCursors({ [SCENE_RESULT]: sceneCursor })),
      );

      scenes.push(...(page.items[SCENE_RESULT] ?? []));
      this.collectModels(page.items[SCENE_MODEL_RESULT], modelsByScene);

      let modelCursor = nextPageCursor(
        page.items[SCENE_MODEL_RESULT],
        page.nextCursor?.[SCENE_MODEL_RESULT],
        SCENE.MODEL_PAGE_LIMIT,
      );

      while (modelCursor) {
        const modelPage = await this.client.instances.query(
          buildSceneQuery(
            toCursors({ [SCENE_RESULT]: sceneCursor, [SCENE_MODEL_RESULT]: modelCursor }),
          ),
        );

        this.collectModels(modelPage.items[SCENE_MODEL_RESULT], modelsByScene);

        modelCursor = nextPageCursor(
          modelPage.items[SCENE_MODEL_RESULT],
          modelPage.nextCursor?.[SCENE_MODEL_RESULT],
          SCENE.MODEL_PAGE_LIMIT,
        );
      }

      sceneCursor = nextPageCursor(
        page.items[SCENE_RESULT],
        page.nextCursor?.[SCENE_RESULT],
        SCENE.PAGE_LIMIT,
      );

      if (!sceneCursor) break;
    }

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
