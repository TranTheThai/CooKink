## Thiết kế cơ sở dữ liệu

### Bảng: Category

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| name | String | — | required, trim | Tên danh mục |
| slug | String | — | required, unique, index, lowercase, trim | Định danh URL của danh mục |
| description | String | — | default: '' | Mô tả danh mục |
| imageUrl | String | — | default: '' | Ảnh đại diện danh mục |
| isActive | Boolean | — | default: true, index | Trạng thái hoạt động |
| deletedAt | Date | — | default: null | Thời điểm xóa mềm |
| createdAt | Date | — | timestamps | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Collection

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| userId | ObjectId, ref: User | — | required, Reference User, index, compound unique with type+name; partial compound unique with type+isDefault | Người sở hữu bộ sưu tập |
| name | String | maxlength: 60 | required, trim, compound unique with userId+type | Tên bộ sưu tập |
| nameKey | String | — | trim, default: null, compound index with userId+type | Khóa tên hệ thống |
| iconKey | String | — | trim, default: 'folder' | Khóa biểu tượng |
| description | String | maxlength: 200 | trim, default: '' | Mô tả bộ sưu tập |
| coverImageUrl | String | — | default: '' | Ảnh bìa bộ sưu tập |
| itemCount | Number | — | default: 0 | Số lượng mục |
| isDefault | Boolean | — | default: false, partial compound unique with userId+type when true | Đánh dấu bộ sưu tập mặc định |
| isSystem | Boolean | — | default: false, index | Đánh dấu bộ sưu tập hệ thống |
| isPublic | Boolean | — | default: false, index | Trạng thái công khai |
| type | String | — | required, enum: ['recipe', 'post'], default: 'recipe', index | Loại nội dung trong bộ sưu tập |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: CollectionItem

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| collectionId | ObjectId, ref: Collection | — | required, Reference Collection, index, compound unique with targetType+targetId | Bộ sưu tập chứa mục |
| userId | ObjectId, ref: User | — | required, Reference User, index, compound index | Người lưu mục |
| targetType | String | — | required, enum: ['recipe', 'post'], index, compound unique with collectionId+targetId | Loại đối tượng được lưu |
| targetId | ObjectId | — | required, index, compound unique with collectionId+targetType | Định danh đối tượng recipe/post |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Comment

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| postId | ObjectId, ref: Post | — | required, Reference Post, index, compound index | Bài viết được bình luận |
| userId | ObjectId, ref: User | — | required, Reference User, index | Người viết bình luận |
| content | String | — | required | Nội dung bình luận |
| status | String | — | enum: ['active', 'deleted'], default: 'active' | Trạng thái bình luận |
| parentCommentId | ObjectId, ref: Comment | — | Reference Comment, default: null, index, compound index | Bình luận cha |
| rootCommentId | ObjectId, ref: Comment | — | Reference Comment, default: null, index, compound index | Bình luận gốc của chuỗi phản hồi |
| replyToUserId | ObjectId, ref: User | — | Reference User, default: null, index | Người được phản hồi |
| likeCount | Number | — | default: 0 | Số lượt thích |
| replyCount | Number | — | default: 0 | Số phản hồi |
| contentStatus | String | — | enum: ['active', 'hidden', 'deleted'], default: 'active', index | Trạng thái kiểm duyệt nội dung |
| reportCount | Number | — | default: 0 | Số lượt báo cáo |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Conversation

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| type | String | — | enum: ['direct'], default: 'direct' | Loại cuộc trò chuyện |
| participants | ARRAY<ObjectId ref: User> | — | required item, Reference User, index | Danh sách người tham gia |
| participantKey | String | — | required, unique, index | Khóa định danh cặp người tham gia |
| lastMessage | ObjectId, ref: Message | — | Reference Message, default: null | Tin nhắn cuối cùng |
| lastMessageText | String | — | default: '' | Nội dung tin nhắn cuối |
| lastMessageAt | Date | — | default: null, index | Thời điểm tin nhắn cuối |
| unreadCounts | MAP<Number> | — | default: () => ({}) | Số tin chưa đọc theo người dùng |
| createdAt | Date | — | timestamps | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Follow

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| follower | ObjectId, ref: User | — | required, Reference User, index, compound unique with following | Người theo dõi |
| following | ObjectId, ref: User | — | required, Reference User, index, compound unique with follower | Người được theo dõi |
| status | String | — | enum: ['active', 'blocked'], default: 'active' | Trạng thái theo dõi |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Like

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| targetType | String | — | required, enum: ['post', 'comment', 'rating'], index, compound unique with targetId+userId | Loại đối tượng được thích |
| targetId | ObjectId | — | required, index, compound unique with targetType+userId | Định danh đối tượng được thích |
| userId | ObjectId, ref: User | — | required, Reference User, index, compound unique with targetType+targetId | Người thích |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: MealPlan

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| userId | ObjectId, ref: User | — | required, Reference User, index, compound unique with scheduledDate | Người lập kế hoạch bữa ăn |
| scheduledDate | Date | — | required, index, compound unique with userId | Ngày lên lịch |
| items | ARRAY<OBJECT> | — | default: [] | Danh sách món trong ngày |
| items[]._id | ObjectId | — | auto generated | Khóa phụ của mục kế hoạch |
| items[].recipeId | ObjectId, ref: Recipe | — | required, Reference Recipe | Công thức trong kế hoạch |
| items[].order | Number | — | default: 1 | Thứ tự món |
| items[].addedAt | Date | — | default: Date.now | Thời điểm thêm món |
| createdAt | Date | — | timestamps | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Message

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| conversationId | ObjectId, ref: Conversation | — | required, Reference Conversation, index, compound index | Cuộc trò chuyện chứa tin nhắn |
| senderId | ObjectId, ref: User | — | required, Reference User, index, compound index | Người gửi tin nhắn |
| text | String | maxlength: 2000 | trim, default: '' | Nội dung tin nhắn |
| readBy | ARRAY<OBJECT> | — | — | Danh sách người đã đọc |
| readBy[].userId | ObjectId, ref: User | — | required, Reference User | Người đã đọc |
| readBy[].readAt | Date | — | default: Date.now | Thời điểm đã đọc |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Notification

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| recipient | ObjectId, ref: User | — | required, Reference User, index, compound index | Người nhận thông báo |
| sender | ObjectId, ref: User | — | Reference User, default: null | Người tạo thông báo |
| type | String | — | required, enum: ['LIKE_POST', 'COMMENT_POST', 'RATING_RECIPE', 'REPLY_COMMENT', 'REPLY_RATING', 'FOLLOW_USER', 'NEW_MESSAGE', 'SYSTEM'], index | Loại thông báo |
| targetType | String | — | required, enum: ['recipe', 'post', 'comment', 'rating', 'user', 'system', 'message'] | Loại đối tượng đích |
| targetId | ObjectId | — | default: null, index | Định danh đối tượng đích |
| entityType | String | — | enum: ['like', 'comment', 'rating', 'rating_reply', 'follow', 'recipe', 'post', 'user', 'system', 'message'], default: null | Loại thực thể phát sinh |
| entityId | ObjectId | — | default: null | Định danh thực thể phát sinh |
| parentEntityType | String | — | enum: ['comment', 'rating', null], default: null | Loại thực thể cha |
| parentEntityId | ObjectId | — | default: null | Định danh thực thể cha |
| metadata | OBJECT | — | — | Dữ liệu bổ sung của thông báo |
| metadata.recipeTitle | String | — | — | Tên công thức liên quan |
| metadata.postTitle | String | — | — | Tên bài viết liên quan |
| metadata.ratingValue | Number | — | — | Giá trị đánh giá liên quan |
| metadata.systemTitle | String | — | — | Tiêu đề thông báo hệ thống |
| metadata.systemMessage | String | — | — | Nội dung thông báo hệ thống |
| metadata.excerpt | String | — | — | Trích đoạn nội dung |
| isRead | Boolean | — | default: false, index, compound index | Trạng thái đã đọc |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Payment

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| userId | ObjectId, ref: User | — | required, Reference User, index, compound index | Người thanh toán |
| subscriptionId | ObjectId, ref: Subscription | — | Reference Subscription, default: null, index, compound index | Gói đăng ký liên quan |
| provider | String | — | enum: ['payos'], default: 'payos' | Nhà cung cấp thanh toán |
| orderCode | Number | — | required, unique, index | Mã đơn thanh toán |
| paymentLinkId | String | — | default: null, index | Mã link thanh toán |
| checkoutUrl | String | — | default: null | URL thanh toán |
| qrCode | String | — | default: null | Mã QR thanh toán |
| amount | Number | — | required | Số tiền |
| currency | String | — | default: 'VND' | Đơn vị tiền tệ |
| description | String | — | default: 'CooKink Premium' | Mô tả thanh toán |
| status | String | — | enum: ['pending', 'paid', 'cancelled', 'failed'], default: 'pending', index, compound index | Trạng thái thanh toán |
| paidAt | Date | — | default: null | Thời điểm thanh toán thành công |
| cancelledAt | Date | — | default: null | Thời điểm hủy |
| failedAt | Date | — | default: null | Thời điểm thất bại |
| failureReason | String | — | default: null | Lý do thất bại |
| payosReference | String | — | default: null | Mã tham chiếu PayOS |
| payosTransactionDateTime | String | — | default: null | Thời gian giao dịch PayOS |
| webhookRaw | Mixed | — | default: null | Dữ liệu webhook thô |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Post

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| authorId | ObjectId, ref: User | — | required, Reference User, index, compound index | Tác giả bài viết |
| content | String | — | required | Nội dung bài viết |
| images | ARRAY<String> | — | — | Danh sách ảnh bài viết |
| recipeIds | ARRAY<ObjectId ref: Recipe> | — | Reference Recipe | Danh sách công thức gắn với bài viết |
| recipeLayout | String | — | enum: ['horizontal-grid', 'image-grid', 'featured', 'stack'], default: 'horizontal-grid' | Kiểu hiển thị công thức |
| visibility | String | — | enum: ['public', 'friends', 'private'], default: 'public', index, compound index | Phạm vi hiển thị |
| tags | ARRAY<String> | — | default: [], index | Thẻ bài viết |
| isPublic | Boolean | — | default: true, index, compound index | Trạng thái công khai |
| isDeleted | Boolean | — | default: false, index | Trạng thái xóa mềm |
| likeCount | Number | — | default: 0 | Số lượt thích |
| saveCount | Number | — | default: 0 | Số lượt lưu |
| viewCount | Number | — | default: 0 | Số lượt xem |
| commentCount | Number | — | default: 0 | Số bình luận |
| contentStatus | String | — | enum: ['active', 'hidden', 'deleted'], default: 'active', index | Trạng thái kiểm duyệt nội dung |
| reportCount | Number | — | default: 0 | Số lượt báo cáo |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Recipe

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| authorId | ObjectId, ref: User | — | required, Reference User, index, compound index | Tác giả công thức |
| title | String | — | required | Tên công thức |
| description | String | — | — | Mô tả công thức |
| coverImageUrl | String | — | — | Ảnh bìa công thức |
| images | ARRAY<String> | — | — | Danh sách ảnh công thức |
| servings | OBJECT | — | default: null | Khẩu phần |
| servings.rawText | String | — | — | Chuỗi khẩu phần gốc |
| servings.amount | Number | — | — | Số lượng khẩu phần |
| servings.unit | String | — | — | Đơn vị khẩu phần |
| cookTimeMin | Number | — | — | Thời gian nấu theo phút |
| ingredientItems | ARRAY<OBJECT> | — | — | Danh sách nguyên liệu và nhóm nguyên liệu |
| ingredientItems[].id | String | — | — | Định danh mục nguyên liệu |
| ingredientItems[].type | String | — | required, enum: ['section', 'ingredient'] | Loại mục nguyên liệu |
| ingredientItems[].title | String | — | — | Tiêu đề nhóm nguyên liệu |
| ingredientItems[].rawText | String | — | — | Nội dung nguyên liệu gốc |
| ingredientItems[].amount | Number | — | default: null | Số lượng nguyên liệu |
| ingredientItems[].amountText | String | — | — | Số lượng dạng chữ |
| ingredientItems[].unit | String | — | — | Đơn vị nguyên liệu |
| ingredientItems[].ingredientName | String | — | — | Tên nguyên liệu |
| ingredientItems[].parsed | Boolean | — | default: false | Trạng thái đã phân tích nguyên liệu |
| ingredientItems[].order | Number | — | — | Thứ tự nguyên liệu |
| steps | ARRAY<OBJECT> | — | — | Các bước thực hiện |
| steps[].order | Number | — | — | Thứ tự bước |
| steps[].text | String | — | — | Nội dung bước |
| steps[].stepImages | ARRAY<String> | — | — | Ảnh của bước |
| tags | ARRAY<String> | — | — | Thẻ công thức |
| isPublic | Boolean | — | default: false, index, compound index | Trạng thái công khai |
| isDeleted | Boolean | — | default: false, index | Trạng thái xóa mềm |
| publishedAt | Date | — | compound index | Thời điểm xuất bản |
| saveCount | Number | — | — | Số lượt lưu |
| averageRating | Number | — | — | Điểm đánh giá trung bình |
| ratingCount | Number | — | — | Số lượt đánh giá |
| viewCount | Number | — | default: 0 | Số lượt xem |
| contentStatus | String | — | enum: ['active', 'hidden', 'deleted'], default: 'active', index | Trạng thái kiểm duyệt nội dung |
| reportCount | Number | — | default: 0 | Số lượt báo cáo |
| shortId | String | — | required, unique, index | Mã ngắn của công thức |
| categories | ARRAY<ObjectId ref: Category> | — | Reference Category, index | Danh mục của công thức |
| categorySource | String | — | enum: ['user', 'ai', 'none'], default: 'none' | Nguồn gán danh mục |
| categoryAutoClassifiedAt | Date | — | default: null | Thời điểm tự động phân loại danh mục |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps, compound index | Thời điểm cập nhật |

