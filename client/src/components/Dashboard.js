import React from 'react';
import { Link } from 'react-router-dom';
import { useQuestions } from '../context/QuestionContext';
import { Upload, FileText, Camera, Code, Table, List, Clock, Tag, Play } from 'lucide-react';

function Dashboard() {
  const { questions, tags } = useQuestions();

  const stats = [
    {
      label: 'Total Questions',
      value: questions.length,
      icon: List,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      label: 'Unique Tags',
      value: tags.length,
      icon: Tag,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      label: 'Recent Activity',
      value: questions.filter(q => {
        const createdAt = new Date(q.createdAt);
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        return createdAt > oneDayAgo;
      }).length,
      icon: Clock,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    }
  ];

  const quickActions = [
    {
      title: 'Bulk Import',
      description: 'Paste multiple questions at once',
      icon: Upload,
      path: '/bulk-import',
      color: 'bg-blue-500 hover:bg-blue-600'
    },
    {
      title: 'CSV Import',
      description: 'Import from Excel or CSV files',
      icon: FileText,
      path: '/csv-import',
      color: 'bg-green-500 hover:bg-green-600'
    },
    {
      title: 'OCR Import',
      description: 'Extract questions from images',
      icon: Camera,
      path: '/ocr-import',
      color: 'bg-purple-500 hover:bg-purple-600'
    },
    {
      title: 'HTML Scraper',
      description: 'Extract questions from HTML content',
      icon: Code,
      path: '/html-scraper',
      color: 'bg-indigo-500 hover:bg-indigo-600'
    },
    {
      title: 'Spreadsheet Editor',
      description: 'Edit questions in a table format',
      icon: Table,
      path: '/spreadsheet',
      color: 'bg-orange-500 hover:bg-orange-600'
    }
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage your review questions efficiently</p>
        </div>
        {questions.length > 0 && (
          <Link
            to="/test"
            className="btn-primary flex items-center space-x-2"
          >
            <Play className="h-4 w-4" />
            <span>Take Test</span>
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {quickActions.map((action, index) => (
            <Link
              key={index}
              to={action.path}
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200 p-6 group"
            >
              <div className="flex items-center mb-4">
                <div className={`p-3 rounded-lg ${action.color} text-white group-hover:scale-105 transition-transform duration-200`}>
                  <action.icon className="h-6 w-6" />
                </div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{action.title}</h3>
              <p className="text-gray-600 text-sm">{action.description}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Questions */}
      {questions.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Recent Questions</h2>
            <Link to="/questions" className="text-primary-600 hover:text-primary-700 font-medium">
              View All
            </Link>
          </div>
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="divide-y divide-gray-200">
              {questions.slice(0, 5).map((question) => (
                <div key={question.id} className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-gray-900 font-medium line-clamp-2">{question.question}</p>
                      <div className="flex items-center space-x-4 mt-2">
                        <span className="text-sm text-gray-500">
                          {question.choices?.length || 0} choices
                        </span>
                        {question.tags && question.tags.length > 0 && (
                          <div className="flex space-x-1">
                            {question.tags.slice(0, 3).map((tag, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                              >
                                {tag}
                              </span>
                            ))}
                            {question.tags.length > 3 && (
                              <span className="text-xs text-gray-500">+{question.tags.length - 3} more</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(question.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;