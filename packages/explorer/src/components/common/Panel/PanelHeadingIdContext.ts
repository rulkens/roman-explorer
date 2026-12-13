import { createContext } from 'react';

/** The id Panel names itself by (`aria-labelledby`); PanelHeader puts it on its heading. */
export const PanelHeadingIdContext = createContext<string | undefined>(undefined);
