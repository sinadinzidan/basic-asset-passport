import type { CogniteClient } from '@cognite/sdk';

import { cdfTaskRunner, type QueuedTaskRunner } from '../../../lib/queuedTaskRunner';
import type {
  AssetMapping,
  AssetMappingScope,
  ThreeDContextType,
} from '../../../types/threeDContext';

type PagedMappings = ReturnType<CogniteClient['assetMappings3D']['list']>;

class CdfThreeDContext implements ThreeDContextType {
  readonly project: string;

  constructor(
    private readonly client: CogniteClient,
    private readonly runner: QueuedTaskRunner,
  ) {
    this.project = client.project;
  }

  views: ThreeDContextType['views'] = {
    retrieve: (items) => this.runner.schedule(() => this.client.views.retrieve(items)),
  };

  instances: ThreeDContextType['instances'] = {
    list: (request) => this.runner.schedule(() => this.client.instances.list(request)),
    query: (request) => this.runner.schedule(() => this.client.instances.query(request)),
    retrieve: (request) => this.runner.schedule(() => this.client.instances.retrieve(request)),
  };

  revisions3D: ThreeDContextType['revisions3D'] = {
    retrieve3DNodes: (modelId, revisionId, ids) =>
      this.runner.schedule(() => this.client.revisions3D.retrieve3DNodes(modelId, revisionId, ids)),
  };

  assetMappings3D: ThreeDContextType['assetMappings3D'] = {
    list: (modelId: number, revisionId: number, scope: AssetMappingScope) => {
      const pages: PagedMappings = this.client.assetMappings3D.list(modelId, revisionId, scope);

      return {
        autoPagingToArray: (options): Promise<AssetMapping[]> =>
          this.runner.schedule(() => pages.autoPagingToArray(options)),
      };
    },
  };

  createViewer: ThreeDContextType['createViewer'] = async (container) => {
    const { createRevealTwinViewer } = await import('./revealTwinViewer');

    return createRevealTwinViewer(this.client, container);
  };

  frames: ThreeDContextType['frames'] = {
    request: (callback) => window.requestAnimationFrame(callback),
    cancel: (handle) => window.cancelAnimationFrame(handle),
  };
}

export function createThreeDContext(
  client: CogniteClient,
  runner: QueuedTaskRunner = cdfTaskRunner,
): ThreeDContextType {
  return new CdfThreeDContext(client, runner);
}
