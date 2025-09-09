import React, { useState, useEffect } from 'react';
import { useQuestions } from '../context/QuestionContext';
import { ArrowLeft, ArrowRight, CheckCircle, Clock, BookOpen, RotateCcw } from 'lucide-react';

function StudentTest() {
  const { questions, fetchQuestions } = useQuestions();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Filter questions to only show those with valid choices
  const validQuestions = questions.filter(q => 
    q.choices && q.choices.length >= 2 && q.choices.some(c => c.isCorrect)
  );

  const currentQuestion = validQuestions[currentQuestionIndex];

  // Timer effect
  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimeElapsed(time => time + 1);
      }, 1000);
    } else if (!isTimerRunning && timeElapsed !== 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeElapsed]);

  // Start timer when component mounts
  useEffect(() => {
    if (validQuestions.length > 0) {
      setIsTimerRunning(true);
    }
  }, [validQuestions.length]);

  const handleAnswerSelect = (choiceLabel) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: choiceLabel
    }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < validQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = () => {
    setIsTimerRunning(false);
    setShowResults(true);
  };

  const handleRestart = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowResults(false);
    setTimeElapsed(0);
    setIsTimerRunning(true);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const calculateScore = () => {
    let correct = 0;
    validQuestions.forEach(question => {
      const selectedAnswer = selectedAnswers[question.id];
      const correctAnswer = question.choices.find(c => c.isCorrect)?.label;
      if (selectedAnswer === correctAnswer) {
        correct++;
      }
    });
    return { correct, total: validQuestions.length, percentage: Math.round((correct / validQuestions.length) * 100) };
  };

  const getScoreColor = (percentage) => {
    if (percentage >= 80) return 'text-green-600';
    if (percentage >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (validQuestions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">No Questions Available</h2>
        <p className="text-gray-600">There are no questions available for testing yet.</p>
      </div>
    );
  }

  if (showResults) {
    const score = calculateScore();
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="text-center mb-8">
            <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Test Complete!</h1>
            <p className="text-gray-600">Here are your results</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-blue-50 rounded-lg p-6 text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">{score.correct}</div>
              <div className="text-blue-800">Correct Answers</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-6 text-center">
              <div className="text-3xl font-bold text-gray-600 mb-2">{score.total}</div>
              <div className="text-gray-800">Total Questions</div>
            </div>
            <div className="bg-green-50 rounded-lg p-6 text-center">
              <div className={`text-3xl font-bold mb-2 ${getScoreColor(score.percentage)}`}>
                {score.percentage}%
              </div>
              <div className="text-green-800">Score</div>
            </div>
          </div>

          <div className="text-center mb-6">
            <div className="text-lg text-gray-600 mb-2">
              Time taken: <span className="font-semibold">{formatTime(timeElapsed)}</span>
            </div>
          </div>

          {/* Question Review */}
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-900">Question Review</h3>
            {validQuestions.map((question, index) => {
              const selectedAnswer = selectedAnswers[question.id];
              const correctAnswer = question.choices.find(c => c.isCorrect);
              const isCorrect = selectedAnswer === correctAnswer?.label;
              
              return (
                <div key={question.id} className={`border rounded-lg p-4 ${isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="font-medium text-gray-900">Question {index + 1}</h4>
                    <div className={`px-2 py-1 rounded text-sm font-medium ${isCorrect ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {isCorrect ? 'Correct' : 'Incorrect'}
                    </div>
                  </div>
                  
                  <p className="text-gray-700 mb-3">{question.question}</p>
                  
                  <div className="space-y-2">
                    {question.choices.map((choice) => {
                      let choiceClass = 'p-2 rounded border';
                      if (choice.isCorrect) {
                        choiceClass += ' bg-green-100 border-green-300 text-green-800';
                      } else if (choice.label === selectedAnswer) {
                        choiceClass += ' bg-red-100 border-red-300 text-red-800';
                      } else {
                        choiceClass += ' bg-gray-50 border-gray-200 text-gray-700';
                      }
                      
                      return (
                        <div key={choice.label} className={choiceClass}>
                          <span className="font-medium">{choice.label})</span> {choice.text}
                          {choice.isCorrect && <CheckCircle className="inline h-4 w-4 ml-2" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center mt-8">
            <button
              onClick={handleRestart}
              className="btn-primary flex items-center space-x-2 mx-auto"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Take Test Again</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Electronics Quiz</h1>
            <p className="text-gray-600">Test your knowledge of electronics and circuits</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-gray-600">
              <Clock className="h-5 w-5" />
              <span className="font-mono text-lg">{formatTime(timeElapsed)}</span>
            </div>
            <div className="text-sm text-gray-500">
              Question {currentQuestionIndex + 1} of {validQuestions.length}
            </div>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="mt-4">
          <div className="bg-gray-200 rounded-full h-2">
            <div 
              className="bg-primary-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / validQuestions.length) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Question */}
      <div className="bg-white rounded-lg shadow p-8">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            {currentQuestion.question}
          </h2>
          
          <div className="space-y-3">
            {currentQuestion.choices.map((choice) => (
              <button
                key={choice.label}
                onClick={() => handleAnswerSelect(choice.label)}
                className={`w-full text-left p-4 rounded-lg border-2 transition-all duration-200 ${
                  selectedAnswers[currentQuestion.id] === choice.label
                    ? 'border-primary-500 bg-primary-50 text-primary-900'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <span className="font-medium">{choice.label})</span> {choice.text}
              </button>
            ))}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
            className="btn-secondary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>

          <div className="flex space-x-2">
            {validQuestions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestionIndex(index)}
                className={`w-8 h-8 rounded-full text-sm font-medium transition-colors ${
                  index === currentQuestionIndex
                    ? 'bg-primary-600 text-white'
                    : selectedAnswers[validQuestions[index].id]
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>

          {currentQuestionIndex === validQuestions.length - 1 ? (
            <button
              onClick={handleSubmit}
              className="btn-primary flex items-center space-x-2"
            >
              <CheckCircle className="h-4 w-4" />
              <span>Submit Test</span>
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="btn-primary flex items-center space-x-2"
            >
              <span>Next</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentTest;