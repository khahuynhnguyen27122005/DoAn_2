import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { shippingFee } from '../data/products';

const ShopContext = createContext(null);
const CART_KEY = 'scentify_demo_cart_v1';
const ORDERS_KEY = 'scentify_demo_orders_v1';

function readStoredArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function ShopProvider({ children }) {
  const [cart, setCart] = useState(() => readStoredArray(CART_KEY));
  const [orders, setOrders] = useState(() => readStoredArray(ORDERS_KEY));

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }, [orders]);

  function addToCart(product, quantity = 1) {
    const amount = Math.max(1, Math.floor(Number(quantity) || 1));
    setCart((previous) => {
      const index = previous.findIndex((item) => item.id === product.id);
      if (index === -1) return [...previous, { ...product, quantity: amount }];
      return previous.map((item, i) =>
        i === index ? { ...item, quantity: item.quantity + amount } : item
      );
    });
  }

  function updateQuantity(id, quantity) {
    const amount = Math.max(1, Math.floor(Number(quantity) || 1));
    setCart((previous) =>
      previous.map((item) => item.id === id ? { ...item, quantity: amount } : item)
    );
  }

  function removeFromCart(id) {
    setCart((previous) => previous.filter((item) => item.id !== id));
  }

  function placeOrder(customer) {
    if (cart.length === 0) return null;
    const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
    const fee = shippingFee(subtotal);
    const order = {
      id: `SC${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'Đơn hàng demo – chờ xác nhận',
      customer,
      items: cart.map((item) => ({ ...item })),
      subtotal,
      shipping: fee,
      total: subtotal + fee,
      paymentMethod: 'Thanh toán khi nhận hàng (demo)',
    };
    setOrders((previous) => [order, ...previous]);
    setCart([]);
    return order;
  }

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const value = useMemo(() => ({
    cart, orders, cartCount, subtotal,
    addToCart, updateQuantity, removeFromCart, placeOrder,
  }), [cart, orders, cartCount, subtotal]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop phải được dùng trong ShopProvider');
  return context;
}
