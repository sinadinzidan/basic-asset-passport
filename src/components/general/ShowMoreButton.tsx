import { GeneralButton } from './GeneralButton';

type ShowMoreButtonProps = {
  label: string;
  isLoading: boolean;
  onShowMore: () => void;
  isCompact?: boolean;
};

export function ShowMoreButton({
  label,
  isLoading,
  onShowMore,
  isCompact = false,
}: ShowMoreButtonProps) {
  return (
    <div className="flex justify-center">
      <GeneralButton
        disabled={isLoading}
        onClick={onShowMore}
        size={isCompact ? 'sm' : undefined}
        variant="outline"
      >
        {isLoading ? 'Loading...' : label}
      </GeneralButton>
    </div>
  );
}
