# CooKink Use Case Diagrams

Tài liệu này gom lại các use case chính của CooKink theo hướng dùng được trong báo cáo đồ án. Sơ đồ tổng quát chỉ giữ 3 actor chính; các dịch vụ ngoài như AI, Cloudinary, PayOS chỉ xuất hiện trong sơ đồ con khi cần.

## UC01 - Use Case tổng quát

```mermaid
flowchart LR
  Guest[Khách]
  User[Người dùng]
  Admin[Quản trị viên]

  subgraph System[CooKink]
    UC01A(["Xác thực & hồ sơ"])
    UC01B(["Khám phá & tìm kiếm"])
    UC01C(["Xem nội dung công khai"])
    UC01D(["Quản lý công thức"])
    UC01E(["Quản lý bài đăng"])
    UC01F(["Tương tác nội dung"])
    UC01G(["Bộ sưu tập / lưu trữ"])
    UC01H(["Theo dõi & trò chuyện"])
    UC01I(["Thông báo"])
    UC01J(["Kế hoạch bữa ăn"])
    UC01K(["Tương tác AI"])
    UC01L(["Premium / thanh toán"])
    UC01M(["Quản trị hệ thống"])
  end

  Guest --- UC01A
  Guest --- UC01B
  Guest --- UC01C
  Guest --- UC01K

  User --- UC01A
  User --- UC01B
  User --- UC01C
  User --- UC01D
  User --- UC01E
  User --- UC01F
  User --- UC01G
  User --- UC01H
  User --- UC01I
  User --- UC01J
  User --- UC01K
  User --- UC01L

  Admin --- UC01M
```

| Thành phần | Nội dung |
|---|---|
| Actor | Khách, Người dùng, Quản trị viên |
| Use case chính | Xác thực, khám phá, nội dung, công thức, bài đăng, tương tác, lưu trữ, social, AI, premium, admin |
| Ghi chú | Khách chỉ xem/tìm kiếm nội dung công khai và dùng AI cơ bản; các tương tác ghi dữ liệu yêu cầu đăng nhập |

## UC02 - Xác thực, tài khoản & hồ sơ

```mermaid
flowchart LR
  Guest[Khách]
  User[Người dùng]
  Cloudinary[Cloudinary]

  subgraph System[CooKink]
    UC02A(["Đăng ký"])
    UC02B(["Đăng nhập"])
    UC02C(["Kiểm tra username khả dụng"])
    UC02D(["Quên mật khẩu"])
    UC02E(["Đặt lại mật khẩu"])
    UC02F(["Đăng xuất local"])
    UC02G(["Xem tài khoản hiện tại"])
    UC02H(["Cập nhật hồ sơ"])
    UC02I(["Cập nhật avatar"])
    UC02J(["Đổi mật khẩu"])
    UC02K(["Gửi OTP xác thực email"])
    UC02L(["Xác thực email"])
    UC02M(["Xem hồ sơ công khai"])
  end

  Guest --- UC02A
  Guest --- UC02B
  Guest --- UC02C
  Guest --- UC02D
  Guest --- UC02E
  Guest --- UC02M

  User --- UC02F
  User --- UC02G
  User --- UC02H
  User --- UC02I
  User --- UC02J
  User --- UC02K
  User --- UC02L
  User --- UC02M

  UC02I --- Cloudinary
```

| Thành phần | Nội dung |
|---|---|
| Actor | Khách, Người dùng, Cloudinary |
| Use case chính | Đăng ký/đăng nhập, mật khẩu, hồ sơ, avatar, xác thực email |
| Include/Extend | Cập nhật avatar liên kết Cloudinary để upload ảnh |
| Ghi chú | Quên mật khẩu, reset mật khẩu, đổi mật khẩu và xác thực email đều có API/backend |

## UC03 - Khám phá, tìm kiếm & xem nội dung

