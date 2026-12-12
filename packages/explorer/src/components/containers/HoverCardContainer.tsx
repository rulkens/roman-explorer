import type { ReactNode } from 'react'
import { useAppSelector, useSkycellIndex } from '../../store/hooks'
import HoverCard from '../HoverCard/HoverCard'

function HoverCardContainer(): ReactNode {
  const hovered = useAppSelector((state) => state.sky.hovered)
  const index = useSkycellIndex()
  const skycell = hovered && index ? (index.byName.get(hovered) ?? null) : null
  return <HoverCard skycell={skycell} />
}

export default HoverCardContainer
