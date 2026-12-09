# Hình ảnh game Chan và Tùn

## Cách tạo và tích hợp

Ngày 10/12/2026 (Việt Nam), tạo từng vật thể bằng công cụ tạo ảnh tích hợp từ ảnh tham chiếu do người dùng cung cấp. Mỗi ảnh là một vật thể riêng trên nền trong suốt, không chữ, không logo. Giữ nguyên PNG đầu ra trong `dist/game/`; không dùng xử lý ảnh bằng Python. `dist/game-assets.js` chỉ ghi vùng alpha hữu ích để Canvas cắt khoảng trống khi vẽ. Vùng va chạm được cấu hình riêng, nhỏ hơn hình vẽ để dễ chơi.

Khuôn mặt thật tiếp tục dùng `groom-faces.png` và `bride-face-v2.png`. Thân nhân vật, trang phục, tai thỏ và mũ bảo hiểm vẽ bằng Canvas, có chuyển động theo trạng thái chạy, nhảy, cúi. Mũ Tùn đội ngược: kính nhô về bên trái/phía sau khi nhân vật chạy sang phải. Không dùng ảnh mẫu trang phục hoặc ảnh sản phẩm nguyên tấm trong giao diện.

## Mô tả hình ảnh

Định hướng chung: hình minh họa 2D rõ nét cho game chạy ngang, màu sáng dễ đọc trên nền đêm, toàn bộ vật thể nằm trong ảnh, nét viền và bóng mềm, nền alpha trong suốt. Các mô tả dưới đây tóm tắt yêu cầu tạo ảnh, để có thể tạo lại cùng phong cách.

| Tài nguyên | Tham chiếu người dùng | Mô tả tạo ảnh |
| --- | --- | --- |
| `dist/game/rock-v2.png` | `image(20261209-163023).png` | Một tảng đá nâu xám có vết nứt, cỏ và đá nhỏ ở chân, góc nhìn ngang ba phần tư, dáng khối lớn dễ nhận ra. |
| `dist/game/bush-v2.png` | `image(20261209-163331).png` | Một bụi cây thấp xanh lá, nhiều lớp lá tròn và sắc độ xanh sáng/tối, hình gọn rõ ở kích thước nhỏ. |
| `dist/game/broom-v2.png` | `image(20261209-164011).png` | Chổi rơm Việt Nam, cán nhựa vàng dài, đầu chổi xòe nâu bên trái và cán hướng bên phải, nằm ngang để làm vật bay. |
| `dist/game/slipper-yellow-v2.png` | `image(20261209-163649).png` | Một dép tổ ong màu vàng, quai có lỗ, đế dày và mặt giẫm có vân; mũi bên trái, gót bên phải, góc nhìn nghiêng. |
| `dist/game/slipper-red-v2.png` | Cùng ảnh dép tổ ong | Một dép tổ ong cùng kiểu, màu đỏ. |
| `dist/game/slipper-green-v2.png` | Cùng ảnh dép tổ ong | Một dép tổ ong cùng kiểu, màu xanh lá. |
| `dist/game/slipper-blue-v2.png` | Cùng ảnh dép tổ ong | Một dép tổ ong cùng kiểu, màu xanh dương. |
| `dist/game/slipper-pink-v2.png` | Cùng ảnh dép tổ ong | Một dép tổ ong cùng kiểu, màu hồng. |

Các ảnh tham chiếu tạo hình nhân vật: `image(20261209-165013).png` (váy hầu gái), `image(20261209-165316).png` (mũ bảo hiểm), `image(20261209-165447).png` (tai thỏ), `image(20261209-170236).png` (thân capybara). Mặt và tên người thật giữ theo yêu cầu người dùng, tên trong game là Chan và Tùn.

## Đường dẫn đầu ra gốc tại thời điểm tạo

Các bản dùng trong web đã lưu trong Git ở bảng trên; đường dẫn scratch bên dưới chỉ là dấu vết nguồn tạo ảnh, có thể hết hạn.

| Vật thể | Đường dẫn đầu ra gốc |
| --- | --- |
| Đá | `/workspace/scratch/91eccfb71d6f/generated_images/exec-71465b70-6b1f-4943-94e7-a8a94de63e2c.png` |
| Bụi cây | `/workspace/scratch/91eccfb71d6f/generated_images/exec-875c2b61-7976-4466-adfc-8ab5966f8f7b.png` |
| Chổi | `/workspace/scratch/91eccfb71d6f/generated_images/exec-f685f043-4ad7-4972-b808-05d876fb5a6d.png` |
| Dép vàng | `/workspace/scratch/91eccfb71d6f/generated_images/exec-87660406-2542-4875-b3db-29e921985ff9.png` |
| Dép đỏ | `/workspace/scratch/91eccfb71d6f/generated_images/exec-0c0922b0-7944-412b-9976-a77866d66676.png` |
| Dép xanh lá | `/workspace/scratch/91eccfb71d6f/generated_images/exec-865caa26-d18c-4722-b8a0-fe45794ddbef.png` |
| Dép xanh dương | `/workspace/scratch/91eccfb71d6f/generated_images/exec-5b6f351d-b935-4248-a39b-14945423bbfb.png` |
| Dép hồng | `/workspace/scratch/91eccfb71d6f/generated_images/exec-2891604e-3049-4958-b70b-723b95e8ae66.png` |

## Âm thanh

Hai tệp MP3 được sao chép nguyên dữ liệu từ file người dùng, không tạo lại hoặc tải từ YouTube:

- `dist/audio/capybara.mp3`: Kituchat, khoảng 119,8 giây, cho thiệp.
- `dist/audio/subway-surfers.mp3`: Subway Surfers Main Theme, khoảng 139,7 giây, cho game.

Nhạc thiệp khởi động bằng thao tác mở phong bì; vào game và trở về thiệp chuyển giữa hai bài, không phát đồng thời.
