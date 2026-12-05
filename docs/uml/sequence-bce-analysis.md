# CooKink Sequence Diagram BCE Analysis

Tài liệu này chuẩn bị dữ liệu vẽ Sequence Diagram theo mô hình Boundary - Control - Entity cho các luồng nghiệp vụ chính của CooKink. Nội dung dưới đây chỉ dựa trên source code hiện có; phần không xác minh được được ghi rõ.

## 1. Danh sách use case có thể vẽ Sequence Diagram

| STT | Use case | Đủ dữ liệu | Độ tin cậy | Ghi chú |
|---:|---|---|---|---|
| 1 | Đăng ký tài khoản | Có | Cao | Backend có `POST /api/auth/register`, Web/Mobile có form/service |
| 2 | Đăng nhập | Có | Cao | Backend có `POST /api/auth/login`, Web/Mobile có form/service |
| 3 | Quên mật khẩu / đặt lại mật khẩu | Có | Cao | Web và backend dùng reset link; các hàm OTP có trong controller nhưng không thấy route đang mount |
| 4 | Xác thực email | Có | Cao | Backend có gửi OTP và verify OTP |
| 5 | Tạo công thức nấu ăn | Có | Cao | Có recipe editor, upload ảnh, category validation, AI category nếu public |
| 6 | Chỉnh sửa công thức | Có | Cao | `PUT /api/recipes/:id` |
| 7 | Xóa công thức | Có | Cao | Xóa mềm bằng `isDeleted`, `contentStatus`, `isPublic=false` |
| 8 | Xem chi tiết công thức | Có | Cao | Có get detail, rating, view tracking, view history |
| 9 | Tìm kiếm công thức | Có | Cao | `GET /api/recipes` có search/filter |
| 10 | Lưu công thức vào bộ sưu tập | Có | Cao | Có `saves` và `collections` |
| 11 | Thích bài viết / thích đánh giá | Có một phần | Trung bình | Có like post, comment, rating; không có like trực tiếp cho recipe |
| 12 | Đánh giá công thức | Có | Cao | `POST /api/recipes/:id/rating` là upsert |
| 13 | Bình luận / phản hồi bình luận bài đăng | Có | Cao | Comment chỉ áp dụng cho post; recipe dùng rating reply |
| 14 | Tạo bài viết cộng đồng | Có | Cao | Có post CRUD, image list, recipe attachment, visibility |
| 15 | Theo dõi người dùng | Có | Cao | Có follow/unfollow/status/followers/following |
| 16 | Kế hoạch bữa ăn | Có | Cao | Có pin/today/overview/schedule/reorder/remove/status |
| 17 | Upload hình ảnh qua Cloudinary | Có | Cao | Backend ký upload, frontend upload trực tiếp Cloudinary |
| 18 | Thanh toán Premium qua PayOS | Có | Cao | Checkout tạo `Subscription` pending và PayOS payment link |
| 19 | Webhook PayOS | Có | Cao | Webhook verify PayOS, active/cancel subscription |
| 20 | Thông báo real-time | Có | Cao | Notification model + Socket.IO `new_notification` |
| 21 | Admin quản lý danh mục | Có | Cao | CRUD category admin |
| 22 | Admin quản lý báo cáo nội dung | Có | Cao | Create report + admin resolve report |

## 2. BCE mapping tổng hợp

| Nhóm | Boundary chính | Control chính | Entity chính |
|---|---|---|---|
| Auth | `RegisterForm`, `LoginForm`, `ForgotPasswordPage`, `ResetPasswordPage`, `ChangePasswordPage`, `authRoutes.js` | `authController.js`, `userService.js`, `email.service.js` | `User.js`, `Username.js`, MongoDB |
| Recipe | `CreateRecipePage`, `RecipeDetailPage`, `RecipeCard`, `recipeRoutes.js` | `recipeController.js`, `recipeRatingController.js`, `viewController.js`, `recipeCategoryClassificationService.js` | `Recipe.js`, `RecipeRating.js`, `RecipeRatingReply.js`, `Category.js`, `ViewHistory.js` |
| Post / Comment | `CreatePostModal`, `PostCard`, `PostDetailPage`, `postRoutes.js` | `postController.js`, `postService.js`, `commentController.js`, `commentService.js`, `postLikeService.js` | `Post.js`, `Comment.js`, `Like.js` |
| Collection / Save | `SaveToCollectionModal`, `ContentLibraryPage`, `saveRoutes.js`, `collectionRoutes.js` | `saveController.js`, `saveService.js`, `collectionController.js`, `collectionService.js` | `Save.js`, `Collection.js`, `CollectionItem.js`, `Recipe.js`, `Post.js` |
| Follow | `ProfilePage`, `UserConnectionsModal`, `followRoutes.js` | `followController.js`, `followService.js`, `notification.service.js` | `Follow.js`, `User.js`, `Notification.js` |
| Meal Plan | `AddToPlanModal`, `PlanTodayView`, `PlanWeekView`, `mealPlan.route.js` | `mealPlan.controller.js`, `mealPlan.service.js`, `dateHelper.js` | `MealPlan.js`, `Recipe.js`, `User.js` |
| Upload | `ImageUploaderBox`, `CropImageModal`, `uploads.ts`, `uploadRoutes.js` | `uploadController.js`, `cloudinary.js` | Cloudinary, image file |
| Premium | `PremiumPage`, `PaymentSuccessPage`, `premiumRoutes.js`, `paymentRoutes.js`, `webhookRoutes.js` | `premiumController.js`, `paymentController.js`, `payosWebhookController.js`, `payos.js`, `premiumPlan.js` | `Subscription.js`, `User.js`, PayOS |
| Notification | `NotificationBell`, `NotificationDropdown`, `notification.route.js`, Socket.IO boundary | `notification.controller.js`, `notification.service.js`, `socketAuth.js`, `sockets/index.js` | `Notification.js`, `User.js` |
| Admin | `AdminCategoriesPage`, `AdminReportsPage`, `AdminDashboardPage`, admin/report/category routes | `categoryController.js`, `reportController.js`, `adminController.js` | `Category.js`, `Report.js`, `Post.js`, `Recipe.js`, `Comment.js`, `RecipeRating.js`, `User.js` |

## 3. Dữ liệu chi tiết từng use case

## UC01 - Đăng ký tài khoản

### 1. Mục tiêu nghiệp vụ

Tạo tài khoản người dùng bằng tên, email và mật khẩu; trả về token đăng nhập và thông tin user public.

### 2. Actor

* Guest
* MongoDB

### 3. Boundary

* Boundary: RegisterForm — file: `CooKink_Web/src/components/auth/RegisterForm.tsx` — vai trò: nhận dữ liệu form đăng ký.
* Boundary: AuthPage — file: `CooKink_Web/src/components/auth/AuthPage.tsx` — vai trò: gọi API đăng ký và xử lý kết quả.
* Boundary: Mobile register screen — file: `CooKink_Mobile/app/(auth)/register.tsx` — vai trò: màn hình đăng ký mobile.
* Boundary: Mobile auth service — file: `CooKink_Mobile/src/services/auth.ts` — vai trò: gọi `POST /auth/register`.
* Boundary: Auth Route — file: `CooKink_Backend/src/routes/authRoutes.js` — vai trò: định tuyến `POST /api/auth/register`.

### 4. Control

* Control: AuthController — file: `CooKink_Backend/src/controllers/authController.js` — hàm: `register` — vai trò: validate input, hash password, gọi user service, ký JWT, trả response.
* Control: UserService — file: `CooKink_Backend/src/services/userService.js` — hàm: `createUserProfile`, `reserveGeneratedUsername`, `reserveUsername`, `toPublicUser` — vai trò: kiểm tra email, tạo username, tạo user public.

### 5. Entity

* Entity: UserModel — file: `CooKink_Backend/src/models/User.js` — vai trò: lưu tài khoản user.
* Entity: UsernameModel — file: `CooKink_Backend/src/models/Username.js` — vai trò: giữ username duy nhất.
* Entity: MongoDB — vai trò: lưu collections users và usernames.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. Guest -> Boundary RegisterForm/AuthPage: Nhập `name`, `email`, `password` và submit.
2. Boundary AuthPage -> Boundary Auth Route: `POST /api/auth/register`.
3. Boundary Auth Route -> Control AuthController: `register(req,res)`.
4. Control AuthController -> Control bcrypt: `hash(password, 10)`.
5. Control AuthController -> Control UserService: `createUserProfile({displayName,email,passwordHash})`.
6. Control UserService -> Entity UserModel: `findOne({email})`.
7. Entity UserModel -> Entity MongoDB: query users by email.
8. Control UserService -> Entity UsernameModel: reserve generated username.
9. Control UserService -> Entity UserModel: `create(userPayload)`.
10. Control AuthController -> Control JWT: `signToken(user)`.
11. Control AuthController -> Boundary Auth Route: `201 {user, token}`.
12. Boundary AuthPage -> Guest: hiển thị đăng ký thành công hoặc đăng nhập vào app.

### 7. Nhánh điều kiện alt/else

* alt Thiếu trường bắt buộc: AuthController trả `400 {message:"Missing fields"}`.
* alt Email đã tồn tại: UserService ném `EMAIL_EXISTS`, AuthController trả `409 {message:"Email exists"}`.
* alt Lỗi server: AuthController trả `500 {message:"Register failed"}`.
* else Hợp lệ: tạo user, tạo token, trả `201`.

### 8. Activation bar cần thể hiện

* AuthPage: bắt đầu khi submit, kết thúc khi hiển thị kết quả.
* AuthController: bắt đầu khi route gọi `register`, kết thúc khi trả response.
* UserService: bắt đầu khi tạo profile, kết thúc khi trả user hoặc lỗi.
* UserModel/UsernameModel/MongoDB: active khi query/create.

### 9. Dữ liệu truyền qua lại

* Request: `{ name, email, password }`.
* Response success: `{ user, token }`.
* Response error: `{ message }`.
* User public gồm `_id`, `id`, `uid`, `role`, `displayName`, `name`, `username`, `avatarUrl`, `email`, `emailVerified`, `bio`, `stats`, `premium`, `createdAt`, `updatedAt`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC01 - Dang ky tai khoan
  actor G as "Actor: Guest"
  participant UI as "Boundary: RegisterForm/AuthPage"
  participant AR as "Boundary: Auth Route"
  participant AC as "Control: AuthController.register"
  participant US as "Control: UserService.createUserProfile"
  participant UM as "Entity: UserModel"
  participant UN as "Entity: UsernameModel"
  participant DB as "Entity: MongoDB"

  G->>+UI: Nhap name, email, password
  UI->>+AR: POST /api/auth/register
  AR->>+AC: register(req,res)
  AC->>AC: Validate fields va hash password
  AC->>+US: createUserProfile(data)
  US->>+UM: findOne({email})
  UM->>+DB: Query users by email
  DB-->>-UM: result
  UM-->>US: existingEmail or null
  alt Email da ton tai
    US-->>AC: EMAIL_EXISTS
    AC-->>AR: 409 Email exists
    AR-->>UI: Error response
    UI-->>G: Hien thi loi
  else Email hop le
    US->>+UN: reserveGeneratedUsername(uid)
    UN->>+DB: Insert username
    DB-->>-UN: result
    US->>+UM: create(userPayload)
    UM->>+DB: Insert user
    DB-->>-UM: created user
    UM-->>-US: user
    US-->>AC: user
    AC->>AC: signToken(user)
    AC-->>-AR: 201 {user, token}
    AR-->>-UI: {user, token}
    UI-->>-G: Dang ky thanh cong
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `authRoutes.js`, `authController.js`, `userService.js`, `User.js`, `Username.js`, `RegisterForm.tsx`, `AuthPage.tsx`, `CooKink_Mobile/src/services/auth.ts`.
* Phần chưa xác minh được: Không.

## UC02 - Đăng nhập

### 1. Mục tiêu nghiệp vụ

Xác thực email/mật khẩu, trả token JWT và thông tin user.

### 2. Actor

* Guest
* MongoDB

### 3. Boundary

* Boundary: LoginForm — file: `CooKink_Web/src/components/auth/LoginForm.tsx` — vai trò: nhận email/mật khẩu.
* Boundary: AuthPage — file: `CooKink_Web/src/components/auth/AuthPage.tsx` — vai trò: gọi API login.
* Boundary: Mobile login screen — file: `CooKink_Mobile/app/(auth)/login.tsx` — vai trò: form login mobile.
* Boundary: Auth Route — file: `CooKink_Backend/src/routes/authRoutes.js` — vai trò: định tuyến `POST /api/auth/login`.

### 4. Control

* Control: AuthController — file: `CooKink_Backend/src/controllers/authController.js` — hàm: `login` — vai trò: tìm user, so sánh mật khẩu, trả token.
* Control: UserService — file: `CooKink_Backend/src/services/userService.js` — hàm: `ensureUserHasUsername`, `toPublicUser` — vai trò: bảo đảm username và chuẩn hóa user.

### 5. Entity

* Entity: UserModel — file: `CooKink_Backend/src/models/User.js` — vai trò: truy vấn tài khoản.
* Entity: UsernameModel — file: `CooKink_Backend/src/models/Username.js` — vai trò: reserve username nếu user cũ thiếu username.
* Entity: MongoDB — vai trò: lưu users/usernames.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. Guest -> LoginForm/AuthPage: Nhập email và password.
2. AuthPage -> Auth Route: `POST /api/auth/login`.
3. Auth Route -> AuthController: `login(req,res)`.
4. AuthController -> UserModel: `findOne({email})`.
5. AuthController -> bcrypt: `compare(password, user.passwordHash)`.
6. AuthController -> UserService: `ensureUserHasUsername(user._id)`.
7. UserService -> UserModel/UsernameModel: kiểm tra/cập nhật username nếu cần.
8. AuthController -> JWT: `signToken(user)`.
9. AuthController -> AuthPage: `200 {user, token}`.

### 7. Nhánh điều kiện alt/else

* alt Thiếu email/password: trả `400 Missing fields`.
* alt Sai email hoặc mật khẩu: trả `401 Invalid credentials`.
* alt Lỗi server: trả `500 Login failed`.
* else Hợp lệ: trả token và user.

### 8. Activation bar cần thể hiện

* LoginForm/AuthPage: từ submit đến hiển thị kết quả.
* AuthController: từ nhận request đến trả response.
* UserModel: khi query user.
* UserService: khi ensure username.

### 9. Dữ liệu truyền qua lại

