import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface ParserInputState {
  text: string
}

const initialState: ParserInputState = {
  text: '',
}

const parserInputSlice = createSlice({
  name: 'parserInput',
  initialState,
  reducers: {
    setInputText(state, action: PayloadAction<string>) {
      state.text = action.payload
    },
  },
})

export const { setInputText } = parserInputSlice.actions
export default parserInputSlice.reducer
