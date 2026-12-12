import type { BackgroundStep } from './BackgroundStep';
import type { ColourStep } from './ColourStep';
import type { CombineStep } from './CombineStep';
import type { DisplayStep } from './DisplayStep';
import type { FadeStep } from './FadeStep';
import type { NormaliseStep } from './NormaliseStep';
import type { StretchStep } from './StretchStep';

export type Step =
    | BackgroundStep
    | NormaliseStep
    | FadeStep
    | StretchStep
    | ColourStep
    | CombineStep
    | DisplayStep;