```mermaid
flowchart LR
  Guest[Khách]
  User[Người dùng]

  subgraph System[CooKink]
    UC03A(["Xem feed công khai"])
    UC03B(["Tìm kiếm công thức"])
    UC03C(["Tìm kiếm bài đăng"])
    UC03D(["Tìm kiếm người dùng"])
    UC03E(["Xem danh mục đang hoạt động"])
    UC03F(["Xem chi tiết công thức"])
    UC03G(["Xem chi tiết bài đăng"])
    UC03H(["Xem hồ sơ công khai"])
    UC03I(["Xem collection công khai"])
    UC03J(["Ghi nhận lượt xem"])
    UC03K(["Lưu lịch sử tìm kiếm"])
    UC03L(["Xem lịch sử đã xem"])
    UC03M(["Xóa lịch sử đã xem"])
  end

  Guest --- UC03A
  Guest --- UC03B
  Guest --- UC03C
  Guest --- UC03D
  Guest --- UC03E
  Guest --- UC03F
  Guest --- UC03G
  Guest --- UC03H
  Guest --- UC03I

  User --- UC03A
  User --- UC03B
  User --- UC03C
  User --- UC03D
  User --- UC03E
  User --- UC03F
  User --- UC03G
  User --- UC03H
  User --- UC03I
  User --- UC03K
  User --- UC03L
  User --- UC03M

  UC03F -.->|<<include>>| UC03J
  UC03G -.->|<<include>>| UC03J
  UC03B -.->|<<extend>>| UC03K
  UC03C -.->|<<extend>>| UC03K
  UC03D -.->|<<extend>>| UC03K
```

| Thành phần | Nội dung |
|---|---|
| Actor | Khách, Người dùng |
| Use case chính | Feed, tìm kiếm, xem chi tiết, danh mục, hồ sơ, collection public, lịch sử |
| Include/Extend | Xem chi tiết include ghi nhận view; tìm kiếm có thể extend lưu lịch sử |
| Ghi chú | Lịch sử tìm kiếm và lịch sử xem là chức năng của Người dùng đã đăng nhập |

## UC04 - Quản lý công thức

```mermaid
flowchart LR
  User[Người dùng]
  AI[Dịch vụ AI]
  Cloudinary[Cloudinary]

  subgraph System[CooKink]
    UC04A(["Tạo công thức nháp"])
    UC04B(["Chỉnh sửa công thức"])
    UC04C(["Công khai công thức"])
    UC04D(["Chuyển về riêng tư"])
    UC04E(["Xóa mềm công thức"])
    UC04F(["Chọn danh mục"])
    UC04G(["Upload ảnh công thức"])
    UC04H(["Upload ảnh từng bước nấu"])
    UC04I(["Smart completion khi soạn công thức"])
    UC04J(["Tạo draft công thức bằng AI"])
    UC04K(["Tự phân loại danh mục bằng AI"])
    UC04L(["Kiểm tra giới hạn ảnh theo Premium"])
  end

  User --- UC04A
  User --- UC04B
  User --- UC04C
  User --- UC04D
  User --- UC04E
  User --- UC04F
  User --- UC04G
  User --- UC04H
  User --- UC04I
  User --- UC04J

  UC04A -.->|<<extend>>| UC04G
  UC04A -.->|<<extend>>| UC04H
  UC04B -.->|<<extend>>| UC04G
  UC04B -.->|<<extend>>| UC04H
  UC04A -.->|<<include>>| UC04L
  UC04B -.->|<<include>>| UC04L
  UC04C -.->|<<extend>>| UC04K

  UC04G --- Cloudinary
  UC04H --- Cloudinary
  UC04I --- AI
  UC04J --- AI
  UC04K --- AI
```

| Thành phần | Nội dung |
|---|---|
| Actor | Người dùng, Dịch vụ AI, Cloudinary |
| Use case chính | Tạo/sửa/xóa/công khai/riêng tư công thức, ảnh, danh mục, AI |
| Include/Extend | Upload ảnh và AI là phần mở rộng khi tạo/sửa; public recipe có thể kích hoạt auto-classification |
| Ghi chú | Công khai/riêng tư được thực hiện qua create/update với trường `isPublic`, không phải endpoint riêng |

## UC05 - Tương tác công thức

