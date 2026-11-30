import * as XLSX from 'xlsx';

const SAMPLE_ROWS = [
  {
    content: 'Giao thức HTTP hoạt động mặc định ở cổng nào?',
    type: 'single',
    difficulty: 'easy',
    optionA: '80',
    optionB: '443',
    optionC: '27017',
    optionD: '3306',
    correctAnswers: 'A',
    explanation: 'HTTP chuẩn chạy trên cổng 80, còn HTTPS chạy trên cổng 443.',
  },
  {
    content: 'Những hook nào có sẵn trong thư viện React cơ bản? (Chọn nhiều đáp án)',
    type: 'multiple',
    difficulty: 'medium',
    optionA: 'useState',
    optionB: 'useEffect',
    optionC: 'useMemo',
    optionD: 'useMongoQuery',
    correctAnswers: 'A,B,C',
    explanation: 'useState, useEffect và useMemo là các React Hooks chính thức.',
  },
];

/**
 * Xuất file mẫu Excel (.xlsx) hoặc CSV (.csv) để Giảng viên tải về điền câu hỏi nhanh.
 */
export const downloadQuestionTemplate = (format = 'xlsx') => {
  const worksheet = XLSX.utils.json_to_sheet(SAMPLE_ROWS);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'CauHoiMau');

  if (format === 'csv') {
    XLSX.writeFile(workbook, 'mau_nhap_cau_hoi.csv', { bookType: 'csv' });
  } else {
    XLSX.writeFile(workbook, 'mau_nhap_cau_hoi.xlsx', { bookType: 'xlsx' });
  }
};

/**
 * Đọc file Excel (.xlsx, .xls) hoặc CSV (.csv) thành danh sách câu hỏi chuẩn hóa.
 */
export const parseQuestionSpreadsheetFile = async (file) => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('File tải lên không có trang tính (sheet) nào');
  }

  const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], {
    defval: '',
  });

  if (rawRows.length === 0) {
    throw new Error('File không có dữ liệu dòng câu hỏi nào');
  }

  return rawRows.map((row, index) => {
    const rowNum = index + 2;
    const content = String(row.content || row.CauHoi || '').trim();
    const rawDifficulty = String(row.difficulty || row.DoKho || 'medium')
      .trim()
      .toLowerCase();
    const difficulty = ['easy', 'medium', 'hard'].includes(rawDifficulty)
      ? rawDifficulty
      : 'medium';

    const rawCorrect = String(row.correctAnswers || row.DapAnDung || '')
      .toUpperCase()
      .split(/[,;| ]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const candidateLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const options = [];

    candidateLetters.forEach((letter) => {
      const textVal = String(row[`option${letter}`] || row[`DapAn${letter}`] || '').trim();
      if (textVal) {
        options.push({
          optionId: letter,
          text: textVal,
          isCorrect: rawCorrect.includes(letter),
        });
      }
    });

    const correctCount = options.filter((o) => o.isCorrect).length;
    const rawType = String(row.type || row.Loai || '').trim().toLowerCase();
    const inferredType =
      rawType === 'multiple' || correctCount > 1 ? 'multiple' : 'single';

    if (!content) {
      throw new Error(`Dòng ${rowNum}: Thiếu nội dung câu hỏi (cột content)`);
    }
    if (options.length < 2) {
      throw new Error(`Dòng ${rowNum}: Cần tối thiểu 2 phương án (optionA, optionB...)`);
    }
    if (correctCount === 0) {
      throw new Error(`Dòng ${rowNum}: Chưa chỉ định đáp án đúng hợp lệ ở cột correctAnswers`);
    }

    return {
      content,
      type: inferredType,
      difficulty,
      options,
      explanation: String(row.explanation || row.GiaiThich || '').trim(),
    };
  });
};
