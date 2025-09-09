import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTests } from '../context/TestContext';
import { useUser } from '../context/UserContext';
import { Clock, CheckCircle, ArrowLeft, ArrowRight } from 'lucide-react';

function TestTaking() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { loadTest, startTestSession, submitTestAnswers, currentTest, currentSession, loading } = useTests();
  const { currentUser } = useUser();
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [testStarted, setTestStarted] = useState(false);
  const answersRef = useRef({});
  const timerRef = useRef(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (testId) {
      loadTest(testId);
    }
  }, [testId, loadTest]);

  // Keep answersRef in sync with answers state
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const handleSubmitTest = useCallback(async () => {
    if (!currentSession) return;
    
    const answerArray = Object.entries(answersRef.current).map(([questionId, selectedChoiceId]) => ({
      questionId,
      selectedChoiceId
    }));

    try {
      const result = await submitTestAnswers(currentSession.sessionId, answerArray);
      alert(`Test completed! Score: ${result.score}/${result.totalQuestions} (${result.percentage}%)`);
      navigate('/');
    } catch (err) {
      alert('Failed to submit test: ' + err.message);
    }
  }, [currentSession, submitTestAnswers, navigate]);

  useEffect(() => {
    if (currentTest && currentTest.timeLimit && testStarted) {
      const timeInSeconds = currentTest.timeLimit * 60;
      setTimeRemaining(timeInSeconds);
      
      // Clear any existing timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      // Use a completely silent timer that doesn't cause any re-renders
      let currentTime = timeInSeconds;
      timerRef.current = setInterval(() => {
        currentTime -= 1;
        
        // DON'T update timer display to avoid re-renders
        // setTimeRemaining(currentTime); // COMMENTED OUT
        
        if (currentTime <= 0) {
          // Auto-submit when time runs out
          clearInterval(timerRef.current);
          timerRef.current = null;
          
          // Use a separate timeout to avoid state update conflicts
          setTimeout(() => {
            if (currentSession && !isSubmittingRef.current) {
              isSubmittingRef.current = true;
              const answerArray = Object.entries(answersRef.current).map(([questionId, selectedChoiceId]) => ({
                questionId,
                selectedChoiceId
              }));
              submitTestAnswers(currentSession.sessionId, answerArray)
                .then(result => {
                  alert(`Test completed! Score: ${result.score}/${result.totalQuestions} (${result.percentage}%)`);
                  navigate('/');
                })
                .catch(err => {
                  alert('Failed to submit test: ' + err.message);
                  isSubmittingRef.current = false;
                });
            }
          }, 100);
        }
      }, 1000);

      return () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
    }
  }, [currentTest, testStarted, currentSession, submitTestAnswers, navigate]);

  const handleStartTest = async () => {
    try {
      await startTestSession(testId, currentUser.id);
      setTestStarted(true);
    } catch (err) {
      alert('Failed to start test: ' + err.message);
    }
  };

  const handleAnswerSelect = (questionId, choiceId) => {
    setAnswers(prev => {
      const newAnswers = {
        ...prev,
        [questionId]: choiceId
      };
      answersRef.current = newAnswers;
      return newAnswers;
    });
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-2 text-sm text-gray-500">Loading test...</p>
      </div>
    );
  }

  if (!currentTest) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900">Test not found</h2>
        <button onClick={() => navigate('/')} className="btn-primary mt-4">
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!testStarted) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="bg-white rounded-lg shadow p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">{currentTest.title}</h1>
          {currentTest.description && (
            <p className="text-gray-600 mb-6">{currentTest.description}</p>
          )}
          
          <div className="space-y-4 mb-8">
            <div className="flex items-center text-gray-600">
              <span className="font-medium mr-2">Questions:</span>
              <span>{currentTest.questionCount}</span>
            </div>
            <div className="flex items-center text-gray-600">
              <Clock className="h-4 w-4 mr-2" />
              <span className="font-medium mr-2">Time Limit:</span>
              <span>{currentTest.timeLimit ? `${currentTest.timeLimit} minutes` : 'No time limit'}</span>
            </div>
            {currentTest.tags.length > 0 && (
              <div className="flex items-center text-gray-600">
                <span className="font-medium mr-2">Topics:</span>
                <div className="flex flex-wrap gap-1">
                  {currentTest.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h3 className="font-medium text-blue-900 mb-2">Instructions:</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Read each question carefully</li>
              <li>• Select only one answer per question</li>
              <li>• You can navigate between questions</li>
              <li>• Review your answers before submitting</li>
              {currentTest.timeLimit && (
                <li>• Watch the timer - test will auto-submit when time runs out</li>
              )}
            </ul>
          </div>

          <button
            onClick={handleStartTest}
            className="btn-primary w-full"
            disabled={loading}
          >
            {loading ? 'Starting...' : 'Start Test'}
          </button>
        </div>
      </div>
    );
  }

  // Check if test has questions
  if (!currentTest.questions || currentTest.questions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">No Questions Available</h2>
          <p className="text-gray-600 mb-6">
            This test doesn't have any questions yet. Please contact your instructor.
          </p>
          <button onClick={() => navigate('/')} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = currentTest.questions[currentQuestionIndex];
  const totalQuestions = currentTest.questions.length;
  const progress = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  // Safety check for currentQuestion
  if (!currentQuestion) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Question Not Found</h2>
          <p className="text-gray-600 mb-6">
            The requested question could not be found.
          </p>
          <button onClick={() => navigate('/')} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">{currentTest.title}</h1>
          {/* Timer display temporarily hidden to prevent re-render issues */}
          {false && timeRemaining !== null && (
            <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${
              timeRemaining < 300 ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
            }`}>
              <Clock className="h-4 w-4" />
              <span className="font-medium">{formatTime(timeRemaining)}</span>
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>Question {currentQuestionIndex + 1} of {totalQuestions}</span>
          <span>{Object.keys(answers).length} answered</span>
        </div>
        
        <div className="mt-2 bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      {/* Question */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {currentQuestion.question}
        </h2>
        
        <div className="space-y-3">
          {currentQuestion.choices.map((choice) => (
            <label
              key={choice.id}
              className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                answers[currentQuestion.id] === choice.id
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => handleAnswerSelect(currentQuestion.id, choice.id)}
            >
              <input
                type="radio"
                name={`question-${currentQuestion.id}`}
                value={choice.id}
                checked={answers[currentQuestion.id] === choice.id}
                onChange={() => handleAnswerSelect(currentQuestion.id, choice.id)}
                className="text-primary-600"
              />
              <span className="font-medium text-gray-700">{choice.label}.</span>
              <span className="text-gray-900">{choice.text}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
          disabled={currentQuestionIndex === 0}
          className="btn-secondary flex items-center space-x-2"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Previous</span>
        </button>

        <div className="flex space-x-2">
          {Array.from({ length: totalQuestions }, (_, index) => (
            <button
              key={index}
              onClick={() => setCurrentQuestionIndex(index)}
              className={`w-8 h-8 rounded-full text-sm font-medium ${
                index === currentQuestionIndex
                  ? 'bg-primary-600 text-white'
                  : answers[currentTest.questions[index].id]
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {index + 1}
            </button>
          ))}
        </div>

        {currentQuestionIndex === totalQuestions - 1 ? (
          <button
            onClick={handleSubmitTest}
            className="btn-primary flex items-center space-x-2"
          >
            <CheckCircle className="h-4 w-4" />
            <span>Submit Test</span>
          </button>
        ) : (
          <button
            onClick={() => setCurrentQuestionIndex(prev => Math.min(totalQuestions - 1, prev + 1))}
            className="btn-secondary flex items-center space-x-2"
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export default TestTaking;