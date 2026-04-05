import { useState, useEffect } from 'react';

function Admin() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOrders(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      loadOrders();
      setMessage('Order updated successfully');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const deleteOrder = async (orderId) => {
    if (!confirm('Are you sure you want to delete this order?')) return;
    try {
      const res = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      loadOrders();
      setMessage('Order deleted successfully');
    } catch (error) {
      setMessage(error.message);
    }
  };

  if (loading) return <div className="admin-page"><p>Loading orders...</p></div>;

  return (
    <div className="admin-page">
      <h1>Admin Dashboard</h1>
      <button className="refresh-btn" onClick={loadOrders}>Refresh Orders</button>

      {message && <div className="message">{message}</div>}

      {orders.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        <div className="orders-list">
          {orders.map(order => (
            <div key={order.id} className="order-card">
              <div className="order-info">
                <div><strong>Customer:</strong> {order.customer_name}</div>
                <div><strong>Item:</strong> {order.item_name}</div>
                <div><strong>Quantity:</strong> {order.quantity}</div>
                <div><strong>Total:</strong> ${Number(order.total_money).toFixed(2)}</div>
                <div><strong>Status:</strong> <span className={`status ${order.status}`}>{order.status}</span></div>
                <div><strong>Time:</strong> {new Date(order.created_at).toLocaleString()}</div>
              </div>
              <div className="order-actions">
                <button onClick={() => updateOrderStatus(order.id, 'served')}>Mark Served</button>
                <button className="delete-btn" onClick={() => deleteOrder(order.id)}>Cancel Order</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Admin;