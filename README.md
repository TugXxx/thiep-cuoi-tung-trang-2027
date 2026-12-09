# Thiệp cưới 19.03.2027

Website HTML/CSS/JavaScript thuần, không cần cài thư viện hoặc dịch vụ trả phí.

## Nội dung

- Sửa tên, địa chỉ, giờ tiệc, bản đồ riêng cho nhà trai/nhà gái trong `locations` và ảnh trong `dist/config.js`.
- Nguyễn Tùng và Lê Trang. Ăn hỏi 17/03/2027, mời tiệc 18/03/2027, cưới 19/03/2027.
- Lời mời riêng theo tên khách: thêm `?to=Tên%20khách` vào địa chỉ trang.
- Nút lưu lịch tạo sự kiện cả ngày; giờ đón khách theo thông tin được điền sau.
- Biểu mẫu xác nhận là Google Biểu mẫu đã liên kết với Google Trang tính của chủ thiệp.
- Không đưa đường dẫn bảng quản lý khách hoặc thông tin truy cập riêng vào trang cho khách.

## Chèn ảnh cưới sau

Có sẵn ba khung ảnh ở phần album. Đặt ảnh vào thư mục `dist/images/`, rồi điền `src` tương ứng trong `dist/config.js`, ví dụ `src: './images/anh-cuoi-1.jpg'`. Có thể dùng URL HTTPS của ảnh. Giá trị `position` điều chỉnh vị trí khuôn mặt khi cắt khung, ví dụ `50% 30%`.

Khung chưa có đường dẫn sẽ hiển thị lời nhắn chờ ảnh. Khung đã có đường dẫn sẽ hiển thị ảnh thật. Sau khi thay đổi, cần xuất bản bản cập nhật để mọi khách đều thấy ảnh; trang dành cho khách không chứa nút quản trị.

## Chạy và đưa lên web

Toàn bộ website nằm trong `dist/`. Có thể phục vụ thư mục này bằng bất kỳ máy chủ web tĩnh nào. Liên kết tài nguyên dùng đường dẫn tương đối để có thể đặt website trong một thư mục con.

Trang chỉ chứa dữ liệu thiệp và địa chỉ dịch vụ biểu mẫu công khai. Lời hẹn được ghi vào Google Biểu mẫu và Trang tính; trình duyệt nhớ hồ sơ của khách để quay lại, cùng tối đa một điểm đang chờ gửi khi mất mạng. Chơi ẩn danh chỉ giữ trạng thái phiên và suất chơi tạm thời, không lưu kết quả.

Địa chỉ hai gia đình: Thôn Đại Lộc, xã Triệu Lộc, tỉnh Thanh Hóa. Nhà trai: 19.974423, 105.839431. Nhà gái: 19.970606, 105.8383117. Hai nút chỉ đường dùng đúng liên kết Google Maps đã được cung cấp.

## Nhạc và phông chữ

Hai phông chính là Cormorant Garamond (tiêu đề, tên) và Be Vietnam Pro (nội dung, nút bấm). Chữ nhấn dùng màu/cỡ chữ; không dùng biến thể nghiêng.

Nhạc thiệp là file Kituchat/Capybara do người dùng cung cấp, tại `dist/audio/capybara.mp3`. Bấm mở phong bì gọi `audio.play()` trực tiếp trong thao tác của khách. Nhạc game dùng file `dist/audio/subway-surfers.mp3` do người dùng cung cấp. Vào game sẽ dừng nhạc thiệp và phát nhạc game; trở lại thiệp sẽ dừng nhạc game và khôi phục lựa chọn phát nhạc thiệp. Hai nút bật/tắt giữ lựa chọn riêng, không phát chồng hai bài. Âm lượng mặc định 35%, lặp bài. Khi đổi tab, nhạc tạm dừng; nếu trình duyệt chặn phát thì hiện hướng dẫn chạm lại nút nhạc.

## Ngày âm lịch

- Ăn hỏi 17/03/2027: 10/02 năm Đinh Mùi.
- Tiệc mời 18/03/2027: 11/02 năm Đinh Mùi.
- Lễ thành hôn 19/03/2027: 12/02 năm Đinh Mùi.
- Đã đối chiếu theo lịch Việt Nam UTC+7: https://www.aamlich.com/lich-am/2027/thang-3/ .

## Quà mừng và lời chúc

Hai mã QR nằm trong `dist/gifts/`, được tạo lại từ đúng chuỗi dữ liệu quét từ ảnh người dùng cung cấp, không đổi thông tin thanh toán. Đã kiểm tra checksum, BIN ngân hàng, số tài khoản, tên chủ tài khoản và quét lại ảnh mã xuất ra. Giữ số tài khoản dạng chuỗi để bảo toàn số 0 đầu của cô dâu. Mục quà mừng cho phép lưu mã và sao chép số tài khoản.

