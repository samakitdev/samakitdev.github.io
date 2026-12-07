import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

type Base64Mode = 'encode' | 'decode'
type InputType = 'text' | 'image'

interface Base64UiState {
  mode: Base64Mode
  inputType: InputType
}

const initialState: Base64UiState = {
  mode: 'encode',
  inputType: 'text',
}

const base64UiSlice = createSlice({
  name: 'base64Ui',
  initialState,
  reducers: {
    setBase64Mode(state, action: PayloadAction<Base64Mode>) {
      state.mode = action.payload
    },
    setInputType(state, action: PayloadAction<InputType>) {
      state.inputType = action.payload
    },
  },
})

export const { setBase64Mode, setInputType } = base64UiSlice.actions
export default base64UiSlice.reducer
