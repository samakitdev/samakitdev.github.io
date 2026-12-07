import { createSlice } from '@reduxjs/toolkit'

interface ThemeState {
  dark: boolean
}

const initialState: ThemeState = {
  dark: typeof window !== 'undefined'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false,
}

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    toggleTheme(state) {
      state.dark = !state.dark
    },
    setTheme(state, action: { payload: boolean }) {
      state.dark = action.payload
    },
  },
})

export const { toggleTheme, setTheme } = themeSlice.actions
export default themeSlice.reducer
