# 浮生一隅 · Phù Sinh Nhất Ngung

Một góc làm việc bên hồ với bốn mùa, chim đậu trên cành, đàn cá và nhịp sinh hoạt của người câu cá. Kéo để xoay đảo, nhấn **1–4** để đổi mùa, chọn **Làm việc** để mở dự án hoặc **P** để nghe nhạc. Khi mới mở, âm thanh tắt và mức âm lượng ban đầu là 15%.

[**Tải bản ngoại tuyến**](https://github.com/ducdg88/phu-sinh-nhat-ngung/archive/refs/heads/offline.zip) · [**Xem ba video MP4**](videos/) · [**Hướng dẫn sử dụng**](Huong-dan.txt)

![Cùng một hòn đảo trong bốn mùa xuân, hạ, thu và đông](docs/bon-mua.jpg)

## Xem video

Ba video minh họa dùng chính cảnh, hoạt ảnh và nhạc của dự án. Mỗi tệp MP4 có hình 1620 × 1080 ở 24 khung hình/giây và âm thanh AAC. Trong GitHub, mở tên tệp và chọn **Download raw file** nếu trình duyệt chưa hiện nút phát.

| Video | Thời lượng | Nội dung |
| --- | ---: | --- |
| [Bốn mùa](videos/bon-mua.mp4) | 20 giây | Màu nước, tán cây và tuyết qua bốn mùa |
| [Câu cá và nấu ăn](videos/cau-ca-va-nau-an.mp4) | 24 giây | Móc mồi, thả câu, kéo cần, thả cá và nhóm bếp |
| [Văn phòng mùa đông](videos/van-phong-mua-dong.mp4) | 26 giây | Lên thềm đá, đắp chăn dưới cây và vào đình khi tuyết rơi |

## Mở khu vườn

- **Dùng ngay trên máy** — Giải nén [bản ngoại tuyến](https://github.com/ducdg88/phu-sinh-nhat-ngung/archive/refs/heads/offline.zip) ra một thư mục riêng rồi mở `index.html`. Bản này có chế độ WebGL 2 và 16 góc toàn cảnh dự phòng mỗi mùa.
- **Dùng toàn bộ ảnh dự phòng** — Mở cửa sổ dòng lệnh tại thư mục dự án và chạy lệnh bên dưới. Trên Windows có thể thay `python3` bằng `py`. Truy cập [localhost:8080](http://localhost:8080). Khi triển khai trên máy chủ tĩnh, chọn `dist/` làm thư mục gốc.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Xem [hướng dẫn sử dụng](Huong-dan.txt) để điều chỉnh thời tiết, câu cá, thêm liên kết dự án và đồng bộ tiến độ. Các liên kết cá nhân, danh sách việc và bộ đếm giờ nằm trong bộ nhớ trình duyệt của người dùng. Mở từ địa chỉ khác sẽ dùng vùng lưu trữ mới.

## Mã và tài nguyên

| Đường dẫn | Chức năng |
| --- | --- |
| `dist/garden.js`, `dist/controls.js` | Cảnh 3D, camera, cây, hoa, mặt hồ và thao tác tương tác |
| `dist/resident.js`, `dist/figure.js`, `dist/webgl-person.js` | Đường đi, chuyển động cơ thể, trang phục, cần câu, giường, chăn và máy tính |
| `dist/wildlife.js`, `dist/climate.js` | Chim, cá, rùa, nắng, mưa, tuyết và trú thời tiết xấu |
| `dist/panorama.js`, `dist/software.js`, `dist/views/`, `dist/depth/` | 192 góc toàn cảnh, 12 cận cảnh, 4 nền nước dọc và 51 bản đồ độ sâu để che các vật ở phía sau |
| `dist/office.js`, `dist/music.js`, `dist/lotus.mp3` | Bảng công việc, trình phát và nhạc nền ngoại tuyến |
| `render-video.cjs`, `videos/` | Mã dựng và ba đoạn phim minh họa. Trang web tự vẽ hiệu ứng khi chạy, nên có thể tương tác ngay cả khi bỏ qua thư mục video. |

## Kiểm tra và dựng lại

Các bài kiểm tra chạy bằng Node.js. Chúng kiểm tra tài nguyên, đường đi, đồ đạc và thao tác âm thanh. Bài kiểm tra nhạc mô phỏng phản hồi của SoundCloud. Muốn thử nghe trực tuyến, hãy mở trang và nhấn **Phát nhạc**.

```sh
node check.mjs
node test-motion.mjs
node test-music.mjs
```

Để kết xuất lại MP4, cài Node.js 20 trở lên và FFmpeg có bộ mã hóa libx264. Chạy lần lượt từng lệnh tại thư mục dự án. Lệnh tương ứng sẽ ghi lại mỗi video trong `videos/`. Không cần cài các công cụ này để sử dụng khu vườn.

```sh
npm install --no-save --no-package-lock @napi-rs/canvas@0.1.100
node --expose-gc render-video.cjs 1
node --expose-gc render-video.cjs 2
node --expose-gc render-video.cjs 3
```

Nhánh [offline](https://github.com/ducdg88/phu-sinh-nhat-ngung/tree/offline) chứa đủ 95 tệp của bản dùng ngay. Để khôi phục chính xác tệp ZIP gốc từ hai phần trong `dist/`, chạy `node restore-offline.mjs` ở nhánh `main`. Lệnh này kiểm tra SHA-256 trước khi ghi và giữ nguyên tệp đã có.

Sau khi chỉnh sửa trang, có thể dựng lại bản ngoại tuyến với Python và Pillow bằng `python3 make-offline.py`. Xem thêm [ghi chú kỹ thuật](docs/technical-notes.md).

## Nguồn

Cảnh gốc [Guizang Isle của 歸藏](https://guizang-isle.op7418.chatgpt.site/). Thông tin tác giả được giữ trong giao diện và giấy phép Three.js nằm trong `dist/garden.js`. Các bài của [Đức Webpz](https://soundcloud.com/ducwebpz) phát trực tuyến bằng trình phát SoundCloud và cần kết nối mạng. Bản ngoại tuyến và video sử dụng nhạc **Khúc bên hồ** tạo từ `lotus.py`.
