import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Login from './components/Login';
import TestMakerDashboard from './components/TestMakerDashboard';
import TestTakerDashboard from './components/TestTakerDashboard';
import BulkImport from './components/BulkImport';
import CSVImport from './components/CSVImport';
import OCRImport from './components/OCRImport';
import HTMLScraper from './components/HTMLScraper';
import QuestionList from './components/QuestionList';
import SpreadsheetEditor from './components/SpreadsheetEditor';
import StudentTest from './components/StudentTest';
import TestTaking from './components/TestTaking';
import { QuestionProvider } from './context/QuestionContext';
import { UserProvider, useUser } from './context/UserContext';
import { TestProvider } from './context/TestContext';

function AppContent() {
  const { currentUser } = useUser();

  // Show login if no user is logged in
  if (!currentUser) {
    return <Login />;
  }

  // Show appropriate dashboard based on user role
  if (currentUser.role === 'test_maker') {
    return (
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Header />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<TestMakerDashboard />} />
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
    );
  }

  // Test taker dashboard
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<TestTakerDashboard />} />
            <Route path="/test/:testId" element={<TestTaking />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

function App() {
  return (
    <UserProvider>
      <TestProvider>
        <QuestionProvider>
          <AppContent />
        </QuestionProvider>
      </TestProvider>
    </UserProvider>
  );
}

export default App;