Biểu mẫu xác nhận có thêm câu hỏi đoạn văn “Lời chúc phúc gửi cô dâu và chú rể”, không bắt buộc; câu trả lời tiếp tục lưu về bảng quản lý đã liên kết.


## Game và ba cách mở thiệp

Game Canvas 2D dùng chung sân 960×540 (16:9), phóng vừa toàn bộ sân vào màn hình, không cắt vùng nhìn. Tùn ở x=480 (giữa sân), Chan giữ nguyên khoảng cách 270 đơn vị phía sau. Chan chỉ bắt kịp sau va chạm thật; không có đếm ngược bị bắt. Giữ khuôn mặt thật đã tách từ ảnh người dùng; mặt cô dâu lấy từ ảnh mới ngày 09/12/2026. Tùn có thân capybara nâu, chân ngắn, đội mũ bảo hiểm đen tai mèo ngược với kính hướng về phía sau. Chan mặc váy hầu gái hồng/đen, tạp dề trắng và mũ tai thỏ. Tên nhân vật game không thay tên trên thiệp hoặc tên khách trên bảng điểm.

Điện thoại phải quay ngang mới chơi. Quay dọc, đổi tab hoặc mất tiêu điểm sẽ tạm dừng. Bắt đầu/tiếp tục có đếm 3 giây, không cộng điểm trong lúc đếm. Điện thoại: vuốt lên nhảy, vuốt xuống cúi; có hai nút dự phòng. Máy tính: Space/↑/W nhảy, ↓/S cúi, P hoặc Esc tạm dừng. Mọi cách nhập dùng cùng động tác: nhảy 1 giây, cúi 0,9 giây; giữ phím không kéo dài động tác. Nút toàn màn hình gọi API của trình duyệt và thử khóa chiều ngang nếu được hỗ trợ. Nếu không được phép, hiện thông báo và vẫn cho chơi ngang trong trang; không giả báo đã bật toàn màn hình.

Tốc độ bắt đầu 150 đơn vị/giây, mỗi 7,5 giây chơi tăng 15 đơn vị/giây, tối đa đúng 1.000. Tốc độ và nhịp vật cản cùng tăng; nhịp bắt đầu khoảng 2,4–2,9 giây rồi giảm, giữ khoảng cách tới nhau tối thiểu 1,45 giây và thời gian phục hồi động tác ít nhất 0,32 giây. Thời gian nhảy/cúi giữ nguyên. Đá và bụi cây lớn, rõ hơn, từ phía trước cần nhảy. Chổi cán vàng và dép tổ ong từ sau bắt buộc phải cúi; nhảy ở bất kỳ độ cao nào vẫn va chạm khi vật bay đến. Trước khi ném, Chan giơ vật trong 0,55 giây. Dép có năm màu vàng, đỏ, xanh lá, xanh dương, hồng; thứ tự màu dùng cùng lịch xác định cho mọi thiết bị. Chạy 12 đơn vị sân được 1 mét/điểm. Google Apps Script version 4 đã cập nhật giới hạn điểm theo tốc độ tối đa mới, giữ dữ liệu hiện có và giới hạn 20 suất chơi.

Lịch vật cản chọn thời điểm tới chú rể trước rồi tính ngược lúc xuất hiện. Tích phân tốc độ qua từng mốc 7,5 giây giữ đúng vị trí và thời gian tới. Bộ lập lịch kiểm tra đường nhảy/cúi có đệm va chạm, thời gian phục hồi và cảnh báo ít nhất 0,72 giây trước vùng tiếp xúc; ở tốc độ cao, cảnh báo đá/bụi cây có thể hiện trước khi vật vào sân. Tổ hợp bất khả thi bị giãn ra. Mọi lượt dùng cùng hạt giống và lịch độc lập thao tác người chơi. Mô phỏng bước cố định 1/120 giây, giữ phần thời gian dư giữa các khung hình; tần số vẽ và kích thước màn hình không đổi hình học, lịch, thời gian chơi hay điểm. Khựng quá 2 giây sẽ tạm dừng; khựng ngắn vẫn xử lý đủ va chạm. Chi tiết hình ảnh và nguồn tham chiếu: `docs/game-assets.md`.

Màn đầu dùng CTA “Hãy giúp chú rể chạy thoát cô dâu! Đua điểm rinh quà. NGAY!”. Ba nút nằm cùng khu vực: gửi lời hẹn, chọn tên đã đăng ký, hoặc chơi ẩn danh. Hướng dẫn vào game, cách chơi và thể lệ nhận quà nằm ngay dưới các nút. Khách mới điền tên, phía khách, thông tin quen biết/nhận diện, tham dự, số người và lời chúc (tùy chọn). Khách quay lại chọn đúng tên từ danh sách họ tên A–Z, có ghi chú phía khách và cách quen biết; có tìm kiếm không dấu. Chọn lại tên không gửi lại Google Biểu mẫu và không cho sửa lời hẹn của người khác. Hồ sơ đã đăng ký trên cùng thiết bị được nhớ lại.