* Request: `{ email, password }`.
* Response success: `{ user, token }`.
* Response error: `{ message }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC02 - Dang nhap
  actor G as "Actor: Guest"
  participant UI as "Boundary: LoginForm/AuthPage"
  participant AR as "Boundary: Auth Route"
  participant AC as "Control: AuthController.login"
  participant US as "Control: UserService"
  participant UM as "Entity: UserModel"
  participant DB as "Entity: MongoDB"

  G->>+UI: Nhap email va password
  UI->>+AR: POST /api/auth/login
  AR->>+AC: login(req,res)
  AC->>+UM: findOne({email})
  UM->>+DB: Query user by email
  DB-->>-UM: user or null
  UM-->>AC: user or null
  alt Khong tim thay user
    AC-->>AR: 401 Invalid credentials
    AR-->>UI: Error response
    UI-->>G: Hien thi loi
  else Tim thay user
    AC->>AC: bcrypt.compare(password, hash)
    alt Mat khau sai
      AC-->>AR: 401 Invalid credentials
      AR-->>UI: Error response
      UI-->>G: Hien thi loi
    else Mat khau dung
      AC->>+US: ensureUserHasUsername(userId)
      US->>+UM: findById/update if needed
      UM->>+DB: Query or update user
      DB-->>-UM: result
      UM-->>-US: ensured user
      US-->>-AC: public user
      AC->>AC: signToken(user)
      AC-->>-AR: 200 {user, token}
      AR-->>-UI: {user, token}
      UI-->>-G: Dang nhap thanh cong
    end
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `authRoutes.js`, `authController.js`, `userService.js`, `User.js`, `LoginForm.tsx`, `AuthPage.tsx`, `CooKink_Mobile/src/services/auth.ts`.
* Phần chưa xác minh được: Không.

## UC03 - Quên mật khẩu / đặt lại mật khẩu

### 1. Mục tiêu nghiệp vụ

Cho phép user yêu cầu link đặt lại mật khẩu qua email và dùng token trong link để đổi mật khẩu mới.

### 2. Actor

* Guest
* SMTP Email Service
* MongoDB

### 3. Boundary

* Boundary: ForgotPasswordPage — file: `CooKink_Web/src/pages/auth/ForgotPasswordPage.tsx` — vai trò: nhập email quên mật khẩu.
* Boundary: ResetPasswordPage — file: `CooKink_Web/src/pages/auth/ResetPasswordPage.tsx` — vai trò: nhập token và mật khẩu mới.
* Boundary: Auth service client — file: `CooKink_Web/src/services/auth.ts` — vai trò: gọi `forgotPassword`, `resetPassword`.
* Boundary: Auth Route — file: `CooKink_Backend/src/routes/authRoutes.js` — vai trò: định tuyến `POST /forgot-password`, `POST /reset-password`.

### 4. Control

* Control: AuthController — file: `CooKink_Backend/src/controllers/authController.js` — hàm: `forgotPassword`, `resetPassword` — vai trò: tạo reset token, validate token, cập nhật password.
* Control: EmailService — file: `CooKink_Backend/src/services/email.service.js` — hàm: `sendPasswordResetEmail` — vai trò: gửi email reset link qua nodemailer.

### 5. Entity

* Entity: UserModel — file: `CooKink_Backend/src/models/User.js` — vai trò: lưu `passwordResetTokenHash`, `passwordResetExpires`, `passwordHash`, `passwordChangedAt`.
* Entity: MongoDB — vai trò: lưu user.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. Guest -> ForgotPasswordPage: Nhập email.
2. ForgotPasswordPage -> Auth Route: `POST /api/auth/forgot-password {email}`.
3. Auth Route -> AuthController: `forgotPassword(req,res)`.
4. AuthController -> UserModel: `findOne({email})`.
5. AuthController -> UserModel: nếu user tồn tại và emailVerified, lưu reset token hash và expires.
6. AuthController -> EmailService: `sendPasswordResetEmail({to, resetLink})`.
7. Guest -> ResetPasswordPage: Mở link reset có token.
8. ResetPasswordPage -> Auth Route: `POST /api/auth/reset-password {token,password,confirmPassword}`.
9. AuthController -> UserModel: tìm user theo `passwordResetTokenHash` và `passwordResetExpires > now`.
10. AuthController -> UserModel: cập nhật `passwordHash`, xóa reset token.

### 7. Nhánh điều kiện alt/else

* alt Email rỗng: trả `400 Email là bắt buộc`.
* alt Email không tồn tại hoặc chưa verify: trả `200` với thông báo chung, không tiết lộ tài khoản.
* alt SMTP lỗi: controller xóa token reset đã lưu; response hiện không trả chi tiết lỗi SMTP trong nhánh catch nội bộ.
* alt Token reset thiếu/sai/hết hạn: trả `400`.
* alt Password không đạt rule hoặc confirm không khớp: trả `400`.
* else Hợp lệ: password được hash và lưu.

### 8. Activation bar cần thể hiện

* ForgotPasswordPage/ResetPasswordPage: active trong lúc submit.
* AuthController: active khi xử lý request.
* EmailService: active khi gửi email.
* UserModel/MongoDB: active khi query/update.

### 9. Dữ liệu truyền qua lại

* Forgot request: `{ email }`.
* Reset request: `{ token, password, confirmPassword }`.
* Response: `{ message }`.
* User fields liên quan: `passwordResetTokenHash`, `passwordResetExpires`, `passwordHash`, `passwordChangedAt`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC03 - Quen va dat lai mat khau
  actor G as "Actor: Guest"
  participant FP as "Boundary: ForgotPasswordPage"
  participant RP as "Boundary: ResetPasswordPage"
  participant AR as "Boundary: Auth Route"
  participant AC as "Control: AuthController"
  participant ES as "Control: EmailService"
  participant UM as "Entity: UserModel"
  participant DB as "Entity: MongoDB"

  G->>+FP: Nhap email
  FP->>+AR: POST /api/auth/forgot-password
  AR->>+AC: forgotPassword(req,res)
  AC->>+UM: findOne({email})
  UM->>+DB: Query user
  DB-->>-UM: user or null
  UM-->>AC: user or null
  alt User khong ton tai hoac email chua xac thuc
    AC-->>AR: 200 generic message
    AR-->>FP: Generic response
    FP-->>-G: Thong bao kiem tra email
  else User hop le
    AC->>+UM: save reset token hash and expiry
    UM->>+DB: Update user
    DB-->>-UM: result
    UM-->>AC: saved
    AC->>+ES: sendPasswordResetEmail(to, resetLink)
    ES-->>-AC: sent
    AC-->>-AR: 200 generic message
    AR-->>-FP: Generic response
    FP-->>G: Thong bao kiem tra email
  end

  G->>+RP: Nhap token va mat khau moi
  RP->>+AR: POST /api/auth/reset-password
  AR->>+AC: resetPassword(req,res)
  AC->>+UM: findOne({tokenHash, expires gt now})
  UM->>+DB: Query user by reset token
  DB-->>-UM: user or null
  alt Token khong hop le
    UM-->>AC: null
    AC-->>AR: 400 invalid token
    AR-->>RP: Error response
    RP-->>G: Hien thi loi
  else Token hop le
    UM-->>AC: user
    AC->>AC: Validate password va hash
    AC->>+UM: save new password and clear reset token
    UM->>+DB: Update user
    DB-->>-UM: result
    UM-->>-AC: saved
    AC-->>-AR: 200 success message
    AR-->>-RP: Success response
    RP-->>-G: Dat lai mat khau thanh cong
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao cho web reset link.
* File đã kiểm tra: `authRoutes.js`, `authController.js`, `email.service.js`, `User.js`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`, `CooKink_Web/src/services/auth.ts`.
* Phần chưa xác minh được: `forgotPasswordOtp`, `verifyResetOtp`, `resetPasswordOtp` có trong controller nhưng không thấy route trong `authRoutes.js`.

## UC04 - Xác thực email

### 1. Mục tiêu nghiệp vụ

Gửi OTP xác thực email cho user đã đăng nhập và xác nhận OTP để đặt `emailVerified=true`.

### 2. Actor

* User
* SMTP Email Service
* MongoDB

### 3. Boundary

* Boundary: EditProfilePage — file: `CooKink_Web/src/pages/user/EditProfilePage.tsx` — vai trò: gửi OTP và nhập OTP xác thực email.
* Boundary: ChangePasswordPage — file: `CooKink_Web/src/pages/auth/ChangePasswordPage.tsx` — vai trò: hỗ trợ verify email trước khi đổi mật khẩu.
* Boundary: Auth service client — file: `CooKink_Web/src/services/auth.ts` — vai trò: gọi `sendEmailVerification`, `verifyEmail`.
* Boundary: Auth Route — file: `CooKink_Backend/src/routes/authRoutes.js` — vai trò: định tuyến `/send-email-verification`, `/verify-email`.

### 4. Control

* Control: AuthController — file: `CooKink_Backend/src/controllers/authController.js` — hàm: `sendEmailVerification`, `verifyEmail` — vai trò: sinh OTP, hash OTP, xác minh OTP.
* Control: EmailService — file: `CooKink_Backend/src/services/email.service.js` — hàm: `sendEmailVerificationOtp` — vai trò: gửi OTP.

### 5. Entity

* Entity: UserModel — file: `CooKink_Backend/src/models/User.js` — vai trò: lưu `emailVerificationOtpHash`, `emailVerificationOtpExpires`, `emailVerified`, `emailVerifiedAt`.
* Entity: MongoDB — vai trò: lưu users.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> EditProfilePage: Bấm gửi mã xác thực.
2. EditProfilePage -> Auth Route: `POST /api/auth/send-email-verification` kèm token.
3. AuthController -> UserModel: `findById(userId)`.
4. AuthController -> UserModel: lưu OTP hash và expires.
5. AuthController -> EmailService: gửi OTP.
6. User -> EditProfilePage: Nhập OTP.
7. EditProfilePage -> Auth Route: `POST /api/auth/verify-email {otp}`.
8. AuthController -> UserModel: tìm user với hidden fields OTP.
9. AuthController -> UserModel: set `emailVerified=true`, `emailVerifiedAt`, clear OTP.

### 7. Nhánh điều kiện alt/else

* alt Thiếu token: trả `401 Missing token`.
* alt User không tồn tại: trả `404 User not found`.
* alt Email đã verify: trả `200`.
* alt OTP sai/hết hạn: trả `400`.
* else OTP hợp lệ: cập nhật user verified.

### 8. Activation bar cần thể hiện

* EditProfilePage/ChangePasswordPage: active khi user gửi OTP/verify.
* AuthController: active khi xử lý.
* EmailService: active khi gửi email.
* UserModel/MongoDB: active khi query/update.

### 9. Dữ liệu truyền qua lại

* Send request: header Authorization token.
* Verify request: `{ otp }`.
* Response success: `{ message }` hoặc `{ message, user }`.
* Response error: `{ message }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC04 - Xac thuc email
  actor U as "Actor: User"
  participant UI as "Boundary: EditProfilePage"
  participant AR as "Boundary: Auth Route"
  participant AC as "Control: AuthController"
  participant ES as "Control: EmailService"
  participant UM as "Entity: UserModel"
  participant DB as "Entity: MongoDB"

  U->>+UI: Bam gui OTP xac thuc email
  UI->>+AR: POST /api/auth/send-email-verification
  AR->>+AC: sendEmailVerification(req,res)
  AC->>+UM: findById(userId)
  UM->>+DB: Query user
  DB-->>-UM: user
  alt Email da xac thuc
    UM-->>AC: verified user
    AC-->>AR: 200 already verified
    AR-->>UI: Response
    UI-->>U: Hien thi thong bao
  else Can gui OTP
    UM-->>AC: user
    AC->>+UM: save otpHash and expires
    UM->>+DB: Update user
    DB-->>-UM: result
    UM-->>AC: saved
    AC->>+ES: sendEmailVerificationOtp(to, otp)
    ES-->>-AC: sent
    AC-->>-AR: 200 OTP sent
    AR-->>-UI: Response
    UI-->>U: Yeu cau nhap OTP
  end

  U->>+UI: Nhap OTP
  UI->>+AR: POST /api/auth/verify-email
  AR->>+AC: verifyEmail(req,res)
  AC->>+UM: findById(userId).select(otp fields)
  UM->>+DB: Query user
  DB-->>-UM: user
  alt OTP sai hoac het han
    UM-->>AC: user with invalid OTP
    AC-->>AR: 400 invalid OTP
    AR-->>UI: Error response
    UI-->>U: Hien thi loi
  else OTP hop le
    UM-->>AC: user with valid OTP
    AC->>+UM: set emailVerified true and clear OTP
    UM->>+DB: Update user
    DB-->>-UM: result
    UM-->>-AC: verified user
    AC-->>-AR: 200 {message, user}
    AR-->>-UI: Success response
    UI-->>-U: Xac thuc thanh cong
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `authRoutes.js`, `authController.js`, `email.service.js`, `User.js`, `EditProfilePage.tsx`, `ChangePasswordPage.tsx`, `CooKink_Web/src/services/auth.ts`.
* Phần chưa xác minh được: Không.

## UC05 - Tạo công thức nấu ăn

### 1. Mục tiêu nghiệp vụ

Cho phép user tạo công thức mới, có thể là nháp hoặc công khai; validate danh mục, giới hạn ảnh theo Premium và tự phân loại bằng AI nếu công khai mà chưa chọn danh mục.

### 2. Actor

* User
* Cloudinary nếu có upload ảnh trước khi lưu
* Dịch vụ AI nếu auto-classification chạy
* MongoDB

### 3. Boundary

* Boundary: CreateRecipePage — file: `CooKink_Web/src/pages/recipe/CreateRecipePage.tsx` — vai trò: màn hình tạo công thức.
* Boundary: ImageUploaderBox/CropImageModal — file: `CooKink_Web/src/components/create-recipe/` — vai trò: chọn/crop/upload ảnh.
* Boundary: Recipe client service — file: `CooKink_Web/src/services/recipes.ts` — vai trò: gọi `createRecipe`.
* Boundary: Recipe Route — file: `CooKink_Backend/src/routes/recipeRoutes.js` — vai trò: định tuyến `POST /api/recipes`.

### 4. Control

* Control: RecipeController — file: `CooKink_Backend/src/controllers/recipeController.js` — hàm: `createRecipe` — vai trò: normalize payload, validate categories, validate image limit, save recipe.
* Control: ShortIdUtils — file: `CooKink_Backend/src/utils/shortIdUtils.js` — hàm: `generateUniqueRecipeShortId` — vai trò: tạo mã ngắn.
* Control: RecipeCategoryClassificationService — file: `CooKink_Backend/src/services/recipeCategoryClassificationService.js` — hàm: `classifyAndSaveRecipeCategories` — vai trò: phân loại category bằng AI sau khi publish.

### 5. Entity

* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js` — vai trò: lưu công thức.
* Entity: UserModel — file: `CooKink_Backend/src/models/User.js` — vai trò: kiểm tra trạng thái Premium.
* Entity: CategoryModel — file: `CooKink_Backend/src/models/Category.js` — vai trò: validate category hoặc auto-classify.
* Entity: MongoDB — vai trò: lưu recipes/users/categories.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> CreateRecipePage: Nhập title, description, servings, cookTimeMin, ingredients, steps, categories, images, isPublic.
2. CreateRecipePage -> Recipe Route: `POST /api/recipes`.
3. Recipe Route -> RecipeController: `createRecipe(req,res)`.
4. RecipeController -> CategoryModel: nếu có categories, kiểm tra category active.
5. RecipeController -> ShortIdUtils: tạo shortId.
6. RecipeController -> UserModel: lấy premium để kiểm tra giới hạn ảnh.
7. RecipeController -> RecipeModel: `save()`.
8. RecipeController -> RecipeCategoryClassificationService: nếu `isPublic=true` và chưa có categories, gọi auto-classify bất đồng bộ.
9. RecipeController -> CreateRecipePage: trả `201 recipe`.

