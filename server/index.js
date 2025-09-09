const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');
const helmet = require('helmet');
// const rateLimit = require('express-rate-limit');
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

// Rate limiting - disabled for development
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 1000, // limit each IP to 1000 requests per windowMs (increased for development)
//   trustProxy: false // Disable trust proxy to avoid X-Forwarded-For issues
// });
// app.use('/api/', limiter);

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
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit for OCR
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

  // Users table for role management
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('test_maker', 'test_taker')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Tests table
  db.run(`CREATE TABLE IF NOT EXISTS tests (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    time_limit INTEGER, -- in minutes, NULL for no limit
    question_count INTEGER NOT NULL,
    tags TEXT, -- comma-separated tags for question selection
    created_by TEXT NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users (id)
  )`);

  // Test questions junction table
  db.run(`CREATE TABLE IF NOT EXISTS test_questions (
    id TEXT PRIMARY KEY,
    test_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    order_index INTEGER NOT NULL,
    FOREIGN KEY (test_id) REFERENCES tests (id),
    FOREIGN KEY (question_id) REFERENCES questions (id)
  )`);

  // Test sessions for tracking test attempts
  db.run(`CREATE TABLE IF NOT EXISTS test_sessions (
    id TEXT PRIMARY KEY,
    test_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    score INTEGER,
    total_questions INTEGER,
    time_taken INTEGER, -- in seconds
    FOREIGN KEY (test_id) REFERENCES tests (id),
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Test answers for individual question responses
  db.run(`CREATE TABLE IF NOT EXISTS test_answers (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    selected_choice_id TEXT,
    is_correct BOOLEAN,
    answered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES test_sessions (id),
    FOREIGN KEY (question_id) REFERENCES questions (id),
    FOREIGN KEY (selected_choice_id) REFERENCES choices (id)
  )`);
});

// Bulk parser function
function parseBulkQuestions(text) {
  const questions = [];
  
  // Try different parsing strategies
  const strategies = [
    parseNumberedFormat,    // 1. Question A. Choice B. Choice etc.
    parseQFormat,          // Q: Question A) Choice B) Choice Answer: A
    parseBlockFormat       // Block format with blank lines
  ];
  
  for (const strategy of strategies) {
    const result = strategy(text);
    if (result.length > 0) {
      return result;
    }
  }
  
  return questions;
}

// Parse numbered format: 1. Question A. Choice B. Choice etc.
function parseNumberedFormat(text) {
  const questions = [];
  const lines = text.split('\n').map(line => line.trim()).filter(line => line);
  
  let currentQuestion = null;
  let currentChoices = [];
  let questionNumber = 0;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check if this is a question number (1., 2., etc.)
    const questionMatch = /^(\d+)\.\s*(.+)$/.exec(line);
    if (questionMatch) {
      // Save previous question if exists
      if (currentQuestion && currentChoices.length >= 2) {
        questions.push({
          question: currentQuestion,
          choices: currentChoices,
          tags: ['ocr-import']
        });
      }
      
      // Start new question
      questionNumber = parseInt(questionMatch[1]);
      currentQuestion = questionMatch[2];
      currentChoices = [];
      continue;
    }
    
    // Check if this is a choice (A., B., C., D.) or malformed OCR choices
    const choiceMatch = /^([A-D])\.\s*(.+)$/.exec(line);
    if (choiceMatch && currentQuestion) {
      const [, label, choiceText] = choiceMatch;
      currentChoices.push({
        label: label,
        text: choiceText,
        isCorrect: false // We'll need to determine this manually
      });
      continue;
    }
    
    // Handle OCR misreading "C" as "G" - "G. comes tothe ground state"
    const gChoiceMatch = /^G\.\s*(.+)$/.exec(line);
    if (gChoiceMatch && currentQuestion) {
      const [, choiceText] = gChoiceMatch;
      currentChoices.push({
        label: 'C', // Convert G to C
        text: choiceText,
        isCorrect: false
      });
      continue;
    }
    
    // Handle malformed OCR choices like "A 32 c.18" or "B. 8 D.50"
    const malformedChoiceMatch = /^([A-D])\s+([^A-D]+?)\s+([A-D])\.(.+)$/.exec(line);
    if (malformedChoiceMatch && currentQuestion) {
      const [, label1, text1, label2, text2] = malformedChoiceMatch;
      
      // Add first choice
      currentChoices.push({
        label: label1,
        text: text1.trim(),
        isCorrect: false
      });
      
      // Add second choice
      currentChoices.push({
        label: label2,
        text: text2.trim(),
        isCorrect: false
      });
      continue;
    }
    
    // Handle combined choices like "A. 2,10,2 C. 2,7,5" or "B. 2,8,4 D. 2,4,8"
    const combinedChoiceMatch = /^([A-D])\.\s*([^A-D]+?)\s+([A-D])\.\s*(.+)$/.exec(line);
    if (combinedChoiceMatch && currentQuestion) {
      const [, label1, text1, label2, text2] = combinedChoiceMatch;
      
      // Add first choice
      currentChoices.push({
        label: label1,
        text: text1.trim(),
        isCorrect: false
      });
      
      // Add second choice
      currentChoices.push({
        label: label2,
        text: text2.trim(),
        isCorrect: false
      });
      continue;
    }
    
    // Handle single malformed choice like "A 2,10,2 €.275"
    const singleMalformedMatch = /^([A-D])\s+(.+)$/.exec(line);
    if (singleMalformedMatch && currentQuestion) {
      const [, label, choiceText] = singleMalformedMatch;
      currentChoices.push({
        label: label,
        text: choiceText,
        isCorrect: false
      });
      continue;
    }
    
    // If we have a current question and this line doesn't match patterns,
    // it might be a continuation of the question
    if (currentQuestion && !choiceMatch && !questionMatch && !gChoiceMatch && !malformedChoiceMatch && !combinedChoiceMatch && !singleMalformedMatch) {
      currentQuestion += ' ' + line;
    }
  }
  
  // Don't forget the last question
  if (currentQuestion && currentChoices.length >= 2) {
    questions.push({
      question: currentQuestion,
      choices: currentChoices,
      tags: ['ocr-import']
    });
  }
  
  return questions;
}

// Parse Q: format
function parseQFormat(text) {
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
      const correctAnswer = answerMatch ? answerMatch[1].toUpperCase() : null;
      
      // Extract tags
      const tagsMatch = /Tags?:\s*(.+)$/im.exec(block);
      const tags = tagsMatch ? 
        tagsMatch[1].split(/[,;]\s*/).map(s => s.trim()).filter(s => s) : ['bulk-import'];
      
      // Convert to standard format
      const labels = ["A", "B", "C", "D"];
      const choiceObjects = choices.slice(0, 4).map((text, index) => ({
        label: labels[index],
        text: text,
        isCorrect: correctAnswer ? (labels[index] === correctAnswer || String(index + 1) === correctAnswer) : false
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

// Parse block format (fallback)
function parseBlockFormat(text) {
  const blocks = text.trim().split(/\n\s*\n/);
  const questions = [];
  
  for (const block of blocks) {
    if (block.trim().length < 10) continue; // Skip very short blocks
    
    const lines = block.split('\n').map(line => line.trim()).filter(line => line);
    if (lines.length < 3) continue; // Need at least question + 2 choices
    
    // Try to find question and choices
    const question = lines[0];
    const choices = [];
    
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const choiceMatch = /^([A-D])[\.\)]\s*(.+)$/.exec(line);
      if (choiceMatch) {
        choices.push({
          label: choiceMatch[1],
          text: choiceMatch[2],
          isCorrect: false
        });
      }
    }
    
    if (choices.length >= 2) {
      questions.push({
        question: question,
        choices: choices,
        tags: ['ocr-import']
      });
    }
  }
  
  return questions;
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// OCR test endpoint
app.get('/api/ocr-test', async (req, res) => {
  try {
    // Test if Tesseract is working
    const { data: { text } } = await Tesseract.recognize('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'eng');
    res.json({ status: 'OCR working', text: text });
  } catch (error) {
    console.error('OCR test error:', error);
    res.status(500).json({ error: 'OCR test failed', details: error.message });
  }
});

// Parser test endpoint
app.post('/api/test-parser', (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }
    
    const questions = parseBulkQuestions(text);
    res.json({ 
      questions, 
      count: questions.length,
      text: text.substring(0, 200) + '...'
    });
  } catch (error) {
    console.error('Parser test error:', error);
    res.status(500).json({ error: 'Failed to parse text', details: error.message });
  }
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
           GROUP_CONCAT(c.id || ':' || c.label || ':' || c.text || ':' || c.is_correct, '|') as choices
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
        const [id, label, text, isCorrect] = choice.split(':');
        return { id, label, text, isCorrect: isCorrect === '1' };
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
    
    console.log('Processing OCR for file:', req.file.path);
    console.log('File details:', {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size
    });
    
    // Check if file exists
    if (!fs.existsSync(req.file.path)) {
      return res.status(400).json({ error: 'Uploaded file not found' });
    }
    
    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/bmp', 'image/webp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Unsupported file type. Please upload PNG, JPG, GIF, BMP, or WebP image files. PDF support is not available yet.' });
    }
    
    // Validate file size (5MB max)
    if (req.file.size > 5 * 1024 * 1024) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'File too large. Please upload files smaller than 5MB.' });
    }
    
    const { data: { text } } = await Tesseract.recognize(req.file.path, 'eng', {
      logger: m => console.log('OCR:', m)
    });
    
    console.log('OCR extracted text (first 500 chars):', text.substring(0, 500) + '...');
    
    // Clean up file
    fs.unlinkSync(req.file.path);
    
    // Try to parse the OCR text as questions
    const questions = parseBulkQuestions(text);
    console.log('Parsed questions:', questions.length);
    
    res.json({ 
      ocrText: text, 
      questions, 
      count: questions.length 
    });
  } catch (error) {
    console.error('OCR error:', error);
    
    // Clean up file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ 
      error: 'Failed to process image', 
      details: error.message 
    });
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
// User management endpoints
app.post('/api/users', (req, res) => {
  const { username, role } = req.body;
  
  if (!username || !role || !['test_maker', 'test_taker'].includes(role)) {
    return res.status(400).json({ error: 'Invalid username or role' });
  }
  
  const userId = uuidv4();
  db.run(
    'INSERT INTO users (id, username, role) VALUES (?, ?, ?)',
    [userId, username, role],
    function(err) {
      if (err) {
        if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
          return res.status(400).json({ error: 'Username already exists' });
        }
        console.error('Create user error:', err);
        return res.status(500).json({ error: 'Failed to create user' });
      }
      
      res.json({ 
        id: userId, 
        username, 
        role,
        message: 'User created successfully' 
      });
    }
  );
});

app.get('/api/users', (req, res) => {
  db.all('SELECT id, username, role, created_at FROM users ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      console.error('Get users error:', err);
      return res.status(500).json({ error: 'Failed to fetch users' });
    }
    res.json({ users: rows });
  });
});

// Test management endpoints
app.post('/api/tests', (req, res) => {
  const { title, description, timeLimit, questionCount, tags, createdBy } = req.body;
  
  if (!title || !questionCount || !createdBy) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  const testId = uuidv4();
  db.run(
    'INSERT INTO tests (id, title, description, time_limit, question_count, tags, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [testId, title, description, timeLimit || null, questionCount, tags || '', createdBy],
    function(err) {
      if (err) {
        console.error('Create test error:', err);
        return res.status(500).json({ error: 'Failed to create test' });
      }
      
      res.json({ 
        id: testId, 
        title, 
        description, 
        timeLimit, 
        questionCount, 
        tags,
        createdBy,
        message: 'Test created successfully' 
      });
    }
  );
});

app.get('/api/tests', (req, res) => {
  const query = `
    SELECT t.*, u.username as created_by_name
    FROM tests t
    LEFT JOIN users u ON t.created_by = u.id
    WHERE t.is_active = 1
    ORDER BY t.created_at DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Get tests error:', err);
      return res.status(500).json({ error: 'Failed to fetch tests' });
    }
    
    const tests = rows.map(row => ({
      id: row.id,
      title: row.title,
      description: row.description,
      timeLimit: row.time_limit,
      questionCount: row.question_count,
      tags: row.tags ? row.tags.split(',').map(t => t.trim()) : [],
      createdBy: row.created_by,
      createdByName: row.created_by_name,
      isActive: row.is_active,
      createdAt: row.created_at
    }));
    
    res.json({ tests, count: tests.length });
  });
});