Cả ba lựa chọn đều dẫn về thiệp. Khách mở phong bì bằng thao tác thật để phát nhạc, xem thiệp rồi kéo xuống cuối, bấm nút duy nhất “Vào game” và “Bắt đầu chạy”. Không có lối vào game trực tiếp từ màn đăng ký. Mục RSVP cho phép gửi/cập nhật lời hẹn hoặc đổi người chơi. Chơi ẩn danh được xem thiệp, không gửi thông tin từ các ô biểu mẫu, không lưu điểm, không xếp hạng và không xét thưởng.

Lưu trữ: Google Biểu mẫu hiện có nhận lời hẹn; một tab `Điểm game và khách` trong cùng Google Trang tính giữ thông tin mới nhất và một kỷ lục cho mỗi khách. Khóa phân biệt gồm tên + phía khách + thông tin quen biết, chuẩn hóa khoảng trắng và chữ hoa/thường. Sửa lời hẹn khi có mã khách hợp lệ vẫn giữ ID và kỷ lục. Mỗi lượt chơi cập nhật các ô trong cùng dòng; không thêm một dòng điểm sau mỗi ván. Google Biểu mẫu vẫn có lịch sử gửi lại khi khách sửa lời hẹn.

Bảng xếp hạng trả về top 10 gồm tên, phía khách và điểm cao nhất, cùng các nhóm giải đã đối chiếu. Nút BXH trong game mở bảng điểm và tạm dừng đường chạy; đóng bảng để tiếp tục qua đếm 3 giây nếu trước đó đang chơi. Danh sách chọn lại tên công khai họ tên, phía khách và thông tin quen biết theo yêu cầu; không trả về lời chúc, số người, câu trả lời dự tiệc hay liên kết bảng quản lý. Chọn tên chỉ nhận mã HMAC dành cho chơi, khác mã sửa lời hẹn. Điểm được giới hạn theo thời gian lượt chơi; đây là game vui, chưa có cơ chế chống mạo danh hoặc gian lận tuyệt đối.

### Kết nối Google

Mã Google Apps Script: `google-apps-script/Code.gs`. Đã đặt vào dự án của chủ tài khoản:
https://script.google.com/u/0/home/projects/1_zmBZKRVO-u6HFHzdHoZku6vt4dlFxkA56BiL6Z1IyEWLgieq3sjz_RV/edit

1. Đồng bộ mã mới nhất từ file trên vào dự án; lưu.
2. Chủ tài khoản xem và cấp quyền Google Trang tính và Google Biểu mẫu cho dự án do mình sở hữu. Chủ tài khoản đã đồng ý cấp quyền trong cuộc trò chuyện; đã xác nhận cả hai quyền và khởi tạo thành công.
3. Chạy `setupWedding` một lần, giữ mọi dữ liệu và câu trả lời hiện có.
4. Triển khai dưới dạng Web app, chạy bằng tài khoản chủ, quyền truy cập Anyone. Không cần chia sẻ công khai bảng quản lý.
5. Điền URL `/exec` được Google trả về vào `guestBackendUrl` trong `dist/config.js`.
6. Xác minh đăng ký thật, đọc bảng điểm, cập nhật kỷ lục và xuất bản lại cùng Site công khai. Không xuất bản khi URL backend đang trống: biểu mẫu sẽ chặn mở thiệp và báo chưa kết nối.

Các hàm phụ có hậu tố `_` để không gọi từ `google.script.run`. Bridge kiểm tra chính xác origin thiệp, nonce ngẫu nhiên và nguồn cửa sổ. File và iframe thử nghiệm chỉ dùng nội bộ đã được gỡ, không đóng gói.

### Kiểm tra

`node --test tests/*.test.cjs` — 35 kiểm tra. Game: chỉ va chạm mới bị bắt; vùng nhảy thoáng ở tốc độ chậm/tối đa và mốc đổi tốc độ; vật bay bắt buộc cúi, nhảy vẫn thua; động tác cố định; tạm dừng; lịch an toàn qua 24 hạt giống; nhịp nhanh dần nhưng giữ khoảng phục hồi; mô phỏng 10 phút cho 5 chiều rộng màn hình; cùng đầu vào ở 15/30/60/120 FPS và khung hình không đều cho kết quả giống hệt; chạy 15 phút đạt tốc độ 1.000, đủ năm màu dép. Google: đăng ký, trùng tên, giữ một kỷ lục, dữ liệu công khai, chọn lại tên, ẩn danh, giới hạn 20 suất, thời hạn suất, bốn giải thưởng và điểm hợp lệ sau 10 phút ở tốc độ mới. Nhạc: chuyển bài không chồng, lựa chọn tắt riêng, đổi tab và chuyển nhanh.

