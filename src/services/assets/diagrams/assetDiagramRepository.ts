import type {
  CogniteClient,
  EdgeDefinition,
  FilterDefinition,
  NodeOrEdge,
  QueryRequest,
  ViewReference,
} from '@cognite/sdk';

import { INSTANCE_TYPE_NODE, VIEW_SOURCE_TYPE } from '../../../constants/cdfApi';
import {
  CDM_SPACE,
  CDM_VERSION,
  DIAGRAM_ANNOTATION_PROPERTIES,
  DIAGRAM_ANNOTATION_VIEW,
  DIAGRAM_FILE_NAME_PROPERTY,
  DIAGRAM_FILE_VIEW,
  DIAGRAM_FIRST_PAGE,
  DIAGRAM_MAX_QUERY_PAGES,
  DIAGRAM_QUERY_LIMIT,
  EDGE_END_NODE_PROPERTY,
  EDGE_START_NODE_PROPERTY,
  REJECTED_ANNOTATION_STATUS,
} from '../../../constants/diagrams';
import { getInstanceKey } from '../../../lib/instanceKey';
import {
  DiagramAnnotationPropertiesSchema,
  DiagramFilePropertiesSchema,
} from '../../../schemas/diagram';
import type { AssetIdentifier } from '../../../types/asset';
import type { AssetDiagram, DiagramBox, DiagramDrawing } from '../../../types/assetDiagram';
import { getNodeViewProperties, isNodeInstance } from '../viewHelpers';

export interface AssetDiagramRepository {
  findAssetDiagrams(assets: AssetIdentifier[]): Promise<AssetDiagram[]>;
  loadDiagram(file: AssetIdentifier): Promise<DiagramDrawing>;
}

export type DiagramQueryClient = { instances: Pick<CogniteClient['instances'], 'query'> };

const ANNOTATION_VIEW: ViewReference = {
  type: VIEW_SOURCE_TYPE,
  space: CDM_SPACE,
  externalId: DIAGRAM_ANNOTATION_VIEW,
  version: CDM_VERSION,
};

const FILE_VIEW: ViewReference = {
  type: VIEW_SOURCE_TYPE,
  space: CDM_SPACE,
  externalId: DIAGRAM_FILE_VIEW,
  version: CDM_VERSION,
};

const ANNOTATION_RESULT = 'annotations';
const FILE_RESULT = 'files';
const ASSET_LINK_TYPE_PART = 'asset';
const INSTANCE_TYPE_EDGE = 'edge';
const NUMERIC_COLLATION_LOCALE = 'en-u-kn-true';

class CdfAssetDiagramRepository implements AssetDiagramRepository {
  constructor(private readonly client: DiagramQueryClient) {}

  findAssetDiagrams = async (assets: AssetIdentifier[]): Promise<AssetDiagram[]> => {
    if (assets.length === 0) return [];

    const edges = await this.queryAnnotations({
      in: { property: [...EDGE_END_NODE_PROPERTY], values: assets.map(toIdentifier) },
    });

    const pagesByFile = new Map<string, { file: AssetIdentifier; pages: Set<number> }>();

    for (const edge of edges) {
      const box = toDiagramBox(edge);

      if (!box) continue;

      const file = toIdentifier(edge.startNode);
      const entry = pagesByFile.get(getInstanceKey(file)) ?? { file, pages: new Set<number>() };

      entry.pages.add(box.page);
      pagesByFile.set(getInstanceKey(file), entry);
    }

    const entries = [...pagesByFile.values()];

    if (entries.length === 0) return [];

    const names = await this.readFileNames(entries.map((entry) => entry.file));

    return entries
      .map(({ file, pages }) => ({
        key: getInstanceKey(file),
        file,
        name: names.get(getInstanceKey(file)) ?? file.externalId,
        pages: [...pages].sort((left, right) => left - right),
      }))
      .sort((left, right) => left.name.localeCompare(right.name, NUMERIC_COLLATION_LOCALE));
  };

  loadDiagram = async (file: AssetIdentifier): Promise<DiagramDrawing> => {
    const edges = await this.queryAnnotations({
      equals: { property: [...EDGE_START_NODE_PROPERTY], value: toIdentifier(file) },
    });

    return {
      source: { type: 'instanceId', space: file.space, externalId: file.externalId },
      boxes: edges.filter(isAssetLink).flatMap((edge) => toDiagramBox(edge) ?? []),
    };
  };

