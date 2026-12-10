# Hình ảnh game Chan và Tùn

## Cách tạo và tích hợp

Ảnh đá, bụi cây, chổi và dép được chuẩn bị thành PNG riêng trong `dist/game/`; các vật thể được cắt alpha và vùng va chạm cấu hình nhỏ hơn hình vẽ để dễ chơi. Mũ và chai bia là hai ngoại lệ: giữ pixel ảnh gốc người dùng gửi, chỉ tách nền/đặt vào game hoặc thu phóng khi vẽ.

Khuôn mặt thật tiếp tục dùng `groom-faces.png` và `bride-face-v2.png`. Thân capybara, trang phục cô dâu và tai thỏ vẽ bằng Canvas. Mũ Tùn dùng nguyên ảnh sản phẩm `tun-helmet.png`, đã tách nền theo đường bao chiếc mũ; chỉ thu phóng/vị trí để ghép lên đầu, kính hướng về bên trái/phía sau khi chạy sang phải. Chai bia `beer-bottle.png` dùng nguyên ảnh người dùng gửi, xóa nền trắng để làm vật phẩm hiếm; mỗi chai tích lũy một lượt phá đá hoặc dẫm bẹp bụi cây.

## Mô tả hình ảnh

Định hướng chung: hình minh họa 2D rõ nét cho game chạy ngang, màu sáng dễ đọc trên nền hoàng hôn đồng quê, toàn bộ vật thể nằm trong ảnh, nét viền và bóng mềm, nền alpha trong suốt. Các mô tả dưới đây tóm tắt yêu cầu tạo ảnh, để có thể tạo lại cùng phong cách.

| Tài nguyên | Tham chiếu người dùng | Mô tả tạo ảnh |
| --- | --- | --- |
| `dist/game/tun-helmet.png` | `image(20261209-165316).png` | Mũ bảo hiểm gốc, tách nền, nguyên pixel, visor hướng ra phía sau khi ghép lên đầu. |
| `dist/game/beer-bottle.png` | `image(20261209-185856).png` | Chai bia Thabrew gốc, nền trắng được tách; vật phẩm hiếm, mỗi chai cho một lượt phá đá hoặc dẫm bẹp bụi cây. |
| `dist/game/rock-v2.png` | `image(20261209-163023).png` | Một tảng đá nâu xám có vết nứt, cỏ và đá nhỏ ở chân, góc nhìn ngang ba phần tư, dáng khối lớn dễ nhận ra. |
| `dist/game/bush-v2.png` | `image(20261209-163331).png` | Một bụi cây thấp xanh lá, nhiều lớp lá tròn và sắc độ xanh sáng/tối, hình gọn rõ ở kích thước nhỏ. |
| `dist/game/broom-v2.png` | `image(20261209-164011).png` | Chổi rơm Việt Nam, cán nhựa vàng dài, đầu chổi xòe nâu bên trái và cán hướng bên phải, nằm ngang để làm vật bay. |
| `dist/game/slipper-yellow-v2.png` | `image(20261209-163649).png` | Một dép tổ ong màu vàng, quai có lỗ, đế dày và mặt giẫm có vân; mũi bên trái, gót bên phải, góc nhìn nghiêng. |
| `dist/game/slipper-red-v2.png` | Cùng ảnh dép tổ ong | Một dép tổ ong cùng kiểu, màu đỏ. |
| `dist/game/slipper-green-v2.png` | Cùng ảnh dép tổ ong | Một dép tổ ong cùng kiểu, màu xanh lá. |
| `dist/game/slipper-blue-v2.png` | Cùng ảnh dép tổ ong | Một dép tổ ong cùng kiểu, màu xanh dương. |
| `dist/game/slipper-pink-v2.png` | Cùng ảnh dép tổ ong | Một dép tổ ong cùng kiểu, màu hồng. |

Ảnh mũ bảo hiểm là ảnh gốc trong `image(20261209-165316).png`; chai bia gốc trong `image(20261209-185856).png`. Cả hai chỉ được tách nền và thu phóng khi vẽ, không vẽ lại. Các ảnh tham chiếu tạo hình nhân vật: `image(20261209-165013).png` (váy hầu gái), `image(20261209-165316).png` (mũ bảo hiểm), `image(20261209-165447).png` (tai thỏ), `image(20261209-170236).png` (thân capybara). Mặt và tên người thật giữ theo yêu cầu người dùng, tên trong game là Chan và Tùn.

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