### 7. Nhánh điều kiện alt/else

* alt Category invalid/inactive/deleted: trả `400`.
* alt Vượt giới hạn ảnh: trả `400`.
* alt `isPublic=false`: clear publish fields, lưu nháp.
* alt `isPublic=true`: set `publishedAt`, `saveCount`, `averageRating`, `ratingCount`.
* alt Public và không có category: chạy auto-classification bằng AI.

### 8. Activation bar cần thể hiện

* CreateRecipePage: active từ submit đến nhận kết quả.
* RecipeController: active trong toàn bộ xử lý create.
* CategoryModel/UserModel/RecipeModel: active khi query/save.
* RecipeCategoryClassificationService: active sau khi recipe được lưu public.

### 9. Dữ liệu truyền qua lại

* Request: `{ title, description, coverImageUrl, images, servings, cookTimeMin, ingredientItems, steps, tags, isPublic, categories }`.
* Response success: recipe object sau khi attach difficulty.
* Response error: `{ message }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC05 - Tao cong thuc nau an
  actor U as "Actor: User"
  participant UI as "Boundary: CreateRecipePage"
  participant RR as "Boundary: Recipe Route"
  participant RC as "Control: RecipeController.createRecipe"
  participant CAT as "Entity: CategoryModel"
  participant USER as "Entity: UserModel"
  participant REC as "Entity: RecipeModel"
  participant AI as "Control: RecipeCategoryClassificationService"
  participant DB as "Entity: MongoDB"

  U->>+UI: Nhap thong tin cong thuc va submit
  UI->>+RR: POST /api/recipes
  RR->>+RC: createRecipe(req,res)
  opt Co categories
    RC->>+CAT: validateCategories(categoryIds)
    CAT->>+DB: Query active categories
    DB-->>-CAT: categories
    CAT-->>RC: valid ids or error
  end
  RC->>RC: normalize servings, ingredients, tags
  RC->>+USER: findById(userId).select(premium)
  USER->>+DB: Query user premium
  DB-->>-USER: user
  USER-->>RC: premium info
  RC->>RC: validateRecipeImages(payload, isPremium)
  RC->>+REC: save recipe
  REC->>+DB: Insert recipe
  DB-->>-REC: created recipe
  REC-->>RC: recipe
  opt Public va chua co categories
    RC->>+AI: classifyAndSaveRecipeCategories(recipeId)
    AI-->>-RC: async started
  end
  RC-->>-RR: 201 recipe
  RR-->>-UI: recipe
  UI-->>-U: Tao cong thuc thanh cong
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `CreateRecipePage.tsx`, `recipes.ts`, `recipeRoutes.js`, `recipeController.js`, `Recipe.js`, `Category.js`, `User.js`, `recipeCategoryClassificationService.js`.
* Phần chưa xác minh được: Chi tiết UI editor rất lớn; flow submit chính đã xác minh.

## UC06 - Chỉnh sửa công thức

### 1. Mục tiêu nghiệp vụ

Cho phép chủ sở hữu sửa nội dung công thức, danh mục, ảnh, trạng thái public/private.

### 2. Actor

* User
* MongoDB
* Dịch vụ AI nếu public recipe cần auto-classification

### 3. Boundary

* Boundary: CreateRecipePage edit mode — file: `CooKink_Web/src/pages/recipe/CreateRecipePage.tsx` — vai trò: form chỉnh sửa công thức.
* Boundary: Recipe client service — file: `CooKink_Web/src/services/recipes.ts` — vai trò: gọi `updateRecipe`.
* Boundary: Recipe Route — file: `CooKink_Backend/src/routes/recipeRoutes.js` — vai trò: định tuyến `PUT /api/recipes/:id`.

### 4. Control

* Control: RecipeController — file: `CooKink_Backend/src/controllers/recipeController.js` — hàm: `updateRecipe` — vai trò: kiểm tra ownership, normalize, validate và lưu.
* Control: RecipeCategoryClassificationService — file: `CooKink_Backend/src/services/recipeCategoryClassificationService.js` — hàm: `classifyAndSaveRecipeCategories`.

### 5. Entity

* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js` — vai trò: truy vấn và cập nhật recipe.
* Entity: UserModel — file: `CooKink_Backend/src/models/User.js` — vai trò: lấy premium.
* Entity: CategoryModel — file: `CooKink_Backend/src/models/Category.js` — vai trò: validate categories.
* Entity: MongoDB — vai trò: lưu recipe.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> CreateRecipePage: Mở recipe edit và submit thay đổi.
2. CreateRecipePage -> Recipe Route: `PUT /api/recipes/:id`.
3. RecipeController -> RecipeModel: `findById(id)`.
4. RecipeController: kiểm tra recipe tồn tại, chưa deleted và owner đúng.
5. RecipeController -> CategoryModel: validate categories nếu payload có categories.
6. RecipeController -> UserModel: lấy premium để validate image limit.
7. RecipeController -> RecipeModel: `save()`.
8. RecipeController -> AI category service nếu public, không category, chưa auto-classified.
9. RecipeController -> UI: trả recipe đã cập nhật.

### 7. Nhánh điều kiện alt/else

* alt Invalid recipe id: `400`.
* alt Không tìm thấy/deleted: `404`.
* alt Không phải owner: `403`.
* alt Category invalid: `400`.
* alt Vượt giới hạn ảnh: `400`.
* else Thành công: trả `200 recipe`.

### 8. Activation bar cần thể hiện

* CreateRecipePage active khi submit.
* RecipeController active khi xử lý update.
* RecipeModel active khi find/save.
* CategoryModel/UserModel active khi query.

### 9. Dữ liệu truyền qua lại

* Request: các field mutable gồm `title`, `description`, `ingredientItems`, `steps`, `coverImageUrl`, `images`, `servings`, `cookTimeMin`, `tags`, `isPublic`, `categories`.
* Response success: recipe object.
* Response error: `{ message }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC06 - Chinh sua cong thuc
  actor U as "Actor: User"
  participant UI as "Boundary: CreateRecipePage edit"
  participant RR as "Boundary: Recipe Route"
  participant RC as "Control: RecipeController.updateRecipe"
  participant REC as "Entity: RecipeModel"
  participant CAT as "Entity: CategoryModel"
  participant USER as "Entity: UserModel"
  participant DB as "Entity: MongoDB"

  U->>+UI: Sua thong tin va submit
  UI->>+RR: PUT /api/recipes/:id
  RR->>+RC: updateRecipe(req,res)
  RC->>+REC: findById(id)
  REC->>+DB: Query recipe
  DB-->>-REC: recipe or null
  alt Khong ton tai hoac khong co quyen
    REC-->>RC: null or owner mismatch
    RC-->>RR: 404 or 403
    RR-->>UI: Error response
    UI-->>U: Hien thi loi
  else Hop le
    REC-->>RC: recipe
    opt Co categories
      RC->>+CAT: validateCategories(ids)
      CAT->>+DB: Query active categories
      DB-->>-CAT: result
      CAT-->>RC: valid ids
    end
    RC->>+USER: findById(userId).select(premium)
    USER->>+DB: Query user
    DB-->>-USER: user
    USER-->>RC: premium info
    RC->>RC: normalize and validate image limits
    RC->>+REC: save updated recipe
    REC->>+DB: Update recipe
    DB-->>-REC: result
    REC-->>-RC: updated recipe
    RC-->>-RR: 200 recipe
    RR-->>-UI: recipe
    UI-->>-U: Cap nhat thanh cong
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `CreateRecipePage.tsx`, `recipes.ts`, `recipeRoutes.js`, `recipeController.js`, `Recipe.js`, `Category.js`, `User.js`.
* Phần chưa xác minh được: Không.

## UC07 - Xóa công thức

### 1. Mục tiêu nghiệp vụ

Chủ sở hữu xóa mềm công thức để nội dung không còn public và không xuất hiện như nội dung active.

### 2. Actor

* User
* MongoDB

### 3. Boundary

* Boundary: RecipeDetailPage/CreateRecipePage/RecipeCard — file: `CooKink_Web/src/pages/recipe/RecipeDetailPage.tsx`, `CooKink_Web/src/components/recipe/RecipeCard.tsx` — vai trò: nơi user kích hoạt delete.
* Boundary: Recipe client service — file: `CooKink_Web/src/services/recipes.ts` — vai trò: gọi `deleteRecipe`.
* Boundary: Recipe Route — file: `CooKink_Backend/src/routes/recipeRoutes.js` — vai trò: định tuyến `DELETE /api/recipes/:id`.

### 4. Control

* Control: RecipeController — file: `CooKink_Backend/src/controllers/recipeController.js` — hàm: `deleteRecipe` — vai trò: kiểm tra id, owner và soft delete.

### 5. Entity

* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js` — vai trò: cập nhật `isDeleted`, `contentStatus`, `isPublic`.
* Entity: MongoDB — vai trò: lưu recipe.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> UI: Bấm xóa công thức.
2. UI -> Recipe Route: `DELETE /api/recipes/:id`.
3. RecipeController -> RecipeModel: `findById(id)`.
4. RecipeController: kiểm tra recipe tồn tại và owner.
5. RecipeController -> RecipeModel: set `isDeleted=true`, `contentStatus='deleted'`, `isPublic=false`, save.
6. RecipeController -> UI: `200 {deleted:true, mode:'soft', recipeId:id}`.

### 7. Nhánh điều kiện alt/else

* alt Invalid id: `400`.
* alt Recipe không tồn tại/deleted: `404`.
* alt Không phải owner: `403`.
* else Thành công: soft delete.

### 8. Activation bar cần thể hiện

* UI active khi xác nhận delete.
* RecipeController active khi xử lý delete.
* RecipeModel/MongoDB active khi find/save.

### 9. Dữ liệu truyền qua lại

* Request: `id` path param, Authorization token.
* Response success: `{ deleted: true, mode: "soft", recipeId }`.
* Response error: `{ message }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC07 - Xoa cong thuc
  actor U as "Actor: User"
  participant UI as "Boundary: Recipe UI"
  participant RR as "Boundary: Recipe Route"
  participant RC as "Control: RecipeController.deleteRecipe"
  participant REC as "Entity: RecipeModel"
  participant DB as "Entity: MongoDB"

  U->>+UI: Xac nhan xoa cong thuc
  UI->>+RR: DELETE /api/recipes/:id
  RR->>+RC: deleteRecipe(req,res)
  RC->>+REC: findById(id)
  REC->>+DB: Query recipe
  DB-->>-REC: recipe or null
  alt Khong ton tai hoac khong co quyen
    REC-->>RC: null or owner mismatch
    RC-->>RR: 404 or 403
    RR-->>UI: Error response
    UI-->>U: Hien thi loi
  else Hop le
    REC-->>RC: recipe
    RC->>+REC: set isDeleted, contentStatus, isPublic
    REC->>+DB: Update recipe
    DB-->>-REC: result
    REC-->>-RC: saved
    RC-->>-RR: 200 deleted soft
    RR-->>-UI: Delete result
    UI-->>-U: Da xoa cong thuc
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `recipeRoutes.js`, `recipeController.js`, `Recipe.js`, `recipes.ts`, `RecipeDetailPage.tsx`, `RecipeCard.tsx`.
* Phần chưa xác minh được: Không.

## UC08 - Xem chi tiết công thức

### 1. Mục tiêu nghiệp vụ

Hiển thị chi tiết công thức, author, category, viewer rating; ghi nhận lịch sử xem cho user đăng nhập và tăng view count qua endpoint track view.

### 2. Actor

* Guest
* User
* MongoDB

### 3. Boundary

* Boundary: RecipeDetailPage — file: `CooKink_Web/src/pages/recipe/RecipeDetailPage.tsx` — vai trò: tải detail, rating và track view.
* Boundary: Mobile recipe detail — file: `CooKink_Mobile/app/recipe/[id].tsx` — vai trò: detail recipe mobile.
* Boundary: Recipe Route — file: `CooKink_Backend/src/routes/recipeRoutes.js` — vai trò: định tuyến `GET /api/recipes/:id`, `POST /api/recipes/:id/view`, `GET /api/recipes/:id/ratings`.

### 4. Control

* Control: RecipeController — file: `CooKink_Backend/src/controllers/recipeController.js` — hàm: `getRecipe` — vai trò: tìm recipe bằng id/shortId, kiểm tra quyền xem.
* Control: RecipeRatingController — file: `CooKink_Backend/src/controllers/recipeRatingController.js` — hàm: `listRecipeRatingsHandler` — vai trò: tải ratings.
* Control: ViewController — file: `CooKink_Backend/src/controllers/viewController.js` — hàm: `trackRecipeViewHandler` — vai trò: tăng view count.
* Control: ViewHistoryService — file: `CooKink_Backend/src/services/viewHistoryService.js` — hàm: `recordViewHistory` — vai trò: lưu lịch sử xem cho user.

### 5. Entity

* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js`.
* Entity: RecipeRatingModel — file: `CooKink_Backend/src/models/RecipeRating.js`.
* Entity: ViewHistoryModel — file: `CooKink_Backend/src/models/ViewHistory.js`.
* Entity: ViewEventModel — file: `CooKink_Backend/src/models/ViewEvent.js`.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User/Guest -> RecipeDetailPage: mở URL recipe.
2. RecipeDetailPage -> Recipe Route: `GET /api/recipes/:id`.
3. RecipeController -> RecipeModel: tìm recipe bằng objectId hoặc shortId.
4. RecipeController: kiểm tra recipe không deleted và quyền xem private.
5. RecipeController -> RecipeRatingModel: nếu có user, tìm viewerRating.
6. RecipeController -> ViewHistoryService: nếu có user, lưu lịch sử xem bất đồng bộ.
7. RecipeDetailPage -> Recipe Route: `POST /api/recipes/:id/view`.
8. ViewController -> ViewService: track view.
9. RecipeDetailPage -> Recipe Route: `GET /api/recipes/:id/ratings`.

