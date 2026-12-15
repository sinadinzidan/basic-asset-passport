import { z } from 'zod';

import { OptionalTextSchema } from './text';

const OptionalNumberSchema = z
  .number()
  .nullish()
  .transform((value) => value ?? null)
  .catch(null);

export const DiagramAnnotationPropertiesSchema = z.object({
  status: OptionalTextSchema.catch(null),
  startNodeText: OptionalTextSchema.catch(null),
  startNodeXMin: OptionalNumberSchema,
  startNodeXMax: OptionalNumberSchema,
  startNodeYMin: OptionalNumberSchema,
  startNodeYMax: OptionalNumberSchema,
  startNodePageNumber: OptionalNumberSchema,
});

export const DiagramFilePropertiesSchema = z.object({
  name: OptionalTextSchema.catch(null),
});
