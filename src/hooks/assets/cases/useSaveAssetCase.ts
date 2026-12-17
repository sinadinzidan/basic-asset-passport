import { isNewAssetCaseValid } from '../../../lib/caseInput';
import { getErrorReason } from '../../../lib/errorReason';
import type { AssetIdentifier } from '../../../types/asset';
import type { NewAssetCase } from '../../../types/case';

import { useAddAssetCase } from './useAddAssetCase';

export function useSaveAssetCase(assetIdentifier: AssetIdentifier) {
  const { addCase, isAdding, error, discardError } = useAddAssetCase(assetIdentifier);

  function canSave(newCase: NewAssetCase): boolean {
    return isNewAssetCaseValid(newCase) && !isAdding;
  }

  function save(newCase: NewAssetCase, onSaved: () => void): void {
    if (!canSave(newCase)) return;

    void addCase(newCase).then(onSaved, () => undefined);
  }

  return {
    isSaving: isAdding,
    hasSaveFailed: error !== null,
    saveErrorReason: getErrorReason(error),
    canSave,
    save,
    discardSaveError: discardError,
  };
}