### Bảng: RecipeRating

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| recipeId | ObjectId, ref: Recipe | — | required, Reference Recipe, index, partial compound unique with userId when parentRatingId is null | Công thức được đánh giá |
| userId | ObjectId, ref: User | — | required, Reference User, index, partial compound unique with recipeId when parentRatingId is null | Người đánh giá |
| rating | Number | — | min: 1, max: 5, default: null, compound index | Điểm đánh giá |
| content | String | — | — | Nội dung đánh giá |
| parentRatingId | ObjectId, ref: RecipeRating | — | Reference RecipeRating, default: null, index, partial unique filter | Đánh giá cha khi là phản hồi |
| rootRatingId | ObjectId, ref: RecipeRating | — | Reference RecipeRating, default: null, index, compound index | Đánh giá gốc của chuỗi phản hồi |
| replyToUserId | ObjectId, ref: User | — | Reference User, default: null, index | Người được phản hồi |
| likeCount | Number | — | default: 0 | Số lượt thích |
| replyCount | Number | — | default: 0 | Số phản hồi |
| contentStatus | String | — | enum: ['active', 'hidden', 'deleted'], default: 'active', index | Trạng thái kiểm duyệt nội dung |
| reportCount | Number | — | default: 0 | Số lượt báo cáo |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: RecipeRatingReply

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| recipeId | ObjectId, ref: Recipe | — | required, Reference Recipe, index | Công thức liên quan |
| ratingId | ObjectId, ref: RecipeRating | — | required, Reference RecipeRating, index, compound index | Đánh giá được phản hồi |
| userId | ObjectId, ref: User | — | required, Reference User, index | Người phản hồi |
| content | String | — | required, trim | Nội dung phản hồi |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Report

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| reportTargetType | String | — | required, enum: ['post', 'recipe', 'comment', 'rating'], index, compound unique with reportTargetId+reporter | Loại đối tượng bị báo cáo |
| reportTargetId | ObjectId | — | required, index, compound unique with reportTargetType+reporter | Định danh đối tượng bị báo cáo |
| reporter | ObjectId, ref: User | — | required, Reference User, index, compound unique with reportTargetType+reportTargetId | Người gửi báo cáo |
| reportedUser | ObjectId, ref: User | — | required, Reference User, index | Người bị báo cáo |
| reportReason | String | — | required, enum: ['spam', 'sensitive_content', 'harassment', 'violence_or_hate', 'false_information', 'dangerous_food_info', 'intellectual_property', 'other'] | Lý do báo cáo |
| note | String | maxlength: 500 | trim, default: '' | Ghi chú của người báo cáo |
| reportStatus | String | — | enum: ['pending', 'resolved', 'rejected'], default: 'pending', index | Trạng thái xử lý báo cáo |
| adminAction | String | — | enum: ['none', 'hide', 'delete'], default: 'none' | Hành động quản trị |
| adminNote | String | maxlength: 500 | trim, default: '' | Ghi chú quản trị |
| handledBy | ObjectId, ref: User | — | Reference User, default: null | Quản trị viên xử lý |
| handledAt | Date | — | default: null | Thời điểm xử lý |
| createdAt | Date | — | timestamps | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Save

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| userId | ObjectId, ref: User | — | required, Reference User, index, compound unique with targetType+targetId | Người lưu |
| targetType | String | — | required, enum: ['post', 'recipe'], index, compound unique with userId+targetId | Loại đối tượng được lưu |
| targetId | ObjectId | — | required, index, compound unique with userId+targetType | Định danh đối tượng được lưu |
| createdAt | Date | — | timestamps, compound index | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Subscription

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| userId | ObjectId, ref: User | — | required, Reference User, index, compound index | Người đăng ký premium |
| plan | String | — | required, enum: ['monthly', 'yearly'] | Gói đăng ký |
| status | String | — | enum: ['pending', 'active', 'expired', 'cancelled'], default: 'pending', index, compound index | Trạng thái đăng ký |
| startDate | Date | — | default: null | Ngày bắt đầu |
| expireDate | Date | — | default: null, index, compound index | Ngày hết hạn |
| amount | Number | — | required, min: 0 | Số tiền đăng ký |
| payment | OBJECT | — | embedded subdocument | Thông tin thanh toán nhúng |
| payment.provider | String | — | enum: ['payos'], default: 'payos' | Nhà cung cấp thanh toán |
| payment.orderCode | Number | — | required, unique sparse index | Mã đơn thanh toán |
| payment.paymentLinkId | String | — | default: null, index | Mã link thanh toán |
| payment.checkoutUrl | String | — | default: null | URL thanh toán |
| payment.qrCode | String | — | default: null | Mã QR |
| payment.paidAt | Date | — | default: null | Thời điểm thanh toán |
| payment.expiresAt | Date | — | default: null, index, compound index | Thời điểm hết hạn thanh toán |
| payment.rawWebhook | Mixed | — | default: null | Dữ liệu webhook thô |
| createdAt | Date | — | timestamps | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: User

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| uid | String | — | unique, sparse, index | Định danh người dùng bên ngoài |
| name | String | — | trim | Tên người dùng |
| displayName | String | — | trim | Tên hiển thị |
| username | String | — | trim, lowercase, unique, sparse, index | Tên định danh người dùng |
| email | String | — | required, unique, lowercase, trim | Email đăng nhập |
| emailVerified | Boolean | — | default: false | Trạng thái xác minh email |
| emailVerifiedAt | Date | — | — | Thời điểm xác minh email |
| emailVerificationOtpHash | String | — | select: false | Mã OTP xác minh email đã băm |
| emailVerificationOtpExpires | Date | — | select: false | Thời điểm hết hạn OTP xác minh email |
| passwordHash | String | — | required | Mật khẩu đã băm |
| passwordResetTokenHash | String | — | select: false | Token đặt lại mật khẩu đã băm |
| passwordResetExpires | Date | — | select: false | Thời điểm hết hạn token đặt lại mật khẩu |
| passwordResetOtpHash | String | — | select: false | OTP đặt lại mật khẩu đã băm |
| passwordResetOtpExpires | Date | — | select: false | Thời điểm hết hạn OTP đặt lại mật khẩu |
| passwordResetOtpLastSentAt | Date | — | select: false | Thời điểm gửi OTP đặt lại mật khẩu gần nhất |
| passwordResetOtpAttempts | Number | — | default: 0, select: false | Số lần thử OTP đặt lại mật khẩu |
| passwordChangedAt | Date | — | — | Thời điểm đổi mật khẩu |
| role | String | — | enum: ['user', 'admin'], default: 'user' | Vai trò người dùng |
| avatarUrl | String | — | — | Ảnh đại diện |
| bio | String | — | default: '' | Tiểu sử |
| expoPushTokens | ARRAY<String> | — | — | Token push notification |
| notificationSettings | OBJECT | — | embedded object | Cài đặt thông báo |
| notificationSettings.pushEnabled | Boolean | — | default: true | Bật thông báo đẩy |
| notificationSettings.inAppEnabled | Boolean | — | default: true | Bật thông báo trong ứng dụng |
| notificationSettings.messageEnabled | Boolean | — | default: true | Bật thông báo tin nhắn |
| notificationSettings.socialEnabled | Boolean | — | default: true | Bật thông báo xã hội |
| privacySettings | OBJECT | — | embedded object | Cài đặt quyền riêng tư |
| privacySettings.profileVisibility | String | — | enum: ['public', 'private'], default: 'public' | Chế độ hiển thị hồ sơ |
| privacySettings.allowMessagesFrom | String | — | enum: ['everyone', 'following', 'none'], default: 'everyone' | Đối tượng được nhắn tin |
| privacySettings.showActivityStatus | Boolean | — | default: true | Hiển thị trạng thái hoạt động |
| stats | OBJECT | — | embedded object | Thống kê người dùng |
| stats.postsCount | Number | — | default: 0, min: 0 | Số bài viết |
| stats.recipesCount | Number | — | default: 0, min: 0 | Số công thức |
| stats.followersCount | Number | — | default: 0, min: 0 | Số người theo dõi |
| stats.followingCount | Number | — | default: 0, min: 0 | Số người đang theo dõi |
| stats.friendsCount | Number | — | default: 0, min: 0 | Số bạn bè |
| premium | OBJECT | — | embedded object | Thông tin premium |
| premium.isActive | Boolean | — | default: false, index | Trạng thái premium |
| premium.plan | String | — | enum: ['monthly', 'yearly'], default: null | Gói premium |
| premium.startDate | Date | — | default: null | Ngày bắt đầu premium |
| premium.expireDate | Date | — | default: null, index | Ngày hết hạn premium |
| premium.subscriptionId | ObjectId, ref: Subscription | — | Reference Subscription, default: null | Gói đăng ký premium |
| warningCount | Number | — | default: 0 | Số lần cảnh báo |
| searchHistory | ARRAY<OBJECT> | — | — | Lịch sử tìm kiếm |
| searchHistory[].keyword | String | maxlength: 100 | trim | Từ khóa tìm kiếm |
| searchHistory[].searchedAt | Date | — | default: Date.now | Thời điểm tìm kiếm |
| createdAt | Date | — | timestamps | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: Username (collection: usernames)

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | String | — | Primary key, required | Khóa chính username |
| uid | String | — | required, index | Định danh người dùng sở hữu username |
| createdAt | Date | — | default: Date.now | Thời điểm tạo |

