import { configureStore } from '@reduxjs/toolkit';
import cartReducer from './cartSyncSlice';

export const store = configureStore({
  reducer: {
    cart: cartReducer,
  },
});
