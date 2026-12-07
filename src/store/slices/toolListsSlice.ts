import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { addRecent, toggleStar } from '@/utils/toolLists'

interface ToolListsState {
  recent: string[]
  starred: string[]
}

const initialState: ToolListsState = { recent: [], starred: [] }

const toolListsSlice = createSlice({
  name: 'toolLists',
  initialState,
  reducers: {
    toolOpened(state, action: PayloadAction<string>) {
      state.recent = addRecent(state.recent, action.payload)
    },
    starToggled(state, action: PayloadAction<string>) {
      state.starred = toggleStar(state.starred, action.payload)
    },
  },
})

export const { toolOpened, starToggled } = toolListsSlice.actions
export default toolListsSlice.reducer
