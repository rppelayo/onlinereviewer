import React, { useState } from 'react';
import { useQuestions } from '../context/QuestionContext';
import { Upload, CheckCircle, AlertCircle, Copy, Save } from 'lucide-react';

function BulkImport() {
  const { parseBulkQuestions, addQuestions, loading, error } = useQuestions();
  const [inputText, setInputText] = useState('');
  const [parsedQuestions, setParsedQuestions] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);

  const exampleText = `Q: Ohm's law is?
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

Q: Which programming language is known for its use in web development?
A) Python
B) JavaScript
C) C++
D) Java
Answer: B
Tags: programming, web development`;

  const handleParse = async () => {
    if (!inputText.trim()) return;

    try {
      const result = await parseBulkQuestions(inputText);
      setParsedQuestions(result.questions);
      setShowPreview(true);
    } catch (err) {
      console.error('Parse error:', err);
    }
  };

  const handleSave = async () => {
    if (parsedQuestions.length === 0) return;

    try {
      await addQuestions(parsedQuestions);
      setInputText('');
      setParsedQuestions([]);
      setShowPreview(false);
      alert('Questions saved successfully!');
    } catch (err) {
      console.error('Save error:', err);
    }
  };

  const handleEditQuestion = (index) => {
    setEditingQuestion(index);
  };

  const handleUpdateQuestion = (index, field, value) => {
    const updated = [...parsedQuestions];
    if (field === 'question') {
      updated[index].question = value;
    } else if (field.startsWith('choice_')) {
      const choiceIndex = parseInt(field.split('_')[1]);
      updated[index].choices[choiceIndex].text = value;
    } else if (field === 'correct') {
      updated[index].choices.forEach((choice, i) => {
        choice.isCorrect = i === parseInt(value);
      });
    } else if (field === 'tags') {
      updated[index].tags = value.split(',').map(t => t.trim()).filter(t => t);
    }
    setParsedQuestions(updated);
  };

  const handleFinishEdit = () => {
    setEditingQuestion(null);
  };

  const copyExample = () => {
    setInputText(exampleText);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Bulk Import</h1>
        <p className="text-gray-600 mt-2">Paste multiple questions at once for fast input</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Paste Questions</h2>
              <button
                onClick={copyExample}
                className="btn-secondary text-sm flex items-center space-x-2"
              >
                <Copy className="h-4 w-4" />
                <span>Use Example</span>
              </button>
            </div>
            
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste your questions here in the format:

Q: Your question here?
A) First option
B) Second option
C) Third option
D) Fourth option
Answer: A
Tags: tag1, tag2

Q: Another question?
..."
              className="textarea-field h-96"
            />
            
            <div className="flex space-x-3 mt-4">
              <button
                onClick={handleParse}
                disabled={!inputText.trim() || loading}
                className="btn-primary flex items-center space-x-2"
              >
                <Upload className="h-4 w-4" />
                <span>Parse Questions</span>
              </button>
            </div>
          </div>

          {/* Format Guide */}
          <div className="bg-blue-50 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">Format Guide</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Start each question with "Q:" (optional)</li>
              <li>• Use A), B), C), D) for choices</li>
              <li>• End with "Answer: A" (or B, C, D)</li>
              <li>• Add "Tags: tag1, tag2" (optional)</li>
              <li>• Separate questions with blank lines</li>
            </ul>
          </div>
        </div>

        {/* Preview Section */}
        <div className="space-y-4">
          {showPreview && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Preview ({parsedQuestions.length} questions)
                </h2>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setShowPreview(false)}
                    className="btn-secondary text-sm"
                  >
                    Hide Preview
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={parsedQuestions.length === 0 || loading}
                    className="btn-primary text-sm flex items-center space-x-2"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save All</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {parsedQuestions.map((question, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    {editingQuestion === index ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={question.question}
                          onChange={(e) => handleUpdateQuestion(index, 'question', e.target.value)}
                          className="input-field"
                        />
                        {question.choices.map((choice, choiceIndex) => (
                          <div key={choiceIndex} className="flex items-center space-x-2">
                            <input
                              type="radio"
                              name={`correct-${index}`}
                              checked={choice.isCorrect}
                              onChange={() => handleUpdateQuestion(index, 'correct', choiceIndex)}
                              className="text-primary-600"
                            />
                            <input
                              type="text"
                              value={choice.text}
                              onChange={(e) => handleUpdateQuestion(index, `choice_${choiceIndex}`, e.target.value)}
                              className="input-field flex-1"
                            />
                          </div>
                        ))}
                        <input
                          type="text"
                          value={question.tags.join(', ')}
                          onChange={(e) => handleUpdateQuestion(index, 'tags', e.target.value)}
                          placeholder="Tags (comma-separated)"
                          className="input-field"
                        />
                        <button
                          onClick={handleFinishEdit}
                          className="btn-primary text-sm"
                        >
                          Done Editing
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-start justify-between">
                          <p className="font-medium text-gray-900 mb-2">{question.question}</p>
                          <button
                            onClick={() => handleEditQuestion(index)}
                            className="text-primary-600 hover:text-primary-700 text-sm"
                          >
                            Edit
                          </button>
                        </div>
                        <div className="space-y-1">
                          {question.choices.map((choice, choiceIndex) => (
                            <div
                              key={choiceIndex}
                              className={`flex items-center space-x-2 text-sm ${
                                choice.isCorrect ? 'text-green-700 font-medium' : 'text-gray-600'
                              }`}
                            >
                              <span className="w-4">{choice.label})</span>
                              <span>{choice.text}</span>
                              {choice.isCorrect && <CheckCircle className="h-4 w-4 text-green-600" />}
                            </div>
                          ))}
                        </div>
                        {question.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {question.tags.map((tag, tagIndex) => (
                              <span
                                key={tagIndex}
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <AlertCircle className="h-5 w-5 text-red-600" />
                <span className="text-red-800 font-medium">Error</span>
              </div>
              <p className="text-red-700 mt-1">{error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default BulkImport;