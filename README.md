# EduExam Pro — Hệ Thống Thi Trắc Nghiệm Trực Tuyến (Đề 2)

Dự án Bài tập lớn cuối kỳ học phần **Lập trình Web** — Xây dựng theo kiến trúc phân tầng sạch sẽ, tách file rõ ràng theo từng chức năng và từng hàm để các thành viên trong nhóm dễ đọc hiểu, bảo trì và bảo vệ đồ án.

---

## 1. Công nghệ sử dụng

- **Frontend (`client/`)**: React 18 (Vite), React Router v6 (SPA Nested & Dynamic Routes), Redux Toolkit (`createSlice`, `configureStore`), Context API (`AuthContext`, `ThemeContext`), 5 Custom Hooks, Tailwind CSS (Responsive + Dark/Light Mode), SheetJS (`xlsx` cho Excel/CSV).
- **Backend (`server/`)**: Node.js (ES6 Modules), Express.js (RESTful API danh từ số nhiều), JWT có thời hạn, Bcryptjs, Middleware kiểm tra quyền RBAC & xử lý lỗi tập trung.
- **Cơ sở dữ liệu**: MongoDB + Mongoose ODM (5 Collections có liên kết, đầy đủ CRUD, toán tử `$regex`, `$in`, `$gte`, `$lte`, phân trang tại Server và các **Aggregation Pipeline** `$match`, `$facet`, `$group`, `$bucket`, `$sample`, `$lookup`).

---

## 2. Cấu trúc thư mục tách lớp rõ ràng

