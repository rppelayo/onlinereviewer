import React, { useEffect } from 'react';
import { useTests } from '../context/TestContext';
import { useUser } from '../context/UserContext';
import { Clock, Users, FileText, Play, CheckCircle } from 'lucide-react';

function TestTakerDashboard() {
  const { tests, loadTests, loading } = useTests();
  const { currentUser } = useUser();

  useEffect(() => {
    loadTests();
  }, [loadTests]);

  const formatTimeLimit = (minutes) => {
    if (!minutes) return 'No time limit';
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  };

  const handleStartTest = (test) => {
    // Navigate to test taking interface
    window.location.href = `/test/${test.id}`;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900">Available Tests</h1>
        <p className="text-gray-600">Welcome, {currentUser?.username}</p>
      </div>

      {/* Tests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tests.map((test) => (
          <div key={test.id} className="bg-white rounded-lg shadow p-6">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                {test.title}
              </h3>
              {test.description && (
                <p className="text-gray-600 text-sm mb-2">{test.description}</p>
              )}
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex items-center text-sm text-gray-600">
                <FileText className="h-4 w-4 mr-2" />
                <span>{test.questionCount} questions</span>
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <Clock className="h-4 w-4 mr-2" />
                <span>{formatTimeLimit(test.timeLimit)}</span>
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <Users className="h-4 w-4 mr-2" />
                <span>By {test.createdByName}</span>
              </div>
            </div>

            {test.tags.length > 0 && (
              <div className="mb-4">
                <p className="text-xs text-gray-500 mb-1">Topics:</p>
                <div className="flex flex-wrap gap-1">
                  {test.tags.map((tag, index) => (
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

            <button
              onClick={() => handleStartTest(test)}
              className="btn-primary w-full flex items-center justify-center space-x-2"
            >
              <Play className="h-4 w-4" />
              <span>Start Test</span>
            </button>
          </div>
        ))}
      </div>

      {tests.length === 0 && !loading && (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No tests available</h3>
          <p className="mt-1 text-sm text-gray-500">
            Check back later for new tests.
          </p>
        </div>
      )}

      {loading && (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-500">Loading tests...</p>
        </div>
      )}

      {/* Test Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-medium text-blue-900 mb-3">Test Instructions</h3>
        <div className="space-y-2 text-sm text-blue-800">
          <div className="flex items-start space-x-2">
            <CheckCircle className="h-4 w-4 text-blue-600 mt-0.5" />
            <span>Read each question carefully before selecting your answer</span>
          </div>
          <div className="flex items-start space-x-2">
            <CheckCircle className="h-4 w-4 text-blue-600 mt-0.5" />
            <span>You can only select one answer per question</span>
          </div>
          <div className="flex items-start space-x-2">
            <CheckCircle className="h-4 w-4 text-blue-600 mt-0.5" />
            <span>Some tests may have time limits - watch the timer</span>
          </div>
          <div className="flex items-start space-x-2">
            <CheckCircle className="h-4 w-4 text-blue-600 mt-0.5" />
            <span>Review your answers before submitting</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TestTakerDashboard;