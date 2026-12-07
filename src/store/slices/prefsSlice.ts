import { createSlice } from '@reduxjs/toolkit'

interface PrefsState {
  rememberInputs: boolean
}

const initialState: PrefsState = {
  rememberInputs: true,
}

const prefsSlice = createSlice({
  name: 'prefs',
  initialState,
  reducers: {
    toggleRememberInputs(state) {
      state.rememberInputs = !state.rememberInputs
    },
  },
})

export const { toggleRememberInputs } = prefsSlice.actions
export default prefsSlice.reducer
