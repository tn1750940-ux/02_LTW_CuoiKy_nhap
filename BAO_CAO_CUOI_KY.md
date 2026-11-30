# BÁO CÁO BÀI TẬP LỚN CUỐI KỲ — HỌC PHẦN LẬP TRÌNH WEB

- **Đề tài số 2**: Hệ thống Thi Trắc Nghiệm Trực Tuyến (**EduExam Pro**)
- **Công nghệ**: React 18 (Vite) + Redux Toolkit + Tailwind CSS | Node.js + Express | MongoDB + Mongoose

---

## a. Giới thiệu đề tài, vai trò người dùng và danh sách chức năng đã hoàn thành

### 1. Bài toán giải quyết
**EduExam Pro** số hóa toàn diện quy trình tổ chức thi trắc nghiệm trực tuyến tại trường đại học: từ khâu xây dựng ngân hàng câu hỏi theo môn học và mức độ khó, thiết lập đề thi (chọn tay hoặc bốc ngẫu nhiên), kiểm soát thời gian làm bài chống gian lận ở phía máy chủ, chấm điểm tự động đến phân tích phổ điểm trực quan.

### 2. Vai trò người dùng và chức năng đã thực hiện (Hoàn thành 100% bắt buộc + nâng cao)

| Vai trò | Danh sách chức năng | Trạng thái |
| :--- | :--- | :---: |
| **Khách (Chưa đăng nhập)** | Xem danh sách kỳ thi đang mở/sắp mở/đã đóng; tìm kiếm theo tên/mã đề, lọc theo môn học; xem bảng xếp hạng công khai của từng kỳ thi; đăng ký tài khoản thí sinh mới. | Hoàn thành |
| **Thí sinh (`student`)** | Vào phòng thi bằng **Mã đề (`examCode`)**; làm bài với **Bảng điều hướng câu hỏi** (đã làm, chưa làm, đánh dấu xem lại); đồng hồ đếm ngược chuẩn giờ Server (F5 không reset giờ, hết giờ tự nộp); lưu nháp đáp án bằng Redux Toolkit + `localStorage` (F5 không mất câu đã chọn); cảnh báo rời tab (`visibilitychange`); nộp bài, xem điểm ngay kèm đáp án đúng, lời giải thích và lịch sử các lần thi. | Hoàn thành |
| **Giảng viên (`instructor`)** | Quản lý ngân hàng câu hỏi theo môn & 3 mức độ khó (hỗ trợ cả câu 1 đáp án đúng và nhiều đáp án đúng); nhập câu hỏi hàng loạt từ file **Excel (`.xlsx`) / CSV (`.csv`)**; tạo/sửa/xóa đề thi theo 2 chế độ (**chọn tay** hoặc **bốc ngẫu nhiên N câu theo độ khó**); cấu hình thời lượng, giờ mở/đóng, số lượt thi tối đa, trộn câu & đáp án; xem **Bảng điểm**, **Điểm trung bình** và **Biểu đồ phổ điểm**. | Hoàn thành |
| **Quản trị viên (`admin`)** | Quản lý tài khoản toàn hệ thống (thêm, sửa, phân quyền vai trò, khóa/mở khóa, xóa an toàn); quản lý danh mục môn học (thêm, sửa, xóa có kiểm tra ràng buộc câu hỏi/đề thi liên kết). | Hoàn thành |

---

## b. Kiến trúc hệ thống, cấu trúc thư mục và sơ đồ Route của React

### 1. Sơ đồ kiến trúc tổng thể Client – Server – CSDL

```mermaid
flowchart LR
  subgraph Client["Frontend SPA (React 18 + Vite)"]
    UI["Pages & 23+ Reusable Components"]
    CTX["Context API (Auth + Theme)"]
    RDX["Redux Toolkit + localStorage Draft"]
    SVC["API Services (async/await)"]
    UI --> CTX
    UI --> RDX
    UI --> SVC
  end

  subgraph Server["Backend REST API (Node.js + Express)"]
    RT["Resource Routers (/api/...)"]
    MW["Auth JWT + Role RBAC + Validators"]
    CTL["Controllers"]
    BSV["Services (Grading, Shuffle, Analytics)"]
    ERR["Centralized Error Middleware"]
    RT --> MW --> CTL --> BSV
    CTL --> ERR
  end

  subgraph DB["MongoDB Database"]
    COL[("5 Linked Collections:\nUsers, Subjects, Questions,\nExams, Attempts")]
  end

  SVC <-->|"JSON + Bearer JWT"| RT
  BSV <-->|"Mongoose CRUD & Aggregation"| COL
```

