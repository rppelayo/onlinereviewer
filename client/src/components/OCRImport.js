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
    const file = acceptedFiles[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const result = await processOCR(file);
      setOcrText(result.ocrText);
      setParsedQuestions(result.questions);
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
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'],
      'application/pdf': ['.pdf']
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

  const handleReparse = () => {
    if (!ocrText.trim()) return;

    // Use the bulk parser to reparse the OCR text
    const lines = ocrText.split('\n');
    const blocks = [];
    let currentBlock = [];
    
    for (const line of lines) {
      if (line.trim() === '') {
        if (currentBlock.length > 0) {
          blocks.push(currentBlock.join('\n'));
          currentBlock = [];
        }
      } else {
        currentBlock.push(line);
      }
    }
    
    if (currentBlock.length > 0) {
      blocks.push(currentBlock.join('\n'));
    }

    // Simple parsing logic
    const questions = [];
    for (const block of blocks) {
      try {
        const questionMatch = /^(?:Q:\s*)?(.+?)(?=\n[A-D1-4]\)|\n1\)|\n)/is.exec(block);
        if (!questionMatch) continue;
        
        const questionText = questionMatch[1].trim();
        const choiceMatches = [...block.matchAll(/^[A-D1-4]\)\s*(.+)$/gmi)];
        const choices = choiceMatches.map(match => match[1].trim());
        
        if (choices.length < 2) continue;
        
        const answerMatch = /Answer:\s*([A-D1-4])/i.exec(block);
        if (!answerMatch) continue;
        
        const correctAnswer = answerMatch[1].toUpperCase();
        const labels = ["A", "B", "C", "D"];
        const choiceObjects = choices.slice(0, 4).map((text, index) => ({
          label: labels[index],
          text: text,
          isCorrect: labels[index] === correctAnswer || String(index + 1) === correctAnswer
        }));
        
        questions.push({
          question: questionText,
          choices: choiceObjects,
          tags: []
        });
      } catch (error) {
        console.error('Error parsing block:', error);
      }
    }
    
    setParsedQuestions(questions);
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

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">OCR Import</h1>
        <p className="text-gray-600 mt-2">Extract questions from images or PDFs using OCR</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload Image/PDF</h2>
            
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors duration-200 ${
                isDragActive
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-300 hover:border-gray-400'
              } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <input {...getInputProps()} disabled={isProcessing} />
              <Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              {isProcessing ? (
                <div>
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                  <p className="text-primary-600 font-medium">Processing image...</p>
                </div>
              ) : isDragActive ? (
                <p className="text-primary-600 font-medium">Drop the file here...</p>
              ) : (
                <div>
                  <p className="text-gray-600 mb-2">
                    Drag & drop an image or PDF here, or click to select
                  </p>
                  <p className="text-sm text-gray-500">
                    Supports .png, .jpg, .jpeg, .pdf files
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* OCR Text Display */}
          {ocrText && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Extracted Text</h3>
                <button
                  onClick={handleReparse}
                  className="btn-secondary text-sm flex items-center space-x-2"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reparse</span>
                </button>
              </div>
              <textarea
                value={ocrText}
                onChange={(e) => setOcrText(e.target.value)}
                className="textarea-field h-48 text-sm"
                placeholder="OCR extracted text will appear here..."
              />
            </div>
          )}

          {/* Tips */}
          <div className="bg-yellow-50 rounded-lg p-4">
            <h3 className="font-semibold text-yellow-900 mb-2">Tips for Better OCR Results</h3>
            <ul className="text-sm text-yellow-800 space-y-1">
              <li>• Use high-resolution images (300+ DPI)</li>
              <li>• Ensure good contrast between text and background</li>
              <li>• Avoid shadows and glare</li>
              <li>• Keep text straight and well-aligned</li>
              <li>• Use clear, readable fonts</li>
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

export default OCRImport;