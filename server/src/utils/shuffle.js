/**
 * Thuật toán Fisher-Yates trộn ngẫu nhiên mảng không làm thay đổi mảng gốc (immutable).
 * Dùng để trộn thứ tự câu hỏi và thứ tự đáp án riêng cho từng thí sinh.
 */
export const shuffleArray = (items = []) => {
  const cloned = [...items];
  for (let i = cloned.length - 1; i > 0; i -= 1) {
    const randomIndex = Math.floor(Math.random() * (i + 1));
    [cloned[i], cloned[randomIndex]] = [cloned[randomIndex], cloned[i]];
  }
  return cloned;
};
