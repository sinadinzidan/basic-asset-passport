import { MODEL } from '../config/model';
import { DIAGRAM_FIRST_PAGE } from '../constants/diagrams';
import { getInstanceKey } from '../lib/instanceKey';
import type { AssetDiagramRepository } from '../services/assets/diagrams/assetDiagramRepository';
import type { NodeInstance } from '../services/assets/viewHelpers';
import type { AssetIdentifier } from '../types/asset';
import type { AssetDiagram, DiagramBox, DiagramDrawing, DiagramPages } from '../types/assetDiagram';

import { MOCK_ASSETS, MOCK_RMDM_VIEW_SPACE, MOCK_VIEW_VERSION } from './mockAssetData';

export const MOCK_DIAGRAM_SPACE = 'mock-diagrams';
export const MOCK_DIAGRAM_NOT_FOUND_MESSAGE = 'The P&ID was not found.';

const PAGE_WIDTH = 1600;
const PAGE_HEIGHT = 1000;
const GRID_COLUMNS = 3;
const GRID_LEFT = 260;
const GRID_TOP = 200;
const COLUMN_GAP = 480;
const ROW_GAP = 270;
const SYMBOL_HALF = 60;
const BOX_HALF_WIDTH = 90;
const BOX_TOP = 75;
const BOX_BOTTOM = 118;
const TAG_OFFSET = 92;
const SYMBOL_KINDS = 5;
const PLANT_COUNT = 3;
const LEFT_OFF_EVERY = 7;
const LEFT_OFF_REMAINDER = 6;
const OVERVIEW_ASSET_COUNT = 4;
const MAX_SYMBOLS = 9;
const INK = '#1d2b3a';
const PAPER = '#f7f9fb';
const SVG_MIME_TYPE = 'image/svg+xml';

const PLANT_DRAWINGS = [
  { externalId: 'PID-G307', name: 'P&ID G307 · North Plant process' },
  { externalId: 'PID-G412', name: 'P&ID G412 · South Plant process' },
  { externalId: 'PID-G518', name: 'P&ID G518 · East Plant process' },
];

const OVERVIEW_DRAWING = { externalId: 'PID-0001', name: 'P&ID 0001 · Utility overview' };

export const MOCK_DIAGRAM_FOLDER = 'mock-diagrams';

type MockDrawing = {
  diagram: AssetDiagram;
  drawing: DiagramDrawing;
  svg: string;
};

export function makeMockDiagramRepository(): AssetDiagramRepository {
  const drawings = makeMockDrawings();

  function findDiagrams(assets: AssetIdentifier[]): AssetDiagram[] {
    const wanted = new Set(assets.map(getInstanceKey));

    return drawings
      .filter(({ drawing }) => drawing.boxes.some((box) => wanted.has(getInstanceKey(box.asset))))
      .map(({ diagram }) => diagram);
  }

  return {
    findAssetDiagrams: (assets: AssetIdentifier[]) => Promise.resolve(findDiagrams(assets)),
    findDiagramPages: (assets: AssetIdentifier[]) =>
      Promise.resolve(findDiagrams(assets).map(({ file, pages }) => ({ file, pages }))),
    nameDiagrams: (found: DiagramPages[]) =>
      Promise.resolve(
        found.flatMap(({ file }) =>
          drawings.flatMap(({ diagram }) =>
            diagram.key === getInstanceKey(file) ? [diagram] : [],
          ),
        ),
      ),
    loadDiagram: (file: AssetIdentifier) => {
      const match = drawings.find(({ diagram }) => diagram.key === getInstanceKey(file));

      return match
        ? Promise.resolve(match.drawing)
        : Promise.reject(new Error(MOCK_DIAGRAM_NOT_FOUND_MESSAGE));
    },
  };
}

export function makeMockDrawings(): MockDrawing[] {
  const onDrawings = MOCK_ASSETS.map((asset, index) => ({ asset, index })).filter(
    ({ index }) => index % LEFT_OFF_EVERY !== LEFT_OFF_REMAINDER,
  );

  const overview = makeMockDrawing(OVERVIEW_DRAWING, onDrawings.slice(0, OVERVIEW_ASSET_COUNT));

  const plants = PLANT_DRAWINGS.map((drawing, plantIndex) =>
    makeMockDrawing(
      drawing,
      onDrawings.filter(({ index }) => index % PLANT_COUNT === plantIndex).slice(0, MAX_SYMBOLS),
    ),
  );

  return [overview, ...plants];
}

