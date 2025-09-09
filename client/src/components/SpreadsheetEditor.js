import React, { useState, useEffect, useRef } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import { useQuestions } from '../context/QuestionContext';
import { Plus, Save, Trash2, Copy, CheckCircle } from 'lucide-react';

function SpreadsheetEditor() {
  const { questions, addQuestions, loading } = useQuestions();
  const [editingQuestions, setEditingQuestions] = useState([]);
  const [selectedCell, setSelectedCell] = useState({ row: 0, col: 0 });
  const [isEditing, setIsEditing] = useState(false);
  const [editingValue, setEditingValue] = useState('');
  const tableRef = useRef(null);

  // Initialize with existing questions or empty template
  useEffect(() => {
    if (questions.length > 0) {
      setEditingQuestions(questions.map(q => ({
        id: q.id,
        question: q.question,
        choiceA: q.choices?.[0]?.text || '',
        choiceB: q.choices?.[1]?.text || '',
        choiceC: q.choices?.[2]?.text || '',
        choiceD: q.choices?.[3]?.text || '',
        correct: q.choices?.findIndex(c => c.isCorrect) || 0,
        tags: q.tags?.join(', ') || ''
      })));
    } else {
      // Start with one empty row
      setEditingQuestions([{
        id: null,
        question: '',
        choiceA: '',
        choiceB: '',
        choiceC: '',
        choiceD: '',
        correct: 0,
        tags: ''
      }]);
    }
  }, [questions]);

  const columns = [
    { key: 'question', label: 'Question', width: 'w-1/3' },
    { key: 'choiceA', label: 'Choice A', width: 'w-1/6' },
    { key: 'choiceB', label: 'Choice B', width: 'w-1/6' },
    { key: 'choiceC', label: 'Choice C', width: 'w-1/6' },
    { key: 'choiceD', label: 'Choice D', width: 'w-1/6' },
    { key: 'correct', label: 'Correct', width: 'w-20' },
    { key: 'tags', label: 'Tags', width: 'w-1/4' }
  ];

  const handleCellClick = (row, col) => {
    setSelectedCell({ row, col });
    const cellKey = columns[col].key;
    setEditingValue(editingQuestions[row][cellKey] || '');
    setIsEditing(true);
  };

  const handleCellChange = (row, col, value) => {
    const updated = [...editingQuestions];
    const cellKey = columns[col].key;
    updated[row][cellKey] = value;
    setEditingQuestions(updated);
  };

  const handleKeyDown = (e) => {
    if (isEditing) {
      if (e.key === 'Enter') {
        handleCellChange(selectedCell.row, selectedCell.col, editingValue);
        setIsEditing(false);
        // Move to next row
        if (selectedCell.row < editingQuestions.length - 1) {
          setSelectedCell({ row: selectedCell.row + 1, col: selectedCell.col });
        }
      } else if (e.key === 'Escape') {
        setIsEditing(false);
      }
      return;
    }

    // Navigation shortcuts
    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        if (selectedCell.row > 0) {
          setSelectedCell({ ...selectedCell, row: selectedCell.row - 1 });
        }
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (selectedCell.row < editingQuestions.length - 1) {
          setSelectedCell({ ...selectedCell, row: selectedCell.row + 1 });
        }
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (selectedCell.col > 0) {
          setSelectedCell({ ...selectedCell, col: selectedCell.col - 1 });
        }
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (selectedCell.col < columns.length - 1) {
          setSelectedCell({ ...selectedCell, col: selectedCell.col + 1 });
        }
        break;
      case 'Enter':
        e.preventDefault();
        handleCellClick(selectedCell.row, selectedCell.col);
        break;
      case '1':
      case '2':
      case '3':
      case '4':
        e.preventDefault();
        const correctIndex = parseInt(e.key) - 1;
        handleCellChange(selectedCell.row, 5, correctIndex); // correct column is index 5
        break;
      default:
        // Do nothing for other keys
        break;
    }
  };

  // Global keyboard shortcuts
  useHotkeys('ctrl+enter', () => {
    addNewRow();
  }, { preventDefault: true });

  useHotkeys('ctrl+s', (e) => {
    e.preventDefault();
    handleSave();
  });

  const addNewRow = () => {
    const newRow = {
      id: null,
      question: '',
      choiceA: '',
      choiceB: '',
      choiceC: '',
      choiceD: '',
      correct: 0,
      tags: ''
    };
    setEditingQuestions([...editingQuestions, newRow]);
    setSelectedCell({ row: editingQuestions.length, col: 0 });
  };

  const duplicateRow = (index) => {
    const duplicated = { ...editingQuestions[index], id: null };
    const updated = [...editingQuestions];
    updated.splice(index + 1, 0, duplicated);
    setEditingQuestions(updated);
  };

  const deleteRow = (index) => {
    if (editingQuestions.length > 1) {
      const updated = editingQuestions.filter((_, i) => i !== index);
      setEditingQuestions(updated);
      if (selectedCell.row >= index) {
        setSelectedCell({ ...selectedCell, row: Math.max(0, selectedCell.row - 1) });
      }
    }
  };

  const handleSave = async () => {
    const questionsToSave = editingQuestions
      .filter(q => q.question.trim() && q.choiceA.trim() && q.choiceB.trim())
      .map(q => ({
        question: q.question,
        choices: [
          { label: 'A', text: q.choiceA, isCorrect: q.correct === 0 },
          { label: 'B', text: q.choiceB, isCorrect: q.correct === 1 },
          { label: 'C', text: q.choiceC, isCorrect: q.correct === 2 },
          { label: 'D', text: q.choiceD, isCorrect: q.correct === 3 }
        ],
        tags: q.tags.split(',').map(t => t.trim()).filter(t => t)
      }));

    if (questionsToSave.length === 0) {
      alert('Please add at least one complete question');
      return;
    }

    try {
      await addQuestions(questionsToSave);
      alert('Questions saved successfully!');
    } catch (error) {
      console.error('Save error:', error);
      alert('Failed to save questions');
    }
  };

  const getCellValue = (row, col) => {
    const cellKey = columns[col].key;
    const value = editingQuestions[row][cellKey];
    
    if (cellKey === 'correct') {
      return ['A', 'B', 'C', 'D'][value] || 'A';
    }
    
    return value || '';
  };

  const isCellSelected = (row, col) => {
    return selectedCell.row === row && selectedCell.col === col;
  };

  const isCellEditing = (row, col) => {
    return isEditing && isCellSelected(row, col);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Spreadsheet Editor</h1>
          <p className="text-gray-600 mt-2">Edit questions in a table format with keyboard shortcuts</p>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={addNewRow}
            className="btn-secondary flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>Add Row</span>
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="btn-primary flex items-center space-x-2"
          >
            <Save className="h-4 w-4" />
            <span>Save All</span>
          </button>
        </div>
      </div>

      {/* Keyboard Shortcuts Help */}
      <div className="bg-blue-50 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">Keyboard Shortcuts</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-blue-800">
          <div>
            <strong>Navigation:</strong>
            <ul className="list-disc list-inside ml-4">
              <li>Arrow keys to move</li>
              <li>Enter to edit</li>
            </ul>
          </div>
          <div>
            <strong>Quick Actions:</strong>
            <ul className="list-disc list-inside ml-4">
              <li>1-4 to set correct answer</li>
              <li>Ctrl+Enter to add row</li>
            </ul>
          </div>
          <div>
            <strong>Editing:</strong>
            <ul className="list-disc list-inside ml-4">
              <li>Enter to save</li>
              <li>Escape to cancel</li>
            </ul>
          </div>
          <div>
            <strong>Save:</strong>
            <ul className="list-disc list-inside ml-4">
              <li>Ctrl+S to save all</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table ref={tableRef} className="w-full" onKeyDown={handleKeyDown} tabIndex={0}>
            <thead className="bg-gray-50">
              <tr>
                {columns.map((col, index) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${col.width}`}
                  >
                    {col.label}
                  </th>
                ))}
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {editingQuestions.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className={`hover:bg-gray-50 ${selectedCell.row === rowIndex ? 'bg-blue-50' : ''}`}
                >
                  {columns.map((col, colIndex) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-sm ${col.width} ${
                        isCellSelected(rowIndex, colIndex) ? 'ring-2 ring-primary-500' : ''
                      }`}
                      onClick={() => handleCellClick(rowIndex, colIndex)}
                    >
                      {isCellEditing(rowIndex, colIndex) ? (
                        <input
                          type={col.key === 'correct' ? 'number' : 'text'}
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
                          autoFocus
                          min={col.key === 'correct' ? 0 : undefined}
                          max={col.key === 'correct' ? 3 : undefined}
                        />
                      ) : (
                        <div className="flex items-center space-x-2">
                          <span>{getCellValue(rowIndex, colIndex)}</span>
                          {col.key === 'correct' && (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          )}
                        </div>
                      )}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-sm">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => duplicateRow(rowIndex)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Duplicate row"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteRow(rowIndex)}
                        className="text-red-600 hover:text-red-800"
                        title="Delete row"
                        disabled={editingQuestions.length === 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between text-sm text-gray-600">
        <div>
          {editingQuestions.length} questions • 
          Selected: Row {selectedCell.row + 1}, Column {selectedCell.col + 1}
        </div>
        <div>
          Click on any cell to edit • Use arrow keys to navigate
        </div>
      </div>
    </div>
  );
}

export default SpreadsheetEditor;