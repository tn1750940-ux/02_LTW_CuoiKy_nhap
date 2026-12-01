# SỔ TAY ĐỌC HIỂU, LUỒNG HOẠT ĐỘNG & CHỈNH SỬA DỰ ÁN
> **Dự án:** Hệ thống Thi Trắc Nghiệm Trực Tuyến (**ExamHub**) — Bài tập lớn Lập trình Web (Đề tài 2)  
> **Mục đích tài liệu:** Giúp toàn bộ thành viên trong nhóm nắm vững **thứ tự chạy của từng file và từng hàm**, hiểu rõ bản chất **tất cả các Hook**, biết **các cách làm thay thế cùng kết quả** (phục vụ vấn đáp & nâng cấp), và biết chính xác **muốn sửa gì thì mở file nào**.

---

## Mục lục nhanh
1. [Toàn cảnh kiến trúc & Thứ tự khởi động hệ thống](#1-toàn-cảnh-kiến-trúc--thứ-tự-khởi-động-hệ-thống)
2. [Thứ tự chạy chi tiết của 6 luồng nghiệp vụ trọng tâm](#2-thứ-tự-chạy-chi-tiết-của-6-luồng-nghiệp-vụ-trọng-tâm)
3. [Từ điển đầy đủ toàn bộ File & Hàm (33 file Server + 58 file Client)](#3-từ-điển-đầy-đủ-toàn-bộ-file--hàm)
4. [Giải thích chuyên sâu tất cả các Hook trong dự án](#4-giải-thích-chuyên-sâu-tất-cả-các-hook-trong-dự-án)
5. [Các cách làm khác nhưng chung kết quả (So sánh kỹ thuật & Phản biện)](#5-các-cách-làm-khác-nhưng-chung-kết-quả-so-sánh-kỹ-thuật--phản-biện)
6. [Bản đồ chỉnh sửa nhanh: "Muốn sửa gì thì mở file nào?"](#6-bản-đồ-chỉnh-sửa-nhanh-muốn-sửa-gì-thì-mở-file-nào)
7. [Gợi ý phân công nhóm 4 thành viên & Bộ câu hỏi vấn đáp](#7-gợi-ý-phân-công-nhóm-4-thành-viên--bộ-câu-hỏi-vấn-đáp)

---

## 1. Toàn cảnh kiến trúc & Thứ tự khởi động hệ thống

### 1.1. Sơ đồ luồng xử lý một yêu cầu từ đầu đến cuối

```mermaid
flowchart LR
    A["Trình duyệt (React UI)"] --> B["Trang / Component (*_UIUX.jsx)"]
    B --> C["Context API / Redux Toolkit / Custom Hooks"]
    C --> D["DichVuAPI (*_DichVuAPI.js)"]
    D --> E["MayKhachAxios_API.js (Tự gắn JWT Bearer)"]
    E -->|HTTP JSON| F["MayChuChinh_Server.js (CORS + express.json)"]
    F --> G["RouteAPI (*_RouteAPI.js)"]
    G --> H["Middleware (JWT + RBAC + Validation + Multer)"]
    H --> I["Controller (*_Controller.js)"]
    I --> J["XuLyLogic / Aggregation (*_Logic.js)"]
    I --> K["ModelDB (*_ModelDB.js)"]
    K --> L[("MongoDB")]
    I -->|Nếu lỗi| M["XuLyLoiTapTrung_Middleware.js (JSON + HTTP 4xx/5xx)"]
```

---

### 1.2. Thứ tự khởi động Backend (`server/`) khi chạy `npm start` hoặc `npm run dev`

| Thứ tự | File được nạp / chạy | Hàm thực thi | Vai trò cụ thể |
| :---: | :--- | :--- | :--- |
| **1** | `server/MayChuChinh_Server.js` | `khoiDongMayChu()` | Điểm vào duy nhất của Backend (khai báo trong `server/package.json`). |
| **2** | `server/cau_hinh/BienMoiTruong_Config.js` | `phanTichDanhSachNguonCORS()`, `kiemTraBienMoiTruongBatBuoc()` | Đọc file `server/.env` qua `dotenv`, kiểm tra `MONGODB_URI` và `JWT_SECRET` (chặn chạy production nếu thiếu). |
| **3** | `server/cau_hinh/KetNoiCSDL_Config.js` | `ketNoiCoSoDuLieu()` | Kết nối tới MongoDB bằng `mongoose.connect()`. Nếu kết nối thất bại, server thoát ngay (`process.exit(1)` — Fail-fast). |
| **4** | `server/MayChuChinh_Server.js` | `taoUngDungExpress()` | Khởi tạo Express app và lắp các lớp middleware theo **đúng thứ tự**:<br>① `cors()` (kiểm tra nguồn gọi)<br>② `express.json()` & `express.urlencoded()` (đọc body)<br>③ `GET /api/health` (kiểm tra sống)<br>④ Gắn 7 Router: `/api/auth`, `/api/users`, `/api/subjects`, `/api/questions`, `/api/exams`, `/api/attempts`, `/api/statistics`<br>⑤ `xuLyKhongTimThayTuyenDuong` (bắt 404)<br>⑥ `xuLyLoiTapTrung` (middleware 4 tham số bắt toàn bộ lỗi). |
| **5** | `server/MayChuChinh_Server.js` | `ungDung.listen(cong)` | Mở cổng `5000` (hoặc `PORT` trong `.env`) sẵn sàng nhận request. |

> **Thứ tự chạy script nạp dữ liệu mẫu (`npm run seed`):**  
> `server/du_lieu_mau/tao_du_lieu_mau_Seed.js` → `chayKhoiTaoDuLieuMau()` chạy tuần tự:  
> `ketNoiCoSoDuLieu()` → Xóa sạch 5 collection bằng `Promise.all` → Tạo 8 `NguoiDung` (tự băm `bcrypt`) → Tạo 4 `MonHoc` → Tạo 36 `CauHoi` (`taoDanhSachCauHoiMau`) → Tạo 4 `DeThi` (`LTW2026`, `CSDL2026`, `CTDL2026`, `LTW2025`) → Tạo 12 `LuotThi` mẫu (`taoLuotThiMauDaNop` gọi thật logic trộn đề + chấm điểm) → `ngatKetNoiCoSoDuLieu()`.

---

### 1.3. Thứ tự khởi động Frontend (`client/`) khi mở trình duyệt

| Thứ tự | File được nạp / chạy | Hàm / Component | Vai trò cụ thể |
| :---: | :--- | :--- | :--- |
| **1** | `client/index.html` | `<script src="/src/KhoiDongUngDung_Main.jsx">` | Tải font **Montserrat**, tạo thẻ `<div id="root">` và kích hoạt bundle Vite. |
| **2** | `client/src/KhoiDongUngDung_Main.jsx` | `khoiChayUngDungReact()` | Bọc toàn bộ ứng dụng theo thứ tự 4 lớp từ ngoài vào trong:<br>① `<Provider store={khoLuuTruRedux}>` (Redux Toolkit)<br>② `<NhaCungCapGiaoDienSangToi>` (Dark/Light mode Context)<br>③ `<NhaCungCapXacThuc>` (Auth Context — tự gọi `/api/auth/me` xác minh JWT cũ trong `localStorage`)<br>④ `<BrowserRouter>` (React Router SPA). |
| **3** | `client/src/UngDungChinh_App.jsx` | `<UngDungChinh />` | Khớp URL hiện tại với bảng tuyến đường: bọc chung trong `<BoCucChinh />` và chặn tuyến nội bộ bằng `<TuyenDuongBaoVe />`. |
| **4** | `client/src/thanh_phan/BoCucChinh_UIUX.jsx` | `<BoCucChinh />` | Hiển thị khung cố định gồm `<ThanhDieuHuong />` (Header gradient + Sidebar navy), vùng `<main><Outlet /></main>` (nơi trang con xuất hiện), `<ChanTrang />` và `<NutCuonLenDau />`. |
| **5** | `client/src/trang/<TrangTuongUng>_UIUX.jsx` | Trang con tương ứng URL | Gọi API qua custom hook `useGoiDuLieu`, hiển thị dữ liệu và lắng nghe tương tác người dùng. |

---

## 2. Thứ tự chạy chi tiết của 6 luồng nghiệp vụ trọng tâm

### Luồng 1: Đăng nhập, Xác thực JWT & Phân quyền vai trò (RBAC)
1. **`TrangDangNhap_UIUX.jsx`**: Người dùng nhập email/mật khẩu (hoặc bấm 1 trong 3 nút điền nhanh Demo) → `xuLyGuiForm()` kiểm tra lỗi đầu vào phía client → gọi `dangNhap()` lấy từ `useXacThuc()`.
2. **`XacThuc_Context.jsx`**: `dangNhap()` gọi `goiDangNhap()` trong `XacThuc_DichVuAPI.js` → đi qua `MayKhachAxios_API.js` gửi `POST /api/auth/login`.
3. **`XacThuc_RouteAPI.js`**: Đưa request qua `kiemTraDuLieuDangNhap` (`KiemTraDuLieuDauVao_Middleware.js`) → vào `dangNhapTaiKhoan` (`XacThuc_Controller.js`).
4. **`XacThuc_Controller.js` → `NguoiDung_ModelDB.js` → `TaoMaTokenJWT_Logic.js`**:
   - Truy vấn `NguoiDung.findOne({ email }).select('+matKhau')` (vì mặc định `matKhau` có `select: false`).
   - Gọi `nguoiDung.kiemTraMatKhau(matKhau)` dùng `bcrypt.compare()`.
   - Kiểm tra `trangThai !== 'bi_khoa'` (nếu bị khóa trả `403`).
   - Gọi `taoMaTokenTruyCap(nguoiDung)` ký JWT với payload tối giản `{ id, vaiTro }` (tuyệt đối không nhét mật khẩu).
   - Trả về `{ maToken, nguoiDung: nguoiDung.xuatThongTinCongKhai() }`.
5. **Quay lại Client (`XacThuc_Context.jsx` → `TrangDangNhap_UIUX.jsx`)**:
   - `luuPhienDangNhap()` lưu `maToken` và `nguoiDung` vào `localStorage` + cập nhật React state.
   - `useNavigate()` chuyển hướng theo vai trò (`admin` → `/admin/nguoi-dung`, `giang_vien` → `/giang-vien/de-thi`, `thi_sinh` → `/ky-thi`).
6. **Ở các request sau đó**:
   - `MayKhachAxios_API.js` (Request Interceptor) tự gắn `Authorization: Bearer <maToken>`.
   - Backend chạy `xacThucNguoiDung` → `giaiMaTokenTruyCap()` → kiểm tra tài khoản trong DB chưa bị khóa → chạy `phanQuyenVaiTro(...)` (trả `403` nếu sai vai trò).
   - Nếu JWT hết hạn (`401 TOKEN_HET_HAN`), Response Interceptor tự xóa `localStorage` và phát `CustomEvent('examhub:het-phien-dang-nhap')` để `XacThuc_Context` tự đăng xuất an toàn.

---

### Luồng 2: Thí sinh vào thi, Trộn đề, Đồng hồ chuẩn Server, F5 giữ bài & Chống chuyển tab
1. **Bắt đầu thi**: Từ `TrangChu_UIUX.jsx` hoặc `TrangDanhSachKyThi_UIUX.jsx`, thí sinh bấm **Vào làm bài** hoặc nhập **Mã đề** (`LTW2026`) → gọi `goiBatDauHoacTiepTucThi()` (`POST /api/attempts/start`).
2. **Kiểm tra quyền & khởi tạo tại Server (`LuotThi_RouteAPI.js` → `LuotThi_Controller.js`)**:
   - `xacThucNguoiDung` + `phanQuyenVaiTro('thi_sinh')`.
   - `batDauHoacTiepTucThi()` kiểm tra khung giờ `thoiGianMo <= hienTai <= thoiGianDong`.
   - **Nếu đã có lượt `dang_lam` còn hạn**: Trả lại nguyên lượt thi cũ (cùng `cauTrucDaTron`, cùng `thoiDiemHetHan`, cùng bản nháp cũ) → **đây là lý do F5 không bao giờ reset giờ hay xáo lại câu hỏi**.
   - **Nếu tạo lượt mới**: Kiểm tra số lượt `< soLanThiToiDa` → gọi `taoCauTrucDeDaTronChoThiSinh()` (`TronCauHoiVaDapAn_Logic.js`, thuật toán Fisher-Yates) → tính `thoiDiemHetHan = min(now + thoiGianLamBai, thoiGianDong)` → lưu `LuotThi` vào MongoDB.
   - Gọi `anDapAnDungChoClient()` (`TinhDiemVaChamBai_Logic.js`) để **xóa sạch `laDapAnDung` và `giaiThich`** trước khi gửi JSON về trình duyệt.
3. **Vào phòng thi (`TrangLamBaiThi_UIUX.jsx` tại `/lam-bai-thi/:luotThiId`)**:
   - Đọc `luotThiId` bằng `useParams()` → gọi `goiLayChiTietLuotThi(luotThiId)` (`GET /api/attempts/:id`).
   - Dispatch `khoiTaoPhienThi(duLieu)` vào **Redux Toolkit** (`BaiThiDangLam_ReduxStore.js`): hợp nhất bản nháp từ `localStorage` (`examhub_nhap_bai_thi_<id>`) với bản nháp từ server, đồng thời tính `chenhLechThoiGianMs = serverTime - clientTime`.
4. **Trong lúc làm bài**:
   - **Chọn đáp án / Đánh dấu xem lại**: `HienThiCauHoiThi_UIUX.jsx` dispatch `chonDapAnCauHoi` / `chuyenDanhDauXemLai` → Redux cập nhật state bất biến + ghi ngay lập tức vào `localStorage`.
   - **Tự đồng bộ lên server**: `useEffect` trong `TrangLamBaiThi_UIUX.jsx` đợi 3 giây sau thay đổi cuối (`setTimeout` có `clearTimeout` cleanup) rồi gọi `PATCH /api/attempts/:id/draft` (`luuNhapBaiThi`).
   - **Bảng điều hướng câu hỏi**: `BangDieuHuongCauHoi_UIUX.jsx` đọc Redux bằng `useSelector`, tính số câu đã làm/chưa làm/xem lại bằng `useMemo`, bấm số nào thì dispatch `chuyenDenCauHoi`.
   - **Đồng hồ đếm ngược**: `DongHoDemNguoc_UIUX.jsx` dùng `setInterval` mỗi 1 giây tính `thoiDiemHetHan - (Date.now() + chenhLechThoiGianMs)` (có `clearInterval` cleanup). Khi chạm `00:00`, gọi `khiHetGio()` đúng 1 lần nhờ cờ `daGoiHetGioRef`.
   - **Giám sát rời tab**: `useCanhBaoRoiTab_Hook.js` bắt sự kiện `visibilitychange` & `blur` (có `removeEventListener` cleanup) → gọi `POST /api/attempts/:id/tab-warning` (`ghiNhanRoiTab` dùng `$inc` + `$push` nguyên tử trong MongoDB) → bật hộp thoại `CanhBaoGianLan_UIUX.jsx`.

---

### Luồng 3: Nộp bài, Chặn nộp quá giờ & Chấm điểm tập trung tại Server
1. Thí sinh bấm **Nộp bài thi** → mở `HopThoaiXacNhan_UIUX.jsx` (hoặc đồng hồ về `00:00` gọi tự động với `tuDongNop = true`).
2. `TrangLamBaiThi_UIUX.jsx` chạy `thucHienNopBai()`: dùng `trangThaiBaiMoiNhatRef` (tránh stale closure khi auto-submit) + `chuyenDoiPayloadTraLoi()` gửi lên `POST /api/attempts/:id/submit`.
3. **`LuotThi_Controller.js` (`nopBaiThi`)**:
   - Kiểm tra chính chủ (`403`) và chưa nộp trước đó (`400`).
   - **Chặn nộp quá giờ**: Nếu `hienTai` nằm ngoài `[thoiGianMo, thoiGianDong]` hoặc vượt `thoiDiemHetHan` (+ biên độ trễ mạng `5s` chỉ áp dụng cho luồng `tuDongNop: true`), server **từ chối ngay bằng HTTP `400`** (`QUA_THOI_GIAN_NOP_BAI` / `NGOAI_KHUNG_GIO_MO_DE`).
   - Tải câu hỏi gốc từ MongoDB (`taiBanDoCauHoiTheoCauTruc`) → gọi `chamDiemToanBoBaiThi()` → `soSanhDapAnCauHoi()` (chuẩn hóa tập ID đáp án bằng `Set` + `sort`, so khớp tuyệt đối cả câu 1 đáp án và nhiều đáp án) → quy đổi thang điểm 10 làm tròn 2 chữ số thập phân.
   - Lưu kết quả vào `LuotThi` và dựng chi tiết trả về qua `taoChiTietKetQuaSauNop()` (lúc này mới gửi `laDapAnDung` và `giaiThich` nếu đề cho phép).
4. Client dispatch `xoaPhienThi()` (xóa nháp `localStorage`) → chuyển trang sang `/ket-qua/:luotThiId` (`TrangKetQuaBaiThi_UIUX.jsx`).

---

### Luồng 4: Giảng viên Quản lý Ngân hàng Câu hỏi & Import Excel/CSV
1. `TrangNganHangCauHoi_UIUX.jsx` lọc câu hỏi theo môn, độ khó (`$in`), loại câu và từ khóa đã debounce (`useChongRungTimKiem`) → gọi `GET /api/questions` (chỉ `giang_vien`/`admin`, thí sinh gọi nhận `403`).
2. **Thêm/Sửa tay**: Mở `FormCauHoi_UIUX.jsx` (Controlled Form 2–6 phương án động) → `POST`/`PUT /api/questions` → `kiemTraDuLieuCauHoi` → `CauHoi_Controller.js`.
3. **Import Excel/CSV hàng loạt**:
   - Mở `HopThoaiNhapExcel_UIUX.jsx`. Bấm **Tải file mẫu .xlsx** gọi `GET /api/questions/template` (`taoTepMauExcelCauHoi` sinh Buffer `.xlsx` trong RAM).
   - Chọn môn + chọn tệp `.xlsx`/`.xls`/`.csv` → `goiNhapCauHoiExcel()` đóng gói `FormData` gửi `POST /api/questions/import`.
   - `TaiLenTepExcel_Middleware.js` (`multer.memoryStorage()`, tối đa 5MB, lọc đuôi file) → `nhapCauHoiTuExcelCSV` → `phanTichTepCauHoiExcelCSV()` (`NhapCauHoiExcel_Logic.js` dùng SheetJS `xlsx` chuẩn hóa tiêu đề cột tiếng Việt không dấu, kiểm tra từng dòng) → `CauHoi.insertMany(danhSachHopLe)` → trả số câu thành công + danh sách dòng lỗi cụ thể.

---

### Luồng 5: Giảng viên Tạo Đề thi (Chọn thủ công vs Bốc ngẫu nhiên theo độ khó)
1. Trong `TrangQuanLyDeThi_UIUX.jsx` → mở `FormTaoDeThi_UIUX.jsx`.
2. Khi đổi môn học, `useEffect` chạy `Promise.all` gọi:
   - `GET /api/questions?monHoc=...` (để chọn tay).
   - `GET /api/questions/summary/:monHocId` (`thongKeSoCauHoiTheoDoKho` dùng Aggregation `$match` + `$group` đếm số câu Dễ/TB/Khó sẵn có).
3. Khi lưu (`POST /api/exams` → `kiemTraDuLieuDeThi` → `taoDeThi`):
   - **Chế độ `thu_cong`**: Kiểm tra toàn bộ ID câu hỏi có thuộc đúng môn học không (`$in`), tự đếm `coCauDoKho`.
   - **Chế độ `ngau_nhien`**: Gọi `bocCauHoiNgauNhienTheoDoKho()` dùng **MongoDB Aggregation `$sample`** bốc ngẫu nhiên đúng số lượng Dễ/TB/Khó (nếu thiếu câu trong ngân hàng, trả `400` nêu rõ thiếu mức nào, bao nhiêu câu).
   - Nếu không nhập mã đề, tự sinh mã qua `taoMaDeTuDong()`.

---

### Luồng 6: Thống kê Phổ điểm & Bảng xếp hạng (MongoDB Aggregation Pipeline)
1. Từ `TrangQuanLyDeThi_UIUX.jsx` bấm **Thống kê** → điều hướng tới `/giang-vien/de-thi/:deThiId/thong-ke` (`TrangThongKeDeThi_UIUX.jsx`).
2. Trang gọi song song 2 API (đều chỉ cho phép `giang_vien` & `admin`):
   - `GET /api/exams/:id/statistics` → `ThongKe_Controller.layThongKeVaPhoDiemDeThi` → **`thongKeTongQuanVaPhoDiemDeThi()`** (`ThongKePhoDiem_Aggregation.js`): dùng **1 truy vấn Aggregation duy nhất với `$match` + `$facet`** chạy song song 2 nhánh:
     - Nhánh `tongQuan`: `$group` tính `$avg`, `$max`, `$min`, `$sum`, `$addToSet`, tỷ lệ đạt.
     - Nhánh `phoDiem`: `$addFields` + `$switch` chia điểm vào 7 khoảng (`0-2`, `2-4`, `4-5`, `5-6.5`, `6.5-8`, `8-9`, `9-10`) → `$group` đếm số bài mỗi khoảng → vẽ biểu đồ cột bằng **`BieuDoPhoDiem_UIUX.jsx` (Recharts)**.
   - `GET /api/exams/:id/leaderboard` → `ThongKe_Controller.layBangDiemDeThi` → **`layBangXepHangVaBangDiemDeThi()`**: dùng Aggregation `$match` → `$lookup` (nối `nguoidungs`) → `$unwind` → `$regex/$or` (tìm thí sinh) → `$sort` (đa cột) → `$facet` (`$skip` + `$limit` phân trang và `$count` đếm tổng) → hiển thị trong **`BangXepHangDiem_UIUX.jsx`**.

---

## 3. Từ điển đầy đủ toàn bộ File & Hàm

### 3.1. Phần Backend (`server/` — 33 file mã nguồn)

| Nhóm | Đường dẫn file | Các hàm / thành phần chính & vai trò |
| :--- | :--- | :--- |
| **Khởi chạy** | `server/MayChuChinh_Server.js` | `taoUngDungExpress`, `khoiDongMayChu` — cấu hình CORS (có mở cho localhost & `trycloudflare.com` ở dev), gắn 7 router & error middleware. |
| **Cấu hình** | `server/cau_hinh/BienMoiTruong_Config.js` | `phanTichDanhSachNguonCORS`, `kiemTraBienMoiTruongBatBuoc`, `bienMoiTruong` — quản lý tập trung `.env`. |
| | `server/cau_hinh/KetNoiCSDL_Config.js` | `ketNoiCoSoDuLieu`, `ngatKetNoiCoSoDuLieu` — kết nối & đóng Mongoose an toàn. |
| **Models (5 Collection)** | `server/mo_hinh/NguoiDung_ModelDB.js` | Schema `NguoiDung`, hook `pre('save')` (`maHoaMatKhauTruocKhiLuu`), `kiemTraMatKhau`, `xuatThongTinCongKhai`. |
| | `server/mo_hinh/MonHoc_ModelDB.js` | Schema `MonHoc` (`maMon` duy nhất, `tenMon`, `soTinChi`, `nguoiTao` ref `NguoiDung`). |
| | `server/mo_hinh/CauHoi_ModelDB.js` | Schema `CauHoi`, lồng `danhSachDapAn`, validator `kiemTraDanhSachDapAnHopLe`. |
| | `server/mo_hinh/DeThi_ModelDB.js` | Schema `DeThi`, tham chiếu `danhSachCauHoi`, lồng `coCauDoKho`, validators thời gian & method `layTrangThaiThoiGian`. |
| | `server/mo_hinh/LuotThi_ModelDB.js` | Schema `LuotThi`, lồng `cauTrucDaTron`, `danhSachCauTraLoi`, `lichSuRoiTab`, compound indexes tăng tốc bảng xếp hạng. |
| **Logic & Aggregation** | `server/xu_ly_logic/LoiUngDung_Logic.js` | Class `LoiUngDung`, wrapper `bocBatLoiAsync` chuyển lỗi async vào error middleware. |
| | `server/xu_ly_logic/TaoMaTokenJWT_Logic.js` | `taoMaTokenTruyCap`, `giaiMaTokenTruyCap` — ký & xác minh JWT. |
| | `server/xu_ly_logic/TronCauHoiVaDapAn_Logic.js` | `tronMangNgauNhien` (Fisher-Yates bất biến), `taoCauTrucDeDaTronChoThiSinh`. |
| | `server/xu_ly_logic/TinhDiemVaChamBai_Logic.js` | `chuanHoaTapId`, `soSanhDapAnCauHoi`, `chamDiemToanBoBaiThi`, `anDapAnDungChoClient`, `taoChiTietKetQuaSauNop`. |
| | `server/xu_ly_logic/NhapCauHoiExcel_Logic.js` | `chuanHoaKhoaCot`, `layGiaTriCot`, `phanTichTepCauHoiExcelCSV`, `taoTepMauExcelCauHoi`. |
| | `server/xu_ly_logic/ThongKePhoDiem_Aggregation.js` | `thongKeTongQuanVaPhoDiemDeThi`, `layBangXepHangVaBangDiemDeThi` (MongoDB Aggregation Pipeline). |
| **Middlewares** | `server/trung_gian/XacThucVaPhanQuyen_Middleware.js` | `trichXuatTokenTuHeader`, `xacThucNguoiDung`, `xacThucTuyChon`, `phanQuyenVaiTro`. |
| | `server/trung_gian/KiemTraDuLieuDauVao_Middleware.js` | `kiemTraObjectIdThamSo`, `kiemTraDuLieuDangKy`, `kiemTraDuLieuDangNhap`, `kiemTraDuLieuMonHoc`, `kiemTraDuLieuCauHoi`, `kiemTraDuLieuDeThi`, `kiemTraDuLieuTaoNguoiDungAdmin`. |
| | `server/trung_gian/TaiLenTepExcel_Middleware.js` | `boLocTepExcelCSV`, `taiLenMotTepExcel` (Multer 5MB, lọc `.xlsx`/`.xls`/`.csv`). |
| | `server/trung_gian/XuLyLoiTapTrung_Middleware.js` | `xuLyKhongTimThayTuyenDuong` (404), `xuLyLoiTapTrung` (chuẩn hóa lỗi Mongoose/JWT/Multer/LoiUngDung). |
| **Controllers** | `server/dieu_khien/XacThuc_Controller.js` | `dangKyTaiKhoan`, `dangNhapTaiKhoan`, `layThongTinCaNhan`, `capNhatHoSoCaNhan`, `doiMatKhauCaNhan`. |
| | `server/dieu_khien/NguoiDung_Controller.js` | `layDanhSachNguoiDung`, `taoNguoiDungMoi`, `capNhatNguoiDung`, `chuyenTrangThaiKhoaTaiKhoan`, `xoaNguoiDung`. |
| | `server/dieu_khien/MonHoc_Controller.js` | `layDanhSachMonHoc`, `layChiTietMonHoc`, `taoMonHoc`, `capNhatMonHoc`, `xoaMonHoc`. |
| | `server/dieu_khien/CauHoi_Controller.js` | `layDanhSachCauHoi`, `thongKeSoCauHoiTheoDoKho`, `layChiTietCauHoi`, `taoCauHoi`, `capNhatCauHoi`, `xoaCauHoi`, `nhapCauHoiTuExcelCSV`, `taiTepMauExcel`. |
| | `server/dieu_khien/DeThi_Controller.js` | `taoMaDeTuDong`, `bocCauHoiNgauNhienTheoDoKho`, `tinhTrangThaiDeThi`, `layDanhSachDeThi`, `traCuuDeThiTheoMa`, `layChiTietDeThi`, `taoDeThi`, `capNhatDeThi`, `xoaDeThi`. |
| | `server/dieu_khien/LuotThi_Controller.js` | `taiBanDoCauHoiTheoCauTruc`, `chotLuotThiBoDoDaHetHan`, `batDauHoacTiepTucThi`, `layChiTietLuotThi`, `luuNhapBaiThi`, `ghiNhanRoiTab`, `nopBaiThi`, `layLichSuThiCaNhan`. |
| | `server/dieu_khien/ThongKe_Controller.js` | `layThongKeVaPhoDiemDeThi`, `layBangDiemDeThi`, `layTongQuanHeThong`. |
| **Routes (7 file)** | `server/tuyen_duong/*_RouteAPI.js` | Định nghĩa URL danh từ số nhiều & gắn đúng chuỗi middleware bảo vệ cho: `XacThuc` (`/api/auth`), `NguoiDung` (`/api/users`), `MonHoc` (`/api/subjects`), `CauHoi` (`/api/questions`), `DeThi` (`/api/exams`), `LuotThi` (`/api/attempts`), `ThongKe` (`/api/statistics`). |
| **Seed dữ liệu** | `server/du_lieu_mau/tao_du_lieu_mau_Seed.js` | `taoMocThoiGianLechNgay`, `taoDanhSachCauHoiMau`, `taoLuotThiMauDaNop`, `chayKhoiTaoDuLieuMau`. |

---

### 3.2. Phần Frontend (`client/src/` — 58 file mã nguồn)

| Nhóm | Đường dẫn file | Vai trò & các hàm chính |
| :--- | :--- | :--- |
| **Entry & Router** | `KhoiDongUngDung_Main.jsx`, `UngDungChinh_App.jsx` | Khởi chạy React 18, bọc Redux + 2 Context + Router, khai báo toàn bộ tuyến đường & phân quyền. |
| **Context API (2)** | `ngu_canh/XacThuc_Context.jsx` | `NhaCungCapXacThuc`, `useXacThuc`, `docNguoiDungTuBoNho` — trạng thái đăng nhập & xác minh JWT. |
| | `ngu_canh/GiaoDienSangToi_Context.jsx` | `NhaCungCapGiaoDienSangToi`, `useGiaoDienSangToi` — bật/tắt `.dark` trên `<html>`, lưu `localStorage`. |
| **Redux Toolkit (2)** | `kho_redux/KhoLuuTruChinh_ReduxStore.js` | `khoLuuTruRedux` (`configureStore`). |
| | `kho_redux/BaiThiDangLam_ReduxStore.js` | `latCatBaiThiDangLam` (`createSlice` với 7 reducer bất biến), các hàm lưu/đọc/xóa nháp `localStorage` & `chuyenDoiPayloadTraLoi`. |
| **Custom Hooks (4)** | `moc_tuy_chinh/useLuuTruCucBo_Hook.js` | `useLuuTruCucBo` — đồng bộ state ↔ `localStorage`. |
| | `moc_tuy_chinh/useChongRungTimKiem_Hook.js` | `useChongRungTimKiem` — debounce input tìm kiếm. |
| | `moc_tuy_chinh/useCanhBaoRoiTab_Hook.js` | `useCanhBaoRoiTab` — giám sát chuyển tab (`visibilitychange` & `blur`). |
| | `moc_tuy_chinh/useGoiDuLieu_Hook.js` | `useGoiDuLieu` — gọi API chuẩn hóa có `dangTai`, `loi`, `duLieu`, `taiLai` & chống race condition. |
| **API Services (8)** | `dich_vu_api/MayKhachAxios_API.js` | Cấu hình `baseURL`, Request Interceptor gắn JWT, Response Interceptor bóc `.data` & xử lý 401. |
| | `dich_vu_api/*_DichVuAPI.js` (7 file) | Hàm gọi từng endpoint REST tương ứng 7 nhóm tài nguyên Backend. |
| **Tiện ích (1)** | `tien_ich/DinhDangDuLieu_Logic.js` | `dinhDangNgayGioVN`, `dinhDangThoiLuongGiay`, `chuyenSangInputDatetimeLocal`, `layNhanVaiTro`, `layNhanDoKho`, `layNhanTrangThaiDeThi`, `layThongBaoLoiAPI`. |
| **Components tái sử dụng (25)** | `thanh_phan/BoCucChinh_UIUX.jsx`, `ThanhDieuHuong_UIUX.jsx`, `ChanTrang_UIUX.jsx`, `TuyenDuongBaoVe_UIUX.jsx` | Khung App-Shell LMS360 (Header gradient, Sidebar navy, Footer xanh băng) & bảo vệ tuyến đường `<Navigate />`. |
| | `thanh_phan/TieuDePhanMuc_UIUX.jsx`, `ThanhMonHocNhanh_UIUX.jsx`, `NutCuonLenDau_UIUX.jsx`, `HopChonTuyChinh_UIUX.jsx` | Bộ UI nâng cao: tiêu đề `///`, thanh chọn môn trượt ngang, nút cuộn đầu trang, hộp dropdown tùy chỉnh thay `<select>`. |
| | `thanh_phan/NutBam_UIUX.jsx`, `OChonNhapLieu_UIUX.jsx`, `TaiDuLieuCho_UIUX.jsx`, `ThongBaoLoi_UIUX.jsx`, `PhanTrang_UIUX.jsx`, `HopThoaiXacNhan_UIUX.jsx`, `TheThongKe_UIUX.jsx`, `TheDeThi_UIUX.jsx` | Các thành phần cơ sở có hiệu ứng nổi `.the-noi-len`, form kiểm soát có nhãn & báo lỗi. |
| | `thanh_phan/DongHoDemNguoc_UIUX.jsx`, `BangDieuHuongCauHoi_UIUX.jsx`, `HienThiCauHoiThi_UIUX.jsx`, `CanhBaoGianLan_UIUX.jsx` | Bộ 4 component phòng thi trực tuyến. |
| | `thanh_phan/BieuDoPhoDiem_UIUX.jsx`, `BangXepHangDiem_UIUX.jsx`, `FormCauHoi_UIUX.jsx`, `HopThoaiNhapExcel_UIUX.jsx`, `FormTaoDeThi_UIUX.jsx` | Biểu đồ phổ điểm Recharts, bảng điểm sắp xếp server & 3 modal biểu mẫu Giảng viên. |
| **Các trang (14)** | `trang/TrangChu_UIUX.jsx`, `TrangDangNhap_UIUX.jsx`, `TrangDangKy_UIUX.jsx`, `TrangHoSoCaNhan_UIUX.jsx`, `TrangKhongTimThay404_UIUX.jsx` | Trang chủ 6 phân khu, đăng nhập/đăng ký, hồ sơ cá nhân, trang 404. |
| | `trang/TrangDanhSachKyThi_UIUX.jsx`, `TrangLamBaiThi_UIUX.jsx`, `TrangKetQuaBaiThi_UIUX.jsx`, `TrangLichSuThi_UIUX.jsx` | Trọn bộ phân hệ Thí sinh. |
| | `trang/TrangNganHangCauHoi_UIUX.jsx`, `TrangQuanLyDeThi_UIUX.jsx`, `TrangThongKeDeThi_UIUX.jsx` | Trọn bộ phân hệ Giảng viên. |
| | `trang/TrangQuanLyNguoiDung_UIUX.jsx`, `TrangQuanLyMonHoc_UIUX.jsx` | Trọn bộ phân hệ Quản trị viên (Admin). |

---

## 4. Giải thích chuyên sâu tất cả các Hook trong dự án

### 4.1. Các React Hooks tích hợp sẵn & Lý do sử dụng đúng vị trí

| Hook | Ý nghĩa cốt lõi | Dùng ở đâu trong dự án? | Nếu bỏ đi hoặc viết sai sẽ bị lỗi gì? |
| :--- | :--- | :--- | :--- |
| **`useState`** | Lưu trạng thái cục bộ của component; khi gọi `setState` thì React render lại giao diện. | Toàn bộ trang & form (`tuKhoa`, `trang`, `loiForm`, `dangMo`, `soGiayConLai`...). | Giao diện sẽ "đứng im", không cập nhật khi người dùng gõ ô nhập liệu hay bấm nút. |
| **`useEffect` (+ cleanup)** | Chạy tác vụ phụ (side-effect) ngoài luồng render: gọi API, `setInterval`, `setTimeout`, gắn `addEventListener`, đồng bộ DOM (`classList.add('dark')`). **Hàm `return () => ...` (cleanup)** chạy khi unmount hoặc trước lần effect kế tiếp. | • `DongHoDemNguoc_UIUX`: `setInterval` + `clearInterval`<br>• `useChongRungTimKiem_Hook`: `setTimeout` + `clearTimeout`<br>• `useCanhBaoRoiTab_Hook`: `visibilitychange`/`blur` + `removeEventListener`<br>• `HopChonTuyChinh_UIUX`: `mousedown`/`keydown` + `removeEventListener`<br>• `NutCuonLenDau_UIUX`: `scroll` + `removeEventListener`<br>• `TrangLamBaiThi_UIUX`: `beforeunload` + auto-sync nháp 3s. | **Thiếu cleanup sẽ gây rò rỉ bộ nhớ (memory leak)**: rời khỏi trang thi nhưng đồng hồ vẫn chạy ngầm rồi tự gọi API nộp bài, hoặc cảnh báo rời tab vẫn bật khi đã nộp xong! |
| **`useRef`** | Giữ một giá trị bền vững qua các lần re-render **mà KHÔNG kích hoạt re-render khi đổi `.current`**, hoặc trỏ trực tiếp tới thẻ DOM thật. | • **Trỏ DOM**: `oEmailRef` (auto-focus ở `TrangDangNhap`), `oChonTepRef` (reset `<input type="file">`), `thanhCuonRef` (`scrollBy` thanh môn học), `khungBaoRef`/`nutBamRef` (`HopChonTuyChinh` đo vị trí & kiểm tra click ngoài).<br>• **Giữ giá trị chống stale closure / gọi đúp**: `daGoiHetGioRef` (chắc chắn hết giờ chỉ nộp đúng 1 lần), `dangNopRef`, `trangThaiBaiMoiNhatRef` (luôn nộp đúng đáp án mới nhất khi auto-submit), `phienGoiRef` (hủy kết quả API cũ trong `useGoiDuLieu`). | Dùng `useState` thay `useRef` để lưu cờ `daGoiHetGio` hay `trangThaiBaiMoiNhat` sẽ gây render thừa liên tục hoặc khiến callback trong `setInterval` đọc phải state cũ (stale closure). |
| **`useMemo`** | Ghi nhớ **kết quả phép tính**, chỉ tính lại khi mảng dependency đổi. | • `BangDieuHuongCauHoi_UIUX` & `TrangLamBaiThi_UIUX`: đếm `soDaLam`, `soChuaLam`, `soXemLai` từ danh sách câu hỏi.<br>• `FormTaoDeThi_UIUX`: lọc nhanh danh sách câu hỏi theo từ khóa.<br>• `ThanhDieuHuong_UIUX`: dựng mảng menu theo vai trò.<br>• `XacThuc_Context` & `GiaoDienSangToi_Context`: giữ ổn định object `value` truyền vào Provider. | Nếu không `useMemo` object `value` của Context Provider, mọi component con dùng `useContext` sẽ bị re-render thừa mỗi lần Provider render lại. |
| **`useCallback`** | Ghi nhớ **tham chiếu của một hàm**, tránh tạo hàm mới mỗi lần render khi truyền xuống component con hoặc làm dependency của `useEffect`. | • `TrangLamBaiThi_UIUX`: `xuLyPhatHienRoiTab`, `thucHienNopBai`.<br>• Mọi trang danh sách: truyền hàm `goiDeThi`/`goiCauHoi` vào `useGoiDuLieu`.<br>• `XacThuc_Context`: `dangNhap`, `dangKy`, `dangXuat`. | Nếu không bọc `useCallback` cho `dangXuat` trong `XacThuc_Context`, `useEffect([dangXuat])` sẽ bị chạy lặp vô hạn (infinite loop)! |
| **`useContext`** | Đọc dữ liệu toàn cục từ Context Provider gần nhất mà không cần truyền props qua nhiều tầng (tránh *prop drilling*). | `useXacThuc()` và `useGiaoDienSangToi()` dùng ở hầu hết các trang & Navbar. | Phải truyền `nguoiDung` và `cheDoToi` thủ công qua 4–5 tầng component rất rối và khó bảo trì. |

---

### 4.2. Phân tích 4 Custom Hooks tự viết (Thư mục `client/src/moc_tuy_chinh/`)

1. **`useLuuTruCucBo(khoaLuuTru, giaTriKhoiTao)`** (`useLuuTruCucBo_Hook.js`):
   - **Làm gì?** Hoạt động giống `useState` nhưng tự đọc giá trị khởi tạo từ `localStorage` (bằng lazy initializer `useState(() => ...)`) và mỗi khi giá trị đổi thì tự ghi JSON lại vào `localStorage`. Trả thêm hàm thứ 3 `xoaGiaTri`.
   - **Ứng dụng:** Lưu chế độ Dark/Light mode trong `GiaoDienSangToi_Context.jsx`.
2. **`useChongRungTimKiem(giaTriGoc, doTreMs = 400)`** (`useChongRungTimKiem_Hook.js`):
   - **Làm gì?** Nhận chuỗi người dùng đang gõ (`tuKhoa`), chỉ cập nhật giá trị đầu ra (`tuKhoaChongRung`) sau khi người dùng **ngừng gõ 400ms**. Nếu người dùng gõ phím tiếp trước 400ms, cleanup `clearTimeout` sẽ hủy lịch cũ.
   - **Ứng dụng:** Giảm tải server — gõ chữ `"Lap trinh web"` (13 ký tự) chỉ gửi đúng **1 request API** thay vì 13 request!
3. **`useCanhBaoRoiTab({ dangKichHoat, khiPhatHienRoiTab })`** (`useCanhBaoRoiTab_Hook.js`):
   - **Làm gì?** Lắng nghe đồng thời `document.visibilitychange` (chuyển tab / ẩn trình duyệt) và `window.blur` (chuyển sang ứng dụng khác). Có `mocThoiGianGanNhatRef` chống ghi đúp 2 sự kiện trong 1.5s, và giữ callback qua `thamChieuHamXuLy` (`useRef`) để không phải gỡ/gắn lại event listener.
   - **Ứng dụng:** Tính năng giám sát chống gian lận trong `TrangLamBaiThi_UIUX.jsx`.
4. **`useGoiDuLieu(hamGoiAPI, danhSachPhuThuoc, { tuDongGoi })`** (`useGoiDuLieu_Hook.js`):
   - **Làm gì?** Đóng gói trọn bộ mẫu tải dữ liệu (`duLieu`, `dangTai`, `loi`, `taiLai`). Đặc biệt có **`phienGoiRef`** (mỗi lần gọi tăng số phiên lên 1): nếu request cũ trả về chậm hơn request mới hoặc người dùng đã chuyển trang, kết quả cũ bị bỏ qua (chống *race condition*).
   - **Ứng dụng:** Tái sử dụng trên 10+ trang (Trang chủ, Kỳ thi, Lịch sử, Kết quả, Ngân hàng câu hỏi, Đề thi, Thống kê, Người dùng, Môn học).

---

### 4.3. Hooks của Redux Toolkit, React Router & Mongoose

- **Redux Toolkit (`react-redux`)**:
  - `useSelector((state) => state.baiThiDangLam)`: Đọc dữ liệu bài thi đang làm từ store.
  - `useDispatch()`: Gửi action (`khoiTaoPhienThi`, `chonDapAnCauHoi`, `chuyenDanhDauXemLai`, `chuyenDenCauHoi`, `xoaPhienThi`) để cập nhật store.
- **React Router v6 (`react-router-dom`)**:
  - `useParams()`: Lấy tham số động trên URL (`:luotThiId`, `:deThiId`).
  - `useNavigate()`: Điều hướng bằng code sau khi đăng nhập, tạo/nộp bài (`dieuHuong('/ket-qua/' + id, { replace: true })`).
  - `useLocation()`: Lấy URL hiện tại trong `TuyenDuongBaoVe` để lưu `state.tuTrang`, đăng nhập xong quay đúng trang cũ.
  - `useSearchParams()`: Đọc chuỗi truy vấn `?tuKhoa=...&monHoc=...` trên `TrangDanhSachKyThi`.
- **Mongoose Hook (Backend)**:
  - `luocDoNguoiDung.pre('save', ...)`: Chạy tự động trước khi lưu document `NguoiDung` để băm mật khẩu bằng `bcrypt` nếu `this.isModified('matKhau')`.

---

## 5. Các cách làm khác nhưng chung kết quả (So sánh kỹ thuật & Phản biện)

Phần này giúp nhóm trả lời xuất sắc khi giảng viên hỏi: *"Tại sao nhóm chọn cách này? Có cách nào khác không?"*

| # | Bài toán | Cách dự án đang dùng | Cách làm khác (chung kết quả) | So sánh & Lý do nhóm chọn cách hiện tại |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Quản lý bài thi đang làm** | **Redux Toolkit** (`createSlice` + `configureStore`) | Dùng **`useReducer` + Context API**, hoặc thư viện **Zustand** | Cả 3 đều quản lý state phức tạp được; nhóm chọn **Redux Toolkit** vì đáp ứng trực tiếp tiêu chí #6 bắt buộc của môn học, hỗ trợ Redux DevTools debug từng action rõ ràng. |
| **2** | **Tách Context API vs Redux** | **Context API** cho Auth + Dark Mode; **Redux** cho Bài thi đang làm | Bỏ hết vào **Redux**, hoặc bỏ hết vào **Context** | Auth & Dark Mode ít thay đổi nên Context cực gọn; Bài thi cập nhật liên tục (chọn câu, xem lại, đồng bộ nháp) nên dùng Redux tách biệt tránh làm toàn bộ cây App re-render. |
| **3** | **Gọi API & trạng thái tải** | **Axios + Custom Hook `useGoiDuLieu`** | Dùng **`fetch()` gốc của JS**, hoặc **TanStack Query (React Query)** / **RTK Query** | `fetch()` viết dài hơn (phải tự `.json()`, tự kiểm tra `res.ok`, không có interceptor gọn như Axios). React Query mạnh về cache nhưng thêm thư viện; tự viết `useGoiDuLieu` vừa gọn nhẹ vừa đạt yêu cầu tự viết Custom Hook (#4). |
| **4** | **Đồng hồ đếm ngược không reset khi F5** | Lưu `thoiDiemHetHan` ở server + tính `chenhLechThoiGianMs` 1 lần khi tải đề + `setInterval` mỗi giây | **Polling API mỗi giây** hoặc dùng **WebSocket (`Socket.IO`)** đẩy giờ từ server | Polling mỗi giây làm quá tải server khi có 100 thí sinh; Socket.IO tốn kết nối liên tục. Cách đồng bộ `offset` chỉ gọi API đúng 1 lần lúc vào/F5 mà vẫn chính xác theo đồng hồ server, lại có chốt kiểm tra hạn cuối trên server lúc nộp bài. |
| **5** | **Lưu nháp chống mất bài khi F5** | **2 tầng**: ghi `localStorage` tức thì + debounce 3s gửi `PATCH /draft` lên MongoDB | Chỉ lưu **`localStorage`** hoặc gửi API **ngay mỗi cú click** | Chỉ `localStorage` thì đổi sang máy khác sẽ mất nháp; gửi API mỗi cú click gây nghẽn mạng. Kết hợp 2 tầng giúp F5 nhanh 0ms và đổi máy/rớt mạng vẫn còn nháp trên DB. |
| **6** | **Thống kê phổ điểm 7 khoảng** | MongoDB Aggregation **`$facet` + `$switch` + `$group`** | Dùng **`$bucket`** trong MongoDB, hoặc `LuotThi.find()` hết về Node.js rồi dùng vòng lặp JS tính | `$bucket` cho kết quả tương đương `$switch` (chỉ cần thêm logic xử lý mốc biên `10` vì `$bucket` loại trừ cận trên). Tính bằng JS trên Node.js rất tốn RAM/băng thông nếu có 50.000 lượt thi; đẩy xuống Aggregation Pipeline xử lý ngay trong MongoDB nhanh hơn gấp nhiều lần (và bắt buộc ở tiêu chí #8). |
| **7** | **Lưu đáp án & câu trả lời trong MongoDB** | **Embedded Document** (`danhSachDapAn` trong `CauHoi`; `cauTrucDaTron`, `danhSachCauTraLoi` trong `LuotThi`) | Tách thành bảng/collection riêng (`DapAn`, `ChiTietTraLoi`) giống SQL rồi `$lookup` | Vì 1 câu chỉ có 2–6 đáp án và 1 lượt thi chỉ ~10–100 câu (nhỏ hơn rất nhiều giới hạn 16MB BSON), nhúng trực tiếp giúp đọc/chấm/lưu nguyên tử chỉ trong **1 truy vấn** thay vì JOIN tốn kém. |
| **8** | **Validation đầu vào ở Server** | Middleware tự viết (`KiemTraDuLieuDauVao_Middleware.js`) | Dùng thư viện **`Zod`**, **`Joi`** hoặc **`express-validator`** | `Zod`/`Joi` viết schema rất nhanh cho dự án lớn hàng trăm endpoint; middleware tự viết ở quy mô đồ án giúp sinh viên hiểu rõ 100% logic kiểm tra, thông báo lỗi tiếng Việt tự nhiên và không phải học thêm DSL mới. |
| **9** | **Lưu JWT ở Frontend** | Lưu **`localStorage`** + gắn header `Authorization: Bearer` | Lưu trong **`HttpOnly, SameSite Cookie`** | `HttpOnly Cookie` an toàn hơn trước tấn công XSS nhưng cấu hình CORS cross-domain giữa Vercel (`vercel.app`) và Render (`onrender.com`) hay bị trình duyệt chặn third-party cookie. Dùng `Bearer Token` giúp triển khai tách domain Frontend/Backend cực kỳ ổn định. |
| **10** | **Dropdown chọn lọc giao diện** | Tự viết **`HopChonTuyChinh_UIUX.jsx`** (WAI-ARIA Listbox) | Dùng thẻ **`<select>` gốc** hoặc thư viện **Headless UI / Radix UI** | `<select>` gốc bị OS vẽ thô cứng và trắng chói ở Dark Mode. Tự viết `HopChonTuyChinh` giúp đồng bộ 100% màu sắc LMS360, hỗ trợ phím mũi tên/Escape và tự lật hướng mở mà không nặng bundle. |

---

## 6. Bản đồ chỉnh sửa nhanh: "Muốn sửa gì thì mở file nào?"

### 6.1. Bảng tra cứu nhanh 16 tác vụ chỉnh sửa hay gặp

| Muốn chỉnh sửa điều gì? | Mở chính xác file này | Ghi chú nhanh |
| :--- | :--- | :--- |
| Đổi **Logo, tên thương hiệu `EXAMHUB`**, phụ đề | `client/src/thanh_phan/ThanhDieuHuong_UIUX.jsx` (dòng 126–138, 289) + `ChanTrang_UIUX.jsx` + `client/index.html` | Có thể thay `<GraduationCap />` bằng `<img src="/logo.png" />` (đặt ảnh trong `client/public/`). |
| Đổi **bảng màu chủ đạo, độ đổ bóng, hiệu ứng nổi hover** | `client/tailwind.config.js` + `client/src/GiaoDienChinh_Style.css` | Sửa `.the-noi-len` (`hover:-translate-y-2`) và các mã màu `thuongHieu`. |
| Sửa **các mục trên menu / thanh bên trái** | `client/src/thanh_phan/ThanhDieuHuong_UIUX.jsx` (`danhSachLienKet`) | Sửa mảng chia theo từng `vaiTro`. |
| Sửa **nội dung 6 khu vực trên Trang chủ** | `client/src/trang/TrangChu_UIUX.jsx` | Sửa các mảng hằng `DANH_SACH_TINH_NANG_COT_LOI`, `DANH_SACH_VAI_TRO`, `HUONG_DAN_TAI_KHOAN`. |
| Sửa **kiểu dáng thẻ Đề thi** | `client/src/thanh_phan/TheDeThi_UIUX.jsx` | 3 tầng: bìa xanh ngọc, thân trắng, chân thẻ xanh navy. |
| Đổi **cách tính điểm câu nhiều đáp án** (VD: tính điểm từng phần thay vì đúng hết mới có điểm) | `server/xu_ly_logic/TinhDiemVaChamBai_Logic.js` | Chỉnh hàm `soSanhDapAnCauHoi` & `chamDiemToanBoBaiThi`. |
| Đổi **biên độ ân hạn trễ mạng** khi hết giờ tự nộp | `server/.env` (`THOI_GIAN_AN_HAN_GIAY=5`) và `server/dieu_khien/LuotThi_Controller.js` (`nopBaiThi`) | Mặc định `5` giây cho luồng `tuDongNop: true`. |
| Đổi **các mốc khoảng điểm trên biểu đồ phổ điểm** (VD: chia 10 mốc `0-1`, `1-2`...) | `server/xu_ly_logic/ThongKePhoDiem_Aggregation.js` | Sửa `DANH_SACH_KHOANG_DIEM_MAC_DINH` và các nhánh `$switch` trong `thongKeTongQuanVaPhoDiemDeThi`. |
| Đổi **màu sắc cột biểu đồ phổ điểm** | `client/src/thanh_phan/BieuDoPhoDiem_UIUX.jsx` | Sửa mảng `BANG_MAU_PHO_DIEM`. |
| Sửa **cột Excel/CSV khi nhập hàng loạt câu hỏi** | `server/xu_ly_logic/NhapCauHoiExcel_Logic.js` | Sửa `phanTichTepCauHoiExcelCSV` & `taoTepMauExcelCauHoi`. |
| Sửa **thời gian debounce ô tìm kiếm** (mặc định 400ms) | `client/src/moc_tuy_chinh/useChongRungTimKiem_Hook.js` | Đổi giá trị mặc định `doTreMs = 400`. |
| Sửa **tài khoản Demo, môn học, 36 câu hỏi hoặc mã đề mẫu** | `server/du_lieu_mau/tao_du_lieu_mau_Seed.js` | Sau khi sửa, chạy lại `npm run seed` trong `server/`. |
| Đổi **thời hạn đăng nhập JWT** (mặc định `7d`) | `server/.env` (`JWT_EXPIRES_IN`) | Chạy lại `server` để nhận giá trị mới. |
| Thêm/đổi **domain Frontend được phép gọi CORS** | `server/.env` (`CLIENT_URLS`) & `server/MayChuChinh_Server.js` | Nhiều domain ngăn cách nhau bằng dấu phẩy `,`. |
| Đổi **địa chỉ API mà Frontend gọi tới** | `client/.env` (`VITE_API_BASE_URL`) | Local qua proxy/tunnel dùng `/api`; Deploy dùng `https://api.tenmien.com/api`. |
| Sửa **thông báo lỗi chung từ Backend** | `server/trung_gian/XuLyLoiTapTrung_Middleware.js` | Chỉnh ánh xạ mã lỗi Mongoose/JWT/Multer tại 1 nơi duy nhất. |

---

### 6.2. Quy trình chuẩn để thêm 1 chức năng mới không phá vỡ kiến trúc

**Phía Backend (`server/` — 4 bước):**
1. **Model (`mo_hinh/`)**: Bổ sung trường vào Schema hoặc tạo `TenMoi_ModelDB.js`.
2. **Validation (`trung_gian/KiemTraDuLieuDauVao_Middleware.js`)**: Viết hàm kiểm tra đầu vào cho endpoint mới.
3. **Controller (`dieu_khien/`)**: Viết hàm bọc trong `bocBatLoiAsync`, trả đúng mã HTTP (`200`/`201`/`400`/`403`/`404`/`409`).
4. **Route (`tuyen_duong/`)**: Đăng ký đường dẫn + gắn `xacThucNguoiDung` và `phanQuyenVaiTro(...)` (và gắn vào `MayChuChinh_Server.js` nếu là tài nguyên mới).

**Phía Frontend (`client/src/` — 4 bước):**
1. **API Service (`dich_vu_api/`)**: Thêm hàm `goi...` dùng `mayKhachAxios`.
2. **Component / Page (`thanh_phan/` & `trang/`)**: Viết component theo quy ước `*_UIUX.jsx`, sử dụng `OChonNhapLieu`, `HopChonTuyChinh`, `NutBam`, `TieuDePhanMuc` để đồng bộ giao diện.
3. **Router (`UngDungChinh_App.jsx`)**: Khai báo `<Route>` bên trong `<BoCucChinh />` và bọc `<TuyenDuongBaoVe vaiTroChoPhep={[...]} />` nếu cần phân quyền.
4. **Menu (`ThanhDieuHuong_UIUX.jsx`)**: Thêm liên kết vào `danhSachLienKet` theo vai trò tương ứng.

### 6.3. Checklist quy ước bắt buộc trước khi `git commit`
- Tuyệt đối **không dùng `var`** (chỉ dùng `const` / `let`).
- **Không đột biến trực tiếp state** (`push`, `splice`, gán field trực tiếp); luôn tạo mảng/object mới bằng spread (`...`), `map`, `filter`.
- Đặt tên file tiếng Việt không dấu kèm đúng hậu tố chức năng (`_UIUX`, `_Logic`, `_RouteAPI`, `_Controller`, `_ModelDB`, `_Middleware`, `_ReduxStore`, `_Hook`, `_DichVuAPI`).
- Thêm khối comment `[GHI CHÚ HÀM]` ngay bên dưới mỗi hàm/component mới viết.
- Kiểm tra `git status` đảm bảo **không bao giờ đẩy file `.env` thật** lên GitHub.

---

## 7. Gợi ý phân công nhóm 4 thành viên & Bộ câu hỏi vấn đáp

### 7.1. Gợi ý chia phần phụ trách xuyên suốt (Full-stack) cho 4 sinh viên
*(Phù hợp yêu cầu chấm điểm cá nhân & lịch sử commit Git trong đề bài)*:

| Thành viên | Chức năng phụ trách trọn vẹn (Frontend → Backend → DB) | Các file trọng tâm cần nắm thuộc lòng |
| :--- | :--- | :--- |
| **TV 1 (Nhóm trưởng)** | **Xác thực, Bảo mật & Quản trị (Admin)**: Đăng ký/Đăng nhập JWT, Bcrypt, Hồ sơ cá nhân, Quản lý Người dùng & Môn học, Dark/Light Mode, Layout/Routing. | `NguoiDung_ModelDB`, `MonHoc_ModelDB`, `TaoMaTokenJWT_Logic`, `XacThucVaPhanQuyen_Middleware`, `XacThuc_Context`, `GiaoDienSangToi_Context`, `ThanhDieuHuong_UIUX`, `TrangQuanLyNguoiDung_UIUX`, `TrangQuanLyMonHoc_UIUX`. |
| **TV 2** | **Ngân hàng Câu hỏi & Nhập Excel/CSV (Giảng viên)**: CRUD câu hỏi 1/nhiều đáp án, lọc đa tiêu chí, tải file mẫu `.xlsx` & import hàng loạt. | `CauHoi_ModelDB`, `TaiLenTepExcel_Middleware`, `NhapCauHoiExcel_Logic`, `CauHoi_Controller`, `FormCauHoi_UIUX`, `HopThoaiNhapExcel_UIUX`, `TrangNganHangCauHoi_UIUX`. |
| **TV 3** | **Quản lý Đề thi & Thống kê Phổ điểm (Giảng viên)**: Tạo đề chọn tay & bốc ngẫu nhiên (`$sample`), cấu hình lịch mở/đóng, Aggregation Pipeline phổ điểm + Biểu đồ Recharts + Bảng xếp hạng. | `DeThi_ModelDB`, `DeThi_Controller`, `ThongKePhoDiem_Aggregation`, `ThongKe_Controller`, `FormTaoDeThi_UIUX`, `BieuDoPhoDiem_UIUX`, `BangXepHangDiem_UIUX`, `TrangThongKeDeThi_UIUX`. |
| **TV 4** | **Phòng thi Trực tuyến & Chấm điểm (Thí sinh)**: Vào thi bằng mã đề, Trộn đề Fisher-Yates, Redux Toolkit lưu nháp chống F5, Đồng hồ chuẩn server, Chống rời tab, Chấm điểm server, Kết quả & Lịch sử thi. | `LuotThi_ModelDB`, `TronCauHoiVaDapAn_Logic`, `TinhDiemVaChamBai_Logic`, `LuotThi_Controller`, `BaiThiDangLam_ReduxStore`, `useCanhBaoRoiTab_Hook`, `DongHoDemNguoc_UIUX`, `BangDieuHuongCauHoi_UIUX`, `TrangLamBaiThi_UIUX`, `TrangKetQuaBaiThi_UIUX`. |

### 7.2. 8 câu hỏi vấn đáp Giảng viên hay hỏi nhất & Đáp án ngắn

1. **Hỏi: Nếu thí sinh mở DevTools → tab Network lúc đang thi thì có xem trộm được đáp án đúng không?**  
   *Trả lời:* Không. Trong `LuotThi_Controller.js`, trước khi trả JSON cho trạng thái `dang_lam`, server đi qua hàm `anDapAnDungChoClient()` (`TinhDiemVaChamBai_Logic.js`) chỉ chọn đúng `_id` và `noiDung`, loại bỏ hoàn toàn `laDapAnDung` và `giaiThich`. Ngoài ra API `/api/questions` chặn vai trò `thi_sinh` bằng middleware trả về `403`.
2. **Hỏi: Thí sinh chỉnh đồng hồ Windows lùi lại 1 tiếng hoặc bấm F5 có ăn gian thêm giờ được không?**  
   *Trả lời:* Không. `thoiDiemBatDau` và `thoiDiemHetHan` được lưu cứng trên MongoDB từ giờ máy chủ lúc gọi `/attempts/start`. Khi F5, server trả lại phiên `dang_lam` cũ kèm `thoiGianMayChu` để client tính độ lệch `chenhLechThoiGianMs`. Nếu vẫn cố gửi request nộp muộn bằng Postman, `nopBaiThi()` đối chiếu bằng `new Date()` trên server và từ chối HTTP `400`.
3. **Hỏi: Vì sao F5 trong lúc đang làm bài không bị mất các đáp án đã tích và không bị trộn lại thứ tự câu?**  
   *Trả lời:* Có 2 cơ chế kết hợp: (1) Thứ tự câu và đáp án đã trộn được lưu thành ảnh chụp `cauTrucDaTron` ngay trong document `LuotThi` trên MongoDB; (2) Mỗi lần tích đáp án, Redux Toolkit (`BaiThiDangLam_ReduxStore.js`) lưu ngay vào `localStorage` đồng thời đồng bộ nháp lên MongoDB sau mỗi 3 giây (`PATCH /draft`).
4. **Hỏi: Giải thích vì sao phải viết `return () => ...` trong `useEffect`?**  
   *Trả lời:* Đó là cleanup function dùng để giải phóng tài nguyên (`clearInterval`, `clearTimeout`, `removeEventListener`) khi component unmount hoặc trước lần chạy effect kế tiếp — tránh rò rỉ bộ nhớ và tránh lỗi timer/sự kiện cũ vẫn chạy sau khi thí sinh đã nộp bài.
5. **Hỏi: Hệ thống xử lý chấm câu hỏi "Nhiều đáp án đúng" như thế nào?**  
   *Trả lời:* Trong `TinhDiemVaChamBai_Logic.js` (`soSanhDapAnCauHoi`), cả danh sách đáp án đúng và danh sách thí sinh chọn đều được chuẩn hóa qua `Set` (loại trùng) và `sort()` tăng dần (không phụ thuộc thứ tự tích), sau đó so sánh bằng tuyệt đối từng phần tử (`every`).
6. **Hỏi: Tại sao JWT payload chỉ lưu `{ id, vaiTro }` mà không lưu thêm email hay mật khẩu?**  
   *Trả lời:* Payload của JWT chỉ mã hóa Base64Url chứ không mã hóa mật, bất kỳ ai cầm token đều đọc được. Lưu tối giản `{ id, vaiTro }` giảm rủi ro lộ dữ liệu, còn middleware `xacThucNguoiDung` sẽ dùng `id` truy vấn DB để luôn lấy thông tin mới nhất và phát hiện ngay nếu Admin vừa khóa tài khoản đó.
7. **Hỏi: Phổ điểm trong MongoDB Aggregation Pipeline của nhóm hoạt động ra sao?**  
   *Trả lời:* Trong `ThongKePhoDiem_Aggregation.js`, dùng `$match` lọc các lượt đã nộp của `deThi`, sau đó dùng `$facet` tách 2 nhánh chạy song song trong 1 truy vấn: nhánh 1 `$group` tính điểm trung bình (`$avg`), cao/thấp nhất (`$max`/`$min`), tỷ lệ đạt; nhánh 2 dùng `$switch` chia điểm vào 7 khoảng (`0-2` đến `9-10`) rồi `$group` cộng dồn bằng `$sum`.
8. **Hỏi: Nếu thí sinh dùng Postman gọi trực tiếp `DELETE /api/users/:id` hoặc `POST /api/exams` thì sao?**  
   *Trả lời:* Dù bỏ qua giao diện React, mọi router ở Express đều gắn cặp middleware `xacThucNguoiDung` (kiểm tra JWT hợp lệ, thiếu trả `401`) và `phanQuyenVaiTro(...)` (kiểm tra vai trò, không đúng quyền trả `403 Forbidden`), kèm kiểm tra quyền sở hữu ở tầng Controller.
