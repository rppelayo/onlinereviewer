import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useQuestions } from '../context/QuestionContext';
import { Upload, Download, CheckCircle, AlertCircle, Save } from 'lucide-react';

function CSVImport() {
  const { importCSV, addQuestions, loading, error } = useQuestions();
  const [importedQuestions, setImportedQuestions] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    try {
      const result = await importCSV(file);
      setImportedQuestions(result.questions);
      setShowPreview(true);
    } catch (err) {
      console.error('Import error:', err);
    }
  }, [importCSV]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    multiple: false
  });

  const handleSave = async () => {
    if (importedQuestions.length === 0) return;

    try {
      await addQuestions(importedQuestions);
      setImportedQuestions([]);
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
    const updated = [...importedQuestions];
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
    setImportedQuestions(updated);
  };

  const handleFinishEdit = () => {
    setEditingQuestion(null);
  };

  const downloadTemplate = () => {
    const csvContent = `question,choice_a,choice_b,choice_c,choice_d,correct,tags
"What is the capital of France?","London","Berlin","Paris","Madrid","C","geography,europe"
"What is 2 + 2?","3","4","5","6","B","math,basic"
"Which planet is closest to the Sun?","Venus","Earth","Mercury","Mars","C","science,astronomy"`;

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'question_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">CSV/Excel Import</h1>
        <p className="text-gray-600 mt-2">Import questions from CSV or Excel files</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload File</h2>
            
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors duration-200 ${
                isDragActive
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              {isDragActive ? (
                <p className="text-primary-600 font-medium">Drop the file here...</p>
              ) : (
                <div>
                  <p className="text-gray-600 mb-2">
                    Drag & drop a CSV or Excel file here, or click to select
                  </p>
                  <p className="text-sm text-gray-500">
                    Supports .csv, .xls, .xlsx files
                  </p>
                </div>
              )}
            </div>

            <div className="flex space-x-3 mt-4">
              <button
                onClick={downloadTemplate}
                className="btn-secondary flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Download Template</span>
              </button>
            </div>
          </div>

          {/* Format Guide */}
          <div className="bg-blue-50 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">CSV Format</h3>
            <div className="text-sm text-blue-800 space-y-2">
              <p>Your CSV should have these columns:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li><code>question</code> - The question text</li>
                <li><code>choice_a</code> - First choice (A)</li>
                <li><code>choice_b</code> - Second choice (B)</li>
                <li><code>choice_c</code> - Third choice (C)</li>
                <li><code>choice_d</code> - Fourth choice (D)</li>
                <li><code>correct</code> - Correct answer (A, B, C, or D)</li>
                <li><code>tags</code> - Comma-separated tags (optional)</li>
              </ul>
            </div>
          </div>

          {/* Google Sheets Guide */}
          <div className="bg-green-50 rounded-lg p-4">
            <h3 className="font-semibold text-green-900 mb-2">Google Sheets Integration</h3>
            <div className="text-sm text-green-800 space-y-2">
              <p>To use with Google Sheets:</p>
              <ol className="list-decimal list-inside space-y-1 ml-4">
                <li>Create a new Google Sheet</li>
                <li>Use the template format above</li>
                <li>File → Download → Comma-separated values (.csv)</li>
                <li>Upload the downloaded file here</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Preview Section */}
        <div className="space-y-4">
          {showPreview && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Preview ({importedQuestions.length} questions)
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
                    disabled={importedQuestions.length === 0 || loading}
                    className="btn-primary text-sm flex items-center space-x-2"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save All</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {importedQuestions.map((question, index) => (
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

export default CSVImport;