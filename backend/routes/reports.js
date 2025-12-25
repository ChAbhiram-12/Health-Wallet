import express from 'express';
import multer from 'multer';
import { body, validationResult, query } from 'express-validator';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, mkdirSync, unlinkSync, createReadStream, readFileSync } from 'fs';
import db from '../database/db.js';
import { authenticateToken } from '../middleware/auth.js';
import { extractPdfText, extractVitalsFromText } from '../services/pdfVitalsExtractor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// Configure multer for file uploads
const uploadDir = process.env.UPLOAD_DIR || join(__dirname, '../uploads');

// Ensure upload directory exists
if (!existsSync(uploadDir)) {
  mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = file.originalname.split('.').pop() || 'file';
    const userId = req.user?.id || 'unknown';
    cb(null, `${userId}-${uniqueSuffix}.${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 
                         'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPG, PNG, DOC, DOCX are allowed.'));
    }
  },
});

// Multer error handler middleware
const handleMulterError = (err, req, res, next) => {
  if (err) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
    if (err.message.includes('Invalid file type')) {
      return res.status(400).json({ error: err.message });
    }
    return res.status(400).json({ error: err.message || 'File upload error' });
  }
  next();
};

// Upload report (with optional PDF parsing and vitals auto-import)
router.post('/upload', 
  authenticateToken,
  upload.single('file'),
  handleMulterError,
  async (req, res) => {
    try {
      // Check authentication
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded. Please select a file.' });
      }

      console.log('File upload received:', {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        userId: req.user.id
      });

      // Validate optional fields (validation runs after multer processes the file)
      const validationErrors = [];
      
      if (req.body.report_type && !['blood_test', 'imaging', 'cardiac', 'general'].includes(req.body.report_type)) {
        validationErrors.push({ msg: 'Invalid report_type', param: 'report_type' });
      }
      
      if (req.body.vital_type && !['blood_pressure', 'heart_rate', 'glucose', 'cholesterol', 'hemoglobin', 'oxygen', 'other'].includes(req.body.vital_type)) {
        validationErrors.push({ msg: 'Invalid vital_type', param: 'vital_type' });
      }

      if (validationErrors.length > 0) {
        // Delete uploaded file if validation fails
        if (req.file && existsSync(req.file.path)) {
          unlinkSync(req.file.path);
        }
        return res.status(400).json({ errors: validationErrors });
      }

    const {
      report_type,
      vital_type,
      title,
      description,
      recorded_date,
    } = req.body;

    const userId = req.user.id;

    // Don't parse during upload - user will trigger parsing manually via "Done" button
    let extractedText = null;
    let parsed = 0;

    const result = await db.run(
      `INSERT INTO reports 
       (user_id, file_name, file_path, file_size, file_type, report_type, vital_type, title, description, recorded_date, extracted_text, parsed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        req.file.originalname,
        req.file.path,
        req.file.size,
        req.file.mimetype,
        report_type || null,
        vital_type || null,
        title || req.file.originalname,
        description || null,
        recorded_date || null,
        extractedText,
        parsed,
      ]
    );

    const report = await db.get('SELECT * FROM reports WHERE id = ?', [result.lastID]);

    // Remove file_path from response for security
    const safeReport = {
      ...report,
      file_path: undefined,
    };

    console.log('Report uploaded successfully:', {
      id: report.id,
      fileName: report.file_name,
      parsed: report.parsed,
      userId: userId
    });

    res.status(201).json({
      message: 'Report uploaded successfully',
      report: safeReport,
    });
  } catch (error) {
    console.error('Upload report error:', error);
    console.error('Error stack:', error.stack);
    
    // Clean up uploaded file on error
    if (req.file && existsSync(req.file.path)) {
      try {
        unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Failed to delete file:', unlinkError);
      }
    }
    
    const errorMessage = process.env.NODE_ENV === 'development' 
      ? `Failed to upload report: ${error.message}` 
      : 'Failed to upload report';
    
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? {
        message: error.message,
        stack: error.stack
      } : undefined
    });
  }
});

