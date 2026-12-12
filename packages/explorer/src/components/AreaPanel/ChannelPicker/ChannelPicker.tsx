import type { ReactNode } from 'react';
import type { Rgb } from '../../../@types/color/Rgb';
import type { FilterCoverage } from '../../../@types/selection/FilterCoverage';
import { CHANNEL_LABELS } from '../AreaPanel.constants';
import { CHANNELS } from './ChannelPicker.constants';
import styles from './ChannelPicker.module.css';

export type ChannelPickerProps = {
    readonly rgb: Rgb;
    readonly coverage: FilterCoverage[];
    readonly onChannel: (channel: keyof Rgb, filter: string) => void;
};

function ChannelPicker({ rgb, coverage, onChannel }: ChannelPickerProps): ReactNode {
    return (
        <div className={styles.root}>
            {CHANNELS.map((channel) => (
                <label key={channel} className={styles.channel} data-channel={channel}>
                    <span className={styles.label}>{CHANNEL_LABELS[channel]}</span>
                    <select
                        className={styles.select}
                        value={rgb[channel]}
                        onChange={(event) => onChannel(channel, event.target.value)}
                    >
                        {coverage.map(({ filter }) => (
                            <option key={filter} value={filter}>
                                {filter}
                            </option>
                        ))}
                    </select>
                </label>
            ))}
        </div>
    );
}

export default ChannelPicker;
