const Tesseract = require('tesseract.js');
const fs = require('fs');

async function testOCR() {
  try {
    console.log('Testing Tesseract.js setup...');
    
    // Test 1: Check if Tesseract can initialize
    console.log('1. Testing Tesseract initialization...');
    const worker = await Tesseract.createWorker();
    console.log('✓ Worker created successfully');
    
    // Test 2: Load English language
    console.log('2. Loading English language...');
    await worker.loadLanguage('eng');
    await worker.initialize('eng');
    console.log('✓ English language loaded successfully');
    
    // Test 3: Test with a simple image (1x1 pixel PNG)
    console.log('3. Testing OCR with simple image...');
    const testImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const { data: { text } } = await worker.recognize(testImage);
    console.log('✓ OCR test completed, extracted text:', text);
    
    // Cleanup
    await worker.terminate();
    console.log('✓ Worker terminated successfully');
    
    console.log('\n🎉 All OCR tests passed! Tesseract.js is working correctly.');
    
  } catch (error) {
    console.error('❌ OCR test failed:', error);
    console.error('Error details:', error.message);
    
    if (error.message.includes('ENOENT')) {
      console.log('\n💡 Possible solutions:');
      console.log('1. Make sure eng.traineddata file is in the server directory');
      console.log('2. Check file permissions');
      console.log('3. Try reinstalling tesseract.js: npm install tesseract.js');
    }
  }
}

testOCR();