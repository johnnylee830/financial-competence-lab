import type { WorkProps } from '../types'
import { scaffold } from '../scaffold'
import { Comparison, Matrix } from './comparison'
import { Calculator } from './Calculator'
import { Triangle } from './Triangle'
import './explore.css'

export { Exploration } from './Exploration'
export { Calculator }

export function Analysis(props: WorkProps) {
  const guide = scaffold(props.mode, props.scenario.id === 'transfer' ? 'transfer' : 'analysis')
  if (!guide.matrix) return <Calculator {...props} />
  return (
    <div className="stack fx-analysis">
      <Comparison {...props} />
      <Triangle {...props} />
      <div className="panel">
        <Calculator {...props} />
      </div>
      <Matrix {...props} />
    </div>
  )
}
