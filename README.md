# Online Reviewer - Fast Question Input Web App

A modern web application for efficiently creating and managing multiple-choice questions with multiple input methods to reduce authoring friction.

## Features

### 🚀 Fast Input Methods
- **Bulk Paste Parser**: Paste multiple questions at once in a simple format
- **CSV/Excel Import**: Import from spreadsheets with drag-and-drop support
- **OCR Import**: Extract questions from images and PDFs using optical character recognition
- **Spreadsheet Editor**: Edit questions in a table format with keyboard shortcuts

### ⚡ Efficiency Features
- **Keyboard Shortcuts**: Navigate and edit with arrow keys, Enter, and number keys
- **Auto-validation**: Instant feedback on question format and completeness
- **Template System**: Download CSV templates and clone existing questions
- **Tag Management**: Organize questions with flexible tagging system

### 🎯 User Experience
- **Modern UI**: Clean, responsive interface built with React and Tailwind CSS
- **Real-time Preview**: See parsed questions before saving
- **Bulk Operations**: Select and manage multiple questions at once
- **Search & Filter**: Find questions quickly with advanced filtering
- **Student Test Interface**: Take interactive quizzes with timer and instant results

## Quick Start

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd OnlineReviewer
   npm run install-all
   ```

2. **Start the development servers:**
   ```bash
   npm run dev
   ```

3. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - Student Test: http://localhost:3000/test

4. **Add sample questions (optional):**
   ```bash
   cd server
   npm run seed
   ```

## Usage Guide

### 1. Bulk Import (Fastest Method)

Paste questions in this format:
```
Q: Ohm's law is?
A) V = IR
B) P = IV
C) I = V/R
D) R = VI
Answer: A
Tags: physics, circuits

Q: What is the capital of France?
A) London
B) Berlin
C) Paris
D) Madrid
Answer: C
Tags: geography, europe
```

### 2. CSV Import

Download the template and fill in your questions:
```csv
question,choice_a,choice_b,choice_c,choice_d,correct,tags
"What is 2 + 2?","3","4","5","6","B","math,basic"
```

### 3. OCR Import

Upload images or PDFs of questions. The app will:
- Extract text using OCR
- Parse questions automatically
- Show preview for manual correction

### 4. Spreadsheet Editor

Edit questions in a table format with these shortcuts:
- **Arrow keys**: Navigate between cells
- **Enter**: Edit selected cell
- **1-4**: Set correct answer (A-D)
- **Ctrl+Enter**: Add new row
- **Ctrl+S**: Save all questions

### 5. Student Test Interface

Take interactive quizzes with:
- **Timer**: Track time spent on the test
- **Progress tracking**: See which questions are answered
- **Instant results**: Get immediate feedback with detailed review
- **Question navigation**: Jump between questions easily
- **Score calculation**: See percentage and detailed breakdown

## API Endpoints

### Questions
- `GET /api/questions` - Get all questions
- `POST /api/questions` - Save questions
- `DELETE /api/questions/:id` - Delete question

### Import
- `POST /api/parse-bulk` - Parse bulk text
- `POST /api/import-csv` - Import CSV/Excel file
- `POST /api/ocr` - Process image with OCR

## Data Model

```javascript
Question {
  id: string,
  text: string,
  explanation?: string,
  tags: string[],
  source: string,
  createdBy: string,
  createdAt: Date,
  choices: Choice[]
}

Choice {
  id: string,
  questionId: string,
  label: 'A'|'B'|'C'|'D',
  text: string,
  isCorrect: boolean
}
```

## Technology Stack

### Frontend
- **React 18** - UI framework
- **React Router** - Navigation
- **Tailwind CSS** - Styling
- **React Dropzone** - File uploads
- **React Hotkeys Hook** - Keyboard shortcuts
- **Axios** - HTTP client

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **SQLite** - Database
- **Multer** - File upload handling
- **Tesseract.js** - OCR processing
- **XLSX** - Excel file parsing

## Development

### Project Structure
```
OnlineReviewer/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── context/        # React context
│   │   └── App.js         # Main app component
│   └── public/            # Static assets
├── server/                # Node.js backend
│   ├── index.js          # Server entry point
│   └── package.json      # Server dependencies
└── package.json          # Root package.json
```

### Available Scripts

- `npm run dev` - Start both frontend and backend
- `npm run client` - Start only frontend
- `npm run server` - Start only backend
- `npm run build` - Build for production
- `npm run install-all` - Install all dependencies

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Roadmap

- [ ] Anki deck import/export
- [ ] Question difficulty levels
- [ ] Collaborative editing
- [ ] Question analytics
- [ ] Mobile app
- [ ] API rate limiting improvements
- [ ] Question templates library
- [ ] Voice dictation for questions
- [ ] Auto-distractor generation
- [ ] Question bank sharing

## Support

For issues and questions:
1. Check the existing issues
2. Create a new issue with detailed description
3. Include steps to reproduce if it's a bug

---

Built with ❤️ for educators and content creators who need fast question input workflows.