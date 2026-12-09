# Ảnh nhân vật game

- Chú rể: `dist/game/groom-faces.png`, lấy vùng đầu bên trái từ atlas đã tách trước đó; vùng bên phải không dùng trong giao diện.
- Cô dâu thay mới: `dist/game/bride-face-v2.png`, PNG trong suốt, lấy từ ảnh người dùng gửi `image(20261209-105211).png`.
- Tạo bằng công cụ tạo/sửa ảnh tích hợp; không dùng CLI. Bản gốc tạo ra được giữ nguyên; bản dùng trong dự án đã chép vào thư mục game.
- Thân người, đường làng, cảnh nền, chổi, dép, bụi cây và đá được vẽ bằng Canvas trong mã nguồn. Hai font vẫn theo thiệp hiện có.

Prompt tách đầu cô dâu mới:

> Use case: background-extraction. Asset type: photographic bride head cutout for a lighthearted wedding runner game. Input image is the edit target. Extract ONLY the woman's actual head including all her dark hair, ears where visible, face and chin. Preserve her exact identity, tilted head angle, closed eyes, small smile, skin texture and natural original photographic appearance. Remove all indoor background, beige clothing, neck/body, BOTH hands and arms framing her cheeks. Keep the original face, do not redesign or beautify it, do not open her eyes, no cartoonization. Where hands touch the face, clean only the external silhouette subtly and preserve the existing visible cheek/chin shape. Head only, no floating hands. Place the complete head centrally with a little breathing room on a truly transparent background, with a thin white sticker outline following hair and face silhouette. No text, no props, no solid background. One isolated cutout image.
