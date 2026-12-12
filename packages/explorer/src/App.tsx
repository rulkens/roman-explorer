import FilterCountLegend from './components/FilterCountLegend/FilterCountLegend'
import HoverCardContainer from './components/containers/HoverCardContainer'
import IndexNoticeContainer from './components/containers/IndexNoticeContainer'
import SkyViewContainer from './components/containers/SkyViewContainer'

export function App() {
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden' }}>
      <SkyViewContainer />
      <HoverCardContainer />
      <FilterCountLegend />
      <IndexNoticeContainer />
    </div>
  )
}
