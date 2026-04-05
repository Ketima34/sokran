import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import customerRoutes from './routes/customers.js';
import orderRoutes from './routes/orders.js';
import itemRoutes from './routes/items.js';
// import db from './db.js'; // Temporarily disabled for testing

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'frontend')));

app.use('/api/customers', customerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/items', itemRoutes);

// Temporary in-memory data for testing without database
const inMemoryData = {
  customers: [],
  orders: [],
  items: [
    { id: 1, item_name: 'បង្អែមត្រសក់ស្រូវ', price: 1.0 },
    { id: 2, item_name: 'ចេកឆាបក្រឡុក', price: 0.6666666667 }
  ]
};

// Override database routes with in-memory versions for testing
app.get('/api/orders', (req, res) => {
  const orders = inMemoryData.orders.map(order => {
    const customer = inMemoryData.customers.find(c => c.id === order.customer_id);
    const item = inMemoryData.items.find(i => i.id === order.item_id);
    return {
      id: order.id,
      customer_name: customer?.name || 'Unknown',
      item_name: item?.item_name || 'Unknown',
      quantity: order.quantity,
      total_money: order.total_money,
      status: order.status,
      payment_proof: order.payment_proof,
      created_at: order.created_at
    };
  });
  res.json(orders);
});

app.post('/api/customers', (req, res) => {
  const { name } = req.body;
  const id = inMemoryData.customers.length + 1;
  const customer = { id, name, created_at: new Date().toISOString() };
  inMemoryData.customers.push(customer);
  res.status(201).json({ id });
});

app.post('/api/orders', (req, res) => {
  const { customer_id, item_id, quantity, payment_proof } = req.body;
  const item = inMemoryData.items.find(i => i.id === item_id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  const total_money = parseFloat(item.price) * parseFloat(quantity);
  const id = inMemoryData.orders.length + 1;
  const order = {
    id,
    customer_id,
    item_id,
    quantity,
    total_money,
    status: 'new',
    payment_proof: payment_proof || null,
    created_at: new Date().toISOString()
  };
  inMemoryData.orders.push(order);
  res.status(201).json({ message: 'Order created', orderIds: [id], total_money });
});

app.patch('/api/orders/:id/status', (req, res) => {
  const { status } = req.body;
  const order = inMemoryData.orders.find(o => o.id === parseInt(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found' });

  order.status = status;
  res.json({ message: 'Order status updated' });
});

app.delete('/api/orders/:id', (req, res) => {
  const index = inMemoryData.orders.findIndex(o => o.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Order not found' });

  inMemoryData.orders.splice(index, 1);
  res.json({ message: 'Order deleted' });
});

app.get('/api/items', (req, res) => {
  res.json(inMemoryData.items);
});

// Error handling for invalid JSON or payload too large
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload too large. Please upload a smaller image.' });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }

  next(err);
});

app.listen(process.env.PORT || 8888, () => {
  console.log(`Server running on port ${process.env.PORT || 8888}`);
});