import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import { createSkyAdapter } from '../../services/skyAdapter/createSkyAdapter';
import styles from './SkyView.module.css';

/**
 * Props of the Aladin sky view.
 * `onReady` gets the sky adapter once Aladin is up.
 * Keep it stable: a new callback creates the adapter again.
 */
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
