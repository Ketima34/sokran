import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET all orders with customer name, item, quantity, total
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        orders.id,
        customers.name AS customer_name,
        items.item_name,
        orders.quantity,
        orders.total_money,
        orders.status,
        orders.created_at
      FROM orders
      JOIN customers ON orders.customer_id = customers.id
      JOIN items ON orders.item_id = items.id
      ORDER BY orders.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET one customer's orders
router.get('/customer/:customerId', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        orders.id,
        customers.name AS customer_name,
        items.item_name,
        orders.quantity,
        orders.total_money,
        orders.status,
        orders.created_at
      FROM orders
      JOIN customers ON orders.customer_id = customers.id
      JOIN items ON orders.item_id = items.id
      WHERE orders.customer_id = ?
    `, [req.params.customerId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create new order (supports single item or multiple items)
router.post('/', async (req, res) => {
  const { customer_id, item_id, quantity, items } = req.body;

  try {
    let total_money = 0;
    const orderIds = [];

    // Handle single item order (from frontend)
    if (item_id && quantity) {
      const [itemData] = await db.query('SELECT price FROM items WHERE id = ?', [item_id]);
      if (itemData.length === 0) return res.status(404).json({ error: `Item ${item_id} not found` });

      const itemTotal = parseFloat(itemData[0].price) * parseFloat(quantity);
      total_money += itemTotal;

      const [result] = await db.query(
        'INSERT INTO orders (customer_id, item_id, quantity, total_money, status) VALUES (?, ?, ?, ?, ?)',
        [customer_id, item_id, quantity, itemTotal, 'new']
      );
      orderIds.push(result.insertId);
    }
    // Handle multiple items order
    else if (Array.isArray(items) && items.length > 0) {
      for (const item of items) {
        const [itemData] = await db.query('SELECT price FROM items WHERE id = ?', [item.item_id]);
        if (itemData.length === 0) return res.status(404).json({ error: `Item ${item.item_id} not found` });

        const itemTotal = parseFloat(itemData[0].price) * parseFloat(item.quantity);
        total_money += itemTotal;

        const [result] = await db.query(
          'INSERT INTO orders (customer_id, item_id, quantity, total_money, status) VALUES (?, ?, ?, ?, ?)',
          [customer_id, item.item_id, item.quantity, itemTotal, 'new']
        );
        orderIds.push(result.insertId);
      }
    } else {
      return res.status(400).json({ error: 'Either item_id/quantity or items array required' });
    }

    res.status(201).json({
      message: 'Order(s) created',
      orderIds,
      total_money
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH update order status
router.patch('/:id/status', async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['new', 'served'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  try {
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Order status updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE order
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM orders WHERE id = ?', [req.params.id]);
    res.json({ message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;