const axios = require('axios');

const testText = `1. The total energy of a revolving electron in
an atom can:
A. have any value above zero
B. never be positive
C. never be negative
D. not be calculated
2. An atom is said to be ionized when any
one of its orbiting electron:
A. jumps from one orbit to another
B. is raised to a higher orbit
G. comes tothe ground state
D. is completely removed
3. The maximum number of electrons which
the M-shell of an atom can contain is
A 32 c.18
B. 8 D.50
4. Electronic distribution of an Si atom is:
A 2,10,2 €.275
B. 2,84 D.2,48`;

async function testParser() {
  try {
    const response = await axios.post('http://localhost:5000/api/test-parser', {
      text: testText
    });
    
    console.log('Parser test results:');
    console.log('Questions found:', response.data.count);
    console.log('Questions:', JSON.stringify(response.data.questions, null, 2));
  } catch (error) {
    console.error('Test failed:', error.response?.data || error.message);
  }
}

testParser();