app.get('/api/tests/:id', (req, res) => {
  const testId = req.params.id;
  
  // Get test details
  db.get(
    'SELECT t.*, u.username as created_by_name FROM tests t LEFT JOIN users u ON t.created_by = u.id WHERE t.id = ?',
    [testId],
    (err, test) => {
      if (err) {
        console.error('Get test error:', err);
        return res.status(500).json({ error: 'Failed to fetch test' });
      }
      
      if (!test) {
        return res.status(404).json({ error: 'Test not found' });
      }
      
      // Get test questions with choices
      const query = `
        SELECT q.*, 
               GROUP_CONCAT(c.id || ':' || c.label || ':' || c.text || ':' || c.is_correct, '|') as choices
        FROM test_questions tq
        JOIN questions q ON tq.question_id = q.id
        LEFT JOIN choices c ON q.id = c.question_id
        WHERE tq.test_id = ?
        GROUP BY q.id
        ORDER BY tq.order_index
      `;
      
      db.all(query, [testId], (err, questionRows) => {
        if (err) {
          console.error('Get test questions error:', err);
          return res.status(500).json({ error: 'Failed to fetch test questions' });
        }
        
        const questions = questionRows.map(row => ({
          id: row.id,
          question: row.text,
          explanation: row.explanation,
          tags: JSON.parse(row.tags || '[]'),
          choices: row.choices ? row.choices.split('|').map(choice => {
            const [id, label, text, isCorrect] = choice.split(':');
            return { id, label, text, isCorrect: isCorrect === '1' };
          }) : []
        }));
        
        res.json({
          id: test.id,
          title: test.title,
          description: test.description,
          timeLimit: test.time_limit,
          questionCount: test.question_count,
          tags: test.tags ? test.tags.split(',').map(t => t.trim()) : [],
          createdBy: test.created_by,
          createdByName: test.created_by_name,
          isActive: test.is_active,
          createdAt: test.created_at,
          questions
        });
      });
    }
  );
});

