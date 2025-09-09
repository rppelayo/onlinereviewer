const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');

const db = new sqlite3.Database('reviewer.db');

// Sample users
const users = [
  { username: 'teacher1', role: 'test_maker' },
  { username: 'teacher2', role: 'test_maker' },
  { username: 'student1', role: 'test_taker' },
  { username: 'student2', role: 'test_taker' },
  { username: 'student3', role: 'test_taker' }
];

// Sample tests
const tests = [
  {
    title: 'Electronics Fundamentals',
    description: 'Basic electronics concepts and components',
    timeLimit: 30,
    questionCount: 10,
    tags: 'electronics, fundamentals, components',
    createdBy: 'teacher1'
  },
  {
    title: 'Physics - Electricity',
    description: 'Electric circuits, voltage, current, and resistance',
    timeLimit: 45,
    questionCount: 15,
    tags: 'physics, electricity, circuits',
    createdBy: 'teacher1'
  },
  {
    title: 'Mathematics - Algebra',
    description: 'Basic algebraic equations and problem solving',
    timeLimit: 60,
    questionCount: 20,
    tags: 'mathematics, algebra, equations',
    createdBy: 'teacher2'
  }
];

db.serialize(() => {
  console.log('Seeding users and tests...');

  // Insert users
  users.forEach((user, index) => {
    const userId = uuidv4();
    db.run(
      'INSERT OR IGNORE INTO users (id, username, role) VALUES (?, ?, ?)',
      [userId, user.username, user.role],
      function(err) {
        if (err) {
          console.error('Error inserting user:', err);
        } else {
          console.log(`User ${user.username} created with ID: ${userId}`);
        }
      }
    );
  });

  // Wait a bit for users to be inserted, then create tests
  setTimeout(() => {
    // Get user IDs for test creation
    db.all('SELECT id, username FROM users', [], (err, userRows) => {
      if (err) {
        console.error('Error fetching users:', err);
        return;
      }

      const userMap = {};
      userRows.forEach(user => {
        userMap[user.username] = user.id;
      });

      // Insert tests
      tests.forEach((test, index) => {
        const testId = uuidv4();
        const createdBy = userMap[test.createdBy];
        
        if (createdBy) {
          db.run(
            'INSERT OR IGNORE INTO tests (id, title, description, time_limit, question_count, tags, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [testId, test.title, test.description, test.timeLimit, test.questionCount, test.tags, createdBy],
            function(err) {
              if (err) {
                console.error('Error inserting test:', err);
              } else {
                console.log(`Test "${test.title}" created with ID: ${testId}`);
              }
            }
          );
        } else {
          console.error(`User ${test.createdBy} not found for test ${test.title}`);
        }
      });
    });
  }, 1000);

  // Close database after a delay
  setTimeout(() => {
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err);
      } else {
        console.log('Database connection closed. Seeding complete!');
      }
    });
  }, 3000);
});