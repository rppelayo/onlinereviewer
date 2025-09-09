const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');

const db = new sqlite3.Database('reviewer.db');

const mockQuestions = [
  {
    question: "What is Ohm's Law?",
    choices: [
      { label: 'A', text: 'V = IR', isCorrect: true },
      { label: 'B', text: 'P = IV', isCorrect: false },
      { label: 'C', text: 'I = V/R', isCorrect: false },
      { label: 'D', text: 'R = VI', isCorrect: false }
    ],
    tags: ['physics', 'circuits', 'ohm-law']
  },
  {
    question: "What is the unit of electrical resistance?",
    choices: [
      { label: 'A', text: 'Volt (V)', isCorrect: false },
      { label: 'B', text: 'Ampere (A)', isCorrect: false },
      { label: 'C', text: 'Ohm (Ω)', isCorrect: true },
      { label: 'D', text: 'Watt (W)', isCorrect: false }
    ],
    tags: ['units', 'resistance', 'electronics']
  },
  {
    question: "In a series circuit, what happens to the total resistance?",
    choices: [
      { label: 'A', text: 'It decreases', isCorrect: false },
      { label: 'B', text: 'It increases', isCorrect: true },
      { label: 'C', text: 'It stays the same', isCorrect: false },
      { label: 'D', text: 'It becomes zero', isCorrect: false }
    ],
    tags: ['circuits', 'series', 'resistance']
  },
  {
    question: "What is the power dissipated in a resistor?",
    choices: [
      { label: 'A', text: 'P = V²/R', isCorrect: true },
      { label: 'B', text: 'P = I²R', isCorrect: true },
      { label: 'C', text: 'P = VI', isCorrect: true },
      { label: 'D', text: 'P = V/I', isCorrect: false }
    ],
    tags: ['power', 'resistors', 'formulas']
  },
  {
    question: "What is a capacitor?",
    choices: [
      { label: 'A', text: 'A device that stores electrical energy in an electric field', isCorrect: true },
      { label: 'B', text: 'A device that stores electrical energy in a magnetic field', isCorrect: false },
      { label: 'C', text: 'A device that converts AC to DC', isCorrect: false },
      { label: 'D', text: 'A device that amplifies signals', isCorrect: false }
    ],
    tags: ['capacitors', 'energy-storage', 'components']
  },
  {
    question: "What is the time constant (τ) of an RC circuit?",
    choices: [
      { label: 'A', text: 'τ = RC', isCorrect: true },
      { label: 'B', text: 'τ = R/C', isCorrect: false },
      { label: 'C', text: 'τ = C/R', isCorrect: false },
      { label: 'D', text: 'τ = 1/RC', isCorrect: false }
    ],
    tags: ['rc-circuits', 'time-constant', 'capacitors']
  },
  {
    question: "What is the purpose of a diode?",
    choices: [
      { label: 'A', text: 'To allow current flow in both directions', isCorrect: false },
      { label: 'B', text: 'To allow current flow in one direction only', isCorrect: true },
      { label: 'C', text: 'To amplify signals', isCorrect: false },
      { label: 'D', text: 'To store electrical energy', isCorrect: false }
    ],
    tags: ['diodes', 'semiconductors', 'rectification']
  },
  {
    question: "What is the voltage across a short circuit?",
    choices: [
      { label: 'A', text: 'Maximum voltage', isCorrect: false },
      { label: 'B', text: 'Zero voltage', isCorrect: true },
      { label: 'C', text: 'Infinite voltage', isCorrect: false },
      { label: 'D', text: 'Variable voltage', isCorrect: false }
    ],
    tags: ['short-circuit', 'voltage', 'circuit-analysis']
  },
  {
    question: "What is the current through an open circuit?",
    choices: [
      { label: 'A', text: 'Maximum current', isCorrect: false },
      { label: 'B', text: 'Zero current', isCorrect: true },
      { label: 'C', text: 'Infinite current', isCorrect: false },
      { label: 'D', text: 'Variable current', isCorrect: false }
    ],
    tags: ['open-circuit', 'current', 'circuit-analysis']
  },
  {
    question: "What is Kirchhoff's Current Law (KCL)?",
    choices: [
      { label: 'A', text: 'The sum of currents entering a node equals the sum of currents leaving the node', isCorrect: true },
      { label: 'B', text: 'The sum of voltages around a closed loop is zero', isCorrect: false },
      { label: 'C', text: 'The current is proportional to the voltage', isCorrect: false },
      { label: 'D', text: 'The power is conserved in a circuit', isCorrect: false }
    ],
    tags: ['kirchhoff', 'kcl', 'circuit-laws']
  },
  {
    question: "What is the impedance of a capacitor at DC (0 Hz)?",
    choices: [
      { label: 'A', text: 'Zero', isCorrect: false },
      { label: 'B', text: 'Infinite', isCorrect: true },
      { label: 'C', text: 'Equal to its capacitance', isCorrect: false },
      { label: 'D', text: 'Equal to its reactance', isCorrect: false }
    ],
    tags: ['impedance', 'capacitors', 'dc-analysis']
  },
  {
    question: "What is the primary function of a transistor?",
    choices: [
      { label: 'A', text: 'To store electrical energy', isCorrect: false },
      { label: 'B', text: 'To amplify or switch electronic signals', isCorrect: true },
      { label: 'C', text: 'To convert AC to DC', isCorrect: false },
      { label: 'D', text: 'To filter signals', isCorrect: false }
    ],
    tags: ['transistors', 'amplification', 'switching']
  },
  {
    question: "What is the voltage gain of an ideal op-amp?",
    choices: [
      { label: 'A', text: 'Zero', isCorrect: false },
      { label: 'B', text: 'One', isCorrect: false },
      { label: 'C', text: 'Infinite', isCorrect: true },
      { label: 'D', text: 'Negative', isCorrect: false }
    ],
    tags: ['op-amp', 'amplifiers', 'gain']
  },
  {
    question: "What is the frequency of a signal with a period of 0.01 seconds?",
    choices: [
      { label: 'A', text: '10 Hz', isCorrect: false },
      { label: 'B', text: '100 Hz', isCorrect: true },
      { label: 'C', text: '1000 Hz', isCorrect: false },
      { label: 'D', text: '0.01 Hz', isCorrect: false }
    ],
    tags: ['frequency', 'period', 'signals']
  },
  {
    question: "What is the purpose of a voltage divider?",
    choices: [
      { label: 'A', text: 'To increase the total voltage', isCorrect: false },
      { label: 'B', text: 'To reduce the voltage to a desired level', isCorrect: true },
      { label: 'C', text: 'To convert AC to DC', isCorrect: false },
      { label: 'D', text: 'To amplify signals', isCorrect: false }
    ],
    tags: ['voltage-divider', 'circuits', 'voltage-regulation']
  }
];

