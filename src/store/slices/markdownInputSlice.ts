import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface MarkdownInputState {
  text: string
}

const initialState: MarkdownInputState = {
  text: '',
}

const markdownInputSlice = createSlice({
  name: 'markdownInput',
  initialState,
  reducers: {
    setMarkdownInput(state, action: PayloadAction<string>) {
      state.text = action.payload
    },
  },
})

export const { setMarkdownInput } = markdownInputSlice.actions
export default markdownInputSlice.reducer
