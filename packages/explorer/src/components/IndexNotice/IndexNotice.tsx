import cx from 'classnames'
import type { ReactNode } from 'react'
import type { IndexState } from '../../store/index/indexSlice'
import { LOADING_TEXT } from './IndexNotice.constants'
import styles from './IndexNotice.module.css'

export type IndexNoticeProps = {
  readonly status: IndexState['status']
  readonly error: string | null
}

function IndexNotice({ status, error }: IndexNoticeProps): ReactNode {
  if (status === 'ready') return null
  const failed = status === 'error'
  return (
    <p className={cx(styles.root, failed && styles.error)} role={failed ? 'alert' : 'status'}>
      {failed ? error : LOADING_TEXT}
    </p>
  )
}

export default IndexNotice
