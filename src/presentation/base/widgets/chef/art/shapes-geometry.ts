import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';

type Paint = Omit<Extract<ChefNode, { kind: 'path' }>, 'kind' | 'd'>;

/**
 * Short constructors for the chef drawing's shapes.
 *
 * @remarks
 * - **They only build data** — the renderer turns it into SVG — so the art
 *   modules read like the SVG they were ported from.
 */
export const path = (d: string, paint: Paint = {}): ChefNode => ({ kind: 'path', d, ...paint });

export const ellipse = (cx: number, cy: number, rx: number, ry: number, paint: Paint = {}): ChefNode => ({
  kind: 'ellipse',
  cx,
  cy,
  rx,
  ry,
  ...paint,
});

export const circle = (cx: number, cy: number, r: number, paint: Paint = {}): ChefNode => ({ kind: 'circle', cx, cy, r, ...paint });

export const rect = (x: number, y: number, width: number, height: number, rx: number, paint: Paint = {}): ChefNode => ({
  kind: 'rect',
  x,
  y,
  width,
  height,
  rx,
  ...paint,
});

export const group = (children: readonly (ChefNode | null)[], paint: Paint & { motion?: string } = {}): ChefNode => ({
  kind: 'group',
  children: children.filter((child): child is ChefNode => child !== null),
  ...paint,
});

/** A round-capped line, the stroke most of the rig's details use. */
export const line = (d: string, stroke: string, strokeWidth: number, opacity?: number): ChefNode =>
  path(d, { stroke, strokeWidth, fill: 'none', strokeLinecap: 'round', ...(opacity === undefined ? {} : { opacity }) });