### 2. Nguyên tắc tổ chức thư mục
- **Backend (`server/src/`)**: Tách thành 7 tầng độc lập (`config`, `models`, `middlewares`, `validators`, `services`, `controllers`, `routes`, `seed`) — không viết logic truy vấn trực tiếp trong file route, giúp mỗi hàm ngắn gọn (20–60 dòng) và dễ kiểm chứng.
- **Frontend (`client/src/`)**: Tách biệt hoàn toàn tầng giao tiếp mạng (`services/`), quản lý trạng thái (`context/`, `store/`), logic tái sử dụng (`hooks/`, `utils/`), thành phần giao diện (`components/`) và các trang điều phối (`pages/`).

### 3. Sơ đồ định tuyến SPA (React Router v6)

```text
/ (MainLayout: <Header /> + <Navbar /> + <main><Outlet /></main> + <Footer />)
├── /login                                 (Công khai - Đăng nhập + Demo 1-Click)
├── /register                              (Công khai - Đăng ký thí sinh)
├── /exams                                 (Công khai / Thí sinh - Danh sách kỳ thi & nhập mã đề)
├── /exams/:examId/leaderboard             (Dynamic Route - Bảng xếp hạng kỳ thi)
├── [ProtectedRoute: Đã đăng nhập]
│   ├── /profile                           (Cập nhật hồ sơ & đổi mật khẩu)
│   └── /attempts/:attemptId/result        (Dynamic Route - Điểm số & đối chiếu đáp án sau nộp)
├── [ProtectedRoute: role = student]
│   ├── /exams/:examId/room/:attemptId     (Dynamic Route - Phòng thi trực tuyến)
│   └── /my-attempts                       (Lịch sử các lần thi của thí sinh)
├── [ProtectedRoute: role = instructor | admin]
│   ├── /instructor/questions              (Ngân hàng câu hỏi & Import Excel/CSV)
│   ├── /instructor/exams                  (Danh sách quản lý đề thi)
│   ├── /instructor/exams/new              (Tạo đề thi mới)
│   ├── /instructor/exams/:examId/edit     (Dynamic Route - Sửa đề thi)
│   └── /instructor/exams/:examId/analytics(Dynamic Route - Bảng điểm & Biểu đồ phổ điểm)
├── [ProtectedRoute: role = admin]
│   ├── /admin/users                       (Quản lý tài khoản & khóa/mở khóa)
│   └── /admin/subjects                    (Quản lý danh mục môn học)
└── *                                      (NotFoundPage - Trang lỗi 404)
```

---

## c. Thiết kế Cơ sở dữ liệu MongoDB (5 Collections có liên kết)

