import { createContext, useContext } from 'react'
import type { Plan, Tx, TxType } from '../lib/types'

export type OpenDialog =
  | { kind: 'tx'; type: TxType; tx?: Tx; accountId?: string }
  | { kind: 'plan'; plan: Plan }
  | { kind: 'account'; id: string }
  | { kind: 'account-form'; id?: string }
  | null

export const DialogContext = createContext<(d: OpenDialog) => void>(() => {})
export const useDialog = () => useContext(DialogContext)
