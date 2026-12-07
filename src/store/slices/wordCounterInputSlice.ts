import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface WordCounterInputState {
  text: string
}

const initialState: WordCounterInputState = {
  text: '',
}

const wordCounterInputSlice = createSlice({
  name: 'wordCounterInput',
  initialState,
  reducers: {
    setWordCounterInput(state, action: PayloadAction<string>) {
      state.text = action.payload
    },
  },
})

export const { setWordCounterInput } = wordCounterInputSlice.actions
export default wordCounterInputSlice.reducer