### 7. Nhánh điều kiện alt/else

* alt Recipe không tồn tại/deleted: `404`.
* alt Recipe private và viewer không phải owner: `403`.
* alt Guest: không có viewerRating và không record view history, nhưng vẫn có thể track view.
* else User: có viewerRating và record view history.

### 8. Activation bar cần thể hiện

* RecipeDetailPage active khi mount/loading.
* RecipeController active khi get detail.
* ViewController/ViewService active khi track view.
* RecipeModel/Rating/ViewHistory/ViewEvent active khi query/write.

### 9. Dữ liệu truyền qua lại

* Request: `id` path param, optional Authorization token.
* Response recipe: recipe object có author/category/difficulty/viewerRating nếu có.
* Track view response: `{ counted, viewCount }`.
* Ratings response: `{ data, pagination }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC08 - Xem chi tiet cong thuc
  actor A as "Actor: Guest/User"
  participant UI as "Boundary: RecipeDetailPage"
  participant RR as "Boundary: Recipe Route"
  participant RC as "Control: RecipeController.getRecipe"
  participant VC as "Control: ViewController.trackRecipeView"
  participant REC as "Entity: RecipeModel"
  participant RATE as "Entity: RecipeRatingModel"
  participant VH as "Entity: ViewHistoryModel"
  participant DB as "Entity: MongoDB"

  A->>+UI: Mo trang chi tiet cong thuc
  UI->>+RR: GET /api/recipes/:id
  RR->>+RC: getRecipe(req,res)
  RC->>+REC: findRecipeByIdentifier(id)
  REC->>+DB: Query recipe
  DB-->>-REC: recipe or null
  alt Khong tim thay hoac bi cam xem
    REC-->>RC: null or forbidden
    RC-->>RR: 404 or 403
    RR-->>UI: Error response
    UI-->>A: Hien thi loi
  else Xem duoc
    REC-->>RC: recipe
    opt User da dang nhap
      RC->>+RATE: find viewer rating
      RATE->>+DB: Query rating
      DB-->>-RATE: viewerRating
      RATE-->>RC: rating
      RC->>+VH: recordViewHistory(userId, recipeId)
      VH->>+DB: Upsert view history
      DB-->>-VH: result
      VH-->>RC: async result
    end
    RC-->>-RR: 200 recipe
    RR-->>-UI: recipe
    UI->>+RR: POST /api/recipes/:id/view
    RR->>+VC: trackRecipeViewHandler(req,res)
    VC->>+REC: increment view if counted
    REC->>+DB: Update view count
    DB-->>-REC: result
    REC-->>-VC: viewCount
    VC-->>-RR: {counted, viewCount}
    RR-->>-UI: View result
    UI-->>-A: Hien thi chi tiet cong thuc
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `RecipeDetailPage.tsx`, `CooKink_Mobile/app/recipe/[id].tsx`, `recipeRoutes.js`, `recipeController.js`, `viewController.js`, `viewHistoryService.js`, `Recipe.js`, `RecipeRating.js`, `ViewHistory.js`, `ViewEvent.js`.
* Phần chưa xác minh được: Không.

## UC09 - Tìm kiếm công thức

### 1. Mục tiêu nghiệp vụ

Tìm công thức public theo từ khóa, thời gian nấu, tags, danh mục hoặc nguyên liệu.

### 2. Actor

* Guest
* User
* MongoDB

### 3. Boundary

* Boundary: SearchPage — file: `CooKink_Web/src/pages/feed/SearchPage.tsx` — vai trò: giao diện tìm kiếm.
* Boundary: Search service — file: `CooKink_Web/src/services/searchService.ts` — vai trò: gọi `listRecipes`, map dữ liệu search.
* Boundary: Recipe Route — file: `CooKink_Backend/src/routes/recipeRoutes.js` — vai trò: `GET /api/recipes`.

### 4. Control

* Control: RecipeController — file: `CooKink_Backend/src/controllers/recipeController.js` — hàm: `listRecipes` — vai trò: build filter search, pagination.
* Control: Pagination utils — file: `CooKink_Backend/src/utils/pagination.js` — vai trò: normalize pagination/cursor.

### 5. Entity

* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js`.
* Entity: CategoryModel — file: `CooKink_Backend/src/models/Category.js` — vai trò: tìm category match tên khi search.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User/Guest -> SearchPage: nhập keyword/filter.
2. SearchPage -> SearchService: `searchRecipes(params)`.
3. SearchService -> Recipe Route: `GET /api/recipes?search=...`.
4. RecipeController -> CategoryModel: nếu có query, tìm category name match.
5. RecipeController -> RecipeModel: query public active recipes theo filter.
6. RecipeController -> SearchService/SearchPage: trả list hoặc pagination.

### 7. Nhánh điều kiện alt/else

* alt Search là shortId 9 số: filter theo `shortId`.
* alt Search text: filter theo title/description/category.
* alt Có cookTimeMin/tags/include/excludeIngredients: thêm filter tương ứng.
* alt Có page/limit/cursor: trả pagination tương ứng.

### 8. Activation bar cần thể hiện

* SearchPage active khi user tìm kiếm.
* SearchService active khi gọi API và map dữ liệu.
* RecipeController active khi build filter.
* CategoryModel/RecipeModel active khi query.

### 9. Dữ liệu truyền qua lại

* Query params: `search`, `cookTimeMin`, `tags`, `includeIngredients`, `excludeIngredients`, `page`, `limit`, `cursor`.
* Response: recipe array hoặc `{ data/items, pagination }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC09 - Tim kiem cong thuc
  actor A as "Actor: Guest/User"
  participant UI as "Boundary: SearchPage"
  participant SS as "Control: SearchService"
  participant RR as "Boundary: Recipe Route"
  participant RC as "Control: RecipeController.listRecipes"
  participant CAT as "Entity: CategoryModel"
  participant REC as "Entity: RecipeModel"
  participant DB as "Entity: MongoDB"

  A->>+UI: Nhap tu khoa va bo loc
  UI->>+SS: searchRecipes(params)
  SS->>+RR: GET /api/recipes
  RR->>+RC: listRecipes(req,res)
  opt Co search text
    RC->>+CAT: find category by name
    CAT->>+DB: Query active categories
    DB-->>-CAT: categories
    CAT-->>RC: category ids
  end
  RC->>+REC: find(activeFilter)
  REC->>+DB: Query recipes
  DB-->>-REC: recipes
  REC-->>-RC: recipe list
  RC-->>-RR: 200 recipes
  RR-->>-SS: API response
  SS-->>-UI: mapped search results
  UI-->>-A: Hien thi ket qua
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `SearchPage.tsx`, `searchService.ts`, `recipes.ts`, `recipeRoutes.js`, `recipeController.js`, `Recipe.js`, `Category.js`.
* Phần chưa xác minh được: Không.

## UC10 - Lưu công thức vào bộ sưu tập

### 1. Mục tiêu nghiệp vụ

Lưu công thức vào một hoặc nhiều collection cá nhân, đồng bộ collection và tạo bản ghi save nếu cần.

### 2. Actor

* User
* MongoDB

### 3. Boundary

* Boundary: SaveToCollectionModal — file: `CooKink_Web/src/components/collection/SaveToCollectionModal.tsx` — vai trò: chọn collection để lưu.
* Boundary: Collection client service — file: `CooKink_Web/src/services/collections.ts` — vai trò: gọi list/create/add/sync collection.
* Boundary: Save client service — file: `CooKink_Web/src/services/saves.ts` — vai trò: toggle save nhanh.
* Boundary: Collection Route — file: `CooKink_Backend/src/routes/collectionRoutes.js` — vai trò: định tuyến collection APIs.
* Boundary: Save Route — file: `CooKink_Backend/src/routes/saveRoutes.js` — vai trò: định tuyến save APIs.

### 4. Control

* Control: CollectionController — file: `CooKink_Backend/src/controllers/collectionController.js` — hàm: `syncTargetCollectionsHandler`, `addTargetToCollectionsHandler` — vai trò: nhận request lưu vào collection.
* Control: CollectionService — file: `CooKink_Backend/src/services/collectionService.js` — hàm: `syncTargetCollections`, `addTargetToCollections`, `ensureTargetCanBeSaved`.
* Control: SaveController/SaveService — file: `CooKink_Backend/src/controllers/saveController.js`, `CooKink_Backend/src/services/saveService.js` — hàm: `toggleSave` — vai trò: lưu/bỏ lưu nhanh.

### 5. Entity

* Entity: CollectionModel — file: `CooKink_Backend/src/models/Collection.js`.
* Entity: CollectionItemModel — file: `CooKink_Backend/src/models/CollectionItem.js`.
* Entity: SaveModel — file: `CooKink_Backend/src/models/Save.js`.
* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js`.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> SaveToCollectionModal: chọn collection và lưu.
2. Modal -> Collection Route: `PATCH /api/collections/items/sync` với `targetType='recipe'`, `targetId`, `collectionIds`.
3. CollectionController -> CollectionService: `syncTargetCollections(userId,targetType,targetId,collectionIds)`.
4. CollectionService -> RecipeModel: kiểm tra target tồn tại và có thể save.
5. CollectionService -> CollectionModel: kiểm tra các collection thuộc user và đúng type.
6. CollectionService -> SaveModel: tạo save nếu chưa có hoặc xóa save nếu collectionIds rỗng.
7. CollectionService -> CollectionItemModel: thêm/xóa collection items.
8. CollectionService -> RecipeModel: tăng/giảm `saveCount` nếu save thay đổi.
9. Controller -> UI: trả trạng thái `saved`, `addedCollectionIds`, `removedCollectionIds`.

### 7. Nhánh điều kiện alt/else

* alt Target invalid/not found/not public: trả lỗi `400/403/404`.
* alt Collection không thuộc user hoặc sai type: trả lỗi.
* alt `collectionIds` rỗng: remove khỏi toàn bộ collection và có thể xóa Save.
* else Có collectionIds: tạo Save nếu thiếu, sync item.

### 8. Activation bar cần thể hiện

* SaveToCollectionModal active khi user thao tác.
* CollectionController/CollectionService active khi sync.
* Recipe/Collection/CollectionItem/Save active khi query/write.

### 9. Dữ liệu truyền qua lại

* Request: `{ targetType: "recipe", targetId, collectionIds }`.
* Response: `{ saved, saveCreated, addedCollectionIds, removedCollectionIds }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC10 - Luu cong thuc vao bo suu tap
  actor U as "Actor: User"
  participant UI as "Boundary: SaveToCollectionModal"
  participant CR as "Boundary: Collection Route"
  participant CC as "Control: CollectionController"
  participant CS as "Control: CollectionService"
  participant REC as "Entity: RecipeModel"
  participant COL as "Entity: CollectionModel"
  participant SAVE as "Entity: SaveModel"
  participant ITEM as "Entity: CollectionItemModel"
  participant DB as "Entity: MongoDB"

  U->>+UI: Chon collection de luu cong thuc
  UI->>+CR: PATCH /api/collections/items/sync
  CR->>+CC: syncTargetCollectionsHandler(req,res)
  CC->>+CS: syncTargetCollections(userId, targetType, targetId, collectionIds)
  CS->>+REC: ensureTargetCanBeSaved(recipeId)
  REC->>+DB: Query recipe
  DB-->>-REC: recipe
  CS->>+COL: find owned collections
  COL->>+DB: Query collections
  DB-->>-COL: collections
  alt Khong hop le
    COL-->>CS: invalid target or collection
    CS-->>CC: error
    CC-->>CR: 400 or 403 or 404
    CR-->>UI: Error response
    UI-->>U: Hien thi loi
  else Hop le
    COL-->>CS: valid collections
    CS->>+SAVE: createSaveIfMissing or deleteSave
    SAVE->>+DB: Insert or delete save
    DB-->>-SAVE: result
    SAVE-->>CS: save state
    CS->>+ITEM: create or remove collection items
    ITEM->>+DB: Update collection items
    DB-->>-ITEM: result
    ITEM-->>-CS: sync result
    CS-->>-CC: saved result
    CC-->>-CR: 200 result
    CR-->>-UI: saved result
    UI-->>-U: Cap nhat trang thai luu
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `SaveToCollectionModal.tsx`, `collections.ts`, `saves.ts`, `collectionRoutes.js`, `saveRoutes.js`, `collectionController.js`, `collectionService.js`, `saveService.js`, `Collection.js`, `CollectionItem.js`, `Save.js`, `Recipe.js`.
* Phần chưa xác minh được: Không.

## UC11 - Thích bài viết / thích đánh giá công thức

### 1. Mục tiêu nghiệp vụ

Toggle like cho bài viết hoặc đánh giá công thức. Source không có like trực tiếp cho công thức.

### 2. Actor

* User
* MongoDB

### 3. Boundary

* Boundary: PostActionBar/PostCard/PostDetailPage — file: `CooKink_Web/src/components/post/PostActionBar.tsx`, `CooKink_Web/src/components/post/PostCard.tsx`, `CooKink_Web/src/pages/post/PostDetailPage.tsx` — vai trò: nút like post.
* Boundary: RecipeRatingItemCard — file: `CooKink_Web/src/components/recipe/RecipeRatingItemCard.tsx` — vai trò: nút like rating.
* Boundary: Post Route — file: `CooKink_Backend/src/routes/postRoutes.js` — vai trò: `POST /api/posts/:id/like`.
* Boundary: Recipe Route — file: `CooKink_Backend/src/routes/recipeRoutes.js` — vai trò: `POST /api/recipes/:id/ratings/:ratingId/like`.

### 4. Control

* Control: PostLikeController — file: `CooKink_Backend/src/controllers/postLikeController.js` — hàm: `togglePostLikeHandler`.
* Control: PostLikeService — file: `CooKink_Backend/src/services/postLikeService.js` — hàm: `togglePostLike`.
* Control: LikeService — file: `CooKink_Backend/src/services/likeService.js` — hàm: `toggleLikeWithOptionalSession`.
* Control: RecipeRatingController — file: `CooKink_Backend/src/controllers/recipeRatingController.js` — hàm: `toggleRecipeRatingLikeHandler`.

### 5. Entity

* Entity: PostModel — file: `CooKink_Backend/src/models/Post.js`.
* Entity: RecipeRatingModel — file: `CooKink_Backend/src/models/RecipeRating.js`.
* Entity: LikeModel — file: `CooKink_Backend/src/models/Like.js`.
* Entity: NotificationModel — file: `CooKink_Backend/src/models/Notification.js`.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> PostActionBar: bấm like bài viết.
2. UI -> Post Route: `POST /api/posts/:id/like`.
3. PostLikeController -> PostLikeService: `togglePostLike(userId, postId)`.
4. PostLikeService -> PostModel: kiểm tra post tồn tại và có quyền xem.
5. PostLikeService -> LikeService: tạo hoặc xóa Like.
6. PostLikeService -> PostModel: tăng/giảm `likeCount`.
7. PostLikeService -> NotificationService: nếu like mới, tạo notification cho chủ bài viết.

### 7. Nhánh điều kiện alt/else

* alt Post không tồn tại/không được xem: trả `404`.
* alt Đã like: xóa Like, giảm likeCount.
* else Chưa like: tạo Like, tăng likeCount, có thể tạo notification.
* Phần chưa đủ: Không có endpoint like trực tiếp cho Recipe; chỉ có rating like.

### 8. Activation bar cần thể hiện

* UI active khi bấm nút.
* PostLikeController/PostLikeService/LikeService active khi toggle.
* PostModel/LikeModel active khi query/write.
* NotificationService active nếu like mới.

### 9. Dữ liệu truyền qua lại

* Request post like: `postId` từ path hoặc body.
* Response: `{ liked, likeCount }`.
* Like document: `{ targetType, targetId, userId }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC11 - Thich bai viet
  actor U as "Actor: User"
  participant UI as "Boundary: PostActionBar"
  participant PR as "Boundary: Post Route"
  participant PLC as "Control: PostLikeController"
  participant PLS as "Control: PostLikeService"
  participant LS as "Control: LikeService"
  participant POST as "Entity: PostModel"
  participant LIKE as "Entity: LikeModel"
  participant DB as "Entity: MongoDB"

  U->>+UI: Bam like hoac unlike bai viet
  UI->>+PR: POST /api/posts/:id/like
  PR->>+PLC: togglePostLikeHandler(req,res)
  PLC->>+PLS: togglePostLike(userId, postId)
  PLS->>+POST: findById(postId)
  POST->>+DB: Query post
  DB-->>-POST: post
  alt Post khong hop le
    POST-->>PLS: null or forbidden
    PLS-->>PLC: Post not found
    PLC-->>PR: 404
    PR-->>UI: Error response
    UI-->>U: Hien thi loi
  else Post hop le
    POST-->>PLS: post
    PLS->>+LS: toggleLikeWithOptionalSession(post)
    LS->>+LIKE: findOne or create/delete
    LIKE->>+DB: Read or write like
    DB-->>-LIKE: result
    LIKE-->>-LS: liked state
    LS-->>PLS: {liked, likeCount}
    PLS->>+POST: update likeCount
    POST->>+DB: Update post
    DB-->>-POST: result
    POST-->>-PLS: updated count
    PLS-->>-PLC: {liked, likeCount}
    PLC-->>-PR: 200 result
    PR-->>-UI: result
    UI-->>-U: Cap nhat nut like
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có cho post like và rating like; Không đủ cho like trực tiếp recipe.
* Độ tin cậy: Trung bình do tên use case gốc có "thích công thức" nhưng source không có endpoint này.
* File đã kiểm tra: `postRoutes.js`, `postLikeController.js`, `postLikeService.js`, `likeService.js`, `Like.js`, `Post.js`, `recipeRoutes.js`, `recipeRatingController.js`.
* Phần chưa xác minh được: Không có chức năng like recipe trực tiếp.

