import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { persistStore, persistReducer, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist'
import storage from 'redux-persist/lib/storage'
import themeReducer from './slices/themeSlice'
import diffReducer from './slices/diffSlice'
import comparatorUiReducer from './slices/comparatorUiSlice'
import parserInputReducer from './slices/parserInputSlice'
import parserUiReducer from './slices/parserUiSlice'
import base64InputReducer from './slices/base64InputSlice'
import base64UiReducer from './slices/base64UiSlice'
import markdownInputReducer from './slices/markdownInputSlice'
import wordCounterInputReducer from './slices/wordCounterInputSlice'
import prefsReducer from './slices/prefsSlice'
import toolListsReducer from './slices/toolListsSlice'
import { filterPersisted } from '@/lib/persistFilter'

const filteredStorage = {
  getItem: (key: string) => storage.getItem(key),
  setItem: (key: string, value: string) => storage.setItem(key, filterPersisted(value)),
  removeItem: (key: string) => storage.removeItem(key),
}

const persistConfig = {
  key: 'root',
  storage: filteredStorage,
  whitelist: ['theme', 'diff', 'comparatorUi', 'parserInput', 'parserUi', 'base64Input', 'base64Ui', 'markdownInput', 'wordCounterInput', 'prefs', 'toolLists'],
}

const rootReducer = combineReducers({
  theme: themeReducer,
  diff: diffReducer,
  comparatorUi: comparatorUiReducer,
  parserInput: parserInputReducer,
  parserUi: parserUiReducer,
  base64Input: base64InputReducer,
  base64Ui: base64UiReducer,
  markdownInput: markdownInputReducer,
  wordCounterInput: wordCounterInputReducer,
  prefs: prefsReducer,
  toolLists: toolListsReducer,
})

const persistedReducer = persistReducer(persistConfig, rootReducer)

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
})

export const persistor = persistStore(store)

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
