import { useEffect } from 'react';
import { io } from 'socket.io-client';

export default function useProductSocket(onProductUpdate) {
  useEffect(() => {
    const socket = io('http://localhost:5000');
    socket.on('product_updated', () => {
      if (typeof onProductUpdate === 'function') {
        onProductUpdate();
      }
    });
    return () => {
      socket.disconnect();
    };
  }, [onProductUpdate]);
}
