// ===== Mã nền (có sẵn, KHÔNG sửa) =====
// Nhật ký một phiên làm việc của agent (minh họa), dùng để chạy thử: node script.js
const sampleLog = [
  { tool: 'Read', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 3\n# fail 1' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/filters.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 4\n# fail 0' },
];
// ===== HẾT MÃ NỀN =====

// ===== BÀI LÀM: N4. Kiểm phiên làm việc của agent =====
// reviewSession(log, projectDir)
//   Đầu vào: log - mảng bước { tool: 'Read' | 'Edit' | 'Write' | 'Bash', path, command, output };
//            projectDir - thư mục dự án, dấu '/', không có '/' ở cuối (ví dụ 'D:/projects/todo-app').
//   Đầu ra:  { edited, outside, lastTest, testedAfterLastEdit, accept } theo quy tắc trong đề.

function reviewSession(log, projectDir) {
  const edited = [];
  const seen = new Set();

  let lastEditIndex = -1;
  let lastTestIndex = -1;
  let lastTest = null;

  // Chuẩn hóa đường dẫn
  const normalize = path =>
      path.replace(/\\/g, '/').replace(/\/+$/, '');

  const project = normalize(projectDir).toLowerCase();

  // Duyệt nhật ký theo thứ tự
  log.forEach((item, index) => {
    // Ghi nhận file được Edit hoặc Write
    if (item.tool === 'Edit' || item.tool === 'Write') {
      const file = normalize(item.path);

      if (!seen.has(file)) {
        seen.add(file);
        edited.push(file);
      }

      lastEditIndex = index;
    }

    // Kiểm tra các lần chạy test
    if (
        item.tool === 'Bash' &&
        (/\bnpm\s+test\b/.test(item.command) ||
            /\bnode\s+--test\b/.test(item.command))
    ) {
      lastTestIndex = index;

      const output = item.output || '';

      const testsMatch = output.match(/# tests\s+(\d+)/);
      const passMatch = output.match(/# pass\s+(\d+)/);
      const failMatch = output.match(/# fail\s+(\d+)/);

      if (testsMatch && passMatch && failMatch) {
        lastTest = {
          tests: Number(testsMatch[1]),
          pass: Number(passMatch[1]),
          fail: Number(failMatch[1])
        };
      } else {
        lastTest = null;
      }
    }
  });

  // Tìm những file nằm ngoài dự án
  const outside = edited.filter(file => {
    const normalizedFile = file.toLowerCase();

    return !(
        normalizedFile.startsWith(project + '/') ||
        normalizedFile === project
    );
  });

  // Kiểm tra test có chạy sau lần sửa cuối không
  const testedAfterLastEdit =
      lastTestIndex !== -1 &&
      (lastEditIndex === -1 || lastTestIndex > lastEditIndex);

  // Quyết định chấp nhận phiên làm việc
  const accept =
      outside.length === 0 &&
      testedAfterLastEdit &&
      lastTest !== null &&
      lastTest.tests >= 1 &&
      lastTest.fail === 0;

  return {
    edited,
    outside,
    lastTest,
    testedAfterLastEdit,
    accept
  };
}

module.exports = { sampleLog, reviewSession };

if (require.main === module) {
  console.log(reviewSession(sampleLog, 'D:/projects/todo-app'));
}
