const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateLoginForm = ({ email, password }) => {
  const errors = {};
  if (!email || !EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Vui lòng nhập địa chỉ email hợp lệ';
  }
  if (!password || password.length < 6) {
    errors.password = 'Mật khẩu phải từ 6 ký tự trở lên';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
};

export const validateRegisterForm = ({ fullName, email, password, confirmPassword }) => {
  const errors = {};
  if (!fullName || fullName.trim().length < 2) {
    errors.fullName = 'Họ và tên phải có ít nhất 2 ký tự';
  }
  if (!email || !EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Địa chỉ email không đúng định dạng';
  }
  if (!password || password.length < 6) {
    errors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
  }
  if (password !== confirmPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
};

export const validateQuestionForm = ({ subject, content, type, options }) => {
  const errors = {};
  if (!subject) errors.subject = 'Vui lòng chọn môn học';
  if (!content || content.trim().length < 5) {
    errors.content = 'Nội dung câu hỏi phải có ít nhất 5 ký tự';
  }

  const emptyOption = options.some((opt) => !opt.text || !opt.text.trim());
  if (emptyOption) {
    errors.options = 'Không được để trống nội dung của bất kỳ phương án nào';
  } else {
    const correctCount = options.filter((opt) => opt.isCorrect).length;
    if (correctCount === 0) {
      errors.options = 'Phải đánh dấu ít nhất 1 đáp án đúng';
    } else if (type === 'single' && correctCount !== 1) {
      errors.options = 'Câu hỏi 1 lựa chọn chỉ được phép có đúng 1 đáp án đúng';
    } else if (type === 'multiple' && correctCount < 2) {
      errors.options = 'Câu hỏi nhiều lựa chọn cần đánh dấu từ 2 đáp án đúng trở lên';
    }
  }

  return { isValid: Object.keys(errors).length === 0, errors };
};

export const validateExamForm = (values) => {
  const errors = {};
  if (!values.title || values.title.trim().length < 4) {
    errors.title = 'Tên kỳ thi phải từ 4 ký tự trở lên';
  }
  if (!values.examCode || values.examCode.trim().length < 3) {
    errors.examCode = 'Mã đề thi phải từ 3 ký tự trở lên';
  }
  if (!values.subject) {
    errors.subject = 'Vui lòng chọn môn học';
  }
  const duration = Number(values.durationMinutes);
  if (!duration || duration < 1 || duration > 300) {
    errors.durationMinutes = 'Thời gian làm bài từ 1 đến 300 phút';
  }
  if (!values.startTime) errors.startTime = 'Vui lòng chọn giờ mở đề';
  if (!values.endTime) errors.endTime = 'Vui lòng chọn giờ đóng đề';
  if (values.startTime && values.endTime && new Date(values.endTime) <= new Date(values.startTime)) {
    errors.endTime = 'Giờ đóng đề phải sau giờ mở đề';
  }
  if (values.selectionMode === 'manual' && (!values.questions || values.questions.length === 0)) {
    errors.questions = 'Vui lòng chọn ít nhất 1 câu hỏi vào đề thi';
  }
  if (values.selectionMode === 'random') {
    const totalRandom =
      (Number(values.randomConfig?.easy) || 0) +
      (Number(values.randomConfig?.medium) || 0) +
      (Number(values.randomConfig?.hard) || 0);
    if (totalRandom < 1) {
      errors.randomConfig = 'Tổng số câu hỏi bốc ngẫu nhiên phải lớn hơn 0';
    }
  }

  return { isValid: Object.keys(errors).length === 0, errors };
};

export const validateSubjectForm = ({ code, name, credits }) => {
  const errors = {};
  if (!code || code.trim().length < 2) errors.code = 'Mã môn học ít nhất 2 ký tự';
  if (!name || name.trim().length < 3) errors.name = 'Tên môn học ít nhất 3 ký tự';
  if (!credits || Number(credits) < 1 || Number(credits) > 10) {
    errors.credits = 'Số tín chỉ từ 1 đến 10';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
};

export const validateUserForm = ({ fullName, email, password }, isEditMode = false) => {
  const errors = {};
  if (!fullName || fullName.trim().length < 2) errors.fullName = 'Họ tên ít nhất 2 ký tự';
  if (!email || !EMAIL_PATTERN.test(email.trim())) errors.email = 'Email không hợp lệ';
  if (!isEditMode && (!password || password.length < 6)) {
    errors.password = 'Mật khẩu phải từ 6 ký tự trở lên';
  }
  if (isEditMode && password && password.length < 6) {
    errors.password = 'Mật khẩu mới phải từ 6 ký tự trở lên';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
};