| Collection | Các trường chính | Liên kết & Kiểu thiết kế | Lý do chọn Tham chiếu (`_id`) hay Lồng document (Embed) |
| :--- | :--- | :--- | :--- |
| **`users`** | `fullName`, `email` (unique), `password` (bcrypt), `role`, `studentCode`, `isActive` | Độc lập, được các bảng khác tham chiếu tới `_id`. | Thực thể gốc đại diện người dùng, xuất hiện ở nhiều nghiệp vụ khác nhau nên tách collection riêng. |
| **`subjects`** | `code` (unique), `name`, `credits`, `description`, `createdBy` | Tham chiếu `createdBy -> users._id`. | Một môn học chứa hàng trăm câu hỏi và nhiều đề thi nên phải tách riêng để chuẩn hóa tên/mã học phần. |
| **`questions`** | `subject`, `content`, `type` (`single`/`multiple`), `difficulty`, `options[]`, `explanation`, `createdBy` | Tham chiếu `subject -> subjects._id`, `createdBy -> users._id`. **Lồng mảng `options: [{ optionId, text, isCorrect }]`**. | Các phương án trả lời (2–6 mục) gắn chặt vòng đời với câu hỏi và luôn đọc/ghi cùng lúc với câu hỏi nên **lồng document** giúp đọc trong 1 truy vấn duy nhất. |
| **`exams`** | `title`, `examCode` (unique), `subject`, `selectionMode`, `questions[]`, `randomConfig`, `durationMinutes`, `startTime`, `endTime`, `maxAttempts`, `shuffleQuestions`, `shuffleOptions` | Tham chiếu `subject -> subjects._id`, `questions[] -> questions._id`, `createdBy -> users._id`. | Câu hỏi được tái sử dụng ở nhiều đề thi khác nhau và cập nhật độc lập trong ngân hàng nên dùng **tham chiếu mảng ObjectId**. |
| **`attempts`** | `exam`, `student`, `attemptNumber`, `status`, `startedAt`, `expiresAt`, `submittedAt`, `questionSnapshots[]`, `answers[]`, `score`, `correctCount`, `tabSwitchCount` | Tham chiếu `exam -> exams._id`, `student -> users._id`. **Lồng `questionSnapshots` và `answers`**. | Số lượng lượt thi tăng liên tục theo thời gian nên tách collection riêng để phân trang & chạy Aggregation Pipeline; còn thứ tự trộn đề (`questionSnapshots`) và bài chọn (`answers`) thuộc riêng lượt thi đó nên lồng bên trong `Attempt`. |

---

## d. Danh sách RESTful API và Ma trận Phân quyền

| Method | Endpoint (Danh từ số nhiều) | Chức năng | Vai trò được phép | Mã HTTP trả về |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Đăng ký tài khoản thí sinh | Công khai | `201`, `400` |
| `POST` | `/api/auth/login` | Đăng nhập nhận JWT có thời hạn | Công khai | `200`, `400`, `401`, `403` |
| `GET` | `/api/auth/me` | Lấy thông tin người dùng hiện tại | Đã đăng nhập | `200`, `401` |
| `PUT` | `/api/auth/profile` | Cập nhật hồ sơ / đổi mật khẩu | Đã đăng nhập | `200`, `400`, `401` |
| `GET` | `/api/users` | Danh sách, tìm kiếm & lọc tài khoản | `admin` | `200`, `401`, `403` |
| `POST` | `/api/users` | Tạo tài khoản mới theo vai trò | `admin` | `201`, `400`, `403` |
| `PUT` | `/api/users/:id` | Sửa thông tin tài khoản | `admin` | `200`, `400`, `404` |
| `PATCH` | `/api/users/:id/status` | Khóa / mở khóa tài khoản | `admin` | `200`, `400`, `404` |
| `DELETE` | `/api/users/:id` | Xóa tài khoản | `admin` | `200`, `400`, `404` |
| `GET` | `/api/subjects` | Danh sách môn học + số câu/đề | Công khai | `200` |
| `POST / PUT / DELETE` | `/api/subjects`, `/api/subjects/:id` | Thêm / Sửa / Xóa môn học | `admin` | `200`, `201`, `400`, `403`, `404` |
| `GET` | `/api/questions` | Lọc ngân hàng câu hỏi + phân trang | `instructor`, `admin` | `200`, `401`, `403` |
| `GET` | `/api/questions/stats/:subjectId` | Đếm số câu theo độ khó (`$group`) | `instructor`, `admin` | `200`, `403` |
| `POST` | `/api/questions` | Thêm 1 câu hỏi mới | `instructor`, `admin` | `201`, `400`, `403` |
| `POST` | `/api/questions/import` | Nhập hàng loạt từ Excel / CSV | `instructor`, `admin` | `201`, `400`, `403` |
| `PUT / DELETE` | `/api/questions/:id` | Cập nhật / Xóa câu hỏi | `instructor`, `admin` | `200`, `400`, `404` |
| `GET` | `/api/exams` | Danh sách kỳ thi (ẩn danh sách câu hỏi) | Công khai | `200` |
| `GET` | `/api/exams/:id` | Chi tiết cấu hình đề thi | Công khai / GV | `200`, `404` |
| `POST / PUT / DELETE` | `/api/exams`, `/api/exams/:id` | Tạo / Sửa / Xóa đề thi | `instructor`, `admin` | `200`, `201`, `400`, `403`, `404` |
| `GET` | `/api/exams/:id/leaderboard` | Bảng xếp hạng công khai | Công khai | `200`, `404` |
| `GET` | `/api/exams/:id/analytics` | ĐTB, phổ điểm (`$bucket`) & bảng điểm | `instructor`, `admin` | `200`, `403`, `404` |
| `POST` | `/api/attempts` | Vào thi bằng Mã đề / Khôi phục bài dở | `student` | `200`, `201`, `400`, `404` |
| `GET` | `/api/attempts` | Lịch sử các lần thi của thí sinh | `student` | `200`, `401` |
| `GET` | `/api/attempts/:id` | Lấy đề thi (ẩn ĐA) hoặc kết quả đã nộp | Chủ bài thi / GV / Admin | `200`, `403`, `404` |
| `PATCH` | `/api/attempts/:id/draft` | Đồng bộ nháp đáp án & số lần rời tab | `student` (chủ sở hữu) | `200`, `400`, `403` |
| `POST` | `/api/attempts/:id/submit` | Nộp bài & chấm điểm tại Server | `student` (chủ sở hữu) | `200`, `400`, `403` |

