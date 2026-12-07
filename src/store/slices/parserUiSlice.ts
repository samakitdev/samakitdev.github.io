import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

type ViewMode = 'formatted' | 'minified' | 'tree'

interface ParserUiState {
  view: ViewMode
}

const initialState: ParserUiState = {
  view: 'formatted',
}

const parserUiSlice = createSlice({
  name: 'parserUi',
  initialState,
  reducers: {
    setView(state, action: PayloadAction<ViewMode>) {
      state.view = action.payload
    },
  },
})

export const { setView } = parserUiSlice.actions
export default parserUiSlice.reducer
