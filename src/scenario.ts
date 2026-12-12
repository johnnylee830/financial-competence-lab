import { sofie, transfer } from './explore/data'
import type { Scenario } from './types'

// Version 1.1 changes only the order of contacts after Sofie.
const alternate: Scenario = {
  ...sofie,
  version: '1.1',
  messages: [sofie.messages[0], ...sofie.messages.slice(1).reverse()],
}
export const releases = [
  { data: sofie, label: '預設順序' },
  { data: alternate, label: '親友訊息反序' },
]
export function scenarioFor(version: string, isTransfer = false) {
  if (isTransfer) return transfer
  const release = releases.find((item) => item.data.version === version)
  if (!release) throw new Error('找不到此情境版本')
  return release.data
}
