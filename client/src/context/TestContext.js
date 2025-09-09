import React, { createContext, useContext, useState, useCallback } from 'react';

const TestContext = createContext();

export const useTests = () => {
  const context = useContext(TestContext);
  if (!context) {
    throw new Error('useTests must be used within a TestProvider');
  }
  return context;
};

export const TestProvider = ({ children }) => {
  const [tests, setTests] = useState([]);
  const [currentTest, setCurrentTest] = useState(null);
  const [currentSession, setCurrentSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadTests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/tests');
      if (!response.ok) {
        throw new Error('Failed to load tests');
      }
      
      const data = await response.json();
      setTests(data.tests);
    } catch (err) {
      console.error('Load tests error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const createTest = useCallback(async (testData) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/tests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create test');
      }

      const newTest = await response.json();
      setTests(prev => [newTest, ...prev]);
      return newTest;
    } catch (err) {
      console.error('Create test error:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTest = useCallback(async (testId) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/tests/${testId}`);
      if (!response.ok) {
        throw new Error('Failed to load test');
      }
      
      const test = await response.json();
      setCurrentTest(test);
      return test;
    } catch (err) {
      console.error('Load test error:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const generateTestQuestions = useCallback(async (testId, tags, questionCount) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/tests/${testId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tags, questionCount }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate test questions');
      }

      const result = await response.json();
      // Reload the test to get updated questions
      await loadTest(testId);
      return result;
    } catch (err) {
      console.error('Generate test questions error:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [loadTest]);

  const startTestSession = async (testId, userId) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/test-sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ testId, userId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to start test session');
      }

      const session = await response.json();
      setCurrentSession(session);
      return session;
    } catch (err) {
      console.error('Start test session error:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const submitTestAnswers = async (sessionId, answers) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/test-sessions/${sessionId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ answers }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to submit test answers');
      }

      const result = await response.json();
      setCurrentSession(null);
      return result;
    } catch (err) {
      console.error('Submit test answers error:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    tests,
    currentTest,
    currentSession,
    loading,
    error,
    loadTests,
    createTest,
    loadTest,
    generateTestQuestions,
    startTestSession,
    submitTestAnswers,
    setCurrentTest,
    setCurrentSession
  };

  return (
    <TestContext.Provider value={value}>
      {children}
    </TestContext.Provider>
  );
};