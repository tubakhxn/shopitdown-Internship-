import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

export const fetchUserCart = createAsyncThunk('cart/fetchUserCart', async (token) => {
  const response = await axios.get('http://192.168.120.133:5000/api/cart', {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
});

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: [],
    status: 'idle',
    error: null
  },
  reducers: {
    setCart: (state, action) => {
      state.items = action.payload;
    }
  },// Extra Reducers for Async Thunks
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserCart.pending, (state) => {
        state.status = 'loading';//Set loading state
      })
      .addCase(fetchUserCart.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;//Store cart items in state
      })
      .addCase(fetchUserCart.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;//Set error message
      });
  }
});

export const { setCart } = cartSlice.actions;
export default cartSlice.reducer;
