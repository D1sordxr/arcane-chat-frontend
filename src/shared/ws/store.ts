import { create } from 'zustand'
import type { WsConnectionStatus } from './types'

interface WsStatusStoreState {
  status: WsConnectionStatus
  setStatus: (status: WsConnectionStatus) => void
}

export const useWsStatusStore = create<WsStatusStoreState>((set) => ({
  status: 'idle',
  setStatus: (status) => set({ status }),
}))
