import type { BackgroundStep } from './steps/BackgroundStep';
import type { BalanceStep } from './steps/BalanceStep';
import type { ColourStep } from './steps/ColourStep';
import type { CombineStep } from './steps/CombineStep';
import type { DisplayStep } from './steps/DisplayStep';
import type { FadeStep } from './steps/FadeStep';
import type { LocalContrastStep } from './steps/LocalContrastStep';
import type { LuminanceStep } from './steps/LuminanceStep';
import type { NormaliseStep } from './steps/NormaliseStep';
import type { SaturationStep } from './steps/SaturationStep';
import type { StretchStep } from './steps/StretchStep';
import type { ToneStep } from './steps/ToneStep';

/**
 * A render step's kind and params without its on/off flag: what the step registry's defaults hold.
 */
export type StepParams =
    | BackgroundStep
    | NormaliseStep
    | FadeStep
    | StretchStep
    | ColourStep
    | CombineStep
    | LuminanceStep
    | BalanceStep
    | LocalContrastStep
    | ToneStep
    | SaturationStep
    | DisplayStep;
