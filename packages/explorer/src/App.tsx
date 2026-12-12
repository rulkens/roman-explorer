import FilterCountLegend from './components/FilterCountLegend/FilterCountLegend';
import AreaPanelContainer from './components/containers/AreaPanelContainer';
import DebugToolbarContainer from './components/containers/DebugToolbarContainer';
import HoverCardContainer from './components/containers/HoverCardContainer';
import SkycellsNoticeContainer from './components/containers/SkycellsNoticeContainer';
import SearchBoxContainer from './components/containers/SearchBoxContainer';
import ClearSelectionKeyContainer from './components/containers/ClearSelectionKeyContainer';
import SkyViewContainer from './components/containers/SkyViewContainer';

export function App() {
    return (
        <div style={{ position: 'fixed', inset: 0, overflow: 'hidden' }}>
            <SkyViewContainer />
            <HoverCardContainer />
            <SearchBoxContainer />
            <FilterCountLegend />
            <ClearSelectionKeyContainer />
            <AreaPanelContainer />
            <SkycellsNoticeContainer />
            <DebugToolbarContainer />
        </div>
    );
}