// Generate test questions based on tags and count
app.post('/api/tests/:id/generate', (req, res) => {
  const testId = req.params.id;
  const { tags, questionCount } = req.body;
  
  if (!questionCount) {
    return res.status(400).json({ error: 'Question count is required' });
  }
  
  // Build query to get questions with matching tags
  let query = 'SELECT id FROM questions WHERE 1=1';
  const params = [];
  
  if (tags && tags.length > 0) {
    const tagConditions = tags.map(() => 'tags LIKE ?');
    query += ` AND (${tagConditions.join(' OR ')})`;
    tags.forEach(tag => params.push(`%${tag}%`));
  }
  
  query += ' ORDER BY RANDOM() LIMIT ?';
  params.push(questionCount);
  
  db.all(query, params, (err, questionRows) => {
    if (err) {
      console.error('Generate test questions error:', err);
      return res.status(500).json({ error: 'Failed to generate test questions' });
    }
    
    if (questionRows.length < questionCount) {
      return res.status(400).json({ 
        error: `Only ${questionRows.length} questions found matching the criteria. Need ${questionCount} questions.` 
      });
    }
    
    // Clear existing test questions
    db.run('DELETE FROM test_questions WHERE test_id = ?', [testId], (err) => {
      if (err) {
        console.error('Clear test questions error:', err);
        return res.status(500).json({ error: 'Failed to clear existing questions' });
      }
      
      // Insert new test questions
      const insertPromises = questionRows.map((row, index) => {
        return new Promise((resolve, reject) => {
          const tqId = uuidv4();
          db.run(
            'INSERT INTO test_questions (id, test_id, question_id, order_index) VALUES (?, ?, ?, ?)',
            [tqId, testId, row.id, index + 1],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      });
      
      Promise.all(insertPromises)
        .then(() => {
          res.json({ 
            message: 'Test questions generated successfully',
            questionCount: questionRows.length
          });
        })
        .catch(err => {
          console.error('Insert test questions error:', err);
          res.status(500).json({ error: 'Failed to insert test questions' });
        });
    });
  });
});

// Test session management
app.post('/api/test-sessions', (req, res) => {
  const { testId, userId } = req.body;
  
  if (!testId || !userId) {
    return res.status(400).json({ error: 'Test ID and User ID are required' });
  }
  
  const sessionId = uuidv4();
  db.run(
    'INSERT INTO test_sessions (id, test_id, user_id) VALUES (?, ?, ?)',
    [sessionId, testId, userId],
    function(err) {
      if (err) {
        console.error('Create test session error:', err);
        return res.status(500).json({ error: 'Failed to create test session' });
      }
      
      res.json({ 
        sessionId,
        message: 'Test session started successfully' 
      });
    }
  );
});

app.post('/api/test-sessions/:sessionId/submit', (req, res) => {
  const sessionId = req.params.sessionId;
  const { answers } = req.body; // Array of { questionId, selectedChoiceId }
  
  
  if (!answers || !Array.isArray(answers)) {
    return res.status(400).json({ error: 'Answers array is required' });
  }
  
  // Get session details
  db.get(
    'SELECT * FROM test_sessions WHERE id = ?',
    [sessionId],
    (err, session) => {
      if (err) {
        console.error('Get session error:', err);
        return res.status(500).json({ error: 'Failed to get session' });
      }
      
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      if (session.completed_at) {
        return res.status(400).json({ error: 'Test already completed' });
      }
      
      // Process answers and calculate score
      let correctAnswers = 0;
      const answerPromises = answers.map(answer => {
        return new Promise((resolve, reject) => {
          
          // Get the correct choice for this question
          db.get(
            'SELECT c.id as correct_choice_id FROM choices c WHERE c.question_id = ? AND c.is_correct = 1',
            [answer.questionId],
            (err, correctChoice) => {
              if (err) {
                console.error('❌ Error getting correct choice:', err);
                reject(err);
                return;
              }
              
              
              const isCorrect = correctChoice && answer.selectedChoiceId === correctChoice.correct_choice_id;
              
              if (isCorrect) correctAnswers++;
              
              // Insert answer
              const answerId = uuidv4();
              db.run(
                'INSERT INTO test_answers (id, session_id, question_id, selected_choice_id, is_correct) VALUES (?, ?, ?, ?, ?)',
                [answerId, sessionId, answer.questionId, answer.selectedChoiceId, isCorrect],
                (err) => {
                  if (err) {
                    console.error('❌ Error inserting answer:', err);
                    reject(err);
                  } else {
                    resolve();
                  }
                }
              );
            }
          );
        });
      });
      
      Promise.all(answerPromises)
        .then(() => {
          // Update session with completion details
          const completedAt = new Date().toISOString();
          const timeTaken = Math.floor((new Date() - new Date(session.started_at)) / 1000);
          
          
          db.run(
            'UPDATE test_sessions SET completed_at = ?, score = ?, total_questions = ?, time_taken = ? WHERE id = ?',
            [completedAt, correctAnswers, answers.length, timeTaken, sessionId],
            (err) => {
              if (err) {
                console.error('Update session error:', err);
                return res.status(500).json({ error: 'Failed to complete test' });
              }
              
              const result = {
                sessionId,
                score: correctAnswers,
                totalQuestions: answers.length,
                percentage: answers.length > 0 ? Math.round((correctAnswers / answers.length) * 100) : 0,
                timeTaken,
                message: 'Test completed successfully'
              };
              
              res.json(result);
            }
          );
        })
        .catch(err => {
          console.error('Process answers error:', err);
          res.status(500).json({ error: 'Failed to process answers' });
        });
    }
  );
});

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