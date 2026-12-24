import { createContext, useContext, useReducer, useEffect } from 'react';

const CartContext = createContext();

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_CART':
      return action.payload;
    case 'ADD_ITEM': {
      const exist = state.find((x) => x._id === action.payload._id);
      const maxStock = Number(action.payload.countInStock);
      if (exist) {
        const nextQty = exist.qty + action.payload.qty;
        const clampedQty = maxStock > 0 ? Math.min(nextQty, maxStock) : nextQty;
        return state.map((x) =>
          x._id === action.payload._id
            ? { ...x, qty: clampedQty, countInStock: action.payload.countInStock ?? x.countInStock }
            : x
        );
      }
      const initialQty = maxStock > 0 ? Math.min(action.payload.qty, maxStock) : action.payload.qty;
      return [...state, { ...action.payload, qty: initialQty }];
    }
    case 'UPDATE_QTY':
      return state.map((x) => (x._id === action.payload.id ? { ...x, qty: action.payload.qty } : x));
    case 'REMOVE_ITEM':
      return state.filter((x) => x._id !== action.payload);
    case 'CLEAR_CART':
      return [];
    default:
      return state;
  }
};

const readStoredCart = () => {
  try {
    const raw = localStorage.getItem('cartItems');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    localStorage.removeItem('cartItems');
    return [];
  }
};

const serializeCartForStorage = (items) =>
  items.map((item) => {
    const isDataUri = typeof item.image === 'string' && item.image.startsWith('data:');
    return {
      ...item,
      image: isDataUri ? '' : item.image,
    };
  });

export const CartProvider = ({ children }) => {
  const [cartItems, dispatch] = useReducer(cartReducer, undefined, readStoredCart);

  useEffect(() => {
    try {
      localStorage.setItem('cartItems', JSON.stringify(serializeCartForStorage(cartItems)));
    } catch {
      try {
        const minimal = cartItems.map(({ image, ...rest }) => rest);
        localStorage.setItem('cartItems', JSON.stringify(minimal));
      } catch {
        // Ignore storage quota / private mode failures so cart still works in memory
      }
    }
  }, [cartItems]);

  const addToCart = (product, qty = 1) => {
    dispatch({
      type: 'ADD_ITEM',
      payload: {
        _id: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        countInStock: product.countInStock,
        qty,
      },
    });
  };

  const updateQty = (id, qty) => dispatch({ type: 'UPDATE_QTY', payload: { id, qty } });
  const removeFromCart = (id) => dispatch({ type: 'REMOVE_ITEM', payload: id });
  const clearCart = () => dispatch({ type: 'CLEAR_CART' });

  const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);
  const cartTotal = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);

  return (
    <CartContext.Provider
      value={{ cartItems, addToCart, updateQty, removeFromCart, clearCart, cartCount, cartTotal }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