```mermaid
flowchart LR
  Guest[Khách]
  User[Người dùng]

  subgraph System[CooKink]
    UC05A(["Xem chi tiết công thức"])
    UC05B(["Xem danh sách đánh giá"])
    UC05C(["Ghi nhận lượt xem"])
    UC05D(["Lưu / bỏ lưu công thức"])
    UC05E(["Đánh giá sao và nhận xét"])
    UC05F(["Xóa đánh giá"])
    UC05G(["Like / unlike đánh giá"])
    UC05H(["Reply đánh giá"])
    UC05I(["Sửa reply đánh giá"])
    UC05J(["Xóa reply đánh giá"])
    UC05K(["Báo cáo công thức"])
    UC05L(["Báo cáo đánh giá"])
    UC05M(["Chia sẻ công thức"])
    UC05N(["Thêm vào kế hoạch bữa ăn"])
  end

  Guest --- UC05A
  Guest --- UC05B
  Guest --- UC05C
  Guest --- UC05M

  User --- UC05A
  User --- UC05B
  User --- UC05C
  User --- UC05D
  User --- UC05E
  User --- UC05F
  User --- UC05G
  User --- UC05H
  User --- UC05I
  User --- UC05J
  User --- UC05K
  User --- UC05L
  User --- UC05M
  User --- UC05N

  UC05A -.->|<<include>>| UC05C
```

| Thành phần | Nội dung |
|---|---|
| Actor | Khách, Người dùng |
| Use case chính | Xem, lưu, đánh giá, reply, report, share, thêm vào meal plan |
| Include/Extend | Xem chi tiết include ghi nhận lượt xem |
| Ghi chú | Các thao tác ghi dữ liệu như save/rating/report/meal plan yêu cầu đăng nhập |

## UC06 - Bài đăng, bình luận & mạng xã hội

```mermaid
flowchart LR
  Guest[Khách]
  User[Người dùng]
  Cloudinary[Cloudinary]

  subgraph System[CooKink]
    UC06A(["Xem danh sách bài đăng"])
    UC06B(["Xem chi tiết bài đăng"])
    UC06C(["Ghi nhận lượt xem bài đăng"])
    UC06D(["Tạo bài đăng"])
    UC06E(["Chỉnh sửa bài đăng"])
    UC06F(["Xóa bài đăng"])
    UC06G(["Upload ảnh bài đăng"])
    UC06H(["Đính kèm công thức"])
    UC06I(["Chọn quyền hiển thị"])
    UC06J(["Like / unlike bài đăng"])
    UC06K(["Lưu / bỏ lưu bài đăng"])
    UC06L(["Xem bình luận"])
    UC06M(["Thêm / reply bình luận"])
    UC06N(["Sửa / xóa bình luận"])
    UC06O(["Like / unlike bình luận"])
    UC06P(["Báo cáo bài đăng / bình luận"])
    UC06Q(["Chia sẻ bài đăng"])
    UC06R(["Follow / unfollow user"])
    UC06S(["Xem followers / following"])
  end

  Guest --- UC06A
  Guest --- UC06B
  Guest --- UC06C
  Guest --- UC06L
  Guest --- UC06Q
  Guest --- UC06S

  User --- UC06A
  User --- UC06B
  User --- UC06C
  User --- UC06D
  User --- UC06E
  User --- UC06F
  User --- UC06J
  User --- UC06K
  User --- UC06L
  User --- UC06M
  User --- UC06N
  User --- UC06O
  User --- UC06P
  User --- UC06Q
  User --- UC06R
  User --- UC06S

  UC06B -.->|<<include>>| UC06C
  UC06D -.->|<<extend>>| UC06G
  UC06D -.->|<<extend>>| UC06H
  UC06D -.->|<<include>>| UC06I
  UC06E -.->|<<extend>>| UC06G
  UC06G --- Cloudinary
```

| Thành phần | Nội dung |
|---|---|
| Actor | Khách, Người dùng, Cloudinary |
| Use case chính | Feed post, CRUD bài đăng, comment, like, save, report, share, follow |
| Include/Extend | Xem bài đăng include view; tạo/sửa bài có thể upload ảnh; tạo bài include quyền hiển thị |
| Ghi chú | Post hỗ trợ visibility public/friends/private; Khách chỉ xem nội dung public |

## UC07 - Bộ sưu tập, lưu trữ & kế hoạch bữa ăn

