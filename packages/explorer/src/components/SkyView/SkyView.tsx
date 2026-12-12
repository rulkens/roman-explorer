import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import { createSkyAdapter } from '../../resources/skyAdapter/createSkyAdapter';
import styles from './SkyView.module.css';

export type SkyViewProps = {
    readonly onReady: (adapter: SkyAdapter) => void;
};

function SkyView({ onReady }: SkyViewProps): ReactNode {
    const host = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        createSkyAdapter(host.current!).then((adapter) => {
            if (!cancelled) onReady(adapter);
        });
        return () => {
            cancelled = true;
        };
    }, [onReady]);

    return <div ref={host} className={styles.root} />;
}

export default SkyView;