## UC12 - Đánh giá công thức

### 1. Mục tiêu nghiệp vụ

User thêm hoặc cập nhật đánh giá sao và nhận xét cho công thức; có thể xóa đánh giá.

### 2. Actor

* User
* MongoDB

### 3. Boundary

* Boundary: RecipeDetailPage — file: `CooKink_Web/src/pages/recipe/RecipeDetailPage.tsx` — vai trò: nhập rating/review.
* Boundary: RecipeRatingItemCard — file: `CooKink_Web/src/components/recipe/RecipeRatingItemCard.tsx` — vai trò: hiển thị, like, reply, report rating.
* Boundary: Recipe Route — file: `CooKink_Backend/src/routes/recipeRoutes.js` — vai trò: định tuyến rating endpoints.

### 4. Control

* Control: RecipeRatingController — file: `CooKink_Backend/src/controllers/recipeRatingController.js` — hàm: `upsertRecipeRatingHandler`, `deleteRecipeRatingHandler`, `listRecipeRatingsHandler`, `toggleRecipeRatingLikeHandler`, `createRecipeRatingReplyHandler`.
* Control: NotificationService — file: `CooKink_Backend/src/services/notification.service.js` — hàm: `notifyRecipeRated`, `notifyRatingReplied`.

### 5. Entity

* Entity: RecipeRatingModel — file: `CooKink_Backend/src/models/RecipeRating.js`.
* Entity: RecipeRatingReplyModel — file: `CooKink_Backend/src/models/RecipeRatingReply.js`.
* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js`.
* Entity: LikeModel — file: `CooKink_Backend/src/models/Like.js`.
* Entity: NotificationModel — file: `CooKink_Backend/src/models/Notification.js`.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> RecipeDetailPage: nhập rating và content.
2. RecipeDetailPage -> Recipe Route: `POST /api/recipes/:id/rating`.
3. RecipeRatingController -> RecipeModel: resolve recipe id.
4. RecipeRatingController -> RecipeRatingModel: create hoặc update rating theo userId + recipeId.
5. RecipeRatingController -> RecipeModel: cập nhật `averageRating`, `ratingCount`.
6. RecipeRatingController -> NotificationService: nếu rating mới, thông báo cho owner.
7. RecipeRatingController -> UI: trả rating summary.

### 7. Nhánh điều kiện alt/else

* alt Recipe invalid/not found: trả lỗi.
* alt User đã rating: update rating cũ.
* else Chưa rating: tạo rating mới và notify.
* Xóa rating dùng `DELETE /api/recipes/:id/rating`.

### 8. Activation bar cần thể hiện

* RecipeDetailPage active khi submit rating.
* RecipeRatingController active khi upsert/delete/list.
* RecipeRatingModel/RecipeModel active khi query/write.
* NotificationService active nếu rating mới.

### 9. Dữ liệu truyền qua lại

* Request: `{ rating, content }`.
* Response: `{ rating, averageRating, ratingCount }` với upsert; delete trả `{ removed, averageRating, ratingCount }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC12 - Danh gia cong thuc
  actor U as "Actor: User"
  participant UI as "Boundary: RecipeDetailPage"
  participant RR as "Boundary: Recipe Route"
  participant RC as "Control: RecipeRatingController"
  participant REC as "Entity: RecipeModel"
  participant RATE as "Entity: RecipeRatingModel"
  participant NOTI as "Control: NotificationService"
  participant DB as "Entity: MongoDB"

  U->>+UI: Gui so sao va nhan xet
  UI->>+RR: POST /api/recipes/:id/rating
  RR->>+RC: upsertRecipeRatingHandler(req,res)
  RC->>+REC: resolve recipe id
  REC->>+DB: Query recipe
  DB-->>-REC: recipe
  alt Recipe khong hop le
    REC-->>RC: null
    RC-->>RR: Error response
    RR-->>UI: Error response
    UI-->>U: Hien thi loi
  else Recipe hop le
    REC-->>RC: recipe
    RC->>+RATE: findOneAndUpdate or create
    RATE->>+DB: Upsert rating
    DB-->>-RATE: rating
    RATE-->>RC: rating and isNewRating
    RC->>+REC: update averageRating and ratingCount
    REC->>+DB: Update recipe rating summary
    DB-->>-REC: result
    REC-->>RC: summary
    opt Rating moi
      RC->>+NOTI: notifyRecipeRated(recipe, rating, sender)
      NOTI-->>-RC: notification result
    end
    RC-->>-RR: 200 rating summary
    RR-->>-UI: rating summary
    UI-->>-U: Cap nhat danh gia
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `recipeRoutes.js`, `recipeRatingController.js`, `RecipeRating.js`, `RecipeRatingReply.js`, `Recipe.js`, `RecipeDetailPage.tsx`, `RecipeRatingItemCard.tsx`.
* Phần chưa xác minh được: Không.

## UC13 - Bình luận / phản hồi bình luận bài đăng

### 1. Mục tiêu nghiệp vụ

User xem, thêm, sửa, xóa, reply hoặc like bình luận trong bài đăng.

### 2. Actor

* Guest cho xem bình luận
* User cho thêm/sửa/xóa/like/reply
* MongoDB

### 3. Boundary

* Boundary: CommentPanel/CommentInput/CommentItem — file: `CooKink_Web/src/components/post/` — vai trò: giao diện comment.
* Boundary: PostDetailPage — file: `CooKink_Web/src/pages/post/PostDetailPage.tsx` — vai trò: trang detail post.
* Boundary: Post Route — file: `CooKink_Backend/src/routes/postRoutes.js` — vai trò: comment endpoints dưới `/api/posts/:id/comments`.

### 4. Control

* Control: CommentController — file: `CooKink_Backend/src/controllers/commentController.js` — hàm: `createComment`, `updateComment`, `deleteComment`, `toggleLike`, `getPostComments`.
* Control: CommentService — file: `CooKink_Backend/src/services/commentService.js` — hàm tương ứng — vai trò: validate post, parent comment, quyền sửa/xóa, cập nhật counters.
* Control: NotificationService — file: `CooKink_Backend/src/services/notification.service.js` — hàm: `notifyPostCommented`, `notifyCommentReplied`.

### 5. Entity

* Entity: CommentModel — file: `CooKink_Backend/src/models/Comment.js`.
* Entity: PostModel — file: `CooKink_Backend/src/models/Post.js`.
* Entity: LikeModel — file: `CooKink_Backend/src/models/Like.js`.
* Entity: UserModel — file: `CooKink_Backend/src/models/User.js`.
* Entity: NotificationModel — file: `CooKink_Backend/src/models/Notification.js`.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> CommentInput: nhập content, có thể có `parentCommentId`.
2. UI -> Post Route: `POST /api/posts/:id/comments`.
3. CommentController -> CommentService: `createComment(postId,userId,content,parentCommentId)`.
4. CommentService -> PostModel: kiểm tra post tồn tại và quyền xem.
5. CommentService -> CommentModel: nếu reply, kiểm tra parent comment.
6. CommentService -> CommentModel: tạo comment.
7. CommentService -> PostModel: tăng `commentCount`.
8. CommentService -> NotificationService: tạo notification comment/reply.
9. Controller -> UI: trả comment mới.

### 7. Nhánh điều kiện alt/else

* alt Missing postId/content/commentId: `400`.
* alt Post not found/forbidden: `404`.
* alt Parent comment không tồn tại: `404`.
* alt Sửa/xóa comment không phải owner: `403`.
* alt Comment có replies khi xóa: soft delete; không có replies: hard delete.

### 8. Activation bar cần thể hiện

* Comment UI active khi submit.
* CommentController/CommentService active khi xử lý.
* PostModel/CommentModel/UserModel/LikeModel active khi query/write.
* NotificationService active khi tạo thông báo.

### 9. Dữ liệu truyền qua lại

* Create request: `{ content, parentCommentId? }`.
* Update request: `{ content }`.
* Toggle like response: `{ liked, likeCount, commentId }`.
* Delete response: `{ deleted, mode, commentId }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC13 - Binh luan va phan hoi bai dang
  actor U as "Actor: User"
  participant UI as "Boundary: CommentPanel"
  participant PR as "Boundary: Post Route"
  participant CC as "Control: CommentController"
  participant CS as "Control: CommentService"
  participant POST as "Entity: PostModel"
  participant COM as "Entity: CommentModel"
  participant NOTI as "Control: NotificationService"
  participant DB as "Entity: MongoDB"

  U->>+UI: Nhap binh luan hoac reply
  UI->>+PR: POST /api/posts/:id/comments
  PR->>+CC: createComment(req,res)
  CC->>+CS: createComment(postId, userId, content, parentCommentId)
  CS->>+POST: findById(postId)
  POST->>+DB: Query post
  DB-->>-POST: post
  alt Post khong hop le
    POST-->>CS: null or forbidden
    CS-->>CC: Post not found
    CC-->>PR: 404
    PR-->>UI: Error response
    UI-->>U: Hien thi loi
  else Post hop le
    POST-->>CS: post
    opt La reply
      CS->>+COM: findById(parentCommentId)
      COM->>+DB: Query parent comment
      DB-->>-COM: parent
      COM-->>CS: parent
    end
    CS->>+COM: create comment
    COM->>+DB: Insert comment
    DB-->>-COM: comment
    COM-->>CS: comment
    CS->>+POST: increment commentCount
    POST->>+DB: Update post
    DB-->>-POST: result
    POST-->>CS: updated
    CS->>+NOTI: notifyPostCommented or notifyCommentReplied
    NOTI-->>-CS: notification result
    CS-->>-CC: comment
    CC-->>-PR: 201 comment
    PR-->>-UI: comment
    UI-->>-U: Hien thi comment moi
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `postRoutes.js`, `commentController.js`, `commentService.js`, `Comment.js`, `Post.js`, `Like.js`, `CommentPanel.tsx`, `CommentInput.tsx`, `CommentItem.tsx`.
* Phần chưa xác minh được: Không có comment trực tiếp cho recipe; recipe dùng rating/reply rating.

## UC14 - Tạo bài viết cộng đồng

### 1. Mục tiêu nghiệp vụ

User tạo bài viết có nội dung, ảnh, công thức đính kèm, layout công thức và quyền hiển thị.

### 2. Actor

* User
* MongoDB
* Cloudinary nếu có upload ảnh trước khi tạo post

### 3. Boundary

* Boundary: CreatePostModal — file: `CooKink_Web/src/components/post/CreatePostModal.tsx` — vai trò: form tạo bài đăng.
* Boundary: Post client service — file: `CooKink_Web/src/services/posts.ts` — vai trò: gọi `createPost`.
* Boundary: Post Route — file: `CooKink_Backend/src/routes/postRoutes.js` — vai trò: định tuyến `POST /api/posts`.

### 4. Control

* Control: PostController — file: `CooKink_Backend/src/controllers/postController.js` — hàm: `createPostHandler` — vai trò: chuẩn hóa body và gọi service.
* Control: PostService — file: `CooKink_Backend/src/services/postService.js` — hàm: `createPost` — vai trò: validate recipe ownership, publish attached recipes, tạo post.

### 5. Entity

* Entity: PostModel — file: `CooKink_Backend/src/models/Post.js`.
* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js` — vai trò: kiểm tra recipe đính kèm thuộc user.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> CreatePostModal: nhập content, chọn ảnh, chọn recipeIds, layout, visibility.
2. UI -> Post Route: `POST /api/posts`.
3. PostController -> PostService: `createPost(authorId, content, images, recipeIds, recipeLayout, visibility)`.
4. PostService -> RecipeModel: nếu có recipeIds, kiểm tra thuộc user.
5. PostService -> RecipeModel: set attached recipes public nếu cần.
6. PostService -> PostModel: tạo post.
7. PostService -> PostModel: populate author và recipeIds.
8. Controller -> UI: trả post đã tạo.

