import type { BackgroundStep } from './steps/BackgroundStep';
import type { ColourStep } from './steps/ColourStep';
import type { CombineStep } from './steps/CombineStep';
import type { DisplayStep } from './steps/DisplayStep';
import type { FadeStep } from './steps/FadeStep';
import type { LuminanceStep } from './steps/LuminanceStep';
import type { NormaliseStep } from './steps/NormaliseStep';
import type { StretchStep } from './steps/StretchStep';

export type Step =
    | BackgroundStep
    | NormaliseStep
    | FadeStep
    | StretchStep
    | ColourStep
    | CombineStep
    | LuminanceStep
    | DisplayStep;
