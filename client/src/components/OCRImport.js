import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useQuestions } from '../context/QuestionContext';
import { Camera, CheckCircle, AlertCircle, Save, RotateCcw } from 'lucide-react';

function OCRImport() {
  const { processOCR, addQuestions, loading, error } = useQuestions();
  const [ocrText, setOcrText] = useState('');
  const [parsedQuestions, setParsedQuestions] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const onDrop = useCallback(async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    setIsProcessing(true);

    try {
      const result = await processOCR(file);
      setOcrText(result.text);
      setParsedQuestions(result.questions || []);
      setShowPreview(true);
    } catch (err) {
      console.error('OCR error:', err);
    } finally {
      setIsProcessing(false);
    }
  }, [processOCR]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp']
    },
    multiple: false
  });

  const handleSave = async () => {
    if (parsedQuestions.length === 0) return;

    try {
      await addQuestions(parsedQuestions);
      setOcrText('');
      setParsedQuestions([]);
      setShowPreview(false);
      alert('Questions saved successfully!');
    } catch (err) {
      console.error('Save error:', err);
    }
  };

  const handleReparse = async () => {
    if (!ocrText.trim()) return;

    try {
      // Use the server's improved parser
      const response = await fetch('/api/test-parser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: ocrText }),
      });

      if (!response.ok) {
        throw new Error('Failed to parse text');
      }

      const result = await response.json();
      setParsedQuestions(result.questions);
    } catch (error) {
      console.error('Reparse error:', error);
      alert('Failed to reparse text. Please try again.');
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

  const handleAddChoice = (questionIndex) => {
    const updated = [...parsedQuestions];
    const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const newChoiceIndex = updated[questionIndex].choices.length;
    
    if (newChoiceIndex < labels.length) {
      updated[questionIndex].choices.push({
        label: labels[newChoiceIndex],
        text: '',
        isCorrect: false
      });
      setParsedQuestions(updated);
    }
  };

  const handleRemoveChoice = (questionIndex, choiceIndex) => {
    const updated = [...parsedQuestions];
    if (updated[questionIndex].choices.length > 2) { // Keep at least 2 choices
      updated[questionIndex].choices.splice(choiceIndex, 1);
      
      // Update labels to maintain A, B, C, D sequence
      const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
      updated[questionIndex].choices.forEach((choice, index) => {
        choice.label = labels[index];
      });
      
      setParsedQuestions(updated);
    }
  };

  const handleFinishEdit = () => {
    setEditingQuestion(null);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">OCR Import</h1>
        
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <input {...getInputProps()} />
          <Camera className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          {isDragActive ? (
            <p className="text-lg text-primary-600">Drop the image here...</p>
          ) : (
            <div>
              <p className="text-lg text-gray-600 mb-2">
                Drag & drop an image here, or click to select
              </p>
              <p className="text-sm text-gray-500">
                Supports PNG, JPG, JPEG, GIF, BMP, WebP
              </p>
            </div>
          )}
        </div>

        {isProcessing && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Processing image with OCR...</p>
          </div>
        )}
      </div>

      {ocrText && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Extracted Text</h2>
            <button
              onClick={handleReparse}
              className="btn-secondary flex items-center space-x-2"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reparse</span>
            </button>
          </div>
          <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
            <pre className="text-sm text-gray-700 whitespace-pre-wrap">{ocrText}</pre>
          </div>
        </div>
      )}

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
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-800">
                <strong>💡 Tip:</strong> Click "Edit" on any question to add missing choices, fix text, or select the correct answer. 
                You can add up to 8 choices per question.
              </p>
            </div>

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {parsedQuestions.map((question, index) => (
                <div key={index} className="border rounded-lg p-4">
                  {editingQuestion === index ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                        <input
                          type="text"
                          value={question.question}
                          onChange={(e) => handleUpdateQuestion(index, 'question', e.target.value)}
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Choices (select the correct answer)</label>
                        {question.choices.map((choice, choiceIndex) => (
                          <div key={choiceIndex} className="flex items-center space-x-2">
                            <input
                              type="radio"
                              name={`correct-${index}`}
                              checked={choice.isCorrect}
                              onChange={() => handleUpdateQuestion(index, 'correct', choiceIndex)}
                              className="text-primary-600"
                            />
                            <span className="w-6 text-sm font-medium text-gray-600">{choice.label}.</span>
                            <input
                              type="text"
                              value={choice.text}
                              onChange={(e) => handleUpdateQuestion(index, `choice_${choiceIndex}`, e.target.value)}
                              className="input-field flex-1"
                              placeholder={`Choice ${choice.label}`}
                            />
                            {question.choices.length > 2 && (
                              <button
                                onClick={() => handleRemoveChoice(index, choiceIndex)}
                                className="text-red-600 hover:text-red-700 text-sm px-2 py-1"
                                title="Remove choice"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                        {question.choices.length < 8 && (
                          <button
                            onClick={() => handleAddChoice(index)}
                            className="text-primary-600 hover:text-primary-700 text-sm flex items-center space-x-1"
                          >
                            <span>+</span>
                            <span>Add Choice</span>
                          </button>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
                        <input
                          type="text"
                          value={question.tags.join(', ')}
                          onChange={(e) => handleUpdateQuestion(index, 'tags', e.target.value)}
                          placeholder="Tags (comma-separated)"
                          className="input-field"
                        />
                      </div>
                      <button
                        onClick={handleFinishEdit}
                        className="btn-primary text-sm"
                      >
                        Done Editing
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-gray-900">{question.question}</h3>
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
      </div>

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
  );
}

export default OCRImport;