### 7. Nhánh điều kiện alt/else

* alt Không có content/images/recipes: trả `400 Missing content or images or recipes`.
* alt Recipe ownership mismatch: trả `403`.
* alt Transaction không hỗ trợ: service fallback không transaction.
* else Thành công: tạo post.

### 8. Activation bar cần thể hiện

* CreatePostModal active khi submit.
* PostController/PostService active khi xử lý create.
* RecipeModel active khi validate attachments.
* PostModel active khi create/populate.

### 9. Dữ liệu truyền qua lại

* Request: `{ content, images, recipeIds, recipeLayout, visibility }`.
* Response: `PostItem`.
* Post fields: `authorId`, `content`, `images`, `recipeIds`, `recipeLayout`, `visibility`, `tags`, `isPublic`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC14 - Tao bai viet cong dong
  actor U as "Actor: User"
  participant UI as "Boundary: CreatePostModal"
  participant PR as "Boundary: Post Route"
  participant PC as "Control: PostController"
  participant PS as "Control: PostService"
  participant REC as "Entity: RecipeModel"
  participant POST as "Entity: PostModel"
  participant DB as "Entity: MongoDB"

  U->>+UI: Nhap noi dung va chon recipe anh
  UI->>+PR: POST /api/posts
  PR->>+PC: createPostHandler(req,res)
  PC->>+PS: createPost(authorId, content, images, recipeIds, layout, visibility)
  opt Co recipe dinh kem
    PS->>+REC: find recipes by ids and authorId
    REC->>+DB: Query recipes
    DB-->>-REC: recipes
    REC-->>PS: recipes
    PS->>+REC: update attached recipes public
    REC->>+DB: Update recipes
    DB-->>-REC: result
    REC-->>PS: updated
  end
  PS->>+POST: create(postPayload)
  POST->>+DB: Insert post
  DB-->>-POST: post
  POST-->>PS: created post
  PS->>+POST: populate author and recipes
  POST->>+DB: Query populated post
  DB-->>-POST: populated post
  POST-->>-PS: populated post
  PS-->>-PC: post
  PC-->>-PR: 201 post
  PR-->>-UI: post
  UI-->>-U: Tao bai dang thanh cong
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `CreatePostModal.tsx`, `posts.ts`, `postRoutes.js`, `postController.js`, `postService.js`, `Post.js`, `Recipe.js`.
* Phần chưa xác minh được: Không.

## UC15 - Theo dõi người dùng

### 1. Mục tiêu nghiệp vụ

User follow/unfollow người dùng khác, cập nhật số lượng follower/following/friend và có thể tạo notification.

### 2. Actor

* User
* MongoDB

### 3. Boundary

* Boundary: ProfilePage — file: `CooKink_Web/src/pages/user/ProfilePage.tsx` — vai trò: nút follow/unfollow và xem quan hệ.
* Boundary: UserConnectionsModal — file: `CooKink_Web/src/components/user/UserConnectionsModal.tsx` — vai trò: xem followers/following.
* Boundary: Follow client service — file: `CooKink_Web/src/services/follows.ts` — vai trò: gọi follow APIs.
* Boundary: Follow Route — file: `CooKink_Backend/src/routes/followRoutes.js` — vai trò: định tuyến `/api/follows/:userId`.

### 4. Control

* Control: FollowController — file: `CooKink_Backend/src/controllers/followController.js` — hàm: `followUser`, `unfollowUser`, `getRelationshipStatus`, `getFollowers`, `getFollowing`.
* Control: FollowService — file: `CooKink_Backend/src/services/followService.js` — hàm: `getRelationshipBetweenUsers`, `updateUserCounter`.
* Control: NotificationService — file: `CooKink_Backend/src/services/notification.service.js` — hàm: `notifyUserFollowed`.

### 5. Entity

* Entity: FollowModel — file: `CooKink_Backend/src/models/Follow.js`.
* Entity: UserModel — file: `CooKink_Backend/src/models/User.js`.
* Entity: NotificationModel — file: `CooKink_Backend/src/models/Notification.js`.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> ProfilePage: bấm follow.
2. ProfilePage -> Follow Route: `POST /api/follows/:userId`.
3. FollowController -> UserModel: kiểm tra target user tồn tại.
4. FollowController -> FollowModel: tìm follow hiện có.
5. FollowController -> FollowModel: create hoặc active lại follow.
6. FollowController -> FollowService: update counters.
7. FollowController -> FollowModel: kiểm tra follow back để xác định friend.
8. FollowController -> NotificationService: notify target user nếu follow mới.
9. Controller -> UI: trả relationship.

### 7. Nhánh điều kiện alt/else

* alt Follow chính mình: `400`.
* alt Target user không tồn tại: `404`.
* alt Đã follow active: trả `200` với relationship hiện tại.
* alt Target đang follow lại: cập nhật friend counters và `canMessage=true`.
* else Follow mới: tạo follow và notify.

### 8. Activation bar cần thể hiện

* ProfilePage active khi bấm follow.
* FollowController active trong request.
* FollowModel/UserModel active khi query/update.
* NotificationService active khi gửi notification.

### 9. Dữ liệu truyền qua lại

* Request: `userId` path param, Authorization token.
* Response: `{ success, message, relationship }`.
* Relationship: `{ isOwnProfile, isFollowing, isFollowedBy, isFriend, canMessage }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC15 - Theo doi nguoi dung
  actor U as "Actor: User"
  participant UI as "Boundary: ProfilePage"
  participant FR as "Boundary: Follow Route"
  participant FC as "Control: FollowController.followUser"
  participant FS as "Control: FollowService"
  participant USER as "Entity: UserModel"
  participant FOL as "Entity: FollowModel"
  participant NOTI as "Control: NotificationService"
  participant DB as "Entity: MongoDB"

  U->>+UI: Bam Follow
  UI->>+FR: POST /api/follows/:userId
  FR->>+FC: followUser(req,res)
  FC->>+USER: findById(targetUserId)
  USER->>+DB: Query target user
  DB-->>-USER: target user
  alt Target khong hop le
    USER-->>FC: null or self follow
    FC-->>FR: 400 or 404
    FR-->>UI: Error response
    UI-->>U: Hien thi loi
  else Hop le
    USER-->>FC: target user
    FC->>+FOL: findOne({follower, following})
    FOL->>+DB: Query follow
    DB-->>-FOL: follow or null
    FOL-->>FC: existing follow
    FC->>+FOL: create or reactivate follow
    FOL->>+DB: Write follow
    DB-->>-FOL: result
    FOL-->>FC: follow doc
    FC->>+FS: updateUserCounter()
    FS->>+USER: increment counters
    USER->>+DB: Update users
    DB-->>-USER: result
    USER-->>-FS: updated
    FS-->>FC: counters updated
    FC->>+NOTI: notifyUserFollowed()
    NOTI-->>-FC: notification result
    FC-->>-FR: 201 relationship
    FR-->>-UI: relationship
    UI-->>-U: Cap nhat trang thai follow
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `ProfilePage.tsx`, `UserConnectionsModal.tsx`, `follows.ts`, `followRoutes.js`, `followController.js`, `followService.js`, `Follow.js`, `User.js`.
* Phần chưa xác minh được: Không.

## UC16 - Quản lý kế hoạch bữa ăn

### 1. Mục tiêu nghiệp vụ

User thêm công thức vào kế hoạch hôm nay, xem hôm nay/tuần/tháng, dời lịch, đổi thứ tự và xóa item.

### 2. Actor

* User
* MongoDB

### 3. Boundary

* Boundary: AddToPlanModal — file: `CooKink_Mobile/src/components/recipe/AddToPlanModal.tsx` — vai trò: thêm recipe vào plan trên mobile.
* Boundary: RecipeDetailPage meal-plan action — file: `CooKink_Web/src/pages/recipe/RecipeDetailPage.tsx` — vai trò: gọi trạng thái meal plan và thao tác thêm/xóa khỏi plan trên web.
* Boundary: Plan views — file: `CooKink_Mobile/src/components/mealPlan/PlanTodayView.tsx`, `PlanWeekView.tsx`, `PlanMonthView.tsx` — vai trò: hiển thị plan.
* Boundary: MealPlan client service — file: `CooKink_Web/src/services/mealPlan.ts`, `CooKink_Mobile/src/services/mealPlan.ts`.
* Boundary: MealPlan Route — file: `CooKink_Backend/src/routes/mealPlan.route.js`.

### 4. Control

* Control: MealPlanController — file: `CooKink_Backend/src/controllers/mealPlan.controller.js` — hàm: `pinRecipe`, `getOverview`, `getTodayPlan`, `scheduleItem`, `reorderPlan`, `removeItem`, `getRecipeStatus`.
* Control: MealPlanService — file: `CooKink_Backend/src/services/mealPlan.service.js` — vai trò: thao tác plan theo ngày.
* Control: DateHelper — file: `CooKink_Backend/src/utils/dateHelper.js` — vai trò: tính ngày theo timezone.

### 5. Entity

* Entity: MealPlanModel — file: `CooKink_Backend/src/models/MealPlan.js`.
* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js`.
* Entity: UserModel — file: `CooKink_Backend/src/models/User.js` — vai trò: kiểm tra Premium cho month overview/schedule ngoài tuần.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> RecipeDetail/AddToPlanModal: bấm thêm vào kế hoạch.
2. UI -> MealPlan Route: `POST /api/meal-plans/pin {recipeId}`.
3. MealPlanController -> RecipeModel: kiểm tra recipe tồn tại.
4. MealPlanController -> MealPlanModel: kiểm tra duplicate trong plan hôm nay.
5. MealPlanController -> MealPlanService: `pinRecipeToToday(userId,recipeId,todayDateKey)`.
6. MealPlanService -> MealPlanModel: upsert plan và item.
7. MealPlanController -> MealPlanModel: populate recipe/author.
8. Controller -> UI: trả plan normalized.

### 7. Nhánh điều kiện alt/else

* alt Thiếu recipeId: `400`.
* alt Recipe không tồn tại: `404`.
* alt Đã có trong plan hôm nay: `400 code ALREADY_IN_TODAY_PLAN`.
* alt Xem month overview mà user không Premium: `403`.
* alt Dời lịch ngoài tuần với user thường: `403`.

### 8. Activation bar cần thể hiện

* AddToPlanModal active khi user pin.
* MealPlanController/Service active khi xử lý plan.
* RecipeModel/MealPlanModel/UserModel active khi query/write.

### 9. Dữ liệu truyền qua lại