Đã kiểm tra giao diện máy tính bằng trình duyệt với backend thử nội bộ: mở game sau thiệp, tỉ lệ sân đúng 16:9, hình Chan/Tùn, đếm vào ván, tạm dừng khi xem BXH và đếm lại khi đóng, kết thúc khi vấp đá, nhạc chuyển đúng khi vào/ra và tắt nhạc game. Trình duyệt kiểm tra không cho bật toàn màn hình; thông báo dự phòng hiển thị đúng. Các lần kiểm tra trước đã nhận phím Space; đường nhảy/cúi và tốc độ cao được kiểm tra bằng mô phỏng ở trên. Chưa xác nhận thao tác vuốt, xoay hoặc toàn màn hình trên điện thoại thật; lần kiểm tra vuốt trước bị duyệt tự động chặn do giới hạn sử dụng. Các luồng đăng ký/chọn tên/ẩn danh đều đi qua thiệp. Đã triển khai Google Apps Script version 4 trên cùng địa chỉ; không chạy lại khởi tạo và không thêm khách thử vào Google Biểu mẫu.


## Giới hạn 20 người và bốn giải thưởng

- Khóa ScriptLock bảo vệ việc kiểm tra và giữ suất: tối đa 20 người đang chơi, tính chung cả có tên và ẩn danh, không giới hạn người xem thiệp. Suất ẩn danh chỉ lưu tạm trong Script Properties, không tạo dòng khách hoặc điểm. Mô phỏng 30 người cùng xin vào xác nhận đúng 20 được vào và 10 nhận trạng thái đủ lượt; chưa phải thử tải thật trên Google.
- Giữ suất 90 giây, gia hạn cách nhau khoảng 28–32 giây khi game đang chạy. Tạm dừng không gia hạn; khi tiếp tục phải xin giữ suất lại nếu đã hết hạn. Hết ván hoặc trở về thiệp sẽ gửi điểm và giải phóng suất; đóng tab/mất mạng đột ngột thì tự hết hạn. Client tạm dừng trước khi suất hết hạn nếu không kết nối được.
- Khi Google đang bận, yêu cầu thử lại có khoảng chờ ngẫu nhiên. Điểm chưa gửi được giữ trong một bản ghi trên thiết bị và được gửi lại trước ván tiếp theo; mỗi khách vẫn chỉ có một dòng kỷ lục trong Sheet.
- Ba giải cho ba người có điểm cao nhất có mặt tại lễ thành hôn 19/03/2027; thêm một giải cho người vắng mặt có điểm cao nhất. Phải ghi tên và gửi lời hẹn lần chơi đầu để tham gia; mỗi người một giải, chơi nhiều lần chỉ giữ kỷ lục. Đồng điểm ưu tiên kỷ lục sớm hơn. Quà và thời điểm chốt chưa định, hiển thị sẽ thông báo sau theo người dùng.
- Cột S `Dự lễ 19/03`: chọn `Chưa đối chiếu`, `Có mặt` hoặc `Vắng mặt`. Chỉ những người đã đối chiếu đúng nhóm mới được xét ba giải có mặt hoặc một giải vắng mặt; độc lập câu trả lời dự tiệc 18/03. Không mặc định người chưa đối chiếu là vắng mặt. Những cột kỹ thuật A:B và N:R được ẩn để quản lý dễ hơn.
- Tài liệu quota chính thức đã đối chiếu: https://developers.google.com/apps-script/guides/services/quotas (30 lượt thực thi đồng thời mỗi người dùng tại thời điểm kiểm tra). Số ván đang chạy khác số lượt script đang thực thi: game vẽ và xử lý trên máy khách, chỉ gọi Google lúc gửi/cập nhật.

## GitHub Pages (bản sao)

Website tĩnh được xuất từ `dist/` bằng GitHub Actions trong `.github/workflows/pages.yml`. Sau khi đẩy nhánh `main`, vào **Settings → Pages** và chọn **GitHub Actions** làm nguồn xuất bản. URL dự kiến: `https://tugxxx.github.io/thiep-cuoi-tung-trang-2027/`.

Để bản GitHub Pages dùng chung Google Biểu mẫu, Google Trang tính và giới hạn 20 người chơi, triển khai phiên bản mới của `google-apps-script/Code.gs`. Mã đã cho phép cả origin của Site hiện tại và `https://tugxxx.github.io`. Không chạy lại `setupWedding`; các dữ liệu khách hiện có được giữ nguyên.