```mermaid
flowchart LR
  Guest[Khách]
  User[Người dùng]

  subgraph System[CooKink]
    UC07A(["Xem collection công khai"])
    UC07B(["Xem danh sách đã lưu"])
    UC07C(["Tạo collection"])
    UC07D(["Cập nhật collection"])
    UC07E(["Xóa collection"])
    UC07F(["Xem collection của tôi"])
    UC07G(["Thêm nội dung vào collection"])
    UC07H(["Đồng bộ nội dung giữa collection"])
    UC07I(["Xóa nội dung khỏi collection"])
    UC07J(["Pin công thức vào hôm nay"])
    UC07K(["Xem kế hoạch hôm nay"])
    UC07L(["Xem tổng quan tuần / tháng"])
    UC07M(["Dời lịch item"])
    UC07N(["Bỏ pin item"])
    UC07O(["Đổi thứ tự item"])
    UC07P(["Xóa item khỏi kế hoạch"])
    UC07Q(["Kiểm tra công thức đã có trong meal plan"])
  end

  Guest --- UC07A

  User --- UC07A
  User --- UC07B
  User --- UC07C
  User --- UC07D
  User --- UC07E
  User --- UC07F
  User --- UC07G
  User --- UC07H
  User --- UC07I
  User --- UC07J
  User --- UC07K
  User --- UC07L
  User --- UC07M
  User --- UC07N
  User --- UC07O
  User --- UC07P
  User --- UC07Q

  UC07B -.->|<<include>>| UC07F
  UC07G -.->|<<include>>| UC07B
  UC07J -.->|<<include>>| UC07Q
```

| Thành phần | Nội dung |
|---|---|
| Actor | Khách, Người dùng |
| Use case chính | Collection, saved items, meal plan hôm nay/tuần/tháng |
| Include/Extend | Lưu vào collection gắn với danh sách đã lưu; pin meal plan cần kiểm tra trạng thái công thức |
| Ghi chú | Khách chỉ xem collection public; saved list và meal plan yêu cầu đăng nhập |

## UC08 - Trò chuyện & thông báo

```mermaid
flowchart LR
  User[Người dùng]
  SystemActor[Hệ thống]

  subgraph System[CooKink]
    UC08A(["Tạo / lấy direct conversation"])
    UC08B(["Xem danh sách conversation"])
    UC08C(["Xem tin nhắn"])
    UC08D(["Gửi tin nhắn realtime"])
    UC08E(["Đánh dấu conversation đã đọc"])
    UC08F(["Xem danh sách notification"])
    UC08G(["Xem unread count"])
    UC08H(["Đánh dấu một notification đã đọc"])
    UC08I(["Đánh dấu tất cả đã đọc"])
    UC08J(["Nhận notification realtime"])
    UC08K(["Tạo notification khi có tương tác"])
  end

  User --- UC08A
  User --- UC08B
  User --- UC08C
  User --- UC08D
  User --- UC08E
  User --- UC08F
  User --- UC08G
  User --- UC08H
  User --- UC08I
  User --- UC08J

  SystemActor --- UC08K
  UC08D -.->|<<include>>| UC08E
  UC08K -.->|<<extend>>| UC08J
```

| Thành phần | Nội dung |
|---|---|
| Actor | Người dùng, Hệ thống |
| Use case chính | Conversation, message realtime, notification list/unread/read/realtime |
| Include/Extend | Gửi tin nhắn có thể dẫn đến trạng thái đã đọc/cập nhật conversation; notification mới được emit realtime |
| Ghi chú | Chat và notification đều yêu cầu đăng nhập |

## UC09 - Tương tác AI

```mermaid
flowchart LR
  Guest[Khách]
  User[Người dùng]
  AI[Dịch vụ AI]

  subgraph System[CooKink]
    UC09A(["Hỏi đáp AI về nấu ăn"])
    UC09B(["Gợi ý món ăn"])
    UC09C(["Tạo draft công thức bằng AI"])
    UC09D(["Smart completion trong trình tạo công thức"])
    UC09E(["Phân loại danh mục công thức bằng AI"])
    UC09F(["Giới hạn tần suất yêu cầu"])
    UC09G(["Fallback khi AI lỗi / quá tải"])
  end

  Guest --- UC09A
  Guest --- UC09B

  User --- UC09A
  User --- UC09B
  User --- UC09C
  User --- UC09D
  User --- UC09E

  UC09A -.->|<<include>>| UC09F
  UC09B -.->|<<include>>| UC09F
  UC09C -.->|<<include>>| UC09F
  UC09D -.->|<<include>>| UC09F
  UC09A --- AI
  UC09B --- AI
  UC09C --- AI
  UC09D --- AI
  UC09E --- AI
  UC09A -.->|<<extend>>| UC09G
  UC09B -.->|<<extend>>| UC09G
  UC09C -.->|<<extend>>| UC09G
  UC09D -.->|<<extend>>| UC09G
  UC09E -.->|<<extend>>| UC09G
```