// Get all reports for the authenticated user
router.get('/', authenticateToken, [
  query('report_type').optional().isIn(['blood_test', 'imaging', 'cardiac', 'general']),
  query('vital_type').optional().isIn(['blood_pressure', 'heart_rate', 'glucose', 'cholesterol', 'hemoglobin', 'oxygen', 'other']),
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
  query('search').optional().trim(),
  query('limit').optional().isInt({ min: 1, max: 100 }),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { report_type, vital_type, start_date, end_date, search, limit = 50 } = req.query;
    const userId = req.user.id;

    let query = 'SELECT * FROM reports WHERE user_id = ?';
    const params = [userId];

    if (report_type) {
      query += ' AND report_type = ?';
      params.push(report_type);
    }

    if (vital_type) {
      query += ' AND vital_type = ?';
      params.push(vital_type);
    }

    if (start_date) {
      query += ' AND recorded_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND recorded_date <= ?';
      params.push(end_date);
    }

    if (search) {
      query += ' AND (title LIKE ? OR description LIKE ? OR file_name LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    query += ' ORDER BY uploaded_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const reports = await db.all(query, params);

    // Remove file_path from response for security
    const safeReports = reports.map(report => ({
      ...report,
      file_path: undefined, // Don't expose file path
    }));

    res.json({ reports: safeReports });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Parse report and extract vitals
router.post('/:id/parse', authenticateToken, async (req, res) => {
  try {
    const reportId = parseInt(req.params.id);
    const userId = req.user.id;

    // Get report
    const report = await db.get('SELECT * FROM reports WHERE id = ? AND user_id = ?', [reportId, userId]);
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Only parse PDFs
    if (report.file_type !== 'application/pdf') {
      return res.status(400).json({ error: 'Only PDF files can be parsed' });
    }

    // Check if already parsed
    if (report.parsed) {
      return res.status(400).json({ error: 'Report already parsed' });
    }

    // Check if file exists
    if (!existsSync(report.file_path)) {
      return res.status(404).json({ error: 'Report file not found' });
    }

    console.log(`Parsing report ${reportId}...`);

    let extractedText = null;
    let parsed = 0;
    const vitals = [];

    try {
      // Extract text from PDF
      const buffer = readFileSync(report.file_path);
      extractedText = await extractPdfText(buffer);
      console.log(`Extracted ${extractedText.length} characters from PDF`);

      // Try to auto-extract vitals from the text
      const extractedVitals = extractVitalsFromText(extractedText || '');
      console.log(`Found ${extractedVitals.length} vitals in PDF`);
      
      if (extractedVitals.length > 0) {
        parsed = 1;
        const recordedAt = report.recorded_date || new Date().toISOString();

        for (const v of extractedVitals) {
          try {
            const result = await db.run(
              `INSERT INTO vitals 
               (user_id, vital_type, value, unit, systolic, diastolic, status, notes, recorded_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                userId,
                v.vital_type,
                v.value,
                v.unit,
                v.systolic || null,
                v.diastolic || null,
                v.status || 'normal',
                v.notes || 'Auto-imported from report',
                recordedAt,
              ]
            );
            
            const vital = await db.get('SELECT * FROM vitals WHERE id = ?', [result.lastID]);
            vitals.push(vital);
            
            console.log(`Inserted vital: ${v.vital_type} = ${v.value} ${v.unit}`);
          } catch (vitalError) {
            console.error(`Failed to insert vital ${v.vital_type}:`, vitalError);
            // Continue with other vitals even if one fails
          }
        }
      }
    } catch (parseError) {
      console.error('PDF parsing failed:', parseError.message);
      console.error('Parse error stack:', parseError.stack);
      return res.status(500).json({ 
        error: 'Failed to parse PDF',
        details: process.env.NODE_ENV === 'development' ? parseError.message : undefined
      });
    }

    // Update report with extracted text and parsed status
    await db.run(
      'UPDATE reports SET extracted_text = ?, parsed = ? WHERE id = ?',
      [extractedText, parsed, reportId]
    );

    const updatedReport = await db.get('SELECT * FROM reports WHERE id = ?', [reportId]);

    console.log(`Report ${reportId} parsed successfully. Found ${vitals.length} vitals.`);

    res.json({
      message: 'Report parsed successfully',
      report: {
        ...updatedReport,
        file_path: undefined, // Don't expose file path
      },
      vitals,
      vitalsCount: vitals.length,
    });
  } catch (error) {
    console.error('Parse report error:', error);
    res.status(500).json({ 
      error: 'Failed to parse report',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get single report
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const report = await db.get('SELECT * FROM reports WHERE id = ? AND user_id = ?', [id, userId]);

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Remove file_path from response
    const safeReport = {
      ...report,
      file_path: undefined,
    };

    res.json({ report: safeReport });
  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
});

// Download report file
router.get('/:id/download', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const report = await db.get('SELECT * FROM reports WHERE id = ? AND user_id = ?', [id, userId]);

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    if (!existsSync(report.file_path)) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.setHeader('Content-Type', report.file_type);
    res.setHeader('Content-Disposition', `attachment; filename="${report.file_name}"`);

    const fileStream = createReadStream(report.file_path);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download report error:', error);
    res.status(500).json({ error: 'Failed to download report' });
  }
});

// Update report metadata
router.put('/:id', authenticateToken, [
  body('report_type').optional().isIn(['blood_test', 'imaging', 'cardiac', 'general']),
  body('vital_type').optional().isIn(['blood_pressure', 'heart_rate', 'glucose', 'cholesterol', 'hemoglobin', 'oxygen', 'other']),
  body('title').optional().trim(),
  body('description').optional().trim(),
  body('recorded_date').optional().isISO8601(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const userId = req.user.id;

    // Check if report exists and belongs to user
    const existingReport = await db.get('SELECT * FROM reports WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existingReport) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const updates = [];
    const params = [];

    if (req.body.report_type !== undefined) {
      updates.push('report_type = ?');
      params.push(req.body.report_type);
    }

    if (req.body.vital_type !== undefined) {
      updates.push('vital_type = ?');
      params.push(req.body.vital_type);
    }

    if (req.body.title !== undefined) {
      updates.push('title = ?');
      params.push(req.body.title);
    }

    if (req.body.description !== undefined) {
      updates.push('description = ?');
      params.push(req.body.description);
    }

    if (req.body.recorded_date !== undefined) {
      updates.push('recorded_date = ?');
      params.push(req.body.recorded_date);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(id, userId);

    await db.run(
      `UPDATE reports SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
      params
    );

    const updatedReport = await db.get('SELECT * FROM reports WHERE id = ?', [id]);

    // Remove file_path from response
    const safeReport = {
      ...updatedReport,
      file_path: undefined,
    };

    res.json({
      message: 'Report updated successfully',
      report: safeReport,
    });
  } catch (error) {
    console.error('Update report error:', error);
    res.status(500).json({ error: 'Failed to update report' });
  }
});

// Delete report
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if report exists and belongs to user
    const report = await db.get('SELECT * FROM reports WHERE id = ? AND user_id = ?', [id, userId]);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Delete file from filesystem
    if (existsSync(report.file_path)) {
      unlinkSync(report.file_path);
    }

    // Delete from database
    await db.run('DELETE FROM reports WHERE id = ? AND user_id = ?', [id, userId]);

    res.json({ message: 'Report deleted successfully' });
  } catch (error) {
    console.error('Delete report error:', error);
    res.status(500).json({ error: 'Failed to delete report' });
  }
});

export default router;