// Clear existing questions first
db.serialize(() => {
  console.log('Clearing existing questions...');
  db.run('DELETE FROM choices');
  db.run('DELETE FROM questions');
  
  console.log('Adding mock electronics questions...');
  
  const stmt = db.prepare(`INSERT INTO questions (id, text, explanation, tags, source, created_by) 
                          VALUES (?, ?, ?, ?, ?, ?)`);
  const choiceStmt = db.prepare(`INSERT INTO choices (id, question_id, label, text, is_correct) 
                                VALUES (?, ?, ?, ?, ?)`);
  
  mockQuestions.forEach((q, index) => {
    const questionId = uuidv4();
    const tagsJson = JSON.stringify(q.tags);
    
    stmt.run(questionId, q.question, null, tagsJson, 'mock-data', 'system');
    
    q.choices.forEach(choice => {
      const choiceId = uuidv4();
      choiceStmt.run(choiceId, questionId, choice.label, choice.text, choice.isCorrect);
    });
    
    console.log(`Added question ${index + 1}: ${q.question}`);
  });
  
  stmt.finalize();
  choiceStmt.finalize();
  
  console.log(`Successfully added ${mockQuestions.length} mock questions!`);
  console.log('You can now access the test at: http://localhost:3000/test');
});

db.close((err) => {
  if (err) {
    console.error('Error closing database:', err);
  } else {
    console.log('Database connection closed.');
  }
});