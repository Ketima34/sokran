import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET all customers
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM customers');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add new customer
router.post('/', async (req, res) => {
  const { name } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO customers (name) VALUES (?)',
      [name]
    );
    res.status(201).json({ message: 'Customer added', id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;