```text
De2_ThiTracNghiem_LTW/
├── server/                                   # BACKEND EXPRESS + MONGODB
│   ├── .env                                  # Biến môi trường bảo mật (PORT, MONGODB_URI, JWT_SECRET)
│   ├── package.json
│   └── src/
│       ├── index.js                          # Điểm khởi chạy HTTP Server
│       ├── app.js                            # Cấu hình Express, CORS, JSON parser, gắn Routes & Error Middleware
│       ├── config/
│       │   ├── env.js                        # Đọc & chuẩn hóa biến môi trường
│       │   └── db.js                         # Kết nối MongoDB (tự động dự phòng MongoMemoryServer + auto-seed)
│       ├── models/                           # 5 Collections có liên kết
│       │   ├── User.js                       # Tài khoản 3 vai trò (student, instructor, admin) + Bcrypt
│       │   ├── Subject.js                    # Danh mục môn học (tham chiếu createdBy -> User)
│       │   ├── Question.js                   # Ngân hàng câu hỏi (tham chiếu Subject, User; lồng options)
│       │   ├── Exam.js                       # Đề thi (chọn tay hoặc bốc ngẫu nhiên theo độ khó)
│       │   └── Attempt.js                    # Lượt làm bài (lưu giờ Server startedAt/expiresAt & thứ tự trộn)
│       ├── middlewares/
│       │   ├── authMiddleware.js             # Xác thực JWT Token & kiểm tra khóa tài khoản
│       │   ├── roleMiddleware.js             # Phân quyền RBAC tại tầng API
│       │   └── errorMiddleware.js            # Bắt route 404 & xử lý lỗi tập trung (200..500)
│       ├── validators/                       # Kiểm tra dữ liệu đầu vào tại Server
│       │   ├── authValidator.js
│       │   ├── userValidator.js
│       │   ├── subjectValidator.js
│       │   ├── questionValidator.js
│       │   ├── examValidator.js
│       │   └── attemptValidator.js
│       ├── services/                         # Tách riêng các hàm nghiệp vụ cốt lõi
│       │   ├── examBuilderService.js         # Bốc câu hỏi ($sample) & trộn câu/đáp án Fisher-Yates
│       │   ├── gradingService.js             # Ẩn đáp án khi thi & chấm điểm thang 10 trên Server
│       │   └── analyticsService.js           # Aggregation Pipeline tính ĐTB, tỷ lệ đạt, phổ điểm ($bucket)
│       ├── controllers/                      # Mỗi API là một hàm xử lý ngắn gọn, dễ đọc
│       │   ├── authController.js
│       │   ├── userController.js
│       │   ├── subjectController.js
│       │   ├── questionController.js
│       │   ├── examController.js
│       │   └── attemptController.js
│       ├── routes/                           # Router tách theo tài nguyên (URL danh từ số nhiều)
│       │   ├── index.js
│       │   ├── authRoutes.js                 # /api/auth
│       │   ├── userRoutes.js                 # /api/users
│       │   ├── subjectRoutes.js              # /api/subjects
│       │   ├── questionRoutes.js             # /api/questions
│       │   ├── examRoutes.js                 # /api/exams
│       │   └── attemptRoutes.js              # /api/attempts
│       └── seed/                             # Dữ liệu mẫu tách thành từng file nhỏ
│           ├── usersSeed.js
│           ├── subjectsSeed.js
│           ├── questionsSeed.js
│           └── seedRunner.js
│
├── client/                                   # FRONTEND REACT + VITE + TAILWIND + REDUX TOOLKIT
│   ├── package.json
│   └── src/
│       ├── main.jsx                          # Khởi tạo Providers (Redux, Theme, Auth, Router)
│       ├── App.jsx                           # Nested Routes, Dynamic Routes, ProtectedRoute & 404
│       ├── services/                         # Tầng gọi API async/await tách theo phân hệ
│       │   ├── apiClient.js
│       │   ├── authService.js
│       │   ├── userService.js
│       │   ├── subjectService.js
│       │   ├── questionService.js
│       │   ├── examService.js
│       │   └── attemptService.js
│       ├── context/                          # Context API cho dữ liệu dùng chung
│       │   ├── AuthContext.jsx               # Trạng thái đăng nhập & vai trò
│       │   └── ThemeContext.jsx              # Giao diện Sáng / Tối
│       ├── store/                            # Redux Toolkit quản lý phiên làm bài + nháp localStorage
│       │   ├── store.js
│       │   └── examSessionSlice.js
│       ├── hooks/                            # 5 Custom Hooks có cleanup đầy đủ
│       │   ├── useDebounce.js
│       │   ├── useLocalStorage.js
│       │   ├── useFetch.js
│       │   ├── useCountdown.js
│       │   └── useTabVisibility.js
│       ├── utils/                            # Hàm định dạng, kiểm tra form & đọc/xuất Excel-CSV
│       │   ├── formatters.js
│       │   ├── validators.js
│       │   └── spreadsheetParser.js
│       ├── components/                       # 23+ Component tái sử dụng chia theo 5 nhóm
│       │   ├── common/                       # Badge, AlertBanner, Modal, ConfirmModal, FormField, Pagination...
│       │   ├── layout/                       # Header, Navbar, Footer, MainLayout, ProtectedRoute
│       │   ├── exam/                         # ExamCard, JoinExamModal, ExamTimerBar, QuestionPalette, QuestionCard...
│       │   ├── instructor/                   # QuestionFormModal, QuestionImportModal, ScoreDistributionChart...
│       │   └── admin/                        # UserFormModal, SubjectFormModal
│       └── pages/                            # 15 Trang màn hình gọn gàng theo từng vai trò
│           ├── auth/                         # LoginPage, RegisterPage
│           ├── student/                      # ExamCatalogPage, ExamRoomPage, AttemptResultPage, AttemptHistoryPage, LeaderboardPage
│           ├── instructor/                   # QuestionBankPage, InstructorExamsPage, ExamEditorPage, ExamAnalyticsPage
│           ├── admin/                        # AdminUsersPage, AdminSubjectsPage
│           └── common/                       # ProfilePage, NotFoundPage
│
├── BAO_CAO_CUOI_KY.md                        # Nội dung báo cáo chi tiết đầy đủ mục a -> h
└── README.md
```

---

## 3. Hướng dẫn cài đặt và chạy dự án

### Bước 1: Chạy Backend (`server`)

```bash
cd server
npm install
npm start
```
- API chạy tại: `http://localhost:5000`
- **Tự động kết nối & nạp dữ liệu mẫu**: Nếu máy đã bật dịch vụ MongoDB tại `mongodb://127.0.0.1:27017/de2_thi_trac_nghiem`, server sẽ kết nối trực tiếp. Nếu máy chưa cài hoặc chưa bật MongoDB, server **tự động bật `MongoMemoryServer`** (nhân MongoDB thật chạy trên bộ nhớ) và **tự động nạp dữ liệu mẫu (auto-seed)** để ứng dụng hoạt động trơn tru ngay lập tức!
- Lệnh nạp mới lại dữ liệu mẫu (khi kết nối MongoDB cục bộ/Atlas):
  ```bash
  cd server
  npm run seed
  ```

### Bước 2: Chạy Frontend (`client`)

Mở một cửa sổ terminal thứ hai:

```bash
cd client
npm install
npm run dev
```
- Mở trình duyệt truy cập: `http://localhost:5173`

