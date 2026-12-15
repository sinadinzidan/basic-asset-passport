import { CASE_INVALID_MESSAGE } from '../constants/cases';
import { NewAssetCaseSchema } from '../schemas/case';
import type { NewAssetCase } from '../types/case';

export function isNewAssetCaseValid(input: NewAssetCase): boolean {
  return NewAssetCaseSchema.safeParse(input).success;
}

export function normalizeNewAssetCase(input: NewAssetCase): NewAssetCase {
  const parsed = NewAssetCaseSchema.safeParse(input);

  if (!parsed.success) throw new Error(CASE_INVALID_MESSAGE);

  return parsed.data;
}
