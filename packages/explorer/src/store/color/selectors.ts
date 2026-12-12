import type { RgbOverride } from '../../@types/color/RgbOverride';
import type { ColorState } from '../../@types/store/ColorState';
import type { RootState } from '../../@types/store/RootState';

export function selectColor({ color }: RootState): ColorState {
    return color;
}

export function selectOverride({ color }: RootState): RgbOverride {
    return color.override;
}

export function selectOpacity({ color }: RootState): number {
    return color.opacity;
}
