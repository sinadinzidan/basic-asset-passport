import type { Reveal3DResourceHandle } from '@cognite/reveal-widget';

import type { TwinModelReference } from '../../../types/twin';
import {
  CAD_RESOURCE_TYPE,
  CLASSIC_SOURCE_TYPE,
  SCENE_RESOURCE_TYPE,
} from '../constants/revealWidget';
import type { WidgetResourceController } from '../types/revealWidget';

export type SceneIdentifier = { space: string; externalId: string };

export interface WidgetControllerSession {
  addScene(scene: SceneIdentifier): Promise<Reveal3DResourceHandle>;
  addCadModel(model: TwinModelReference): Promise<Reveal3DResourceHandle>;
  release(handle: Reveal3DResourceHandle): void;
  dispose(): void;
}

class TrackedWidgetControllerSession implements WidgetControllerSession {
  private readonly handles = new Set<Reveal3DResourceHandle>();
  private isDisposed = false;

  constructor(private readonly controller: WidgetResourceController) {}

  async addScene({ space, externalId }: SceneIdentifier): Promise<Reveal3DResourceHandle> {
    const handle = await this.controller.addResource({
      type: SCENE_RESOURCE_TYPE,
      space,
      externalId,
    });

    return this.track(handle);
  }

  async addCadModel({ modelId, revisionId }: TwinModelReference): Promise<Reveal3DResourceHandle> {
    const handle = await this.controller.addResource({
      type: CAD_RESOURCE_TYPE,
      sourceType: CLASSIC_SOURCE_TYPE,
      modelId,
      revisionId,
    });

    return this.track(handle);
  }

  release(handle: Reveal3DResourceHandle): void {
    if (this.handles.delete(handle)) handle.remove();
  }

  dispose(): void {
    this.isDisposed = true;
    this.handles.forEach((handle) => handle.remove());
    this.handles.clear();
  }

  private track(handle: Reveal3DResourceHandle): Reveal3DResourceHandle {
    if (this.isDisposed) {
      handle.remove();

      return handle;
    }

    this.handles.add(handle);

    return handle;
  }
}

export function createWidgetControllerSession(
  controller: WidgetResourceController,
): WidgetControllerSession {
  return new TrackedWidgetControllerSession(controller);
}