---

## 4. Tài khoản Demo 3 vai trò & Mã đề thi mẫu

Tại trang **Đăng nhập (`/login`)**, có sẵn nút **Đăng nhập nhanh 1-Click** cho cả 3 vai trò, hoặc nhập thủ công:

| Vai trò | Họ và tên | Email | Mật khẩu | Mã định danh |
| :--- | :--- | :--- | :--- | :--- |
| **Thí sinh (`student`)** | Nguyễn Hữu Thành | `thisinh@eduexam.vn` | `123456` | `B25DCCC208` |
| **Thí sinh 2 (`student`)** | Lê Hoàng Nam | `hoangnam@eduexam.vn` | `123456` | `B25DCCN102` |
| **Giảng viên (`instructor`)** | TS. Trần Minh Quang | `giangvien@eduexam.vn` | `123456` | `GV101` |
| **Giảng viên 2 (`instructor`)** | ThS. Nguyễn Thu Hà | `thuha.gv@eduexam.vn` | `123456` | `GV102` |
| **Admin (`admin`)** | Quản trị viên Hệ thống | `admin@eduexam.vn` | `123456` | `ADM001` |

### Các Mã đề thi (`examCode`) tạo sẵn:

| Mã đề | Tên kỳ thi | Chế độ câu hỏi | Thời lượng | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| **`WEB2026`** | Thi Cuối Kỳ Lập Trình Web Full-Stack | Chọn tay (10 câu) | 25 phút | **Đang mở** |
| **`JSREACT01`** | Đánh Giá Năng Lực JavaScript ES6+ & Custom Hooks | Bốc ngẫu nhiên (2 Dễ, 2 TB, 1 Khó) | 15 phút | **Đang mở** |
| **`MONGO99`** | Kiểm Tra Chuyên Đề MongoDB & Aggregation Pipeline | Chọn tay (6 câu) | 15 phút | **Đang mở** |
| **`SEC2025`** | Kiểm Tra Bảo Mật Web, JWT & Phân Quyền RBAC | Chọn tay (3 câu) | 10 phút | **Đã đóng** (test chặn ngoài giờ) |

---

## 5. Đối chiếu đáp ứng Yêu cầu Kỹ thuật & Nâng cao

1. **9 nhóm yêu cầu chung**: HTML5 ngữ nghĩa (`header`, `nav`, `main`, `footer`, `label`), Responsive Mobile/Desktop, 100% ES6+ (không dùng `var`), hơn 23 Component tái sử dụng, Controlled Forms kèm báo lỗi, 5 Custom Hooks + `useMemo`/`useCallback`/`useRef`, React Router v6 (`<Outlet />`, `useParams`, `NavLink`, `useNavigate`, `<Navigate />`, 404), Context API + Redux Toolkit, Express RESTful plural URLs + centralized error middleware, 5 MongoDB collections + Aggregation Pipeline, JWT + Bcrypt + RBAC middleware + `.env`.
2. **Yêu cầu riêng Đề 2**:
   - Server lọc bỏ hoàn toàn `isCorrect` & `explanation` khi thí sinh đang thi (`gradingService.js`); chấm điểm thang 10 tại Server; từ chối nộp quá hạn hoặc ngoài giờ mở đề.
   - Đồng hồ đếm ngược tính theo `expiresAt` lưu tại Server (nhấn **F5 không reset giờ**), chạm `00:00` tự động nộp bài.
   - Đáp án và cờ xem lại quản lý bằng Redux Toolkit (`examSessionSlice.js`), lưu nháp tức thì vào `localStorage` để **F5 không mất câu đã chọn**.
   - Điểm trung bình, tỷ lệ đạt và phổ điểm dùng MongoDB Aggregation Pipeline (`$facet`, `$group`, `$bucket`); bảng điểm có phân trang và sắp xếp tại Server.
3. **4 tính năng nâng cao cộng điểm**:
   - Trộn ngẫu nhiên thứ tự câu hỏi và đáp án riêng cho mỗi thí sinh (Fisher-Yates).
   - Cảnh báo khi thí sinh rời tab làm bài (`visibilitychange`) và gửi số lần vi phạm về bảng điểm giảng viên.
   - Nhập hàng loạt câu hỏi từ file **Excel (`.xlsx`) / CSV (`.csv`)** kèm nút tải file mẫu 1-Click.
   - Biểu đồ cột **Phổ điểm** trực quan (`ScoreDistributionChart.jsx`).