  private async queryAnnotations(filter: FilterDefinition): Promise<EdgeDefinition[]> {
    const edges: EdgeDefinition[] = [];
    let cursor: string | undefined;

    for (let page = 0; page < DIAGRAM_MAX_QUERY_PAGES; page += 1) {
      const request: QueryRequest = {
        with: {
          [ANNOTATION_RESULT]: {
            edges: { filter: { and: [{ hasData: [ANNOTATION_VIEW] }, filter] } },
            limit: DIAGRAM_QUERY_LIMIT,
          },
        },
        select: {
          [ANNOTATION_RESULT]: {
            sources: [{ source: ANNOTATION_VIEW, properties: [...DIAGRAM_ANNOTATION_PROPERTIES] }],
          },
        },
        ...(cursor ? { cursors: { [ANNOTATION_RESULT]: cursor } } : {}),
      };

      const response = await this.client.instances.query(request);
      const items = response.items[ANNOTATION_RESULT] ?? [];

      edges.push(...items.filter(isEdge));
      cursor = response.nextCursor?.[ANNOTATION_RESULT];

      if (!cursor || items.length < DIAGRAM_QUERY_LIMIT) break;
    }

    return edges;
  }

  private async readFileNames(files: AssetIdentifier[]): Promise<Map<string, string>> {
    const response = await this.client.instances.query({
      with: {
        [FILE_RESULT]: {
          nodes: {
            filter: {
              or: files.map(({ space, externalId }) => ({
                and: [
                  { equals: { property: [INSTANCE_TYPE_NODE, 'space'], value: space } },
                  { equals: { property: [INSTANCE_TYPE_NODE, 'externalId'], value: externalId } },
                ],
              })),
            },
          },
          limit: files.length,
        },
      },
      select: {
        [FILE_RESULT]: {
          sources: [{ source: FILE_VIEW, properties: [DIAGRAM_FILE_NAME_PROPERTY] }],
        },
      },
    });

    const names = new Map<string, string>();

    for (const node of (response.items[FILE_RESULT] ?? []).filter(isNodeInstance)) {
      const { name } = DiagramFilePropertiesSchema.parse(
        getNodeViewProperties(node, FILE_VIEW) ?? {},
      );

      if (name) names.set(getInstanceKey(node), name);
    }

    return names;
  }
}

export function createAssetDiagramRepository(client: DiagramQueryClient): AssetDiagramRepository {
  return new CdfAssetDiagramRepository(client);
}

function isEdge(item: NodeOrEdge): item is EdgeDefinition {
  return item.instanceType === INSTANCE_TYPE_EDGE;
}

function isAssetLink(edge: EdgeDefinition): boolean {
  return edge.type.externalId.toLowerCase().includes(ASSET_LINK_TYPE_PART);
}

function toIdentifier({ space, externalId }: AssetIdentifier): AssetIdentifier {
  return { space, externalId };
}

function toDiagramBox(edge: EdgeDefinition): DiagramBox | null {
  const properties = DiagramAnnotationPropertiesSchema.parse(
    edge.properties?.[CDM_SPACE]?.[`${DIAGRAM_ANNOTATION_VIEW}/${CDM_VERSION}`] ?? {},
  );

  if (properties.status === REJECTED_ANNOTATION_STATUS) return null;

  const { startNodeXMin, startNodeXMax, startNodeYMin, startNodeYMax } = properties;

  if (
    startNodeXMin === null ||
    startNodeXMax === null ||
    startNodeYMin === null ||
    startNodeYMax === null
  ) {
    return null;
  }

  return {
    key: getInstanceKey(edge),
    page: properties.startNodePageNumber ?? DIAGRAM_FIRST_PAGE,
    x: Math.min(startNodeXMin, startNodeXMax),
    y: Math.min(startNodeYMin, startNodeYMax),
    width: Math.abs(startNodeXMax - startNodeXMin),
    height: Math.abs(startNodeYMax - startNodeYMin),
    asset: toIdentifier(edge.endNode),
    text: properties.startNodeText,
  };
}
