import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface DiffState {
  left: string
  right: string
}

const initialState: DiffState = {
  left: '',
  right: '',
}

const diffSlice = createSlice({
  name: 'diff',
  initialState,
  reducers: {
    setLeft(state, action: PayloadAction<string>) {
      state.left = action.payload
    },
    setRight(state, action: PayloadAction<string>) {
      state.right = action.payload
    },
    setBoth(state, action: PayloadAction<{ left: string; right: string }>) {
      state.left = action.payload.left
      state.right = action.payload.right
    },
  },
})

export const { setLeft, setRight, setBoth } = diffSlice.actions
export default diffSlice.reducer