### Bảng: ViewEvent

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| targetType | String | — | required, enum: ['post', 'recipe'], index, compound unique with targetId+viewerKey | Loại đối tượng được xem |
| targetId | ObjectId | — | required, index, compound unique with targetType+viewerKey | Định danh đối tượng được xem |
| viewerKey | String | — | required, index, compound unique with targetType+targetId | Khóa định danh người xem |
| expiresAt | Date | — | required, TTL index expireAfterSeconds: 0 | Thời điểm hết hạn sự kiện xem |
| createdAt | Date | — | timestamps | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

### Bảng: ViewHistory

| FieldName | Data Type | Data Length | Constraint | Description |
|---|---|---|---|---|
| _id | ObjectId | — | Primary key, auto generated | Khóa chính |
| userId | ObjectId, ref: User | — | required, Reference User, index, compound unique with targetType+targetId | Người xem |
| targetType | String | — | required, enum: ['post', 'recipe'], index, compound unique with userId+targetId | Loại đối tượng đã xem |
| targetId | ObjectId | — | required, index, compound unique with userId+targetType | Định danh đối tượng đã xem |
| viewedAt | Date | — | default: Date.now, index, compound index | Thời điểm xem |
| createdAt | Date | — | timestamps | Thời điểm tạo |
| updatedAt | Date | — | timestamps | Thời điểm cập nhật |

