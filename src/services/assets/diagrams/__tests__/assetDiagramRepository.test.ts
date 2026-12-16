import type { EdgeDefinition, NodeOrEdge, QueryRequest, QueryResponse } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeQueryResponse } from '../../../../__mocks__/cdf';
import { createAssetDiagramRepository, type DiagramQueryClient } from '../assetDiagramRepository';

const ANNOTATION_VIEW = {
  type: 'view',
  space: 'cdf_cdm',
  externalId: 'CogniteDiagramAnnotation',
  version: 'v1',
};
const ANNOTATION_PROPERTIES = [
  'status',
  'startNodeText',
  'startNodeXMin',
  'startNodeXMax',
  'startNodeYMin',
  'startNodeYMax',
  'startNodePageNumber',
];
const ASSET = { space: 'asset-space', externalId: 'FLOC-1' };
const PASSPORT_ASSET = { space: 'passport-space', externalId: 'FLOC-1' };
const DRAWING_A = { space: 'file-space', externalId: 'PID-10' };
const DRAWING_B = { space: 'file-space', externalId: 'PID-2' };

describe(createAssetDiagramRepository.name, () => {
  let query: ReturnType<typeof vi.fn<(request: QueryRequest) => Promise<QueryResponse>>>;
  let client: DiagramQueryClient;

  beforeEach(() => {
    query = vi.fn<(request: QueryRequest) => Promise<QueryResponse>>();
    client = { instances: { query } };
  });

  describe('findAssetDiagrams', () => {
    it('looks up the annotations that end at any of the assets', async () => {
      // Arrange
      query.mockResolvedValue(makeQueryResponse({ annotations: [] }));

      // Act
      await createAssetDiagramRepository(client).findAssetDiagrams([ASSET, PASSPORT_ASSET]);

      // Assert
      expect(query).toHaveBeenCalledWith({
        with: {
          annotations: {
            edges: {
              filter: {
                and: [
                  { hasData: [ANNOTATION_VIEW] },
                  { in: { property: ['edge', 'endNode'], values: [ASSET, PASSPORT_ASSET] } },
                ],
              },
            },
            limit: 1000,
          },
        },
        select: {
          annotations: {
            sources: [{ source: ANNOTATION_VIEW, properties: ANNOTATION_PROPERTIES }],
          },
        },
      });
    });

    it('lists each drawing once with its name and pages, ordered by name with numbers in order', async () => {
      // Arrange
      query
        .mockResolvedValueOnce(
          makeQueryResponse({
            annotations: [
              makeAnnotation('a1', DRAWING_A, ASSET, { startNodePageNumber: 2 }),
              makeAnnotation('a2', DRAWING_A, ASSET, { startNodePageNumber: 1 }),
              makeAnnotation('b1', DRAWING_B, ASSET),
            ],
          }),
        )
        .mockResolvedValueOnce(
          makeQueryResponse({
            files: [makeFile(DRAWING_A, 'P&ID 10'), makeFile(DRAWING_B, 'P&ID 2')],
          }),
        );

      // Act
      const diagrams = await createAssetDiagramRepository(client).findAssetDiagrams([ASSET]);

      // Assert
      expect(diagrams).toEqual([
        { key: 'file-space:PID-2', file: DRAWING_B, name: 'P&ID 2', pages: [1] },
        { key: 'file-space:PID-10', file: DRAWING_A, name: 'P&ID 10', pages: [1, 2] },
      ]);
    });

    it('reads the names of the drawings it found by instance reference, without a server sort', async () => {
      query
        .mockResolvedValueOnce(
          makeQueryResponse({ annotations: [makeAnnotation('a1', DRAWING_A, ASSET)] }),
        )
        .mockResolvedValueOnce(makeQueryResponse({ files: [] }));

      await createAssetDiagramRepository(client).findAssetDiagrams([ASSET]);

      expect(query).toHaveBeenLastCalledWith({
        with: {
          files: {
            nodes: { filter: { instanceReferences: [DRAWING_A] } },
            limit: 1,
          },
        },
        select: {
          files: {
            sources: [
              {
                source: {
                  type: 'view',
                  space: 'cdf_cdm',
                  externalId: 'CogniteFile',
                  version: 'v1',
                },
                properties: ['name'],
              },
            ],
          },
        },
      });
    });

    it('reads the drawing names 1,000 at a time', async () => {
      const drawings = Array.from({ length: 1001 }, (_value, index) => ({
        file: { space: 'file-space', externalId: `PID-${index}` },
        pages: [1],
      }));

      query.mockResolvedValue(makeQueryResponse({ files: [] }));

      const diagrams = await createAssetDiagramRepository(client).nameDiagrams(drawings);

      expect(query).toHaveBeenCalledTimes(2);
      expect(query.mock.calls[1]?.[0].with.files).toMatchObject({ limit: 1 });
      expect(diagrams).toHaveLength(1001);
    });

    it('finds the pages of the drawings without reading their names', async () => {
      query.mockResolvedValueOnce(
        makeQueryResponse({
          annotations: [
            makeAnnotation('a1', DRAWING_A, ASSET, { startNodePageNumber: 2 }),
            makeAnnotation('a2', DRAWING_A, ASSET, { startNodePageNumber: 1 }),
          ],
        }),
      );

      const pages = await createAssetDiagramRepository(client).findDiagramPages([ASSET]);

      expect(pages).toEqual([{ file: DRAWING_A, pages: [1, 2] }]);
      expect(query).toHaveBeenCalledTimes(1);
    });

    it('names a drawing by its external ID when it has no name', async () => {
      query
        .mockResolvedValueOnce(
          makeQueryResponse({ annotations: [makeAnnotation('a1', DRAWING_A, ASSET)] }),
        )
        .mockResolvedValueOnce(makeQueryResponse({ files: [] }));

      const [diagram] = await createAssetDiagramRepository(client).findAssetDiagrams([ASSET]);

      expect(diagram?.name).toBe('PID-10');
    });

    it('leaves out rejected annotations and those without a box', async () => {
      query.mockResolvedValueOnce(
        makeQueryResponse({
          annotations: [
            makeAnnotation('a1', DRAWING_A, ASSET, { status: 'Rejected' }),
            makeAnnotation('a2', DRAWING_B, ASSET, { startNodeXMin: null }),
          ],
        }),
      );

      const diagrams = await createAssetDiagramRepository(client).findAssetDiagrams([ASSET]);

      expect(diagrams).toEqual([]);
      expect(query).toHaveBeenCalledTimes(1);
    });

    it('asks nothing when there is no asset to look up', async () => {
      const diagrams = await createAssetDiagramRepository(client).findAssetDiagrams([]);

      expect(diagrams).toEqual([]);
      expect(query).not.toHaveBeenCalled();
    });

    it('fails when the annotations cannot be read', async () => {
      query.mockRejectedValue(new Error('Forbidden'));

      await expect(createAssetDiagramRepository(client).findAssetDiagrams([ASSET])).rejects.toThrow(
        'Forbidden',
      );
    });
  });

  describe('loadDiagram', () => {
    it('reads the asset boxes on the drawing, with the file as the viewer source', async () => {
      // Arrange
      query.mockResolvedValue(
        makeQueryResponse({
          annotations: [
            makeAnnotation('a1', DRAWING_A, ASSET, {
              startNodeText: 'P-101',
              startNodeXMin: 0.4,
              startNodeXMax: 0.2,
              startNodeYMin: 0.1,
              startNodeYMax: 0.3,
              startNodePageNumber: 2,
            }),
            makeAnnotation('f1', DRAWING_A, DRAWING_B, {}, 'diagrams.FileLink'),
          ],
        }),
      );

      // Act
      const drawing = await createAssetDiagramRepository(client).loadDiagram(DRAWING_A);

      // Assert
      expect(drawing.source).toEqual({
        type: 'instanceId',
        space: 'file-space',
        externalId: 'PID-10',
      });
      expect(drawing.boxes).toHaveLength(1);
      expect(drawing.boxes[0]).toMatchObject({
        key: 'edge-space:a1',
        page: 2,
        x: 0.2,
        y: 0.1,
        asset: ASSET,
        text: 'P-101',
      });
      expect(drawing.boxes[0]?.width).toBeCloseTo(0.2);
      expect(drawing.boxes[0]?.height).toBeCloseTo(0.2);
      expect(query.mock.calls[0]?.[0].with.annotations).toMatchObject({
        edges: {
          filter: {
            and: [
              { hasData: [ANNOTATION_VIEW] },
              { equals: { property: ['edge', 'startNode'], value: DRAWING_A } },
            ],
          },
        },
      });
    });

    it('reads the next page of annotations while there is a cursor', async () => {
      // Arrange
      const fullPage = Array.from({ length: 1000 }, (_item, index) =>
        makeAnnotation(`a${index}`, DRAWING_A, ASSET),
      );

      query
        .mockResolvedValueOnce(
          makeQueryResponse({ annotations: fullPage }, { annotations: 'next' }),
        )
        .mockResolvedValueOnce(
          makeQueryResponse({ annotations: [makeAnnotation('last', DRAWING_A, ASSET)] }),
        );

      // Act
      const drawing = await createAssetDiagramRepository(client).loadDiagram(DRAWING_A);

      // Assert
      expect(drawing.boxes).toHaveLength(1001);
      expect(query.mock.calls[1]?.[0].cursors).toEqual({ annotations: 'next' });
    });
  });
});

function makeAnnotation(
  externalId: string,
  file: { space: string; externalId: string },
  target: { space: string; externalId: string },
  properties: Record<string, string | number | null> = {},
  type = 'diagrams.AssetLink',
): EdgeDefinition {
  return {
    instanceType: 'edge',
    space: 'edge-space',
    externalId,
    version: 1,
    createdTime: 0,
    lastUpdatedTime: 0,
    type: { space: 'cdf_cdm', externalId: type },
    startNode: file,
    endNode: target,
    properties: {
      cdf_cdm: {
        'CogniteDiagramAnnotation/v1': {
          status: 'Approved',
          startNodeXMin: 0.1,
          startNodeXMax: 0.2,
          startNodeYMin: 0.1,
          startNodeYMax: 0.2,
          startNodePageNumber: 1,
          ...properties,
        },
      },
    },
  };
}

function makeFile(file: { space: string; externalId: string }, name: string): NodeOrEdge {
  return {
    instanceType: 'node',
    ...file,
    version: 1,
    createdTime: 0,
    lastUpdatedTime: 0,
    properties: { cdf_cdm: { 'CogniteFile/v1': { name } } },
  };
}
