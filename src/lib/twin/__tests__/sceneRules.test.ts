import { describe, expect, it } from 'vitest';

import type { TwinScene, TwinSceneAsset, TwinSceneContext } from '../../../types/scene';
import {
  chooseScene,
  findSceneAsset,
  findSceneHoverTarget,
  findSelectedAsset,
  getSceneAssetKey,
  readSceneModelId,
  sortScenesByName,
  toSceneCamera,
  toSceneModel,
  toNodeSelection,
} from '../sceneRules';

const LINK = {
  revisionId: 5001,
  translationX: 1,
  translationY: 2,
  translationZ: 3,
  eulerRotationX: 0,
  eulerRotationY: 0,
  eulerRotationZ: 90,
  scaleX: 0,
  scaleY: 2,
  scaleZ: 1,
};
const STILL_CAMERA = {
  cameraTranslationX: 0,
  cameraTranslationY: 0,
  cameraTranslationZ: 0,
  cameraEulerRotationX: 0,
  cameraEulerRotationY: 0,
  cameraEulerRotationZ: 0,
};

describe(readSceneModelId.name, () => {
  it('reads a classic model id', () => {
    expect(readSceneModelId('4001')).toBe(4001);
  });

  it('reads the model id of a core data model 3D model', () => {
    expect(readSceneModelId('cog_3d_model_4002')).toBe(4002);
  });

  it('reads no id from anything else', () => {
    expect(readSceneModelId('pump-model')).toBeUndefined();
    expect(readSceneModelId('cog_3d_model_')).toBeUndefined();
    expect(readSceneModelId('')).toBeUndefined();
  });
});

describe(toSceneModel.name, () => {
  it('places the revision as the scene does, reading a zero scale as one', () => {
    expect(toSceneModel('4001', LINK)).toEqual({
      modelId: 4001,
      revisionId: 5001,
      transform: {
        translation: { x: 1, y: 2, z: 3 },
        rotation: { x: 0, y: 0, z: 90 },
        scale: { x: 1, y: 2, z: 1 },
      },
    });
  });

  it('leaves out a model with no id', () => {
    expect(toSceneModel('pump-model', LINK)).toBeUndefined();
  });
});

describe(toSceneCamera.name, () => {
  it('has no camera when the scene saved none', () => {
    expect(toSceneCamera(STILL_CAMERA)).toBeUndefined();
  });

  it('keeps the position and rotation of a camera saved without a target', () => {
    expect(toSceneCamera({ ...STILL_CAMERA, cameraTranslationY: 40 })).toEqual({
      position: { x: 0, y: 40, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      target: undefined,
    });
  });

  it('keeps the target when all of it is saved', () => {
    expect(
      toSceneCamera({ ...STILL_CAMERA, cameraTargetX: 1, cameraTargetY: 2, cameraTargetZ: 3 })
        ?.target,
    ).toEqual({ x: 1, y: 2, z: 3 });
  });
});

describe(sortScenesByName.name, () => {
  it('sorts the scenes by name, ignoring case', () => {
    expect(
      sortScenesByName([buildScene('b', 'ruwais'), buildScene('a', 'ADNOC')]).map(
        (scene) => scene.name,
      ),
    ).toEqual(['ADNOC', 'ruwais']);
  });
});

describe(chooseScene.name, () => {
  const scenes = [buildScene('a', 'ADNOC'), buildScene('b', 'Ruwais')];

  it('opens the saved scene', () => {
    expect(chooseScene(scenes, 'scenes:b')?.name).toBe('Ruwais');
  });

  it('opens the first scene when the saved one is gone', () => {
    expect(chooseScene(scenes, 'scenes:gone')?.name).toBe('ADNOC');
  });
});

function buildScene(externalId: string, name: string): TwinScene {
  return {
    key: `scenes:${externalId}`,
    instanceId: { space: 'scenes', externalId },
    name,
    models: [],
  };
}

describe(findSceneAsset.name, () => {
  it('finds the smallest asset owning the part, in the model that was clicked only', () => {
    expect(findSceneAsset(CONTEXT, PROCESS, 115)?.name).toBe('P-201A');
    expect(findSceneAsset(CONTEXT, UTILITIES, 115)?.name).toBe('Cooling skid');
  });

  it('finds nothing for a part outside every asset of that model', () => {
    expect(findSceneAsset(CONTEXT, UTILITIES, 300)).toBeUndefined();
  });
});

describe(findSceneHoverTarget.name, () => {
  it('lights up the whole asset owning the part, in its own model', () => {
    expect(findSceneHoverTarget(CONTEXT, PROCESS, 115)).toEqual({
      revisionId: PROCESS,
      from: 110,
      count: 10,
      label: 'P-201A',
    });
  });

  it('finds nothing for a part outside every asset', () => {
    expect(findSceneHoverTarget(CONTEXT, PROCESS, 200)).toBeUndefined();
  });
});

describe(findSelectedAsset.name, () => {
  it('finds the picked node in the picked model, as two models can share node ids', () => {
    expect(findSelectedAsset(CONTEXT.assets, UTILITIES, 61)?.name).toBe('Cooling skid');
    expect(findSelectedAsset(CONTEXT.assets, PROCESS, 61)?.name).toBe('P-201A');
  });

  it('takes the first model with the node when a link names no model', () => {
    expect(findSelectedAsset(CONTEXT.assets, undefined, 61)?.name).toBe('P-201A');
  });

  it('finds nothing without a node', () => {
    expect(findSelectedAsset(CONTEXT.assets, PROCESS, undefined)).toBeUndefined();
  });
});

describe(toNodeSelection.name, () => {
  it('names the model and node of an asset, and nothing without one', () => {
    expect(toNodeSelection(CONTEXT.assets[0])).toEqual({ revisionId: PROCESS, nodeId: 60 });
    expect(toNodeSelection(undefined)).toBeUndefined();
  });
});

describe(getSceneAssetKey.name, () => {
  it('tells the same asset apart in two models', () => {
    const asset = CONTEXT.assets[1];

    expect(getSceneAssetKey(asset)).not.toBe(getSceneAssetKey({ ...asset, revisionId: UTILITIES }));
  });
});

const PROCESS = 10;
const UTILITIES = 20;

const buildSceneAsset = (
  revisionId: number,
  name: string,
  nodeId: number,
  treeIndex: number,
  subtreeSize: number,
): TwinSceneAsset => ({
  revisionId,
  assetKey: `plant:${name}`,
  name,
  metadata: [],
  nodeId,
  treeIndex,
  subtreeSize,
  mappedNodeCount: 1,
});

const CONTEXT: TwinSceneContext = {
  assets: [
    buildSceneAsset(PROCESS, 'Pump skid', 60, 100, 50),
    buildSceneAsset(PROCESS, 'P-201A', 61, 110, 10),
    buildSceneAsset(UTILITIES, 'Cooling skid', 61, 100, 50),
  ],
  mappings: [
    {
      revisionId: PROCESS,
      assetKey: 'plant:Pump skid',
      nodeId: 60,
      treeIndex: 100,
      subtreeSize: 50,
    },
    { revisionId: PROCESS, assetKey: 'plant:P-201A', nodeId: 61, treeIndex: 110, subtreeSize: 10 },
    {
      revisionId: UTILITIES,
      assetKey: 'plant:Cooling skid',
      nodeId: 61,
      treeIndex: 100,
      subtreeSize: 50,
    },
  ],
};
