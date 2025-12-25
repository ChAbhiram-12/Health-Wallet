import express from 'express';
import { body, validationResult, query } from 'express-validator';
import db from '../database/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all vitals for the authenticated user
router.get('/', authenticateToken, [
  query('vital_type').optional().isIn(['heart_rate', 'blood_pressure', 'temperature', 'glucose', 'cholesterol', 'hemoglobin', 'oxygen']),
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
  query('limit').optional().isInt({ min: 1, max: 1000 }),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { vital_type, start_date, end_date, limit = 100 } = req.query;
    const userId = req.user.id;

    let query = 'SELECT * FROM vitals WHERE user_id = ?';
    const params = [userId];

    if (vital_type) {
      query += ' AND vital_type = ?';
      params.push(vital_type);
    }

    if (start_date) {
      query += ' AND recorded_at >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND recorded_at <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY recorded_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const vitals = await db.all(query, params);

    res.json({ vitals });
  } catch (error) {
    console.error('Get vitals error:', error);
    res.status(500).json({ error: 'Failed to fetch vitals' });
  }
});

// Get latest vitals summary (for dashboard cards)
router.get('/latest', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get latest value for each vital type
    const vitalTypes = ['heart_rate', 'blood_pressure', 'temperature', 'glucose'];
    const latestVitals = {};

    for (const type of vitalTypes) {
      const vital = await db.get(
        `SELECT * FROM vitals 
         WHERE user_id = ? AND vital_type = ? 
         ORDER BY recorded_at DESC LIMIT 1`,
        [userId, type]
      );
      
      if (vital) {
        latestVitals[type] = vital;
      }
    }

    res.json({ vitals: latestVitals });
  } catch (error) {
    console.error('Get latest vitals error:', error);
    res.status(500).json({ error: 'Failed to fetch latest vitals' });
  }
});

// Get vitals trends for charts
router.get('/trends', authenticateToken, [
  query('vital_type').isIn(['heart_rate', 'blood_pressure', 'temperature', 'glucose', 'cholesterol', 'hemoglobin', 'oxygen']),
  query('days').optional().isInt({ min: 1, max: 365 }),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { vital_type, days = 30 } = req.query;
    const userId = req.user.id;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const vitals = await db.all(
      `SELECT * FROM vitals 
       WHERE user_id = ? AND vital_type = ? AND recorded_at >= ?
       ORDER BY recorded_at ASC`,
      [userId, vital_type, startDate.toISOString()]
    );

    // Format data for chart
    const chartData = vitals.map(vital => ({
      date: vital.recorded_at,
      value: vital.value,
      systolic: vital.systolic,
      diastolic: vital.diastolic,
    }));

    res.json({ data: chartData });
  } catch (error) {
    console.error('Get trends error:', error);
    res.status(500).json({ error: 'Failed to fetch trends' });
  }
});

// Create new vital entry
router.post('/', authenticateToken, [
  body('vital_type').isIn(['heart_rate', 'blood_pressure', 'temperature', 'glucose', 'cholesterol', 'hemoglobin', 'oxygen']),
  body('value').isFloat({ min: 0 }),
  body('unit').notEmpty(),
  body('systolic').optional().isInt({ min: 0 }),
  body('diastolic').optional().isInt({ min: 0 }),
  body('status').optional().isIn(['normal', 'warning', 'critical']),
  body('notes').optional().trim(),
  body('recorded_at').optional().isISO8601(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      vital_type,
      value,
      unit,
      systolic,
      diastolic,
      status = 'normal',
      notes,
      recorded_at,
    } = req.body;

    const userId = req.user.id;

    const result = await db.run(
      `INSERT INTO vitals 
       (user_id, vital_type, value, unit, systolic, diastolic, status, notes, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        vital_type,
        value,
        unit,
        systolic || null,
        diastolic || null,
        status,
        notes || null,
        recorded_at || new Date().toISOString(),
      ]
    );

    const vital = await db.get('SELECT * FROM vitals WHERE id = ?', [result.lastID]);

    res.status(201).json({
      message: 'Vital recorded successfully',
      vital,
    });
  } catch (error) {
    console.error('Create vital error:', error);
    res.status(500).json({ error: 'Failed to record vital' });
  }
});

// Update vital entry
router.put('/:id', authenticateToken, [
  body('value').optional().isFloat({ min: 0 }),
  body('systolic').optional().isInt({ min: 0 }),
  body('diastolic').optional().isInt({ min: 0 }),
  body('status').optional().isIn(['normal', 'warning', 'critical']),
  body('notes').optional().trim(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const userId = req.user.id;

    // Check if vital exists and belongs to user
    const existingVital = await db.get('SELECT * FROM vitals WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existingVital) {
      return res.status(404).json({ error: 'Vital not found' });
    }

    const updates = [];
    const params = [];

    if (req.body.value !== undefined) {
      updates.push('value = ?');
      params.push(req.body.value);
    }

    if (req.body.systolic !== undefined) {
      updates.push('systolic = ?');
      params.push(req.body.systolic);
    }

    if (req.body.diastolic !== undefined) {
      updates.push('diastolic = ?');
      params.push(req.body.diastolic);
    }

    if (req.body.status !== undefined) {
      updates.push('status = ?');
      params.push(req.body.status);
    }

    if (req.body.notes !== undefined) {
      updates.push('notes = ?');
      params.push(req.body.notes);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(id, userId);

    await db.run(
      `UPDATE vitals SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
      params
    );

    const updatedVital = await db.get('SELECT * FROM vitals WHERE id = ?', [id]);

    res.json({
      message: 'Vital updated successfully',
      vital: updatedVital,
    });
  } catch (error) {
    console.error('Update vital error:', error);
    res.status(500).json({ error: 'Failed to update vital' });
  }
});

// Delete vital entry
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if vital exists and belongs to user
    const existingVital = await db.get('SELECT * FROM vitals WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existingVital) {
      return res.status(404).json({ error: 'Vital not found' });
    }

    await db.run('DELETE FROM vitals WHERE id = ? AND user_id = ?', [id, userId]);

    res.json({ message: 'Vital deleted successfully' });
  } catch (error) {
    console.error('Delete vital error:', error);
    res.status(500).json({ error: 'Failed to delete vital' });
  }
});

export default router;

