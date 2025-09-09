import React, { useState, useEffect } from 'react';
import { useTests } from '../context/TestContext';
import { useUser } from '../context/UserContext';
import { Plus, Clock, Users, FileText, Settings, Play } from 'lucide-react';

function TestMakerDashboard() {
  const { tests, loadTests, createTest, generateTestQuestions, loading } = useTests();
  const { currentUser } = useUser();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTest, setNewTest] = useState({
    title: '',
    description: '',
    timeLimit: '',
    questionCount: '',
    tags: ''
  });

  useEffect(() => {
    loadTests();
  }, [loadTests]);

  const handleCreateTest = async (e) => {
    e.preventDefault();
    if (!newTest.title.trim() || !newTest.questionCount) return;

    try {
      const testData = {
        title: newTest.title.trim(),
        description: newTest.description.trim(),
        timeLimit: newTest.timeLimit ? parseInt(newTest.timeLimit) : null,
        questionCount: parseInt(newTest.questionCount),
        tags: newTest.tags.trim(),
        createdBy: currentUser.id
      };

      await createTest(testData);
      setNewTest({
        title: '',
        description: '',
        timeLimit: '',
        questionCount: '',
        tags: ''
      });
      setShowCreateForm(false);
      alert('Test created successfully!');
    } catch (err) {
      // Error is handled by context
    }
  };

  const handleGenerateQuestions = async (test) => {
    try {
      // Handle tags - they might be a string or already an array
      let tags = [];
      if (test.tags) {
        if (Array.isArray(test.tags)) {
          tags = test.tags;
        } else if (typeof test.tags === 'string') {
          tags = test.tags.split(',').map(tag => tag.trim());
        }
      }
      
      await generateTestQuestions(test.id, tags, test.questionCount);
      alert('Questions generated successfully!');
      loadTests(); // Refresh the tests list
    } catch (err) {
      alert('Failed to generate questions: ' + err.message);
    }
  };

  const formatTimeLimit = (minutes) => {
    if (!minutes) return 'No limit';
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Test Maker Dashboard</h1>
          <p className="text-gray-600">Welcome back, {currentUser?.username}</p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Create New Test</span>
        </button>
      </div>

      {/* Create Test Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Create New Test</h2>
              
              <form onSubmit={handleCreateTest} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Test Title *
                  </label>
                  <input
                    type="text"
                    value={newTest.title}
                    onChange={(e) => setNewTest({ ...newTest, title: e.target.value })}
                    className="input-field"
                    placeholder="Enter test title"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={newTest.description}
                    onChange={(e) => setNewTest({ ...newTest, description: e.target.value })}
                    className="textarea-field"
                    placeholder="Enter test description"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Time Limit (minutes)
                    </label>
                    <input
                      type="number"
                      value={newTest.timeLimit}
                      onChange={(e) => setNewTest({ ...newTest, timeLimit: e.target.value })}
                      className="input-field"
                      placeholder="Optional"
                      min="1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Question Count *
                    </label>
                    <input
                      type="number"
                      value={newTest.questionCount}
                      onChange={(e) => setNewTest({ ...newTest, questionCount: e.target.value })}
                      className="input-field"
                      placeholder="Number of questions"
                      min="1"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={newTest.tags}
                    onChange={(e) => setNewTest({ ...newTest, tags: e.target.value })}
                    className="input-field"
                    placeholder="electronics, physics, math"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Questions will be selected from these categories
                  </p>
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary flex-1"
                    disabled={loading || !newTest.title.trim() || !newTest.questionCount}
                  >
                    {loading ? 'Creating...' : 'Create Test'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Tests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tests.map((test) => (
          <div key={test.id} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {test.title}
                </h3>
                {test.description && (
                  <p className="text-gray-600 text-sm mb-2">{test.description}</p>
                )}
              </div>
              <div className="flex space-x-1">
                <button className="text-gray-400 hover:text-gray-600">
                  <Settings className="h-4 w-4" />
                </button>
              </div>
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
                <span>Created by {test.createdByName}</span>
              </div>
            </div>

            {test.tags.length > 0 && (
              <div className="mb-4">
                <div className="flex flex-wrap gap-1">
                  {test.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex space-x-2">
              <button 
                onClick={() => handleGenerateQuestions(test)}
                className="btn-primary flex-1 flex items-center justify-center space-x-1"
              >
                <Play className="h-4 w-4" />
                <span>Generate Questions</span>
              </button>
              <button className="btn-secondary flex-1">
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {tests.length === 0 && !loading && (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No tests yet</h3>
          <p className="mt-1 text-sm text-gray-500">
            Get started by creating your first test.
          </p>
        </div>
      )}

      {loading && (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-500">Loading tests...</p>
        </div>
      )}
    </div>
  );
}

export default TestMakerDashboard;