| Thành phần | Nội dung |
|---|---|
| Actor | Khách, Người dùng, Dịch vụ AI |
| Use case chính | Cooking Q&A, gợi ý món, tạo draft, smart completion, auto category |
| Include/Extend | Các request AI include rate limit; lỗi AI có fallback |
| Ghi chú | AI được gọi qua `/api/ai/assist`; auto category chạy khi recipe public nhưng chưa có category |

## UC10 - Premium / thanh toán

```mermaid
flowchart LR
  User[Người dùng]
  PayOS[PayOS]
  SystemActor[Hệ thống]

  subgraph System[CooKink]
    UC10A(["Chọn gói Premium"])
    UC10B(["Tạo checkout Premium"])
    UC10C(["Tạo payment link PayOS"])
    UC10D(["Xem trạng thái thanh toán"])
    UC10E(["Nhận webhook thanh toán"])
    UC10F(["Kích hoạt Premium"])
    UC10G(["Hủy subscription pending"])
    UC10H(["Hủy pending quá hạn tự động"])
    UC10I(["Hết hạn Premium tự động"])
  end

  User --- UC10A
  User --- UC10B
  User --- UC10D

  PayOS --- UC10C
  PayOS --- UC10E

  SystemActor --- UC10H
  SystemActor --- UC10I

  UC10B -.->|<<include>>| UC10C
  UC10E -.->|<<extend>>| UC10F
  UC10E -.->|<<extend>>| UC10G
```

| Thành phần | Nội dung |
|---|---|
| Actor | Người dùng, PayOS, Hệ thống |
| Use case chính | Checkout, payment link, status, webhook, active/cancel/expire premium |
| Include/Extend | Checkout include PayOS link; webhook extend activate hoặc cancel |
| Ghi chú | Job nền hủy pending quá hạn và hết hạn premium tự động |

## UC11 - Quản trị hệ thống

```mermaid
flowchart LR
  Admin[Quản trị viên]

  subgraph System[CooKink Admin]
    UC11A(["Xem dashboard"])
    UC11B(["Xem danh sách user"])
    UC11C(["Tìm kiếm / lọc user"])
    UC11D(["Xem danh sách bài đăng"])
    UC11E(["Xem danh sách công thức"])
    UC11F(["Xem danh sách report"])
    UC11G(["Reject report"])
    UC11H(["Ẩn nội dung bị báo cáo"])
    UC11I(["Xóa nội dung bị báo cáo"])
    UC11J(["Tăng warning count user bị report"])
    UC11K(["Xem toàn bộ danh mục"])
    UC11L(["Thêm danh mục"])
    UC11M(["Sửa danh mục"])
    UC11N(["Xóa mềm danh mục"])
  end

  Admin --- UC11A
  Admin --- UC11B
  Admin --- UC11C
  Admin --- UC11D
  Admin --- UC11E
  Admin --- UC11F
  Admin --- UC11G
  Admin --- UC11H
  Admin --- UC11I
  Admin --- UC11K
  Admin --- UC11L
  Admin --- UC11M
  Admin --- UC11N

  UC11H -.->|<<include>>| UC11J
  UC11I -.->|<<include>>| UC11J
```

| Thành phần | Nội dung |
|---|---|
| Actor | Quản trị viên |
| Use case chính | Dashboard, user/post/recipe/report/category management |
| Include/Extend | Ẩn/xóa nội dung bị report include tăng warning count cho user bị báo cáo |
| Ghi chú | Không vẽ `block user` vì source không có endpoint block user trực tiếp; trạng thái blocked được suy ra từ warning count |
