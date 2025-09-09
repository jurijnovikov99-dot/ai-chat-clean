const fs = require('fs');
const path = require('path');

function collectAllFiles(dir, outArr = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectAllFiles(fullPath, outArr);
    } else {
      outArr.push(fullPath);
    }
  }
  return outArr;
}

function main(root, outputFile) {
  const files = collectAllFiles(root);
  let outText = '';
  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      // Отделяем каждый файл маркером
      outText += `\n--- FILE: ${path.relative(root, file)} ---\n${content}`;
    } catch (e) {
      // Пропускаем битые файлы
      continue;
    }
  }
  fs.writeFileSync(outputFile, outText, 'utf8');
}

if (require.main === module) {
  // запуск: node collect-project.js /путь/к/проекту backend_dump.txt
  const root = process.argv[2] || '.';
  const out = process.argv[3] || 'project_dump.txt';
  main(root, out);
}
