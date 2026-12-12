import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { App } from './App';
import './styles/tokens.css';
import { rootSaga } from './sagas/rootSaga';
import { skycellsRequested } from './store/skycells/skycellsSlice';
import { sagaMiddleware, store } from './store/store';

sagaMiddleware.run(rootSaga);
store.dispatch(skycellsRequested());

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Provider store={store}>
            <App />
        </Provider>
    </StrictMode>,
);
