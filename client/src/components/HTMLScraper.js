import React, { useState } from 'react';
import { useQuestions } from '../context/QuestionContext';
import { Code, CheckCircle, AlertCircle, Save, Copy } from 'lucide-react';

function HTMLScraper() {
  const { addQuestions, loading, error } = useQuestions();
  const [htmlInput, setHtmlInput] = useState('');
  const [parsedQuestions, setParsedQuestions] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);

  const exampleHTML = `<div class="question">
  <p><strong>Q:</strong> What is the capital of France?</p>
  <ul>
    <li>A) London</li>
    <li>B) Berlin</li>
    <li>C) Paris</li>
    <li>D) Madrid</li>
  </ul>
  <p><strong>Answer:</strong> C</p>
  <p><strong>Tags:</strong> geography, europe</p>
</div>

<div class="question">
  <p><strong>Q:</strong> Which programming language is known for web development?</p>
  <ol>
    <li>Python</li>
    <li>JavaScript</li>
    <li>C++</li>
    <li>Java</li>
  </ol>
  <p><strong>Answer:</strong> 2</p>
  <p><strong>Tags:</strong> programming, web</p>
</div>`;

  const parseHTML = (html) => {
    // Create a temporary DOM element to parse HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    const questions = [];
    // Look for question containers - prioritize .question class, then look for divs with Q: content
    const questionElements = tempDiv.querySelectorAll('.question');
    console.log('Found .question elements:', questionElements.length);
    
    // If no .question elements found, look for divs that contain Q: text
    if (questionElements.length === 0) {
      const allDivs = tempDiv.querySelectorAll('div');
      console.log('Looking through all divs:', allDivs.length);
      for (const div of allDivs) {
        if (div.textContent.toLowerCase().includes('q:')) {
          questionElements.push(div);
          console.log('Found div with Q:', div.textContent.substring(0, 100));
        }
      }
    }

    for (const element of questionElements) {
      try {
        console.log('Processing element:', element.textContent.substring(0, 200));
        
        // Extract question text - look for Q: in any text content
        const allText = element.textContent;
        const questionMatch = /Q:\s*(.+?)(?=\n|$|A\)|B\)|C\)|D\)|Answer:)/is.exec(allText);
        if (!questionMatch) {
          console.log('No question match found in:', allText.substring(0, 100));
          continue;
        }

        const cleanQuestion = questionMatch[1].trim();
        console.log('Found question:', cleanQuestion);

        // Extract choices from lists
        const listItems = element.querySelectorAll('ul li, ol li');
        console.log('Found list items:', listItems.length);
        const choices = Array.from(listItems).map(li => {
          const text = li.textContent.trim();
          // Remove A), B), C), D) prefixes and numbers
          return text.replace(/^[A-D]\)\s*/, '').replace(/^\d+\.?\s*/, '').trim();
        }).filter(choice => choice.length > 0);

        console.log('Processed choices:', choices);
        if (choices.length < 2) {
          console.log('Not enough choices, skipping');
          continue;
        }

        // Extract correct answer - look for Answer: in the text
        const answerMatch = /Answer:\s*([A-D1-4])/i.exec(allText);
        if (!answerMatch) {
          console.log('No answer match found in:', allText);
          continue;
        }

        const correctAnswer = answerMatch[1].toUpperCase();
        console.log('Found correct answer:', correctAnswer);

        // Extract tags - look for Tags: in the text
        const tagsMatch = /Tags?:\s*(.+?)(?:\n|$)/i.exec(allText);
        const tags = tagsMatch ? 
          tagsMatch[1].split(/[,;]\s*/).map(s => s.trim()).filter(s => s) : ['html-import'];

        // Convert to standard format
        const labels = ["A", "B", "C", "D"];
        const choiceObjects = choices.slice(0, 4).map((text, index) => ({
          label: labels[index],
          text: text,
          isCorrect: labels[index] === correctAnswer || String(index + 1) === correctAnswer
        }));

        console.log('Created question object:', { question: cleanQuestion, choices: choiceObjects, tags });
        questions.push({
          question: cleanQuestion,
          choices: choiceObjects,
          tags: tags
        });
      } catch (error) {
        console.error('Error parsing HTML element:', error);
      }
    }

    return questions;
  };

  const handleParse = async () => {
    if (!htmlInput.trim()) return;

    try {
      console.log('Parsing HTML:', htmlInput);
      const questions = parseHTML(htmlInput);
      console.log('Parsed questions:', questions);
      setParsedQuestions(questions);
      setShowPreview(true);
    } catch (err) {
      console.error('Parse error:', err);
    }
  };

  const handleSave = async () => {
    if (parsedQuestions.length === 0) return;

    try {
      await addQuestions(parsedQuestions);
      setHtmlInput('');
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
    setHtmlInput(exampleHTML);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">HTML Scraper</h1>
        <p className="text-gray-600 mt-2">Extract questions from HTML content</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Paste HTML</h2>
              <button
                onClick={copyExample}
                className="btn-secondary text-sm flex items-center space-x-2"
              >
                <Copy className="h-4 w-4" />
                <span>Use Example</span>
              </button>
            </div>
            
            <textarea
              value={htmlInput}
              onChange={(e) => setHtmlInput(e.target.value)}
              placeholder="Paste your HTML content here..."
              className="textarea-field h-96 font-mono text-sm"
            />
            
            <div className="flex space-x-3 mt-4">
              <button
                onClick={handleParse}
                disabled={!htmlInput.trim() || loading}
                className="btn-primary flex items-center space-x-2"
              >
                <Code className="h-4 w-4" />
                <span>Parse HTML</span>
              </button>
            </div>
          </div>

          {/* Format Guide */}
          <div className="bg-blue-50 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">Supported HTML Format</h3>
            <div className="text-sm text-blue-800 space-y-2">
              <p>The scraper looks for:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Question text in <code>&lt;p&gt;</code> or heading tags</li>
                <li>Choices in <code>&lt;ul&gt;</code> or <code>&lt;ol&gt;</code> lists</li>
                <li>Answer marked with "Answer: A" (or B, C, D)</li>
                <li>Tags marked with "Tags: tag1, tag2"</li>
                <li>Questions wrapped in <code>&lt;div class="question"&gt;</code></li>
              </ul>
            </div>
          </div>

          {/* Tips */}
          <div className="bg-yellow-50 rounded-lg p-4">
            <h3 className="font-semibold text-yellow-900 mb-2">Tips for Better Results</h3>
            <ul className="text-sm text-yellow-800 space-y-1">
              <li>• Use consistent HTML structure</li>
              <li>• Wrap each question in a container div</li>
              <li>• Use lists for choices (ul/ol with li)</li>
              <li>• Mark answers clearly with "Answer: X"</li>
              <li>• Include tags for organization</li>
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

export default HTMLScraper;