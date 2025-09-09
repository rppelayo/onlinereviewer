import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import BulkImport from './components/BulkImport';
import CSVImport from './components/CSVImport';
import OCRImport from './components/OCRImport';
import HTMLScraper from './components/HTMLScraper';
import QuestionList from './components/QuestionList';
import SpreadsheetEditor from './components/SpreadsheetEditor';
import StudentTest from './components/StudentTest';
import { QuestionProvider } from './context/QuestionContext';

function App() {
  return (
    <QuestionProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Header />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/bulk-import" element={<BulkImport />} />
              <Route path="/csv-import" element={<CSVImport />} />
              <Route path="/ocr-import" element={<OCRImport />} />
              <Route path="/html-scraper" element={<HTMLScraper />} />
              <Route path="/questions" element={<QuestionList />} />
              <Route path="/spreadsheet" element={<SpreadsheetEditor />} />
              <Route path="/test" element={<StudentTest />} />
            </Routes>
          </main>
        </div>
      </Router>
    </QuestionProvider>
  );
}

export default App;