## Tổng hợp quan hệ giữa các collection

| Collection nguồn | Field | Collection đích | Loại quan hệ | Ghi chú |
|---|---|---|---|---|
| Collection | userId | User | N-1 | Bộ sưu tập thuộc một người dùng |
| CollectionItem | collectionId | Collection | N-1 | Mục thuộc một bộ sưu tập |
| CollectionItem | userId | User | N-1 | Mục lưu thuộc một người dùng |
| Comment | postId | Post | N-1 | Bình luận thuộc một bài viết |
| Comment | userId | User | N-1 | Bình luận do một người dùng tạo |
| Comment | parentCommentId | Comment | Self-reference | Bình luận phản hồi bình luận cha |
| Comment | rootCommentId | Comment | Self-reference | Liên kết tới bình luận gốc |
| Comment | replyToUserId | User | N-1 | Phản hồi tới một người dùng |
| Conversation | participants | User | N-N qua mảng ObjectId | Cuộc trò chuyện có nhiều người tham gia |
| Conversation | lastMessage | Message | 1-1 tùy chọn | Tin nhắn cuối cùng của cuộc trò chuyện |
| Follow | follower | User | N-1 | Người thực hiện theo dõi |
| Follow | following | User | N-1 | Người được theo dõi |
| Like | userId | User | N-1 | Người dùng tạo lượt thích |
| MealPlan | userId | User | N-1 | Kế hoạch bữa ăn thuộc một người dùng |
| MealPlan | items[].recipeId | Recipe | N-N qua subdocument | Kế hoạch chứa nhiều công thức |
| Message | conversationId | Conversation | N-1 | Tin nhắn thuộc một cuộc trò chuyện |
| Message | senderId | User | N-1 | Người gửi tin nhắn |
| Message | readBy[].userId | User | N-N qua subdocument | Người dùng đã đọc tin nhắn |
| Notification | recipient | User | N-1 | Người nhận thông báo |
| Notification | sender | User | N-1 tùy chọn | Người gửi/tác nhân tạo thông báo |
| Payment | userId | User | N-1 | Thanh toán thuộc một người dùng |
| Payment | subscriptionId | Subscription | N-1 tùy chọn | Thanh toán gắn với gói đăng ký |
| Post | authorId | User | N-1 | Bài viết thuộc một tác giả |
| Post | recipeIds | Recipe | N-N qua mảng ObjectId | Bài viết gắn nhiều công thức |
| Recipe | authorId | User | N-1 | Công thức thuộc một tác giả |
| Recipe | categories | Category | N-N qua mảng ObjectId | Công thức thuộc nhiều danh mục |
| RecipeRating | recipeId | Recipe | N-1 | Đánh giá thuộc một công thức |
| RecipeRating | userId | User | N-1 | Đánh giá do một người dùng tạo |
| RecipeRating | parentRatingId | RecipeRating | Self-reference | Phản hồi đánh giá cha |
| RecipeRating | rootRatingId | RecipeRating | Self-reference | Liên kết tới đánh giá gốc |
| RecipeRating | replyToUserId | User | N-1 | Phản hồi tới một người dùng |
| RecipeRatingReply | recipeId | Recipe | N-1 | Phản hồi liên quan một công thức |
| RecipeRatingReply | ratingId | RecipeRating | N-1 | Phản hồi thuộc một đánh giá |
| RecipeRatingReply | userId | User | N-1 | Người tạo phản hồi |
| Report | reporter | User | N-1 | Người gửi báo cáo |
| Report | reportedUser | User | N-1 | Người bị báo cáo |
| Report | handledBy | User | N-1 tùy chọn | Quản trị viên xử lý báo cáo |
| Save | userId | User | N-1 | Người dùng lưu nội dung |
| Subscription | userId | User | N-1 | Gói đăng ký thuộc một người dùng |
| User | premium.subscriptionId | Subscription | 1-1 tùy chọn | Gói premium hiện tại của người dùng |
| ViewHistory | userId | User | N-1 | Lịch sử xem thuộc một người dùng |