function makeMockDrawing(
  { externalId, name }: { externalId: string; name: string },
  assets: { asset: NodeInstance; index: number }[],
): MockDrawing {
  const file = { space: MOCK_DIAGRAM_SPACE, externalId };

  const placed = assets.map(({ asset, index }, position) => ({
    asset,
    kind: index % SYMBOL_KINDS,
    x: GRID_LEFT + (position % GRID_COLUMNS) * COLUMN_GAP,
    y: GRID_TOP + Math.floor(position / GRID_COLUMNS) * ROW_GAP,
  }));

  const boxes: DiagramBox[] = placed.map(({ asset, x, y }) => ({
    key: `${MOCK_DIAGRAM_SPACE}:${externalId}-${asset.externalId}`,
    page: DIAGRAM_FIRST_PAGE,
    x: (x - BOX_HALF_WIDTH) / PAGE_WIDTH,
    y: (y - BOX_TOP) / PAGE_HEIGHT,
    width: (BOX_HALF_WIDTH * 2) / PAGE_WIDTH,
    height: (BOX_TOP + BOX_BOTTOM) / PAGE_HEIGHT,
    asset: { space: asset.space, externalId: asset.externalId },
    text: asset.externalId,
  }));

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}" font-family="Arial, sans-serif">`,
    `<rect width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="${PAPER}"/>`,
    `<rect x="20" y="20" width="${PAGE_WIDTH - 40}" height="${PAGE_HEIGHT - 40}" fill="none" stroke="${INK}" stroke-width="3"/>`,
    drawLines(placed),
    ...placed.map(({ asset, kind, x, y }) => drawSymbol(asset, kind, x, y)),
    drawTitleBlock(externalId, name),
    '</svg>',
  ].join('');

  return {
    diagram: {
      key: getInstanceKey(file),
      file,
      name,
      pages: [DIAGRAM_FIRST_PAGE],
    },
    drawing: {
      source: {
        type: 'url',
        url: `${import.meta.env.BASE_URL}${MOCK_DIAGRAM_FOLDER}/${externalId}.svg`,
        mimeType: SVG_MIME_TYPE,
      },
      boxes,
    },
    svg,
  };
}

function drawLines(placed: { x: number; y: number }[]): string {
  return placed
    .slice(1)
    .map((point, index) => {
      const from = placed[index];

      if (!from) return '';

      const path =
        from.y === point.y
          ? `M${from.x + SYMBOL_HALF} ${from.y} H${point.x - SYMBOL_HALF}`
          : `M${from.x} ${from.y + TAG_OFFSET + 20} V${from.y + ROW_GAP / 2} H${point.x} V${point.y - SYMBOL_HALF}`;

      const valveX = from.y === point.y ? (from.x + point.x) / 2 : point.x;
      const valveY = from.y === point.y ? from.y : from.y + ROW_GAP / 2;

      return [
        `<path d="${path}" fill="none" stroke="${INK}" stroke-width="2.5"/>`,
        `<path d="M${valveX - 14} ${valveY - 10} L${valveX + 14} ${valveY + 10} V${valveY - 10} L${valveX - 14} ${valveY + 10} Z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>`,
      ].join('');
    })
    .join('');
}

function drawSymbol(asset: NodeInstance, kind: number, centerX: number, centerY: number): string {
  const stroke = `fill="${PAPER}" stroke="${INK}" stroke-width="3"`;

  const shapes = [
    `<circle cx="${centerX}" cy="${centerY}" r="45" ${stroke}/><path d="M${centerX - 25} ${centerY + 20} L${centerX + 30} ${centerY} L${centerX - 25} ${centerY - 20} Z" ${stroke}/>`,
    `<path d="M${centerX - 50} ${centerY - 45} L${centerX + 50} ${centerY - 25} V${centerY + 25} L${centerX - 50} ${centerY + 45} Z" ${stroke}/>`,
    `<circle cx="${centerX}" cy="${centerY}" r="45" ${stroke}/><path d="M${centerX - 45} ${centerY} L${centerX - 25} ${centerY - 18} L${centerX - 5} ${centerY + 18} L${centerX + 15} ${centerY - 18} L${centerX + 35} ${centerY + 18} L${centerX + 45} ${centerY}" fill="none" stroke="${INK}" stroke-width="3"/>`,
    `<rect x="${centerX - 38}" y="${centerY - SYMBOL_HALF}" width="76" height="120" rx="34" ${stroke}/>`,
    `<rect x="${centerX - SYMBOL_HALF}" y="${centerY - 34}" width="120" height="68" rx="34" ${stroke}/>`,
  ];

  return [
    shapes[kind] ?? shapes[0],
    `<text x="${centerX}" y="${centerY + TAG_OFFSET}" text-anchor="middle" font-size="18" font-weight="700" fill="${INK}">${escapeXml(asset.externalId)}</text>`,
    `<text x="${centerX}" y="${centerY + TAG_OFFSET + 20}" text-anchor="middle" font-size="13" fill="${INK}">${escapeXml(readAssetName(asset))}</text>`,
  ].join('');
}

function drawTitleBlock(externalId: string, name: string): string {
  const left = PAGE_WIDTH - 460;
  const top = PAGE_HEIGHT - 130;

  return [
    `<rect x="${left}" y="${top}" width="420" height="90" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>`,
    `<text x="${left + 16}" y="${top + 34}" font-size="22" font-weight="700" fill="${INK}">${escapeXml(externalId)}</text>`,
    `<text x="${left + 16}" y="${top + 64}" font-size="15" fill="${INK}">${escapeXml(name)}</text>`,
  ].join('');
}

function readAssetName(asset: NodeInstance): string {
  const name =
    asset.properties?.[MOCK_RMDM_VIEW_SPACE]?.[`${MODEL.views.asset}/${MOCK_VIEW_VERSION}`]?.[
      MODEL.properties.asset.name
    ];

  return typeof name === 'string' ? name : asset.externalId;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
