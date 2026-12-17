import { z } from 'zod';

import { AssetIdentifierSchema } from './asset';
import { listOfKnown } from './list';
import { OptionalTextSchema } from './text';

const NameSchema = OptionalTextSchema.catch(null);

export const CadNodePropertiesSchema = z.object({
  object3D: AssetIdentifierSchema,
  cadNodeReference: z.coerce.number().int(),
  revisions: z.array(AssetIdentifierSchema.optional().catch(undefined)).catch([]),
  treeIndexes: listOfKnown(z.number()),
  subTreeSizes: listOfKnown(z.number()),
});

export const DescribablePropertiesSchema = z.object({
  name: NameSchema,
  description: z.string().optional().catch(undefined),
  tags: listOfKnown(z.string()),
  aliases: listOfKnown(z.string()),
});

export const LinkedAssetPropertiesSchema = DescribablePropertiesSchema.extend({
  object3D: AssetIdentifierSchema,
});

export type DescribableProperties = z.infer<typeof DescribablePropertiesSchema>;

const CoordinateSchema = z.number().catch(0);
const OptionalCoordinateSchema = z.number().optional().catch(undefined);

export const ScenePropertiesSchema = z
  .object({
    name: NameSchema,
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
    name: null,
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
