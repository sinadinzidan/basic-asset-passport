import { z } from 'zod';

export const listOfKnown = <Item extends z.ZodType>(itemSchema: Item) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((items) =>
      items.flatMap((item) => {
        const parsed = itemSchema.safeParse(item);

        return parsed.success ? [parsed.data] : [];
      }),
    );
