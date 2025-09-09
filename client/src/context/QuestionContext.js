import React, { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';

const QuestionContext = createContext();

const initialState = {
  questions: [],
  loading: false,
  error: null,
  selectedQuestions: [],
  tags: [],
  searchTerm: ''
};

function questionReducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'SET_QUESTIONS':
      return { ...state, questions: action.payload, loading: false, error: null };
    case 'ADD_QUESTIONS':
      return { ...state, questions: [...state.questions, ...action.payload] };
    case 'UPDATE_QUESTION':
      return {
        ...state,
        questions: state.questions.map(q =>
          q.id === action.payload.id ? { ...q, ...action.payload } : q
        )
      };
    case 'DELETE_QUESTION':
      return {
        ...state,
        questions: state.questions.filter(q => q.id !== action.payload)
      };
    case 'SET_SELECTED_QUESTIONS':
      return { ...state, selectedQuestions: action.payload };
    case 'SET_TAGS':
      return { ...state, tags: action.payload };
    case 'SET_SEARCH_TERM':
      return { ...state, searchTerm: action.payload };
    default:
      return state;
  }
}

export function QuestionProvider({ children }) {
  const [state, dispatch] = useReducer(questionReducer, initialState);

  const fetchQuestions = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const response = await axios.get('/api/questions');
      dispatch({ type: 'SET_QUESTIONS', payload: response.data.questions });
      
      // Extract unique tags
      const allTags = response.data.questions.flatMap(q => q.tags || []);
      const uniqueTags = [...new Set(allTags)].sort();
      dispatch({ type: 'SET_TAGS', payload: uniqueTags });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    }
  };

  const addQuestions = async (questions, createdBy = 'anonymous') => {
    try {
      const response = await axios.post('/api/questions', { questions, createdBy });
      dispatch({ type: 'ADD_QUESTIONS', payload: response.data.questions });
      return response.data;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    }
  };

  const deleteQuestion = async (questionId) => {
    try {
      await axios.delete(`/api/questions/${questionId}`);
      dispatch({ type: 'DELETE_QUESTION', payload: questionId });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    }
  };

  const parseBulkQuestions = async (text) => {
    try {
      const response = await axios.post('/api/parse-bulk', { text });
      return response.data;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    }
  };

  const importCSV = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const response = await axios.post('/api/import-csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    }
  };

  const processOCR = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    
    try {
      console.log('Uploading file for OCR:', file.name, file.type, file.size);
      const response = await axios.post('/api/ocr', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    } catch (error) {
      console.error('OCR error:', error);
      const errorMessage = error.response?.data?.details || error.response?.data?.error || error.message;
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
      throw error;
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const value = {
    ...state,
    fetchQuestions,
    addQuestions,
    deleteQuestion,
    parseBulkQuestions,
    importCSV,
    processOCR,
    dispatch
  };

  return (
    <QuestionContext.Provider value={value}>
      {children}
    </QuestionContext.Provider>
  );
}

export function useQuestions() {
  const context = useContext(QuestionContext);
  if (!context) {
    throw new Error('useQuestions must be used within a QuestionProvider');
  }
  return context;
}