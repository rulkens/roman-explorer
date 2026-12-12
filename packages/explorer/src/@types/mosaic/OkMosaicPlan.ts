import type { MosaicPlan } from './MosaicPlan';

export type OkMosaicPlan = Extract<MosaicPlan, { status: 'ok' }>;
