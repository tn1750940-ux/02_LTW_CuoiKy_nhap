import { configureStore } from '@reduxjs/toolkit';
import examSessionReducer from './examSessionSlice';

export const store = configureStore({
  reducer: {
    examSession: examSessionReducer,
  },
});
