import { createContext } from 'react';

/** The id Modal names its dialog by (`aria-labelledby`); ModalHeader puts it on its title. */
export const ModalTitleIdContext = createContext<string | undefined>(undefined);
