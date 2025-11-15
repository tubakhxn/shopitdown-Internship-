// Redux Toolkit slice for handling the shopping cart

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

//////////////////////////////////////////
// ASYNC THUNK: Fetch user's cart from backend
//////////////////////////////////////////
export const fetchUserCart = createAsyncThunk(
  'cart/fetchUserCart', // action type
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('token'); // get auth token
      if (!token) {
        // No token, skip backend call and use local cart
        const localCart = JSON.parse(localStorage.getItem('cartItems') || '[]');
        console.warn('No auth token found, using local cart only.');
        return localCart;
      }
      const res = await axios.get('http://localhost:5000/api/cart', {
        headers: { Authorization: `Bearer ${token}` }, // send token in header
      });
      console.log('Fetched cart items:', res.data.items); // debug log
      return res.data.items || [];
    } catch (err) {
      // If unauthorized, fallback to local cart
      if (err.response && err.response.status === 401) {
        const localCart = JSON.parse(localStorage.getItem('cartItems') || '[]');
        console.warn('401 Unauthorized fetching cart, using local cart.');
        return localCart;
      }
      return rejectWithValue(err.response?.data?.error || err.message);
    }
  }
);

//////////////////////////////////////////
// ASYNC THUNK: Save user's cart to backend
//////////////////////////////////////////
export const saveUserCart = createAsyncThunk(
  'cart/saveUserCart',
  async (items, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        // No token, just update local cart
        localStorage.setItem('cartItems', JSON.stringify(items));
        console.warn('No auth token found, saving cart only locally.');
        return items;
      }
      // Send the cart items to backend
      await axios.post(
        'http://localhost:5000/api/cart',
        { items },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return items; // on success, return the same items
    } catch (err) {
      // If unauthorized, fallback to saving local cart
      if (err.response && err.response.status === 401) {
        localStorage.setItem('cartItems', JSON.stringify(items));
        console.warn('401 Unauthorized saving cart, saving only locally.');
        return items;
      }
      return rejectWithValue(err.response?.data?.error || err.message);
    }
  }
);

//////////////////////////////////////////
//  CART SLICE: Main reducer logic
//////////////////////////////////////////
const cartSlice = createSlice({
  name: 'cart',

  //  Initial Redux state
  initialState: {
    items: [],         // products in cart
    status: 'idle',    // 'idle' | 'loading' | 'succeeded' | 'failed'
    error: null        // error message if any
  },

  // Regular synchronous reducers
  reducers: {
    //  Clear the cart (e.g., on logout or checkout)
    clearCart: (state) => {
      state.items = [];
    },

    //  Set cart items directly (for loading from backend)
    setCartItems: (state, action) => {
      state.items = Array.isArray(action.payload) ? action.payload : [];
    },

    //  Add product to cart locally (without hitting the API)
    addToCartLocal: (state, action) => {
      const newItem = action.payload;

      // Try to find if this product (with same customization) already exists
      const existingIndex = state.items.findIndex(
        (item) =>
          item._id === newItem._id &&
          JSON.stringify(item.custom || {}) === JSON.stringify(newItem.custom || {})
      );

      // If it already exists, just update the quantity
      if (existingIndex !== -1) {
        state.items[existingIndex].quantity += newItem.quantity || 1;
      } else {
        // Otherwise, add it as a new item
        state.items.push({ ...newItem, quantity: newItem.quantity || 1 });
      }
    },

    //  Update quantity of a specific item
    updateQuantity: (state, action) => {
      const { productId, quantity } = action.payload;
      const itemIndex = state.items.findIndex(
        (item) => item._id === productId || item.productId === productId
      );
      
      if (itemIndex !== -1) {
        if (quantity <= 0) {
          // Remove item if quantity is 0 or less
          state.items.splice(itemIndex, 1);
        } else {
          state.items[itemIndex].quantity = quantity;
        }
      }
    },

    //  Remove item from cart
    removeFromCart: (state, action) => {
      const productId = action.payload;
      state.items = state.items.filter(
        (item) => item._id !== productId && item.productId !== productId
      );
    },
  },

  //  Extra reducers for handling async actions (fetch/save)
  extraReducers: (builder) => {
    builder

      //  FETCH CART: loading state
      .addCase(fetchUserCart.pending, (state) => {
        state.status = 'loading';
      })

      //  FETCH CART: success
      .addCase(fetchUserCart.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })

      //  FETCH CART: failure
      .addCase(fetchUserCart.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })

      //  SAVE CART: success — update items with what was saved
      .addCase(saveUserCart.fulfilled, (state, action) => {
        state.items = action.payload;
      })

      //  SAVE CART: failure — store error message
      .addCase(saveUserCart.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

//////////////////////////////////////////
//  EXPORT ACTIONS AND REDUCER
//////////////////////////////////////////
export const { clearCart, addToCartLocal, updateQuantity, removeFromCart, setCartItems } = cartSlice.actions; // named actions
export default cartSlice.reducer; // main reducer for store
