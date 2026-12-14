import { z } from 'zod';

import { listOfKnown } from './list';

const hasText = (text: string): boolean => text.trim().length > 0;

const OptionalTextSchema = z.string().refine(hasText).optional().catch(undefined);

export const InstanceReferenceSchema = z.object({ space: z.string(), externalId: z.string() });

export const CadNodePropertiesSchema = z.object({
  object3D: InstanceReferenceSchema,
  cadNodeReference: z.coerce.number().int(),
  revisions: z.array(InstanceReferenceSchema.optional().catch(undefined)).catch([]),
  treeIndexes: listOfKnown(z.number()),
  subTreeSizes: listOfKnown(z.number()),
});

export const DescribablePropertiesSchema = z.object({
  name: OptionalTextSchema,
  description: z.string().optional().catch(undefined),
  tags: listOfKnown(z.string()),
  aliases: listOfKnown(z.string()),
});

export const LinkedAssetPropertiesSchema = DescribablePropertiesSchema.extend({
  object3D: InstanceReferenceSchema,
});

export type DescribableProperties = z.infer<typeof DescribablePropertiesSchema>;

const CoordinateSchema = z.number().catch(0);
const OptionalCoordinateSchema = z.number().optional().catch(undefined);

export const ScenePropertiesSchema = z
  .object({
    name: OptionalTextSchema,
    cameraTranslationX: CoordinateSchema,
    cameraTranslationY: CoordinateSchema,
    cameraTranslationZ: CoordinateSchema,
    cameraEulerRotationX: CoordinateSchema,
    cameraEulerRotationY: CoordinateSchema,
    cameraEulerRotationZ: CoordinateSchema,
    cameraTargetX: OptionalCoordinateSchema,
    cameraTargetY: OptionalCoordinateSchema,
    cameraTargetZ: OptionalCoordinateSchema,
  })
  .catch({
    cameraTranslationX: 0,
    cameraTranslationY: 0,
    cameraTranslationZ: 0,
    cameraEulerRotationX: 0,
    cameraEulerRotationY: 0,
    cameraEulerRotationZ: 0,
  });

export const SceneRevisionPropertiesSchema = z.object({
  revisionId: z.coerce.number().int().positive(),
  translationX: CoordinateSchema,
  translationY: CoordinateSchema,
  translationZ: CoordinateSchema,
  eulerRotationX: CoordinateSchema,
  eulerRotationY: CoordinateSchema,
  eulerRotationZ: CoordinateSchema,
  scaleX: CoordinateSchema,
  scaleY: CoordinateSchema,
  scaleZ: CoordinateSchema,
});
