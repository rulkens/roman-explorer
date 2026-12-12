import FilterCountLegend from './components/FilterCountLegend/FilterCountLegend';
import AreaPanelContainer from './components/containers/AreaPanelContainer';
import HoverCardContainer from './components/containers/HoverCardContainer';
import SkycellsNoticeContainer from './components/containers/SkycellsNoticeContainer';
import SelectToolButtonContainer from './components/containers/SelectToolButtonContainer';
import SkyViewContainer from './components/containers/SkyViewContainer';

export function App() {
    return (
        <div style={{ position: 'fixed', inset: 0, overflow: 'hidden' }}>
            <SkyViewContainer />
            <HoverCardContainer />
            <FilterCountLegend />
            <SelectToolButtonContainer />
            <AreaPanelContainer />
            <SkycellsNoticeContainer />
        </div>
    );
}
