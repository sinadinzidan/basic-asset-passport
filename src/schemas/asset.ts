import { z } from 'zod';

import { MODEL } from '../config/model';

import { OptionalTextSchema } from './text';

const PROPERTIES = MODEL.properties.asset;

export const AssetListPropertiesSchema = z.object({
  [PROPERTIES.name]: OptionalTextSchema,
  [PROPERTIES.description]: OptionalTextSchema,
  [PROPERTIES.plantName]: OptionalTextSchema,
  [PROPERTIES.status]: OptionalTextSchema,
  [PROPERTIES.criticality]: OptionalTextSchema,
});

export const AssetIdentifierSchema = z.object({
  space: z.string(),
  externalId: z.string(),
});

const AggregateCountSchema = z.object({ value: z.number() });

export const AssetChildCountGroupSchema = z.object({
  group: z.object({ [PROPERTIES.parent]: AssetIdentifierSchema }),
  aggregates: z.tuple([AggregateCountSchema], z.unknown()),
});

export const AssetPlantGroupSchema = z.object({
  group: z.object({
    [PROPERTIES.plantName]: z.string().refine((plantName) => plantName.trim().length > 0),
  }),
});