---

## e. Giải thích các lựa chọn kỹ thuật phía Client

1. **Dữ liệu đặt trong Context API (`client/src/context/`)**:
   - `AuthContext`: Lưu thông tin định danh người dùng đăng nhập (`user`, `role`, các hàm `login`, `register`, `logout`). Dữ liệu này thay đổi ít thường xuyên nhưng cần truy xuất ở hầu hết mọi trang và thanh điều hướng.
   - `ThemeContext`: Quản lý trạng thái giao diện Sáng / Tối (`light` / `dark`), đồng bộ class `dark` trên thẻ `<html>`.
2. **Dữ liệu đặt trong Redux Toolkit (`client/src/store/examSessionSlice.js`)**:
   - Quản lý toàn bộ trạng thái **Phòng thi đang diễn ra** (`questions`, `answersMap`, `flaggedMap`, `currentIndex`, `expiresAt`, `tabSwitchCount`). Đây là nghiệp vụ phức tạp có tần suất cập nhật liên tục (chọn/bỏ chọn nhiều phương án, gắn cờ xem lại, nhảy câu hỏi, đếm lỗi chuyển tab) và tự động lưu nháp xuống `localStorage` ngay trong reducer để đảm bảo nhấn **F5** không bao giờ mất đáp án đã chọn.
3. **5 Custom Hooks đã xây dựng (`client/src/hooks/`)**:
   - `useDebounce`: Trì hoãn từ khóa tìm kiếm 350ms, giảm tải gọi API khi gõ phím liên tục (có cleanup `clearTimeout`).
   - `useLocalStorage`: Đọc/ghi dữ liệu bền vững vào `localStorage` kèm xử lý ngoại lệ JSON.
   - `useFetch`: Đóng gói vòng đời gọi API (`loading`, `error`, `data`, `refetch`) kèm cờ `isMounted` tránh rò rỉ bộ nhớ.
   - `useCountdown`: Tính thời gian còn lại theo mốc `expiresAt` của Server bù độ lệch đồng hồ máy trạm (`clockOffsetMs`), tự động kích hoạt nộp bài khi về `0` (có cleanup `clearInterval`).
   - `useTabVisibility`: Theo dõi sự kiện `visibilitychange` phát hiện thí sinh rời tab phòng thi (có cleanup `removeEventListener`).

---

## f. Danh mục màn hình chính (Máy tính & Điện thoại)

