# 🍳 CooKink — Nền Tảng Chia Sẻ Công Thức Nấu Ăn & Lập Kế Hoạch Bữa Ăn Tích Hợp AI

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?style=flat&logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-54-000020?style=flat&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat&logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=flat&logo=socketdotio&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

> [!NOTE]
> **Đồ án tốt nghiệp chuyên ngành Công nghệ phần mềm** — Trường Đại học Xây dựng Hà Nội  
> **Kết quả:** **9.2/10 (Loại Xuất sắc)** · **Thời gian:** 03/2026 – 07/2026 · **Vai trò:** Cá nhân thiết kế & phát triển (Solo Project)

---

## 📌 Tổng quan dự án

**CooKink** là nền tảng ẩm thực đa nền tảng gồm **Website**, **Mobile App** và **trang quản trị Admin**, kết nối chung một hệ thống **Backend REST API & WebSocket**. Ứng dụng hỗ trợ người dùng lưu trữ – chia sẻ công thức nấu ăn, lập kế hoạch bữa ăn hằng ngày, tương tác cộng đồng theo thời gian thực và sử dụng **AI** hỗ trợ nấu ăn cũng như gợi ý tạo công thức tự động.

---

## ✨ Tính năng chính

- **Tài khoản & Xác thực:** Đăng ký, đăng nhập (JWT), xác minh email, khôi phục mật khẩu và quản lý hồ sơ cá nhân.
- **Công thức & Cộng đồng:** Đăng tải, tìm kiếm, đánh giá, lưu bộ sưu tập công thức, lịch sử xem; đăng bài viết đính kèm công thức, bình luận, yêu thích và báo cáo vi phạm.
- **Lập kế hoạch bữa ăn (Meal Planning):** Lên thực đơn theo **ngày**, **tuần** và **tháng** trực tiếp từ kho công thức.
- **Trợ lý AI nấu ăn:** Trò chuyện hỏi đáp với AI về nấu ăn và hỗ trợ sinh/gợi ý công thức tự động.
- **Tương tác thời gian thực:** Nhắn tin và nhận thông báo tức thì qua **Socket.IO** (hỗ trợ push notification trên Mobile qua Expo Notifications).
- **Nâng cấp Premium & Quản trị (Admin):** Thanh toán gói Premium qua **PayOS**, lưu trữ hình ảnh trên **Cloudinary**, cùng khu vực quản trị người dùng, công thức, bài viết, danh mục và kiểm duyệt báo cáo.

---

## 🏗️ Kiến trúc tổng quan

Hệ thống được tổ chức theo mô hình 3 ứng dụng giao tiếp qua HTTP REST API và WebSocket:

```text
CooKink_Web (React / Vite)      ---- REST / Socket.IO ----\
                                                           CooKink_Backend (Express) ---- MongoDB
CooKink_Mobile (Expo / RN)      ---- REST / Socket.IO ----/         |         \
                                                                    |          Cloudinary (Media)
                                                                    |          PayOS (Payment)
                                                                    `--------- AI Providers
```

---

## 🛠️ Công nghệ sử dụng

| Thành phần | Công nghệ chính |
| :--- | :--- |
| **Web (`CooKink_Web`)** | React 18, TypeScript, Vite, Tailwind CSS, React Router, Zustand, Axios, i18next, Socket.IO Client |
| **Mobile (`CooKink_Mobile`)** | React Native 0.81, Expo 54 (Expo Router), TypeScript, NativeWind, Expo Notifications, Socket.IO Client |
| **Backend (`CooKink_Backend`)** | Node.js, Express 4, MongoDB, Mongoose, JWT, Socket.IO, Cloudinary, PayOS, Nodemailer, OpenAI SDK |
| **Tài liệu thiết kế (`docs/`)** | Sơ đồ phân tích thiết kế hệ thống (UML) |

---

## 📂 Cấu trúc thư mục

```text
CooKink/
├── CooKink_Backend/   # Express REST API, MongoDB models, Socket.IO, jobs
├── CooKink_Web/       # Ứng dụng Web cho người dùng & trang quản trị Admin
├── CooKink_Mobile/    # Ứng dụng di động React Native / Expo Router
├── docs/              # Tài liệu thiết kế và sơ đồ UML
└── README.md
```

---

## 🚀 Hướng dẫn cài đặt & chạy cục bộ (Local)

### 1. Cài đặt thư viện

```bash
cd CooKink_Backend && npm install
cd ../CooKink_Web && npm install
cd ../CooKink_Mobile && npm install
```

### 2. Cấu hình biến môi trường

Tạo file `.env` từ các file mẫu có sẵn và điền thông tin kết nối cục bộ của bạn *(không commit file `.env` chứa thông tin thật)*:

```bash
cp CooKink_Backend/.env.example CooKink_Backend/.env
cp CooKink_Web/.env.example CooKink_Web/.env
cp CooKink_Mobile/.env.example CooKink_Mobile/.env
```

### 3. Khởi chạy các thành phần

- **Backend** *(mặc định `http://localhost:5001`)*:
  ```bash
  cd CooKink_Backend
  npm run dev
  ```
- **Web** *(mặc định `http://localhost:5173`)*:
  ```bash
  cd CooKink_Web
  npm run dev
  ```
- **Mobile** *(mở qua Expo Go / Android Emulator / iOS Simulator)*:
  ```bash
  cd CooKink_Mobile
  npm start
  ```

---

## 👤 Tác giả & Liên hệ

- **Trần Thế Thái** — Sinh viên tốt nghiệp chuyên ngành Công nghệ phần mềm (ĐH Xây dựng Hà Nội)
- **GitHub:** [github.com/TranTheThai](https://github.com/TranTheThai)
- **Email:** tranthethai204@gmail.com

## 📄 Giấy phép

Dự án được phát hành theo giấy phép MIT — xem chi tiết tại [LICENSE](LICENSE).
