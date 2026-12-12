import type { AutomationWindow } from '@roman-explorer/shared/@types/automation/AutomationWindow';
import type { RootState } from '../../@types/store/RootState';
import { selectSettled } from '../../store/sky/selectors';

/** Publishes `window.__romanExplorer` for Playwright tools; polling it is the only way they read state. */
export function installAutomationHook(getState: () => RootState): void {
    (window as AutomationWindow).__romanExplorer = {
        isSettled: () => selectSettled(getState()),
        coverageError: () => getState().skycells.coverageError,
    };
}