* Pin request: `{ recipeId }`.
* Overview query: `{ scope: "week"|"month", date: "YYYY-MM-DD" }`.
* Schedule request: `{ targetDate }`.
* Reorder request: `{ orderedItemIds }`.
* Response pin: `{ success, message, plan }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC16 - Them cong thuc vao ke hoach bua an
  actor U as "Actor: User"
  participant UI as "Boundary: AddToPlanModal"
  participant MR as "Boundary: MealPlan Route"
  participant MC as "Control: MealPlanController.pinRecipe"
  participant MS as "Control: MealPlanService"
  participant REC as "Entity: RecipeModel"
  participant MP as "Entity: MealPlanModel"
  participant DB as "Entity: MongoDB"

  U->>+UI: Bam them vao ke hoach hom nay
  UI->>+MR: POST /api/meal-plans/pin
  MR->>+MC: pinRecipe(req,res)
  MC->>+REC: exists({_id: recipeId})
  REC->>+DB: Query recipe
  DB-->>-REC: exists result
  alt Recipe khong ton tai
    REC-->>MC: false
    MC-->>MR: 404
    MR-->>UI: Error response
    UI-->>U: Hien thi loi
  else Recipe ton tai
    REC-->>MC: true
    MC->>+MP: findOne(today plan with recipe)
    MP->>+DB: Query duplicate
    DB-->>-MP: plan or null
    alt Da co trong plan hom nay
      MP-->>MC: existing plan
      MC-->>MR: 400 ALREADY_IN_TODAY_PLAN
      MR-->>UI: Error response
      UI-->>U: Hien thi loi
    else Chua co
      MP-->>MC: null
      MC->>+MS: pinRecipeToToday(userId, recipeId, today)
      MS->>+MP: upsert meal plan item
      MP->>+DB: Update meal plan
      DB-->>-MP: updated plan
      MP-->>-MS: plan
      MS-->>MC: plan
      MC-->>-MR: 200 {success, plan}
      MR-->>-UI: plan
      UI-->>-U: Da them vao ke hoach
    end
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `mealPlan.route.js`, `mealPlan.controller.js`, `mealPlan.service.js`, `MealPlan.js`, `Recipe.js`, `User.js`, `CooKink_Web/src/services/mealPlan.ts`, `CooKink_Mobile/src/services/mealPlan.ts`.
* Phần chưa xác minh được: Web component `AddToPlanModal.tsx` không thấy trong `CooKink_Web/src/components/recipe` nhưng mobile có; web service vẫn tồn tại.

## UC17 - Upload hình ảnh qua Cloudinary

### 1. Mục tiêu nghiệp vụ

User chọn ảnh; backend ký upload; frontend upload file trực tiếp tới Cloudinary và nhận `secure_url`.

### 2. Actor

* User
* Cloudinary

### 3. Boundary

* Boundary: ImageUploaderBox/CropImageModal/ImageCropperModal — file: `CooKink_Web/src/components/create-recipe/ImageUploaderBox.tsx`, `CooKink_Web/src/components/create-recipe/CropImageModal.tsx`, `CooKink_Mobile/src/components/media/ImageCropperModal.tsx`.
* Boundary: Upload client service — file: `CooKink_Web/src/services/uploads.ts`, `CooKink_Mobile/src/services/upload.ts`.
* Boundary: Upload Route — file: `CooKink_Backend/src/routes/uploadRoutes.js` — vai trò: `POST /api/uploads/signature`.

### 4. Control

* Control: UploadController — file: `CooKink_Backend/src/controllers/uploadController.js` — hàm: `signUpload` — vai trò: validate folder, ký params Cloudinary.
* Control: CloudinaryConfig — file: `CooKink_Backend/src/config/cloudinary.js` — vai trò: cấu hình Cloudinary SDK.

### 5. Entity

* Entity: ImageFile — vai trò: file ảnh người dùng chọn.
* Entity: Cloudinary — vai trò: lưu ảnh và trả `secure_url`.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> ImageUploader: chọn file ảnh.
2. Upload client service: optimize/crop/compress nếu cần.
3. Upload client service -> Upload Route: `POST /api/uploads/signature {folder}`.
4. UploadController -> Cloudinary SDK: `api_sign_request`.
5. UploadController -> client: trả `{timestamp, signature, apiKey, cloudName, folder}`.
6. Client -> Cloudinary API: `POST /image/upload` với file và signature.
7. Cloudinary -> client: trả `secure_url`.
8. Client -> form: gán URL ảnh vào payload recipe/post/avatar.

### 7. Nhánh điều kiện alt/else

* alt Folder invalid: backend trả `400`.
* alt Thiếu env Cloudinary: backend trả `500`.
* alt File quá lớn: frontend optimize hoặc throw lỗi.
* alt Cloudinary upload fail: frontend throw error.
* else Thành công: nhận secure URL.

### 8. Activation bar cần thể hiện

* Upload UI active khi chọn file.
* Upload service active khi optimize và gọi API.
* UploadController active khi ký.
* Cloudinary active khi nhận upload.

### 9. Dữ liệu truyền qua lại

* Signature request: `{ folder }`.
* Signature response: `{ timestamp, signature, apiKey, cloudName, folder }`.
* Upload form data: `file`, `api_key`, `timestamp`, `signature`, `folder`.
* Upload response: `secure_url`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC17 - Upload hinh anh qua Cloudinary
  actor U as "Actor: User"
  participant UI as "Boundary: ImageUploader"
  participant US as "Control: UploadClientService"
  participant UR as "Boundary: Upload Route"
  participant UC as "Control: UploadController.signUpload"
  participant CLD as "External: Cloudinary"

  U->>+UI: Chon file anh
  UI->>+US: uploadToCloudinary(file, folder)
  US->>US: Optimize or crop image
  US->>+UR: POST /api/uploads/signature
  UR->>+UC: signUpload(req,res)
  UC->>UC: validate folder and sign params
  UC-->>-UR: signature payload
  UR-->>-US: {timestamp, signature, apiKey, cloudName, folder}
  US->>+CLD: POST /image/upload with file and signature
  alt Upload that bai
    CLD-->>US: error
    US-->>UI: throw error
    UI-->>U: Hien thi loi upload
  else Upload thanh cong
    CLD-->>-US: secure_url
    US-->>-UI: imageUrl
    UI-->>-U: Hien thi anh da upload
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `uploadRoutes.js`, `uploadController.js`, `cloudinary.js`, `CooKink_Web/src/services/uploads.ts`, `ImageUploaderBox.tsx`, `CropImageModal.tsx`, `CooKink_Mobile/src/services/upload.ts`.
* Phần chưa xác minh được: Không.

## UC18 - Thanh toán Premium qua PayOS

### 1. Mục tiêu nghiệp vụ

User chọn gói Premium, tạo pending subscription, tạo link thanh toán PayOS và redirect sang PayOS.

### 2. Actor

* User
* PayOS
* MongoDB

### 3. Boundary

* Boundary: PremiumPage/PricingCards — file: `CooKink_Web/src/pages/premium/PremiumPage.tsx`, `PricingCards.tsx` — vai trò: chọn gói và redirect checkout.
* Boundary: Premium client service — file: `CooKink_Web/src/services/premium.ts` — vai trò: gọi `createCheckout`.
* Boundary: Premium Route — file: `CooKink_Backend/src/routes/premiumRoutes.js` — vai trò: `POST /api/premium/checkout`.

### 4. Control

* Control: PremiumController — file: `CooKink_Backend/src/controllers/premiumController.js` — hàm: `createPremiumCheckout`.
* Control: PayOSConfig — file: `CooKink_Backend/src/config/payos.js` — hàm: `getPayOSClient`.
* Control: PremiumPlanUtils — file: `CooKink_Backend/src/utils/premiumPlan.js` — hàm: `getPremiumPlan`, `calculatePendingPaymentExpireDate`.

### 5. Entity

* Entity: UserModel — file: `CooKink_Backend/src/models/User.js`.
* Entity: SubscriptionModel — file: `CooKink_Backend/src/models/Subscription.js`.
* Entity: PayOS — external payment provider.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> PremiumPage: chọn plan monthly/yearly.
2. PremiumPage -> Premium Route: `POST /api/premium/checkout {plan}`.
3. PremiumController -> UserModel: kiểm tra user tồn tại.
4. PremiumController -> PremiumPlanUtils: validate plan và tính expiresAt.
5. PremiumController -> SubscriptionModel: tạo pending subscription với orderCode.
6. PremiumController -> PayOS: `createPaymentLink`.
7. PremiumController -> SubscriptionModel: lưu `paymentLinkId`, `checkoutUrl`, `qrCode`.
8. PremiumController -> PremiumPage: trả checkout data.
9. PremiumPage -> PayOS: redirect `window.location.href = checkoutUrl`.

### 7. Nhánh điều kiện alt/else

* alt Chưa đăng nhập: route requireAuth trả lỗi trước controller hoặc controller trả `401`.
* alt User không tồn tại: `404`.
* alt Plan invalid: `400`.
* alt Thiếu env URL/PayOS lỗi: controller cancel subscription pending và trả `500`.
* else Thành công: trả checkoutUrl/qrCode/orderCode/subscriptionId.

### 8. Activation bar cần thể hiện

* PremiumPage active khi chọn plan.
* PremiumController active khi tạo checkout.
* SubscriptionModel active khi create/update.
* PayOS active khi tạo payment link.

### 9. Dữ liệu truyền qua lại

* Request: `{ plan }`.
* Response success: `{ checkoutUrl, qrCode, orderCode, subscriptionId, expiresAt }`.
* Subscription fields: `userId`, `plan`, `amount`, `status:'pending'`, `payment.orderCode`, `payment.expiresAt`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC18 - Thanh toan Premium qua PayOS
  actor U as "Actor: User"
  participant UI as "Boundary: PremiumPage"
  participant PR as "Boundary: Premium Route"
  participant PC as "Control: PremiumController"
  participant USER as "Entity: UserModel"
  participant SUB as "Entity: SubscriptionModel"
  participant POS as "External: PayOS"
  participant DB as "Entity: MongoDB"

  U->>+UI: Chon goi Premium
  UI->>+PR: POST /api/premium/checkout
  PR->>+PC: createPremiumCheckout(req,res)
  PC->>+USER: exists(userId)
  USER->>+DB: Query user
  DB-->>-USER: exists result
  alt User hoac plan khong hop le
    USER-->>PC: invalid
    PC-->>PR: 400 or 404
    PR-->>UI: Error response
    UI-->>U: Hien thi loi
  else Hop le
    USER-->>PC: valid
    PC->>+SUB: create pending subscription
    SUB->>+DB: Insert subscription
    DB-->>-SUB: subscription
    SUB-->>PC: subscription
    PC->>+POS: createPaymentLink(paymentData)
    POS-->>-PC: paymentLink
    PC->>+SUB: update checkoutUrl and qrCode
    SUB->>+DB: Update subscription
    DB-->>-SUB: updated
    SUB-->>-PC: updated subscription
    PC-->>-PR: 201 checkout data
    PR-->>-UI: checkout data
    UI-->>-U: Redirect to PayOS checkoutUrl
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `PremiumPage.tsx`, `premium.ts`, `premiumRoutes.js`, `premiumController.js`, `payos.js`, `premiumPlan.js`, `Subscription.js`, `User.js`.
* Phần chưa xác minh được: Không.

## UC19 - Nhận webhook thanh toán PayOS

### 1. Mục tiêu nghiệp vụ

Nhận webhook từ PayOS, verify payload, kích hoạt Premium nếu thanh toán thành công hoặc hủy pending nếu không thành công.

### 2. Actor

* PayOS
* Hệ thống CooKink
* MongoDB

### 3. Boundary

* Boundary: Webhook Route — file: `CooKink_Backend/src/routes/webhookRoutes.js` — vai trò: `POST /api/webhooks/payos`.
* Boundary: PayOS Route legacy — file: `CooKink_Backend/src/routes/payosRoutes.js` — vai trò: `POST /api/payos/webhook`.

### 4. Control

* Control: PayosWebhookController — file: `CooKink_Backend/src/controllers/payosWebhookController.js` — hàm: `handlePayosWebhook`, `activatePendingSubscription`, `syncUserPremiumFromSubscription`.
* Control: PayOSConfig — file: `CooKink_Backend/src/config/payos.js` — hàm: `getPayOSClient`.
* Control: PremiumPlanUtils — file: `CooKink_Backend/src/utils/premiumPlan.js` — hàm: `calculateExpireDate`.

### 5. Entity

* Entity: SubscriptionModel — file: `CooKink_Backend/src/models/Subscription.js`.
* Entity: UserModel — file: `CooKink_Backend/src/models/User.js`.
* Entity: PayOS — external payment provider.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. PayOS -> Webhook Route: gửi webhook.
2. Webhook Route -> PayosWebhookController: `handlePayosWebhook(req,res)`.
3. Controller -> PayOS SDK: `verifyPaymentWebhookData(req.body)`.
4. Controller -> SubscriptionModel: tìm subscription theo `payment.orderCode`.
5. Nếu payment code thành công `00`: update subscription active, set paidAt/startDate/expireDate/rawWebhook.
6. Controller -> UserModel: set `premium.isActive`, `plan`, `startDate`, `expireDate`, `subscriptionId`.
7. Nếu payment không thành công: set subscription `cancelled`.
8. Controller -> PayOS: trả `200`.

### 7. Nhánh điều kiện alt/else

* alt Webhook verify failed: trả `400`.
* alt Không tìm thấy subscription: trả `200` và bỏ qua.
* alt Subscription đã active: sync user premium và trả `200`.
* alt Payment không thành công: cancel pending.
* else Payment thành công: active subscription và premium user.

### 8. Activation bar cần thể hiện

* Webhook route/controller active khi nhận webhook.
* PayOS SDK active khi verify.
* Subscription/User active khi query/update.

### 9. Dữ liệu truyền qua lại

* Webhook payload: `req.body`.
* Verified data: `orderCode`, `code`, `paymentLinkId`.
* Subscription update: `status`, `startDate`, `expireDate`, `payment.paidAt`, `payment.rawWebhook`.
* User premium update: `premium.*`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC19 - Webhook PayOS kich hoat Premium
  actor P as "Actor: PayOS"
  participant WR as "Boundary: Webhook Route"
  participant WC as "Control: PayosWebhookController"
  participant POS as "External: PayOS SDK"
  participant SUB as "Entity: SubscriptionModel"
  participant USER as "Entity: UserModel"
  participant DB as "Entity: MongoDB"

  P->>+WR: POST /api/webhooks/payos
  WR->>+WC: handlePayosWebhook(req,res)
  WC->>+POS: verifyPaymentWebhookData(body)
  alt Webhook khong hop le
    POS-->>WC: verify error
    WC-->>WR: 400 invalid webhook
    WR-->>P: 400
  else Webhook hop le
    POS-->>-WC: webhookData
    WC->>+SUB: findOne(payment.orderCode)
    SUB->>+DB: Query subscription
    DB-->>-SUB: subscription or null
    alt Khong co subscription
      SUB-->>WC: null
      WC-->>WR: 200 ignored
      WR-->>P: 200
    else Co subscription
      SUB-->>WC: subscription
      alt Payment khong thanh cong
        WC->>+SUB: set status cancelled
        SUB->>+DB: Update subscription
        DB-->>-SUB: result
        SUB-->>WC: cancelled
        WC-->>WR: 200 cancelled
        WR-->>P: 200
      else Payment thanh cong
        WC->>+SUB: set status active and payment fields
        SUB->>+DB: Update subscription
        DB-->>-SUB: active subscription
        SUB-->>WC: active subscription
        WC->>+USER: update premium fields
        USER->>+DB: Update user premium
        DB-->>-USER: result
        USER-->>-WC: updated
        WC-->>-WR: 200 activated
        WR-->>-P: 200
      end
    end
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `webhookRoutes.js`, `payosRoutes.js`, `payosWebhookController.js`, `payos.js`, `premiumPlan.js`, `Subscription.js`, `User.js`.
* Phần chưa xác minh được: Không.

## UC20 - Hệ thống thông báo real-time

### 1. Mục tiêu nghiệp vụ

Tạo notification khi có tương tác và gửi real-time qua Socket.IO tới người nhận; user cũng có thể xem danh sách và đánh dấu đã đọc.

### 2. Actor

* User
* Hệ thống
* MongoDB

### 3. Boundary

* Boundary: NotificationBell — file: `CooKink_Web/src/components/notifications/NotificationBell.tsx` — vai trò: fetch unread count, connect socket, listen `new_notification`.
* Boundary: NotificationDropdown — file: `CooKink_Web/src/components/notifications/NotificationDropdown.tsx` — vai trò: hiển thị list và mark read.
* Boundary: Socket client — file: `CooKink_Web/src/services/socket.ts` — vai trò: connect Socket.IO với token.
* Boundary: Notification Route — file: `CooKink_Backend/src/routes/notification.route.js` — vai trò: notification APIs.
* Boundary: Socket.IO server — file: `CooKink_Backend/src/sockets/index.js` — vai trò: quản lý socket theo user.

### 4. Control

* Control: NotificationController — file: `CooKink_Backend/src/controllers/notification.controller.js` — hàm: `getNotifications`, `getUnreadCount`, `markAsRead`, `markAllAsRead`.
* Control: NotificationService — file: `CooKink_Backend/src/services/notification.service.js` — hàm: `createNotification`, `notifyPostLiked`, `notifyPostCommented`, `notifyRecipeRated`, `notifyUserFollowed`.
* Control: SocketAuth — file: `CooKink_Backend/src/sockets/socketAuth.js` — vai trò: verify JWT khi socket connect.
* Control: SocketIndex — file: `CooKink_Backend/src/sockets/index.js` — hàm: `sendToUser`.

### 5. Entity

* Entity: NotificationModel — file: `CooKink_Backend/src/models/Notification.js`.
* Entity: UserModel — file: `CooKink_Backend/src/models/User.js`.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User đăng nhập -> NotificationBell: gọi `fetchUnreadCount(token)`.
2. NotificationBell -> Socket client: `connectSocket(token)`.
3. Socket server -> SocketAuth: verify token, tìm User.
4. Socket server: lưu socket vào `userSockets`.
5. Khi có tương tác như like/comment/follow/rating: service nghiệp vụ gọi NotificationService.
6. NotificationService -> NotificationModel: tạo notification.
7. NotificationService -> SocketIndex: `sendToUser(recipient, "new_notification", notification)`.
8. Socket server -> NotificationBell: emit `new_notification`.
9. NotificationBell -> NotificationStore: thêm realtime notification và tăng unread count.

### 7. Nhánh điều kiện alt/else

* alt Socket thiếu/sai token: `connect_error` và disconnect.
* alt Sender là recipient: NotificationService không tạo self-notification.
* alt Duplicate like/follow notification: một số hàm có dedupe bằng `Notification.exists`.
* else Notification hợp lệ: lưu DB và emit realtime.

### 8. Activation bar cần thể hiện

* NotificationBell active khi user đăng nhập và nhận event.
* SocketAuth active khi connect.
* NotificationService active khi tạo notification.
* NotificationModel active khi save/query.
* Socket server active khi emit.

### 9. Dữ liệu truyền qua lại

* Socket auth: `{ token }`.
* Notification payload: `{ recipient, sender, type, targetType, targetId, entityType, entityId, metadata, isRead }`.
* API response unread: `{ success, data: { count } }`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC20 - Thong bao real-time
  actor U as "Actor: User"
  participant NB as "Boundary: NotificationBell"
  participant SC as "Boundary: SocketClient"
  participant SS as "Boundary: Socket.IO Server"
  participant SA as "Control: SocketAuth"
  participant NS as "Control: NotificationService"
  participant NM as "Entity: NotificationModel"
  participant DB as "Entity: MongoDB"

  U->>+NB: Dang nhap va mo app
  NB->>+SC: connectSocket(token)
  SC->>+SS: Socket auth token
  SS->>+SA: verify token
  SA->>+DB: Query user by token id
  DB-->>-SA: user
  SA-->>SS: socket.userId
  SS-->>-SC: connected
  SC-->>NB: socket instance
  NB-->>U: San sang nhan thong bao

  Note over NS,NM: Mot tuong tac nhu like/comment/follow/rating xay ra
  NS->>+NM: createNotification(payload)
  NM->>+DB: Insert notification
  DB-->>-NM: notification
  NM-->>NS: saved notification
  NS->>+SS: sendToUser(recipient, new_notification)
  SS-->>-SC: emit new_notification
  SC-->>+NB: handle new_notification
  NB-->>-U: Cap nhat badge va danh sach
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `NotificationBell.tsx`, `useNotificationStore.ts`, `socket.ts`, `notification.route.js`, `notification.controller.js`, `notification.service.js`, `socketAuth.js`, `sockets/index.js`, `Notification.js`.
* Phần chưa xác minh được: Không.

## UC21 - Admin quản lý danh mục món ăn

### 1. Mục tiêu nghiệp vụ

Admin xem, thêm, sửa và xóa mềm danh mục món ăn.

### 2. Actor

* Admin
* MongoDB

### 3. Boundary

* Boundary: AdminCategoriesPage — file: `CooKink_Web/src/app/admin/pages/AdminCategoriesPage.tsx` — vai trò: giao diện quản lý danh mục.
* Boundary: Category client service — file: `CooKink_Web/src/services/categoryApi.ts` — vai trò: gọi admin category APIs.
* Boundary: Category Route — file: `CooKink_Backend/src/routes/categoryRoutes.js` — vai trò: định tuyến `/api/admin/categories`.

### 4. Control

* Control: CategoryController — file: `CooKink_Backend/src/controllers/categoryController.js` — hàm: `listAdminCategories`, `createCategory`, `updateCategory`, `deleteCategory`.
* Control: AuthMiddleware — file: `CooKink_Backend/src/middlewares/authMiddleware.js` — hàm: `protect`, `adminOnly` — vai trò: kiểm tra admin.

### 5. Entity

* Entity: CategoryModel — file: `CooKink_Backend/src/models/Category.js`.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. Admin -> AdminCategoriesPage: mở trang category.
2. AdminCategoriesPage -> Category Route: `GET /api/admin/categories`.
3. CategoryController -> CategoryModel: `find({})`.
4. Admin -> AdminCategoriesPage: submit tạo/sửa/xóa.
5. Category Route -> CategoryController: create/update/delete.
6. CategoryController -> CategoryModel: find/check slug/save/soft delete.
7. Controller -> UI: trả category hoặc result.

### 7. Nhánh điều kiện alt/else

* alt Không phải admin: middleware chặn.
* alt Create thiếu name/slug: `400`.
* alt Slug trùng: `400`.
* alt Category không tồn tại: `404`.
* else Thành công: trả category/result.

### 8. Activation bar cần thể hiện

* AdminCategoriesPage active khi load hoặc submit.
* AuthMiddleware active trước controller.
* CategoryController active khi xử lý.
* CategoryModel active khi query/save.

### 9. Dữ liệu truyền qua lại

* Create/update payload: `{ name, slug, description, imageUrl, isActive }`.
* Delete response: `{ message, categoryId }`.
* Category fields: `name`, `slug`, `description`, `imageUrl`, `isActive`, `deletedAt`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC21 - Admin quan ly danh muc
  actor A as "Actor: Admin"
  participant UI as "Boundary: AdminCategoriesPage"
  participant CR as "Boundary: Category Route"
  participant AM as "Control: AuthMiddleware"
  participant CC as "Control: CategoryController"
  participant CAT as "Entity: CategoryModel"
  participant DB as "Entity: MongoDB"

  A->>+UI: Tao hoac sua danh muc
  UI->>+CR: POST/PATCH /api/admin/categories
  CR->>+AM: protect and adminOnly
  alt Khong phai admin
    AM-->>CR: 403
    CR-->>UI: Error response
    UI-->>A: Hien thi loi
  else La admin
    AM-->>-CR: allow
    CR->>+CC: createCategory or updateCategory
    CC->>+CAT: check slug or find category
    CAT->>+DB: Query category
    DB-->>-CAT: result
    alt Du lieu khong hop le
      CAT-->>CC: duplicate or not found
      CC-->>CR: 400 or 404
      CR-->>UI: Error response
      UI-->>A: Hien thi loi
    else Hop le
      CAT-->>CC: valid
      CC->>+CAT: save category
      CAT->>+DB: Insert or update category
      DB-->>-CAT: saved
      CAT-->>-CC: category
      CC-->>-CR: 200 or 201 category
      CR-->>-UI: category
      UI-->>-A: Cap nhat danh sach
    end
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `AdminCategoriesPage.tsx`, `categoryApi.ts`, `categoryRoutes.js`, `categoryController.js`, `Category.js`, `authMiddleware.js`.
* Phần chưa xác minh được: Không.

## UC22 - Admin quản lý báo cáo nội dung

### 1. Mục tiêu nghiệp vụ

User báo cáo nội dung; Admin xem report và xử lý bằng reject, hide hoặc delete nội dung bị báo cáo.

### 2. Actor

* User
* Admin
* MongoDB

### 3. Boundary

* Boundary: ReportContentModal — file: `CooKink_Web/src/components/report/ReportContentModal.tsx` — vai trò: user gửi báo cáo.
* Boundary: AdminReportsPage — file: `CooKink_Web/src/app/admin/pages/AdminReportsPage.tsx` — vai trò: admin xem và xử lý report.
* Boundary: Report client service — file: `CooKink_Web/src/services/reports.ts` — vai trò: gọi create/get/resolve report.
* Boundary: Report Route — file: `CooKink_Backend/src/routes/reportRoutes.js` — vai trò: `/api/reports`, `/api/admin/reports`.

### 4. Control

* Control: ReportController — file: `CooKink_Backend/src/controllers/reportController.js` — hàm: `createReport`, `getAdminReports`, `resolveReport`.
* Control: ReportTargetUtils — file: `CooKink_Backend/src/utils/reportTarget.js` — vai trò: map targetType sang model và owner.
* Control: AuthMiddleware — file: `CooKink_Backend/src/middlewares/authMiddleware.js` — hàm: `protect`, `adminOnly`.

### 5. Entity

* Entity: ReportModel — file: `CooKink_Backend/src/models/Report.js`.
* Entity: UserModel — file: `CooKink_Backend/src/models/User.js`.
* Entity: PostModel — file: `CooKink_Backend/src/models/Post.js`.
* Entity: RecipeModel — file: `CooKink_Backend/src/models/Recipe.js`.
* Entity: CommentModel — file: `CooKink_Backend/src/models/Comment.js`.
* Entity: RecipeRatingModel — file: `CooKink_Backend/src/models/RecipeRating.js`.
* Entity: MongoDB.

### 6. Luồng xử lý chi tiết để vẽ Sequence Diagram

1. User -> ReportContentModal: chọn targetType, targetId, reason, note.
2. ReportContentModal -> Report Route: `POST /api/reports`.
3. ReportController -> TargetModel: tìm target bị báo cáo.
4. ReportController -> ReportTargetUtils: xác định owner target.
5. ReportController -> ReportModel: tạo report.
6. ReportController -> TargetModel: tăng `reportCount`.
7. Admin -> AdminReportsPage: mở danh sách report.
8. AdminReportsPage -> Report Route: `GET /api/admin/reports`.
9. Admin -> AdminReportsPage: chọn reject/hide/delete.
10. ReportController -> ReportModel: find report pending.
11. ReportController -> TargetModel: nếu hide/delete, cập nhật `contentStatus` và có thể `isDeleted`, `isPublic=false`.
12. ReportController -> UserModel: tăng `warningCount` nếu hide/delete.
13. ReportController -> ReportModel: lưu trạng thái xử lý.

### 7. Nhánh điều kiện alt/else

* alt TargetType/reason invalid: `400`.
* alt Target không tồn tại/deleted: `404/400`.
* alt User báo cáo chính nội dung của mình: `400`.
* alt Duplicate report: `409`.
* alt Admin action invalid: `400`.
* alt Report không pending: `400`.
* else Reject: `reportStatus='rejected'`, `adminAction='none'`.
* else Hide/Delete: cập nhật target và warningCount.

### 8. Activation bar cần thể hiện

* ReportContentModal active khi user submit.
* AdminReportsPage active khi load/resolve.
* ReportController active khi create/list/resolve.
* TargetModel/ReportModel/UserModel active khi query/write.

### 9. Dữ liệu truyền qua lại

* Create report request: `{ reportTargetType, reportTargetId, reportReason, note }`.
* Resolve request: `{ adminAction: "reject"|"hide"|"delete", adminNote }`.
* Report fields: `reportTargetType`, `reportTargetId`, `reporter`, `reportedUser`, `reportReason`, `reportStatus`, `adminAction`, `handledBy`, `handledAt`.

### 10. Mermaid sequence diagram đề xuất

```mermaid
sequenceDiagram
  title UC22 - Admin xu ly bao cao noi dung
  actor A as "Actor: Admin"
  participant UI as "Boundary: AdminReportsPage"
  participant RR as "Boundary: Report Route"
  participant AM as "Control: AuthMiddleware"
  participant RC as "Control: ReportController"
  participant REP as "Entity: ReportModel"
  participant TARGET as "Entity: TargetContentModel"
  participant USER as "Entity: UserModel"
  participant DB as "Entity: MongoDB"

  A->>+UI: Chon action reject hide hoac delete
  UI->>+RR: PATCH /api/admin/reports/:reportId/resolve
  RR->>+AM: protect and adminOnly
  alt Khong phai admin
    AM-->>RR: 403
    RR-->>UI: Error response
    UI-->>A: Hien thi loi
  else La admin
    AM-->>-RR: allow
    RR->>+RC: resolveReport(req,res)
    RC->>+REP: findById(reportId)
    REP->>+DB: Query report
    DB-->>-REP: report
    alt Report khong hop le
      REP-->>RC: null or not pending
      RC-->>RR: 400 or 404
      RR-->>UI: Error response
      UI-->>A: Hien thi loi
    else Report hop le
      REP-->>RC: report
      opt Action hide hoac delete
        RC->>+TARGET: update contentStatus
        TARGET->>+DB: Update target content
        DB-->>-TARGET: result
        TARGET-->>RC: updated
        RC->>+USER: increment warningCount
        USER->>+DB: Update reported user
        DB-->>-USER: result
        USER-->>RC: updated
      end
      RC->>+REP: save report resolution
      REP->>+DB: Update report
      DB-->>-REP: saved report
      REP-->>-RC: report
      RC-->>-RR: 200 resolved report
      RR-->>-UI: report
      UI-->>-A: Cap nhat danh sach report
    end
  end
