import type { CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeNodeInstance, makeQueryResponse, makeViewDefinition } from '../../../../__mocks__/cdf';
import { makeOfflineSdkClient, stubModelViews } from '../../../../__mocks__/cogniteClient';
import { MODEL } from '../../../../config/model';
import { CASE_INVALID_MESSAGE, CASE_QUERY_LIMIT } from '../../../../constants/cases';
import { CaseStatus } from '../../../../enums/caseStatus';
import { TestPropertyType } from '../../../../enums/testPropertyType';
import type { NewAssetCase } from '../../../../types/case';
import { SORT_BY_EXTERNAL_ID } from '../../querySort';
import { createAssetCaseService } from '../assetCase';

const caseView = makeViewDefinition(
  'Case',
  {
    title: {},
    description: {},
    status: {},
    assignee: {},
    createdBy: {},
    createdById: {},
    createdAt: {},
    rangeStart: {},
    rangeEnd: {},
    timeseries: { type: TestPropertyType.DIRECT },
    asset: { type: TestPropertyType.DIRECT },
  },
  'v1',
  'sp-asset-passport',
);
const caseReference = {
  type: 'view',
  space: 'sp-asset-passport',
  externalId: 'Case',
  version: 'v1',
};
const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };
const series = { space: 'ts-space', externalId: 'PI.1' };

describe('listAssetCases', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
    stubModelViews(client, [caseView]);
  });

  it('queries the Case nodes linked to the asset, newest first', async () => {
    // Arrange
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ cases: [] }));

    // Act
    await createAssetCaseService(client).listAssetCases(assetIdentifier);

    // Assert
    expect(query).toHaveBeenCalledWith({
      with: {
        cases: {
          nodes: {
            filter: {
              and: [
                { hasData: [caseReference] },
                {
                  equals: {
                    property: ['sp-asset-passport', 'Case/v1', 'asset'],
                    value: assetIdentifier,
                  },
                },
              ],
            },
          },
          sort: [
            {
              property: ['sp-asset-passport', 'Case/v1', 'createdAt'],
              direction: 'descending',
              nullsFirst: false,
            },
            SORT_BY_EXTERNAL_ID,
          ],
          limit: CASE_QUERY_LIMIT + 1,
        },
      },
      select: {
        cases: {
          sources: [
            {
              source: caseReference,
              properties: [
                'title',
                'description',
                'status',
                'assignee',
                'createdBy',
                'createdAt',
                'rangeStart',
                'rangeEnd',
                'timeseries',
              ],
            },
          ],
        },
      },
    });
  });

  it('maps nodes to cases with their series and range', async () => {
    // Arrange
    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({
        cases: [
          makeCaseNode('case-1', {
            title: 'Pressure spike',
            description: 'Check the pump',
            status: 'IN_PROGRESS',
            assignee: 'Kim Lee',
            createdBy: 'Sam Operator',
            createdAt: '2026-11-13T08:00:00.000Z',
            rangeStart: '2026-11-01T00:00:00.000Z',
            rangeEnd: '2026-11-02T00:00:00.000Z',
            timeseries: [series, { isBroken: true }],
          }),
        ],
      }),
    );

    // Act
    const cases = await createAssetCaseService(client).listAssetCases(assetIdentifier);

    // Assert
    expect(cases.items).toEqual([
      {
        space: MODEL.instanceSpace,
        externalId: 'case-1',
        title: 'Pressure spike',
        description: 'Check the pump',
        status: CaseStatus.IN_PROGRESS,
        assignee: 'Kim Lee',
        author: 'Sam Operator',
        createdTime: Date.parse('2026-11-13T08:00:00.000Z'),
        rangeStart: Date.parse('2026-11-01T00:00:00.000Z'),
        rangeEnd: Date.parse('2026-11-02T00:00:00.000Z'),
        timeseries: [series],
      },
    ]);
    expect(cases.hasMore).toBe(false);
  });

  it('fills in a case with missing fields', async () => {
    // Arrange
    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({
        cases: [{ ...makeCaseNode('case-2', { status: 'ODD' }), createdTime: 5 }],
      }),
    );

    // Act
    const cases = await createAssetCaseService(client).listAssetCases(assetIdentifier);

    // Assert
    expect(cases.items[0]).toEqual({
      space: MODEL.instanceSpace,
      externalId: 'case-2',
      title: 'case-2',
      description: null,
      status: CaseStatus.OPEN,
      assignee: null,
      author: null,
      createdTime: 5,
      rangeStart: null,
      rangeEnd: null,
      timeseries: [],
    });
  });

  it('reads one case more than the limit and says that there are more', async () => {
    // Arrange
    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({
        cases: [makeCaseNode('case-3', {}), makeCaseNode('case-2', {}), makeCaseNode('case-1', {})],
      }),
    );

    // Act
    const cases = await createAssetCaseService(client).listAssetCases(assetIdentifier, 2);

    // Assert
    expect(cases.items.map((item) => item.externalId)).toEqual(['case-3', 'case-2']);
    expect(cases.hasMore).toBe(true);
  });

  it('fails when the Case view is not in the data model', async () => {
    stubModelViews(client, []);

    await expect(createAssetCaseService(client).listAssetCases(assetIdentifier)).rejects.toThrow(
      'The Case view was not found',
    );
  });

  it('propagates a failed query', async () => {
    vi.spyOn(client.instances, 'query').mockRejectedValue(new Error('Forbidden'));

    await expect(createAssetCaseService(client).listAssetCases(assetIdentifier)).rejects.toThrow(
      'Forbidden',
    );
  });
});

