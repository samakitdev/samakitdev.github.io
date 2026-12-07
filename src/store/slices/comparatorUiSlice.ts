import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface ComparatorUiState {
  leftView: 'tree' | 'edit'
  rightView: 'tree' | 'edit'
  caseInsensitive: boolean
  ignoreArrayOrder: boolean
  onlyDifferences: boolean
  ignorePaths: string
}

const initialState: ComparatorUiState = {
  leftView: 'edit',
  rightView: 'edit',
  caseInsensitive: false,
  ignoreArrayOrder: false,
  onlyDifferences: false,
  ignorePaths: '',
}

const comparatorUiSlice = createSlice({
  name: 'comparatorUi',
  initialState,
  reducers: {
    setLeftView(state, action: PayloadAction<'tree' | 'edit'>) {
      state.leftView = action.payload
    },
    setRightView(state, action: PayloadAction<'tree' | 'edit'>) {
      state.rightView = action.payload
    },
    toggleCaseInsensitive(state) {
      state.caseInsensitive = !state.caseInsensitive
    },
    toggleIgnoreArrayOrder(state) {
      state.ignoreArrayOrder = !state.ignoreArrayOrder
    },
    toggleOnlyDifferences(state) {
      state.onlyDifferences = !state.onlyDifferences
    },
    setIgnorePaths(state, action: PayloadAction<string>) {
      state.ignorePaths = action.payload
    },
  },
})

export const { setLeftView, setRightView, toggleCaseInsensitive, toggleIgnoreArrayOrder, toggleOnlyDifferences, setIgnorePaths } =
  comparatorUiSlice.actions
export default comparatorUiSlice.reducer
