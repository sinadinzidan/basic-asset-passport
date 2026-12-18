import { ThreeDView } from '../../../components/assets/three-d';
import { useWidgetThreeDViewModel } from '../hooks/view-models/useWidgetThreeDViewModel';
import { WidgetThreeDClientProvider } from '../providers/WidgetThreeDClientProvider';

export function WidgetThreeDView() {
  const { canUseWidgetEngine } = useWidgetThreeDViewModel();

  if (!canUseWidgetEngine) return <ThreeDView />;

  return (
    <WidgetThreeDClientProvider>
      <ThreeDView />
    </WidgetThreeDClientProvider>
  );
}
