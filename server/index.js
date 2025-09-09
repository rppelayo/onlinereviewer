const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const csv = require('csv-parser');
const XLSX = require('xlsx');
const Tesseract = require('tesseract.js');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Database setup
const db = new sqlite3.Database('reviewer.db');

// Initialize database tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY,
    text TEXT NOT NULL,
    explanation TEXT,
    tags TEXT,
    source TEXT,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS choices (
    id TEXT PRIMARY KEY,
    question_id TEXT NOT NULL,
    label TEXT NOT NULL,
    text TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL,
    FOREIGN KEY (question_id) REFERENCES questions (id)
  )`);
});

// Bulk parser function
function parseBulkQuestions(text) {
  const blocks = text.trim().split(/\n\s*\n/);
  const questions = [];
  
  for (const block of blocks) {
    try {
      // Extract question text
      const questionMatch = /^(?:Q:\s*)?(.+?)(?=\n[A-D1-4]\)|\n1\)|\n)/is.exec(block);
      if (!questionMatch) continue;
      
      const questionText = questionMatch[1].trim();
      
      // Extract choices
      const choiceMatches = [...block.matchAll(/^[A-D1-4]\)\s*(.+)$/gmi)];
      const choices = choiceMatches.map(match => match[1].trim());
      
      if (choices.length < 2) continue;
      
      // Extract correct answer
      const answerMatch = /Answer:\s*([A-D1-4])/i.exec(block);
      if (!answerMatch) continue;
      
      const correctAnswer = answerMatch[1].toUpperCase();
      
      // Extract tags
      const tagsMatch = /Tags?:\s*(.+)$/im.exec(block);
      const tags = tagsMatch ? 
        tagsMatch[1].split(/[,;]\s*/).map(s => s.trim()).filter(s => s) : [];
      
      // Convert to standard format
      const labels = ["A", "B", "C", "D"];
      const choiceObjects = choices.slice(0, 4).map((text, index) => ({
        label: labels[index],
        text: text,
        isCorrect: labels[index] === correctAnswer || String(index + 1) === correctAnswer
      }));
      
      questions.push({
        question: questionText,
        choices: choiceObjects,
        tags: tags
      });
    } catch (error) {
      console.error('Error parsing block:', error);
    }
  }
  
  return questions;
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Parse bulk questions
app.post('/api/parse-bulk', (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }
    
    const questions = parseBulkQuestions(text);
    res.json({ questions, count: questions.length });
  } catch (error) {
    console.error('Bulk parse error:', error);
    res.status(500).json({ error: 'Failed to parse questions' });
  }
});

// Save questions to database
app.post('/api/questions', (req, res) => {
  try {
    const { questions, createdBy = 'anonymous' } = req.body;
    
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Questions array is required' });
    }
    
    const savedQuestions = [];
    
    db.serialize(() => {
      const stmt = db.prepare(`INSERT INTO questions (id, text, explanation, tags, source, created_by) 
                              VALUES (?, ?, ?, ?, ?, ?)`);
      const choiceStmt = db.prepare(`INSERT INTO choices (id, question_id, label, text, is_correct) 
                                    VALUES (?, ?, ?, ?, ?)`);
      
      questions.forEach(q => {
        const questionId = uuidv4();
        const tagsJson = JSON.stringify(q.tags || []);
        
        stmt.run(questionId, q.question, q.explanation || null, tagsJson, 'bulk-import', createdBy);
        
        q.choices.forEach(choice => {
          const choiceId = uuidv4();
          choiceStmt.run(choiceId, questionId, choice.label, choice.text, choice.isCorrect);
        });
        
        savedQuestions.push({ id: questionId, ...q });
      });
      
      stmt.finalize();
      choiceStmt.finalize();
    });
    
    res.json({ 
      message: 'Questions saved successfully', 
      count: savedQuestions.length,
      questions: savedQuestions 
    });
  } catch (error) {
    console.error('Save questions error:', error);
    res.status(500).json({ error: 'Failed to save questions' });
  }
});

// Get all questions
app.get('/api/questions', (req, res) => {
  const query = `
    SELECT q.*, 
           GROUP_CONCAT(c.label || ':' || c.text || ':' || c.is_correct, '|') as choices
    FROM questions q
    LEFT JOIN choices c ON q.id = c.question_id
    GROUP BY q.id
    ORDER BY q.created_at DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Get questions error:', err);
      return res.status(500).json({ error: 'Failed to fetch questions' });
    }
    
    const questions = rows.map(row => ({
      id: row.id,
      question: row.text,
      explanation: row.explanation,
      tags: JSON.parse(row.tags || '[]'),
      source: row.source,
      createdBy: row.created_by,
      createdAt: row.created_at,
      choices: row.choices ? row.choices.split('|').map(choice => {
        const [label, text, isCorrect] = choice.split(':');
        return { label, text, isCorrect: isCorrect === '1' };
      }) : []
    }));
    
    res.json({ questions, count: questions.length });
  });
});

