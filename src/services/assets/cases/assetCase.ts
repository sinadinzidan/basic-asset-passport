import { MODEL } from '../../../config/model';
import { CASE_EXTERNAL_ID_PREFIX, CASE_QUERY_LIMIT } from '../../../constants/cases';
import { INSTANCE_TYPE_NODE } from '../../../constants/cdfApi';
import { CaseStatus, isCaseStatus } from '../../../enums/caseStatus';
import { normalizeNewAssetCase } from '../../../lib/caseInput';
import { getRequestLimit, toLimitedList } from '../../../lib/limitedList';
import { CasePropertiesSchema } from '../../../schemas/case';
import type { AssetIdentifier } from '../../../types/asset';
import type { AssetContextType } from '../../../types/assetContext';
import type { AssetCase, NewAssetCase } from '../../../types/case';
import type { LimitedList } from '../../../types/list';
import { matchAssetRelation } from '../assetFilter';
import { countNodes } from '../nodeCount';
import { sortByNewest } from '../querySort';
import {
  findAssetPassportView,
  getNodeViewProperties,
  isNodeInstance,
  toViewReference,
  type NodeInstance,
  type ViewIdentity,
} from '../viewHelpers';

type CreateCaseDeps = { generateId: () => string; now: () => number };

const defaultDeps: CreateCaseDeps = {
  generateId: () => crypto.randomUUID(),
  now: () => Date.now(),
};

const PROPERTIES = MODEL.properties.case;

const CASE_PROPERTIES = [
  PROPERTIES.title,
  PROPERTIES.description,
  PROPERTIES.status,
  PROPERTIES.assignee,
  PROPERTIES.createdBy,
  PROPERTIES.createdAt,
  PROPERTIES.rangeStart,
  PROPERTIES.rangeEnd,
  PROPERTIES.timeseries,
];

export interface AssetCaseService {
  listAssetCases(assetIdentifier: AssetIdentifier, limit?: number): Promise<LimitedList<AssetCase>>;
  countAssetCases(assetIdentifier: AssetIdentifier): Promise<number>;
  createAssetCase(assetIdentifier: AssetIdentifier, input: NewAssetCase): Promise<void>;
}

class CdfAssetCaseService implements AssetCaseService {
  constructor(
    private readonly client: AssetContextType,
    private readonly deps: CreateCaseDeps,
  ) {}

  listAssetCases = async (
    assetIdentifier: AssetIdentifier,
    limit: number = CASE_QUERY_LIMIT,
  ): Promise<LimitedList<AssetCase>> => {
    const caseView = await findAssetPassportView(this.client, MODEL.views.case);
    const viewReference = toViewReference(caseView);

    const response = await this.client.instances.query({
      with: {
        cases: {
          nodes: {
            filter: {
              and: [{ hasData: [viewReference] }, matchAssetRelation(caseView, assetIdentifier)],
            },
          },
          sort: sortByNewest(caseView, PROPERTIES.createdAt),
          limit: getRequestLimit(limit),
        },
      },
      select: {
        cases: {
          sources: [{ source: viewReference, properties: CASE_PROPERTIES }],
        },
      },
    });

    return toLimitedList(
      (response.items.cases ?? [])
        .filter(isNodeInstance)
        .map((node) => toAssetCase(node, caseView)),
      limit,
    );
  };

  countAssetCases = async (assetIdentifier: AssetIdentifier): Promise<number> => {
    const caseView = await findAssetPassportView(this.client, MODEL.views.case);

    return countNodes(this.client, caseView, matchAssetRelation(caseView, assetIdentifier));
  };

  createAssetCase = async (
    assetIdentifier: AssetIdentifier,
    input: NewAssetCase,
  ): Promise<void> => {
    const newCase = normalizeNewAssetCase(input);
    const caseView = await findAssetPassportView(this.client, MODEL.views.case);
    const author = await readAuthor(this.client);

    await this.client.instances.upsert({
      items: [
        {
          instanceType: INSTANCE_TYPE_NODE,
          space: MODEL.instanceSpace,
          externalId: `${CASE_EXTERNAL_ID_PREFIX}${this.deps.generateId()}`,
          sources: [
            {
              source: toViewReference(caseView),
              properties: {
                [PROPERTIES.title]: newCase.title,
                [PROPERTIES.description]: newCase.description,
                [PROPERTIES.status]: CaseStatus.OPEN,
                [PROPERTIES.assignee]: newCase.assignee,
                ...(author ?? {}),
                [PROPERTIES.createdAt]: new Date(this.deps.now()).toISOString(),
                [PROPERTIES.rangeStart]: new Date(newCase.rangeStart).toISOString(),
                [PROPERTIES.rangeEnd]: new Date(newCase.rangeEnd).toISOString(),
                [PROPERTIES.timeseries]: newCase.timeseries.map(({ space, externalId }) => ({
                  space,
                  externalId,
                })),
                [MODEL.properties.assetRelation]: {
                  space: assetIdentifier.space,
                  externalId: assetIdentifier.externalId,
                },
              },
            },
          ],
        },
      ],
      autoCreateDirectRelations: false,
      autoCreateStartNodes: false,
      autoCreateEndNodes: false,
    });
  };
}

export function createAssetCaseService(
  client: AssetContextType,
  overrides?: Partial<CreateCaseDeps>,
): AssetCaseService {
  return new CdfAssetCaseService(client, { ...defaultDeps, ...overrides });
}

function toAssetCase(node: NodeInstance, view: ViewIdentity): AssetCase {
  const properties = CasePropertiesSchema.parse(getNodeViewProperties(node, view) ?? {});
  const status = properties[PROPERTIES.status];

  return {
    space: node.space,
    externalId: node.externalId,
    title: properties[PROPERTIES.title] ?? node.externalId,
    description: properties[PROPERTIES.description],
    status: isCaseStatus(status) ? status : CaseStatus.OPEN,
    assignee: properties[PROPERTIES.assignee],
    author: properties[PROPERTIES.createdBy],
    createdTime: readTimeMs(properties[PROPERTIES.createdAt]) ?? node.createdTime,
    rangeStart: readTimeMs(properties[PROPERTIES.rangeStart]),
    rangeEnd: readTimeMs(properties[PROPERTIES.rangeEnd]),
    timeseries: properties[PROPERTIES.timeseries],
  };
}

function readTimeMs(timestamp: string | null): number | null {
  const timeMs = timestamp === null ? Number.NaN : Date.parse(timestamp);

  return Number.isNaN(timeMs) ? null : timeMs;
}

async function readAuthor(client: AssetContextType): Promise<Record<string, string> | null> {
  try {
    const profile = await client.profiles.me();
    const name = profile.displayName?.trim() || profile.email?.trim();

    return name
      ? { [PROPERTIES.createdBy]: name, [PROPERTIES.createdById]: profile.userIdentifier }
      : null;
  } catch {
    return null;
  }
}
