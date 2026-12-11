import type { EdgeDefinition, NodeDefinition, RawPropertyValueV3 } from '@cognite/sdk';
import { describe, expect, it, vi } from 'vitest';

import type { SceneClient } from '../../../../types/threeDContext';
import { createSceneRepository } from '../sceneRepository';

const SCENE_VIEW = {
  type: 'view',
  space: 'scene',
  externalId: 'SceneConfiguration',
  version: 'v1',
};
const REVISION_VIEW = {
  type: 'view',
  space: 'scene',
  externalId: 'RevisionProperties',
  version: 'v1',
};
const NO_TURN = { x: 0, y: 0, z: 0 };
const UNIT = { x: 1, y: 1, z: 1 };
const RUWAIS_KEY = 'scenes:ruwais';

describe(createSceneRepository.name, () => {
  it('reads no scene when the project has no scene data model', async () => {
    const client = buildClient();

    vi.mocked(client.views.retrieve).mockResolvedValue({ items: [] });

    await expect(createSceneRepository(client).listScenes()).resolves.toEqual([]);
    expect(client.instances.query).not.toHaveBeenCalled();
  });

  it('asks for the scenes and their 3D model links in one query, naming every property', async () => {
    const client = buildClient();

    vi.mocked(client.instances.query).mockResolvedValue({ items: {} });

    await createSceneRepository(client).listScenes();

    expect(client.views.retrieve).toHaveBeenCalledWith([
      { space: 'scene', externalId: 'SceneConfiguration', version: 'v1' },
      { space: 'scene', externalId: 'RevisionProperties', version: 'v1' },
    ]);
    const [request] = vi.mocked(client.instances.query).mock.calls[0] ?? [];

    expect(request?.with.scenes).toEqual({
      nodes: { filter: { hasData: [SCENE_VIEW] } },
      limit: 100,
    });
    expect(request?.with.sceneModels).toEqual({
      edges: {
        from: 'scenes',
        maxDistance: 1,
        direction: 'outwards',
        filter: {
          equals: {
            property: ['edge', 'type'],
            value: { space: 'scene', externalId: 'SceneConfiguration.model3ds' },
          },
        },
      },
      limit: 10000,
    });
    expect(request?.select.scenes?.sources?.[0]).toMatchObject({ source: SCENE_VIEW });
    expect(request?.select.scenes?.sources?.[0]?.properties).toContain('cameraTargetX');
    expect(request?.select.sceneModels?.sources?.[0]).toMatchObject({ source: REVISION_VIEW });
    expect(request?.select.sceneModels?.sources?.[0]?.properties).toContain('revisionId');
  });

  it('selects only the properties every RevisionProperties view has, so CDF does not refuse it', async () => {
    const client = buildClient();

    vi.mocked(client.instances.query).mockResolvedValue({ items: {} });

    await createSceneRepository(client).listScenes();

    const [request] = vi.mocked(client.instances.query).mock.calls[0] ?? [];

    expect(request?.select.sceneModels?.sources?.[0]?.properties).toEqual([
      'revisionId',
      'translationX',
      'translationY',
      'translationZ',
      'eulerRotationX',
      'eulerRotationY',
      'eulerRotationZ',
      'scaleX',
      'scaleY',
      'scaleZ',
    ]);
  });

  it('gives each scene, by name, with the CAD revisions it shows and where it places them', async () => {
    const client = buildClient();

    vi.mocked(client.instances.query).mockResolvedValue({
      items: {
        scenes: [buildScene('ruwais', { name: 'Ruwais' }), buildScene('adnoc', { name: 'ADNOC' })],
        sceneModels: [
          buildModelLink('ruwais', '4001', {
            revisionId: 5001,
            translationX: 10,
            translationY: 20,
            translationZ: 30,
            eulerRotationZ: 90,
            scaleX: 2,
            scaleY: 0,
            scaleZ: 2,
          }),
          buildModelLink('ruwais', 'cog_3d_model_4002', { revisionId: 5002 }),
          buildModelLink('ruwais', '4003', { revisionId: 5003 }),
          buildModelLink('ruwais', 'unknown-model', { revisionId: 5004 }),
        ],
      },
    });

    const scenes = await createSceneRepository(client).listScenes();

    expect(scenes.map((scene) => scene.name)).toEqual(['ADNOC', 'Ruwais']);
    expect(scenes[1]).toEqual({
      key: 'scenes:ruwais',
      instanceId: { space: 'scenes', externalId: 'ruwais' },
      name: 'Ruwais',
      models: [
        {
          modelId: 4001,
          revisionId: 5001,
          transform: {
            translation: { x: 10, y: 20, z: 30 },
            rotation: { x: 0, y: 0, z: 90 },
            scale: { x: 2, y: 1, z: 2 },
          },
        },
        {
          modelId: 4002,
          revisionId: 5002,
          transform: { translation: NO_TURN, rotation: NO_TURN, scale: UNIT },
        },
        {
          modelId: 4003,
          revisionId: 5003,
          transform: { translation: NO_TURN, rotation: NO_TURN, scale: UNIT },
        },
      ],
      camera: undefined,
    });
  });

  it("keeps the scene's saved camera, and names an unnamed scene by its id", async () => {
    const client = buildClient();

    vi.mocked(client.instances.query).mockResolvedValue({
      items: {
        scenes: [
          buildScene('plant', {
            cameraTranslationX: 1,
            cameraTranslationY: 2,
            cameraTranslationZ: 3,
            cameraEulerRotationY: 45,
            cameraTargetX: 4,
            cameraTargetY: 5,
            cameraTargetZ: 6,
          }),
        ],
      },
    });

    const [scene] = await createSceneRepository(client).listScenes();

    expect(scene?.name).toBe('plant');
    expect(scene?.camera).toEqual({
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 45, z: 0 },
      target: { x: 4, y: 5, z: 6 },
    });
  });

  it('pages through the model links of each scene page, then through the scenes', async () => {
    const client = buildClient();
    const fullLinks = Array.from({ length: 10000 }, () =>
      buildModelLink('ruwais', '4001', { revisionId: 5001 }),
    );
    const fullScenes = Array.from({ length: 100 }, (_unused, index) =>
      buildScene(`scene-${index}`, {}),
    );

    vi.mocked(client.instances.query)
      .mockResolvedValueOnce({
        items: {
          scenes: [...fullScenes.slice(1), buildScene('ruwais', {})],
          sceneModels: fullLinks,
        },
        nextCursor: { scenes: 'scenes-2', sceneModels: 'links-2' },
      })
      .mockResolvedValueOnce({
        items: { sceneModels: [buildModelLink('ruwais', '4002', { revisionId: 5002 })] },
      })
      .mockResolvedValueOnce({ items: { scenes: [buildScene('last', {})] } });

    const scenes = await createSceneRepository(client).listScenes();

    const calls = vi.mocked(client.instances.query).mock.calls.map(([request]) => request.cursors);

    expect(calls).toEqual([undefined, { sceneModels: 'links-2' }, { scenes: 'scenes-2' }]);
    expect(scenes).toHaveLength(101);
    expect(scenes.find(({ key }) => key === RUWAIS_KEY)?.models).toHaveLength(10001);
  });

  it('fails when the scenes cannot be read', async () => {
    const client = buildClient();

    vi.mocked(client.instances.query).mockRejectedValue(new Error('403 Forbidden'));

    await expect(createSceneRepository(client).listScenes()).rejects.toThrow('403 Forbidden');
  });
});

