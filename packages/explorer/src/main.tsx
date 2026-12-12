import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { App } from './App';
import '@roman-explorer/shared/styles/global.css';
import { installAutomationHook } from './services/automationHook/installAutomationHook';
import { rootSaga } from './store/@global/sagas/rootSaga';
import { sagaMiddleware, store } from './store/store';

sagaMiddleware.run(rootSaga);
installAutomationHook(store.getState);

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Provider store={store}>
            <App />
        </Provider>
    </StrictMode>,
);