```

### 11. Đánh giá độ tin cậy

* Đủ dữ liệu để vẽ Sequence Diagram: Có.
* Độ tin cậy: Cao.
* File đã kiểm tra: `ReportContentModal.tsx`, `AdminReportsPage.tsx`, `reports.ts`, `reportRoutes.js`, `reportController.js`, `reportTarget.js`, `Report.js`, `Post.js`, `Recipe.js`, `Comment.js`, `RecipeRating.js`, `User.js`.
* Phần chưa xác minh được: Không.

## 4. Danh sách use case chưa đủ dữ liệu để vẽ

| Use case | Trạng thái | Lý do |
|---|---|---|
| Thích trực tiếp công thức | Không đủ dữ liệu để xác minh | Source có save recipe, rating recipe, like rating; không thấy endpoint/model like trực tiếp cho recipe |
| Đặt lại mật khẩu bằng OTP mobile | Không đủ dữ liệu để vẽ theo route hiện tại | `authController.js` có hàm OTP nhưng `authRoutes.js` hiện không mount các route OTP |
| Đăng xuất server-side | Không đủ dữ liệu để vẽ backend | Logout hiện là xóa token/local state phía client; không thấy endpoint logout backend |

## 5. File/source code cần bổ sung nếu muốn sequence chi tiết hơn

* Nếu muốn vẽ reset password OTP mobile: cần route cho `forgotPasswordOtp`, `verifyResetOtp`, `resetPasswordOtp` hoặc xác nhận endpoint đang dùng ở nơi khác.
* Nếu muốn vẽ like trực tiếp công thức: cần endpoint/model/service cho `targetType='recipe'` hoặc xác nhận dùng `save` thay cho like.
* Nếu muốn vẽ logout server-side: cần endpoint logout hoặc blacklist token; hiện không thấy trong source.
* Nếu muốn vẽ sequence upload avatar riêng: có thể tái dùng UC17 và nối tiếp `PATCH /api/auth/me {avatarUrl}`.
