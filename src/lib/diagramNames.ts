import { DIAGRAM_NAME_LOCALE } from '../constants/diagrams';

const DIAGRAM_NAME_COLLATOR = new Intl.Collator(DIAGRAM_NAME_LOCALE);

export function compareDiagramNames(first: string, second: string): number {
  return DIAGRAM_NAME_COLLATOR.compare(first, second);
}
