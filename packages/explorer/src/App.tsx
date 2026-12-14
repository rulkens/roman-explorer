import FilterCountLegend from './components/viewTools/FilterCountLegend/FilterCountLegend';
import AreaPanelContainer from './components/containers/areaPanel/AreaPanelContainer';
import OutputHistogramContainer from './components/containers/OutputHistogramContainer';
import DebugToolbarContainer from './components/containers/DebugToolbarContainer';
import HoverCardContainer from './components/containers/HoverCardContainer';
import SkycellsNoticeContainer from './components/containers/SkycellsNoticeContainer';
import SearchBoxContainer from './components/containers/SearchBoxContainer';
import ClearSelectionKeyContainer from './components/containers/ClearSelectionKeyContainer';
import SkyViewContainer from './components/containers/SkyViewContainer';
import styles from './App.module.css';

export function App() {
    return (
        <div className={styles.root}>
            <SkyViewContainer />
            <HoverCardContainer />
            <SearchBoxContainer />
            <ClearSelectionKeyContainer />
            <AreaPanelContainer />
            <SkycellsNoticeContainer />
            <div className={styles.bottomLeftColumn}>
                <OutputHistogramContainer />
                <DebugToolbarContainer />
                <FilterCountLegend />
            </div>
        </div>
    );
}
