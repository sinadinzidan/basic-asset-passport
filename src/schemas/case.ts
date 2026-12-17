import { z } from 'zod';

import { MODEL } from '../config/model';
import {
  CASE_ASSIGNEE_MAX_LENGTH,
  CASE_DESCRIPTION_MAX_LENGTH,
  CASE_TIMESERIES_MAX_COUNT,
  CASE_TITLE_MAX_LENGTH,
} from '../constants/cases';

import { AssetIdentifierSchema } from './asset';
import { OptionalTextSchema } from './text';

const PROPERTIES = MODEL.properties.case;

const InstanceReferenceSchema = AssetIdentifierSchema.refine(
  ({ space, externalId }) => space !== '' && externalId !== '',
);

export const CasePropertiesSchema = z.object({
  [PROPERTIES.title]: OptionalTextSchema,
  [PROPERTIES.description]: OptionalTextSchema,
  [PROPERTIES.status]: OptionalTextSchema,
  [PROPERTIES.assignee]: OptionalTextSchema,
  [PROPERTIES.createdBy]: OptionalTextSchema,
  [PROPERTIES.createdAt]: OptionalTextSchema,
  [PROPERTIES.rangeStart]: OptionalTextSchema,
  [PROPERTIES.rangeEnd]: OptionalTextSchema,
  [PROPERTIES.timeseries]: z
    .array(z.unknown())
    .nullish()
    .transform((items) =>
      (items ?? []).flatMap((item) => {
        const parsed = InstanceReferenceSchema.safeParse(item);

        return parsed.success ? [parsed.data] : [];
      }),
    ),
});

export const NewAssetCaseSchema = z
  .object({
    title: z.string().trim().min(1).max(CASE_TITLE_MAX_LENGTH),
    description: z.string().trim().max(CASE_DESCRIPTION_MAX_LENGTH),
    assignee: z.string().trim().min(1).max(CASE_ASSIGNEE_MAX_LENGTH),
    timeseries: z.array(InstanceReferenceSchema).min(1).max(CASE_TIMESERIES_MAX_COUNT),
    rangeStart: z.number().int().nonnegative(),
    rangeEnd: z.number().int().nonnegative(),
  })
  .refine((input) => input.rangeEnd > input.rangeStart);
