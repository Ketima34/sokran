import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET all items
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM items');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add new item
router.post('/', async (req, res) => {
  const { item_name, price } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO items (item_name, price) VALUES (?, ?)',
      [item_name, price]
    );
    res.status(201).json({ message: 'Item added', id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;