function buildClient(): SceneClient {
  return {
    views: {
      retrieve: vi.fn(() =>
        Promise.resolve({
          items: [{ externalId: 'SceneConfiguration' }, { externalId: 'RevisionProperties' }],
        }),
      ),
    },
    instances: { query: vi.fn() },
  };
}

function buildScene(
  externalId: string,
  properties: Record<string, RawPropertyValueV3>,
): NodeDefinition {
  return {
    instanceType: 'node',
    space: 'scenes',
    externalId,
    version: 1,
    createdTime: 0,
    lastUpdatedTime: 0,
    properties: { scene: { 'SceneConfiguration/v1': properties } },
  };
}

function buildModelLink(
  sceneExternalId: string,
  modelExternalId: string,
  properties: Record<string, RawPropertyValueV3>,
): EdgeDefinition {
  return {
    instanceType: 'edge',
    space: 'scenes',
    externalId: `${sceneExternalId}-${modelExternalId}`,
    version: 1,
    createdTime: 0,
    lastUpdatedTime: 0,
    type: { space: 'scene', externalId: 'SceneConfiguration.model3ds' },
    startNode: { space: 'scenes', externalId: sceneExternalId },
    endNode: { space: 'cdf_3d_models', externalId: modelExternalId },
    properties: { scene: { 'RevisionProperties/v1': properties } },
  };
}