// CSV/Excel import
app.post('/api/import-csv', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const filePath = req.file.path;
    const fileExtension = path.extname(req.file.originalname).toLowerCase();
    
    let questions = [];
    
    if (fileExtension === '.csv') {
      // Parse CSV
      const results = [];
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', () => {
          questions = results.map(row => ({
            question: row.question || row.Question,
            choices: [
              { label: 'A', text: row.choice_a || row.Choice_A, isCorrect: false },
              { label: 'B', text: row.choice_b || row.Choice_B, isCorrect: false },
              { label: 'C', text: row.choice_c || row.Choice_C, isCorrect: false },
              { label: 'D', text: row.choice_d || row.Choice_D, isCorrect: false }
            ],
            tags: (row.tags || row.Tags || '').split(',').map(t => t.trim()).filter(t => t)
          }));
          
          // Set correct answer
          questions.forEach(q => {
            const correct = row.correct || row.Correct;
            if (correct) {
              q.choices.forEach(choice => {
                choice.isCorrect = choice.label === correct.toUpperCase();
              });
            }
          });
          
          // Clean up file
          fs.unlinkSync(filePath);
          res.json({ questions, count: questions.length });
        });
    } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
      // Parse Excel
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);
      
      questions = jsonData.map(row => ({
        question: row.question || row.Question,
        choices: [
          { label: 'A', text: row.choice_a || row.Choice_A, isCorrect: false },
          { label: 'B', text: row.choice_b || row.Choice_B, isCorrect: false },
          { label: 'C', text: row.choice_c || row.Choice_C, isCorrect: false },
          { label: 'D', text: row.choice_d || row.Choice_D, isCorrect: false }
        ],
        tags: (row.tags || row.Tags || '').split(',').map(t => t.trim()).filter(t => t)
      }));
      
      // Set correct answer
      questions.forEach(q => {
        const correct = row.correct || row.Correct;
        if (correct) {
          q.choices.forEach(choice => {
            choice.isCorrect = choice.label === correct.toUpperCase();
          });
        }
      });
      
      // Clean up file
      fs.unlinkSync(filePath);
      res.json({ questions, count: questions.length });
    } else {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'Unsupported file format' });
    }
  } catch (error) {
    console.error('CSV import error:', error);
    res.status(500).json({ error: 'Failed to import file' });
  }
});

// OCR processing
app.post('/api/ocr', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }
    
    const { data: { text } } = await Tesseract.recognize(req.file.path, 'eng');
    
    // Clean up file
    fs.unlinkSync(req.file.path);
    
    // Try to parse the OCR text as questions
    const questions = parseBulkQuestions(text);
    
    res.json({ 
      ocrText: text, 
      questions, 
      count: questions.length 
    });
  } catch (error) {
    console.error('OCR error:', error);
    res.status(500).json({ error: 'Failed to process image' });
  }
});

// Delete question
app.delete('/api/questions/:id', (req, res) => {
  const { id } = req.params;
  
  db.serialize(() => {
    db.run('DELETE FROM choices WHERE question_id = ?', [id]);
    db.run('DELETE FROM questions WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Delete question error:', err);
        return res.status(500).json({ error: 'Failed to delete question' });
      }
      res.json({ message: 'Question deleted successfully' });
    });
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    } else {
      console.log('Database connection closed.');
    }
    process.exit(0);
  });
});