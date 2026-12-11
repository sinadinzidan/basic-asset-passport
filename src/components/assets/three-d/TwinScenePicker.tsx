import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@cognite/aura/components/select';

import {
  LOADING_SCENES_MESSAGE,
  NO_SCENES_PLACEHOLDER,
  SCENE_PICKER_LABEL,
  SCENES_UNAVAILABLE_MESSAGE,
} from '../../../constants/threeD';
import type { TwinScene } from '../../../types/scene';

type TwinScenePickerProps = {
  scenes: Pick<TwinScene, 'key' | 'name'>[];
  selectedSceneKey?: string;
  onSelect: (sceneKey: string) => void;
  isLoading?: boolean;
  hasError?: boolean;
};

function getPlaceholder(isLoading: boolean, hasError: boolean): string {
  if (isLoading) return LOADING_SCENES_MESSAGE;

  return hasError ? SCENES_UNAVAILABLE_MESSAGE : NO_SCENES_PLACEHOLDER;
}

export function TwinScenePicker({
  scenes,
  selectedSceneKey,
  onSelect,
  isLoading = false,
  hasError = false,
}: TwinScenePickerProps) {
  const placeholder = getPlaceholder(isLoading, hasError);
  const isDisabled = isLoading || hasError || scenes.length === 0;

  function handleValueChange(next: unknown): void {
    const scene = scenes.find((candidate) => candidate.key === next);

    if (scene) onSelect(scene.key);
  }

  return (
    <Select
      value={selectedSceneKey === undefined || isDisabled ? '' : selectedSceneKey}
      disabled={isDisabled}
      onValueChange={handleValueChange}
    >
      <SelectTrigger aria-label={SCENE_PICKER_LABEL} className="w-full sm:w-64">
        <SelectValue placeholder={placeholder}>
          {(selected: unknown) =>
            scenes.find((scene) => scene.key === selected)?.name ?? placeholder
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {scenes.map((scene) => (
          <SelectItem key={scene.key} value={scene.key}>
            {scene.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
