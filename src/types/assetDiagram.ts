import type { FileSource } from '../cognite-file-viewer/types';

import type { AssetIdentifier } from './asset';

export type DiagramBox = {
  key: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  asset: AssetIdentifier;
  text: string | null;
};

export type AssetDiagram = {
  key: string;
  file: AssetIdentifier;
  name: string;
  pages: number[];
};

export type DiagramPages = {
  file: AssetIdentifier;
  pages: number[];
};

export type DiagramDrawing = {
  source: FileSource;
  boxes: DiagramBox[];
};
