import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface Base64InputState {
  text: string
}

const initialState: Base64InputState = {
  text: '',
}

const base64InputSlice = createSlice({
  name: 'base64Input',
  initialState,
  reducers: {
    setBase64Input(state, action: PayloadAction<string>) {
      state.text = action.payload
    },
  },
})

export const { setBase64Input } = base64InputSlice.actions
export default base64InputSlice.reducer
