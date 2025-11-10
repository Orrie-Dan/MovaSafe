const fs = require('fs');
const path = require('path');

// Create the directory structure manually to prevent the error
const expoDir = path.join(__dirname, '..', '.expo');
const metroDir = path.join(expoDir, 'metro');
const externalsDir = path.join(metroDir, 'externals');

try {
  // Create directories recursively
  [expoDir, metroDir, externalsDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`✅ Created directory: ${dir}`);
    }
  });
  
  // Create placeholder directories for common node:* patterns (Windows-safe names)
  const nodePatterns = ['node-sea', 'node-sqlite', 'node-fs', 'node-crypto'];
  nodePatterns.forEach(pattern => {
    const nodePath = path.join(externalsDir, pattern);
    if (!fs.existsSync(nodePath)) {
      fs.mkdirSync(nodePath, { recursive: true });
      console.log(`✅ Created ${pattern} directory`);
    }
  });
  
  console.log('✅ Windows compatibility fix applied');
} catch (error) {
  console.error('❌ Error applying Windows fix:', error.message);
  process.exit(1);
}