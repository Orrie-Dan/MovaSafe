const fs = require('fs');
const path = require('path');

// Find and patch Expo CLI files that reference node:sea
const nodeModulesPath = path.join(__dirname, '../node_modules/@expo/cli');

function findAndPatchFiles(dir) {
  if (!fs.existsSync(dir)) {
    return;
  }
  
  const files = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const file of files) {
    const fullPath = path.join(dir, file.name);
    
    if (file.isDirectory()) {
      findAndPatchFiles(fullPath);
    } else if (file.name.endsWith('.ts') || file.name.endsWith('.js')) {
      try {
        let content = fs.readFileSync(fullPath, 'utf8');
        if (content.includes('node:sea')) {
          const original = content;
          // Replace node:sea with node-sea in directory/mkdir operations
          content = content.replace(/mkdir.*node:sea/g, (match) => match.replace('node:sea', 'node-sea'));
          content = content.replace(/path.*node:sea/g, (match) => match.replace('node:sea', 'node-sea'));
          content = content.replace(/node:sea/g, 'node-sea');
          
          if (content !== original) {
            fs.writeFileSync(fullPath, content, 'utf8');
            console.log(`✅ Patched: ${fullPath}`);
          }
        }
      } catch (error) {
        // Skip files we can't read/write
      }
    }
  }
}

if (fs.existsSync(nodeModulesPath)) {
  findAndPatchFiles(nodeModulesPath);
  console.log('✅ Expo CLI patching complete');
} else {
  console.warn('⚠️  Expo CLI not found, skipping patch');
}