import type { BackgroundStep } from './steps/input/BackgroundStep';
import type { BalanceStep } from './steps/colour/BalanceStep';
import type { ChromaStep } from './steps/colour/ChromaStep';
import type { ColourStep } from './steps/colour/ColourStep';
import type { CombineStep } from './steps/colour/CombineStep';
import type { DisplayStep } from './steps/finish/DisplayStep';
import type { FadeStep } from './steps/input/FadeStep';
import type { GradientStep } from './steps/input/GradientStep';
import type { LocalContrastStep } from './steps/finish/LocalContrastStep';
import type { LookStep } from './steps/finish/LookStep';
import type { LuminanceStep } from './steps/colour/LuminanceStep';
import type { NormaliseStep } from './steps/input/NormaliseStep';
import type { SaturationStep } from './steps/finish/SaturationStep';
import type { StretchStep } from './steps/input/StretchStep';
import type { ToneStep } from './steps/finish/ToneStep';

/**
 * A render step's kind and params without its on/off flag: what the step registry's defaults hold.
 */
export type StepParams =
    | LookStep
    | BackgroundStep
    | GradientStep
    | NormaliseStep
    | FadeStep
    | StretchStep
    | ColourStep
    | CombineStep
    | LuminanceStep
    | ChromaStep
    | BalanceStep
    | LocalContrastStep
    | ToneStep
    | SaturationStep
    | DisplayStep;