describe('countAssetCases', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
    stubModelViews(client, [caseView]);
  });

  it('counts the Case nodes whose asset relation is the asset', async () => {
    // Arrange
    const aggregate = vi.spyOn(client.instances, 'aggregate').mockResolvedValue({
      items: [{ instanceType: 'node', aggregates: [{ aggregate: 'count', value: 2 }] }],
    });

    // Act
    const count = await createAssetCaseService(client).countAssetCases(assetIdentifier);

    // Assert
    expect(count).toBe(2);
    expect(aggregate).toHaveBeenCalledWith({
      view: caseReference,
      instanceType: 'node',
      aggregates: [{ count: { property: 'externalId' } }],
      filter: {
        equals: {
          property: ['sp-asset-passport', 'Case/v1', 'asset'],
          value: assetIdentifier,
        },
      },
    });
  });

  it('fails with a readable message when the model has no Case view', async () => {
    stubModelViews(client, []);

    await expect(createAssetCaseService(client).countAssetCases(assetIdentifier)).rejects.toThrow(
      'The Case view was not found',
    );
  });
});

describe('createAssetCase', () => {
  let client: CogniteClient;
  const generateId = () => 'abc-123';
  const now = () => Date.parse('2026-11-13T08:00:00.000Z');

  beforeEach(() => {
    client = makeOfflineSdkClient();
    stubModelViews(client, [caseView]);
    vi.spyOn(client.profiles, 'me').mockResolvedValue({
      userIdentifier: 'user-1',
      displayName: 'Sam Operator',
      lastUpdatedTime: 0,
    });
  });

  it('upserts an open case linked to the asset and its series without creating missing nodes', async () => {
    // Arrange
    const upsert = vi.spyOn(client.instances, 'upsert').mockResolvedValue({ items: [] });

    // Act
    await createAssetCaseService(client, { generateId, now }).createAssetCase(
      assetIdentifier,
      makeNewCase({ title: ' Pressure spike ', assignee: ' Kim Lee ' }),
    );

    // Assert
    expect(upsert).toHaveBeenCalledWith({
      items: [
        {
          instanceType: 'node',
          space: MODEL.instanceSpace,
          externalId: 'case-abc-123',
          sources: [
            {
              source: caseReference,
              properties: {
                title: 'Pressure spike',
                description: 'Check the pump',
                status: CaseStatus.OPEN,
                assignee: 'Kim Lee',
                createdBy: 'Sam Operator',
                createdById: 'user-1',
                createdAt: '2026-11-13T08:00:00.000Z',
                rangeStart: '2026-11-01T00:00:00.000Z',
                rangeEnd: '2026-11-02T00:00:00.000Z',
                timeseries: [series],
                asset: assetIdentifier,
              },
            },
          ],
        },
      ],
      autoCreateDirectRelations: false,
      autoCreateStartNodes: false,
      autoCreateEndNodes: false,
    });
  });

  it('saves the case without an author when the profile cannot be read', async () => {
    // Arrange
    vi.spyOn(client.profiles, 'me').mockRejectedValue(new Error('No profile'));
    const upsert = vi.spyOn(client.instances, 'upsert').mockResolvedValue({ items: [] });

    // Act
    await createAssetCaseService(client, { generateId, now }).createAssetCase(
      assetIdentifier,
      makeNewCase(),
    );

    // Assert
    const properties = upsert.mock.calls[0]?.[0].items[0]?.sources?.[0]?.properties;

    expect(properties).not.toHaveProperty('createdBy');
    expect(properties).not.toHaveProperty('createdById');
  });

  it('rejects an invalid case before calling CDF', async () => {
    const upsert = vi.spyOn(client.instances, 'upsert');

    await expect(
      createAssetCaseService(client).createAssetCase(
        assetIdentifier,
        makeNewCase({ timeseries: [] }),
      ),
    ).rejects.toThrow(CASE_INVALID_MESSAGE);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('fails when the Case view is not in the data model', async () => {
    stubModelViews(client, []);

    await expect(
      createAssetCaseService(client).createAssetCase(assetIdentifier, makeNewCase()),
    ).rejects.toThrow('The Case view was not found');
  });

  it('propagates a failed write', async () => {
    vi.spyOn(client.instances, 'upsert').mockRejectedValue(new Error('Forbidden'));

    await expect(
      createAssetCaseService(client).createAssetCase(assetIdentifier, makeNewCase()),
    ).rejects.toThrow('Forbidden');
  });
});

function makeCaseNode(externalId: string, properties: Parameters<typeof makeNodeInstance>[2]) {
  return makeNodeInstance(caseView, { space: MODEL.instanceSpace, externalId }, properties);
}

function makeNewCase(overrides: Partial<NewAssetCase> = {}): NewAssetCase {
  return {
    title: 'Pressure spike',
    description: 'Check the pump',
    assignee: 'Kim Lee',
    timeseries: [series],
    rangeStart: Date.parse('2026-11-01T00:00:00.000Z'),
    rangeEnd: Date.parse('2026-11-02T00:00:00.000Z'),
    ...overrides,
  };
}
