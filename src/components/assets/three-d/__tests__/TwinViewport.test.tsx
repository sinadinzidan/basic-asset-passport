import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildFakeTwinViewer } from '../../../../__mocks__/fakeTwinViewer';
import { makeThreeDClient } from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import { TwinModelKind } from '../../../../enums/twinModelKind';
import type { CriticalityPin, TwinCriticalityControls } from '../../../../types/twin';
import type { TwinViewerPort } from '../../../../types/twinViewer';
import { TwinViewport } from '../TwinViewport';

describe(TwinViewport.name, () => {
  let viewer: TwinViewerPort;

  beforeEach(() => {
    viewer = buildFakeTwinViewer();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates the viewer in its canvas box and loads the models of the scene', async () => {
    const client = makeThreeDClient(viewer);

    renderViewport({}, client);

    await waitFor(() => expect(viewer.loadCadModel).toHaveBeenCalledWith(MODEL));
    expect(vi.mocked(client.createViewer).mock.calls[0][0]).toHaveAttribute('data-twin-canvas');
  });

  it('sizes the canvas box inside a pinned frame, since Reveal sets the box to position: relative', async () => {
    const client = makeThreeDClient(viewer);

    renderViewport({}, client);
    await waitFor(() => expect(client.createViewer).toHaveBeenCalled());

    const [canvasBox] = vi.mocked(client.createViewer).mock.calls[0];

    expect(canvasBox).toHaveClass('size-full');
    expect(canvasBox).not.toHaveClass('absolute');
    expect(canvasBox.parentElement).toHaveClass('absolute', 'inset-0');
  });

  it('shows the tools once the scene is ready and fits the scene from them', async () => {
    renderViewport();

    const toolbar = await screen.findByRole('toolbar', { name: '3D view tools' });

    await userEvent.click(within(toolbar).getByRole('button', { name: 'Fit the whole scene' }));

    expect(viewer.fitToModels).toHaveBeenCalledTimes(2);
  });

  it('opens on the saved camera of the scene and returns to it when fitting', async () => {
    renderViewport({ scene: { models: [MODEL], camera: CAMERA } });

    await userEvent.click(await screen.findByRole('button', { name: 'Fit the whole scene' }));

    expect(viewer.setCamera).toHaveBeenCalledTimes(2);
    expect(viewer.setCamera).toHaveBeenCalledWith(CAMERA);
    expect(viewer.fitToModels).not.toHaveBeenCalled();
  });

  it('disables zooming to the pick while nothing is picked', async () => {
    renderViewport();

    expect(await screen.findByRole('button', { name: 'Zoom to the picked asset' })).toBeDisabled();
  });

  it('zooms to the picked asset', async () => {
    renderViewport({ selectedNode: { revisionId: MODEL.revisionId, nodeId: 1 } });

    const zoom = await screen.findByRole('button', { name: 'Zoom to the picked asset' });

    await waitFor(() => expect(zoom).toBeEnabled());
    await waitFor(() => expect(viewer.fitToBox).toHaveBeenCalled());
    vi.mocked(viewer.fitToBox).mockClear();
    await userEvent.click(zoom);

    expect(viewer.fitToBox).toHaveBeenCalledTimes(1);
  });

  it('switches X-ray from a toolbar button that shows as pressed while on', async () => {
    const onToggleGhost = vi.fn();
    const { rerender } = renderViewport({ isGhosted: false, onToggleGhost });
    const xRay = await screen.findByRole('button', { name: /X-ray/ });

    expect(xRay).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(xRay);

    expect(onToggleGhost).toHaveBeenCalledOnce();

    rerender(<TwinViewport {...buildProps({ isGhosted: true, onToggleGhost })} />);

    expect(screen.getByRole('button', { name: /X-ray/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows a loading status while the model streams', async () => {
    vi.mocked(viewer.loadCadModel).mockReturnValue(new Promise(() => undefined));

    renderViewport();

    expect(await screen.findByText("Streaming the scene's models from CDF…")).toBeInTheDocument();
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
  });

  it('shows the error and loads again on retry', async () => {
    vi.mocked(viewer.loadCadModel).mockRejectedValueOnce(new Error('403 Forbidden'));

    renderViewport();

    expect(await screen.findByText('The scene did not load')).toBeInTheDocument();
    expect(screen.getByText('Reason: 403 Forbidden')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(viewer.loadCadModel).toHaveBeenCalledTimes(2));
  });

  it('explains a scene with no CAD model', async () => {
    vi.mocked(viewer.determineModelKind).mockResolvedValue(TwinModelKind.UNSUPPORTED);

    renderViewport();

    expect(await screen.findByText('Only CAD models are supported here')).toBeInTheDocument();
  });

  it('falls back to an error when the viewer cannot start', async () => {
    const client = makeThreeDClient(viewer, {
      createViewer: vi.fn(() => Promise.reject(new Error('WebGL not supported'))),
    });

    renderViewport({}, client);

    expect(await screen.findByText('3D view unavailable')).toBeInTheDocument();
    expect(screen.getByText('Reason: WebGL not supported')).toBeInTheDocument();
  });

  it('shows an overlay over the top of the 3D view', async () => {
    renderViewport({ overlay: <p>Finding Pump 1</p> });

    const overlay = await screen.findByText('Finding Pump 1');

    expect(overlay.closest('[data-twin-overlay]')).not.toBeNull();
  });

  it('docks the callout of the picked asset when the viewer cannot start', async () => {
    const client = makeThreeDClient(viewer, {
      createViewer: vi.fn(() => Promise.reject(new Error('WebGL not supported'))),
    });

    renderViewport(
      {
        selectedNode: { revisionId: MODEL.revisionId, nodeId: 1 },
        callout: <p>Node callout</p>,
      },
      client,
    );

    const callout = await screen.findByText('Node callout');

    expect(callout.closest('[data-twin-docked-callout]')).not.toBeNull();
    expect(callout.closest('[data-twin-callout]')).toBeNull();
  });

  it('docks the callout of the picked asset when the scene did not load', async () => {
    vi.mocked(viewer.loadCadModel).mockRejectedValue(new Error('403 Forbidden'));

    renderViewport({
      selectedNode: { revisionId: MODEL.revisionId, nodeId: 1 },
      callout: <p>Node callout</p>,
    });

    expect(await screen.findByText('The scene did not load')).toBeInTheDocument();
    expect(screen.getByText('Node callout').closest('[data-twin-docked-callout]')).not.toBeNull();
  });

  it('does not dock the callout while the scene is ready, it follows the pick instead', async () => {
    renderViewport({
      selectedNode: { revisionId: MODEL.revisionId, nodeId: 1 },
      callout: <p>Node callout</p>,
    });

    const callout = await screen.findByText('Node callout');

    expect(callout.closest('[data-twin-docked-callout]')).toBeNull();
  });

  it('pins the callout on the picked node once the model is ready', async () => {
    renderViewport({
      selectedNode: { revisionId: MODEL.revisionId, nodeId: 1 },
      callout: <p>Node callout</p>,
    });

    const callout = await screen.findByText('Node callout');
    const anchor = callout.closest<HTMLElement>('[data-twin-callout]');

    await waitFor(() => expect(anchor?.style.visibility).toBe('visible'));
    expect(anchor?.style.transform).toBe('translate(400px, 300px)');
  });

  it('shows no callout without a pick', async () => {
    renderViewport({ callout: <p>Node callout</p> });

    await screen.findByRole('toolbar');

    expect(screen.queryByText('Node callout')).not.toBeInTheDocument();
  });

  it('lights up and names the asset under the pointer', async () => {
    vi.mocked(viewer.pick).mockResolvedValue({
      revisionId: MODEL.revisionId,
      treeIndex: 47,
      point: new Vector3(1, 2, 3),
    });
    const resolveHover = vi.fn(() => ({
      revisionId: MODEL.revisionId,
      from: 44,
      count: 10,
      label: '27-PA-001',
    }));
    const { container } = renderViewport({ resolveHover });

    await screen.findByRole('toolbar');

    const [[move]] = vi.mocked(viewer.onPointerMove).mock.calls;

    move({ offsetX: 120, offsetY: 80 });

    const label = container.querySelector<HTMLElement>('[data-twin-hover-label]');

    await waitFor(() => expect(label?.textContent).toBe('27-PA-001'));
    expect(resolveHover).toHaveBeenCalledWith(MODEL.revisionId, 47);
    expect(label).toHaveAttribute('aria-hidden');
  });

  describe('criticality pins', () => {
    it('pins the high-criticality assets over the model, as buttons named after the asset', async () => {
      // Arrange
      const pins = [buildPin(1, 'Feed pump'), buildPin(2, 'Inlet separator')];

      vi.mocked(viewer.projectToScreen).mockImplementation((point) => ({
        x: point.x / 10,
        y: 0.5,
      }));

      // Act
      renderViewport({ criticality: buildCriticality({ pins }) });

      // Assert
      const feedPump = await screen.findByRole('button', {
        name: 'Open Feed pump, A - High criticality',
      });

      expect(
        screen.getByRole('button', { name: 'Open Inlet separator, A - High criticality' }),
      ).toBeInTheDocument();
      expect(within(feedPump).getByText('A - High criticality')).toBeInTheDocument();
      expect(feedPump.style.transform).toBe('translate(120px, 300px)');
    });

    it('picks the asset of a clicked pin', async () => {
      const onPick = vi.fn();
      const pin = buildPin(1, 'Feed pump');

      renderViewport({ criticality: buildCriticality({ pins: [pin], onPick }) });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Open Feed pump, A - High criticality' }),
      );

      expect(onPick).toHaveBeenCalledWith(pin);
    });

    it('switches the pins from a pressed toolbar button', async () => {
      const onToggle = vi.fn();

      renderViewport({ criticality: buildCriticality({ onToggle }) });

      const toggle = await screen.findByRole('button', { name: /Criticality/ });

      expect(toggle).toHaveAttribute('aria-pressed', 'true');

      await userEvent.click(toggle);

      expect(onToggle).toHaveBeenCalledOnce();
    });

    it('shows the toolbar button as not pressed while the pins are hidden', async () => {
      renderViewport({ criticality: buildCriticality({ isShown: false }) });

      expect(await screen.findByRole('button', { name: /Criticality/ })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    });

    it('has no criticality button or pins without criticality controls', async () => {
      const { container } = renderViewport();

      await screen.findByRole('toolbar');

      expect(screen.queryByRole('button', { name: /Criticality/ })).not.toBeInTheDocument();
      expect(container.querySelector('[data-twin-criticality-pins]')).toBeNull();
    });

    it('shows a notice in a corner of the viewer', async () => {
      renderViewport({ notice: <p>Pins unavailable</p> });

      const notice = await screen.findByText('Pins unavailable');

      expect(notice.closest('[data-twin-notice]')).not.toBeNull();
    });
  });

  it('disposes the viewer on unmount', async () => {
    const { unmount } = renderViewport();

    await waitFor(() => expect(viewer.loadCadModel).toHaveBeenCalled());
    unmount();

    expect(viewer.dispose).toHaveBeenCalled();
  });

  function renderViewport(
    extra: Partial<ComponentProps<typeof TwinViewport>> = {},
    client = makeThreeDClient(viewer),
  ) {
    return render(<TwinViewport {...buildProps(extra)} />, {
      wrapper: makeThreeDWrapper({ client }),
    });
  }
});

const MODEL = {
  modelId: 1,
  revisionId: 1,
  transform: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  },
};

const SCENE = { models: [MODEL] };

const CAMERA = {
  position: { x: 10, y: 20, z: 30 },
  rotation: { x: 0, y: 0, z: 0 },
  target: { x: 0, y: 0, z: 0 },
};

function buildProps(
  extra: Partial<ComponentProps<typeof TwinViewport>> = {},
): ComponentProps<typeof TwinViewport> {
  return {
    scene: SCENE,
    isGhosted: false,
    onToggleGhost: vi.fn(),
    onPick: vi.fn(),
    ...extra,
  };
}

function buildPin(nodeId: number, name: string): CriticalityPin {
  return {
    key: `${MODEL.revisionId}:${nodeId}`,
    assetKey: `reg:FLOC-${nodeId}`,
    revisionId: MODEL.revisionId,
    nodeId,
    treeIndex: nodeId,
    name,
    criticality: 'A - High criticality',
  };
}

function buildCriticality(
  overrides: Partial<TwinCriticalityControls> = {},
): TwinCriticalityControls {
  return {
    pins: [],
    isShown: true,
    onToggle: vi.fn(),
    onPick: vi.fn(),
    ...overrides,
  };
}