Khi chụp ảnh đưa vào báo cáo PDF, nhóm chụp lần lượt các màn hình sau ở chế độ Desktop (1440px) và Mobile (375px - F12 Toggle Device Toolbar):
1. Trang Đăng nhập (`/login`) với chế độ Sáng / Tối.
2. Trang Danh sách kỳ thi đang mở & khung nhập nhanh Mã đề (`/exams`).
3. Màn hình Phòng thi trực tuyến (`/exams/:examId/room/:attemptId`) thể hiện đồng hồ đếm ngược, bảng điều hướng câu hỏi (đã làm, chưa làm, đánh dấu xem lại) và cảnh báo rời tab.
4. Màn hình Kết quả điểm số & Giải thích đáp án sau khi nộp (`/attempts/:attemptId/result`).
5. Màn hình Ngân hàng câu hỏi & Hộp thoại nhập Excel/CSV (`/instructor/questions`).
6. Màn hình Tạo đề thi chọn tay & bốc ngẫu nhiên theo độ khó (`/instructor/exams/new`).
7. Màn hình Thống kê Điểm trung bình, Biểu đồ phổ điểm & Bảng điểm (`/instructor/exams/:examId/analytics`).
8. Màn hình Quản lý Tài khoản & Môn học của Admin (`/admin/users`, `/admin/subjects`).

---

## g. Gợi ý Bảng phân công thành viên nhóm (4 thành viên)

Nhờ cấu trúc tách file độc lập từ giao diện đến API, nhóm 4 sinh viên có thể phân công rõ ràng như sau:

| Thành viên | Phụ trách chức năng trọn vẹn (UI → API → DB) | Các file chính phụ trách | Tỷ lệ |
| :--- | :--- | :--- | :---: |
| **Thành viên 1 (Nhóm trưởng)** | Xác thực JWT/Bcrypt, Phân quyền RBAC, Quản lý Tài khoản & Môn học (Admin), Khung Layout chung | `authController.js`, `userController.js`, `subjectController.js`, `AuthContext.jsx`, `AdminUsersPage.jsx`, `AdminSubjectsPage.jsx` | 25% |
| **Thành viên 2** | Ngân hàng câu hỏi (1 & nhiều đáp án), Lọc theo môn/độ khó, Nhập câu hỏi từ file Excel/CSV | `Question.js`, `questionController.js`, `spreadsheetParser.js`, `QuestionBankPage.jsx`, `QuestionFormModal.jsx`, `QuestionImportModal.jsx` | 25% |
| **Thành viên 3** | Tạo/Sửa đề thi (Chọn tay & Bốc ngẫu nhiên `$sample`), Thống kê ĐTB, Biểu đồ phổ điểm (`$bucket`) & Bảng xếp hạng | `Exam.js`, `examBuilderService.js`, `analyticsService.js`, `examController.js`, `ExamEditorPage.jsx`, `ExamAnalyticsPage.jsx`, `LeaderboardPage.jsx` | 25% |
| **Thành viên 4** | Vào thi bằng Mã đề, Phòng thi (Đồng hồ Server, Redux + `localStorage`, Cảnh báo rời tab), Chấm điểm tại Server & Lịch sử thi | `Attempt.js`, `gradingService.js`, `attemptController.js`, `examSessionSlice.js`, `ExamCatalogPage.jsx`, `ExamRoomPage.jsx`, `AttemptResultPage.jsx` | 25% |

---

## h. Kết luận

- **Kết quả đạt được**: Hệ thống hoàn thiện trọn vẹn toàn bộ yêu cầu nghiệp vụ bắt buộc, 9 tiêu chí kỹ thuật chung và cả 4 tính năng nâng cao của Đề 2. Mã nguồn được phân lớp mạch lạc, tuân thủ chặt chẽ chuẩn ES6+, đảm bảo an toàn đáp án tuyệt đối tại phía máy chủ và trải nghiệm người dùng hiện đại trên cả máy tính lẫn điện thoại.
- **Hạn chế**: Hiện tại ngân hàng câu hỏi hỗ trợ văn bản thuần, chưa đính kèm công thức toán học LaTeX phức tạp hoặc tệp âm thanh cho bài thi ngoại ngữ.
- **Hướng phát triển**: Tích hợp WebSocket (Socket.IO) để giảng viên theo dõi tiến độ làm bài trực tiếp (live monitoring) của từng thí sinh trong phòng thi và xuất bảng điểm tổng hợp ra tệp PDF/Excel.
