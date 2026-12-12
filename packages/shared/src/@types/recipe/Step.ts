import type { BackgroundStep } from './BackgroundStep';
import type { ColourStep } from './ColourStep';
import type { CombineStep } from './CombineStep';
import type { DisplayStep } from './DisplayStep';
import type { NormaliseStep } from './NormaliseStep';
import type { StretchStep } from './StretchStep';

export type Step =
    BackgroundStep | NormaliseStep | StretchStep | ColourStep | CombineStep | DisplayStep;
