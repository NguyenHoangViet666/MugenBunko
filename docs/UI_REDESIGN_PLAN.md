# Kế hoạch nâng cấp giao diện MugenBunko

Nhánh: `claude/ui-redesign`, tách từ `codex/payment-integration` ngày 13/12/2026. Phạm vi là web React (`src/`). Không gồm app Expo, backend và giao diện ví/thanh toán (phần ví chờ backend BE01–BE03).

Kế hoạch dựa trên lần chạy app thật với dữ liệu demo: 1440px, 1024px, 390px, theme Washi và Charcoal, khách và bốn vai trò (độc giả, tác giả, mod, admin). Phần bàn phím mới thử ở header và hero của trang chủ.

## 1. Sản phẩm này để làm gì

- **Mục đích:** tìm một bộ light novel hợp gu rồi đọc tiếp đúng chỗ đang dừng. Tác giả viết và đăng chương.
- **Người dùng:** độc giả trẻ người Việt thích light novel và văn hóa Nhật, cùng các tác giả nghiệp dư.
- **Việc chính:** từ trang chủ hoặc Khám phá, mở một bộ truyện rồi bấm đọc. Mọi màn hình phải phục vụ đường đi này trước.

## 2. Kết quả review

### Phải sửa

1. **Thu cửa sổ còn 768px là mất cả app.** `App.tsx:359-366` đổi `isMobileDevice` mỗi khi resize, và `App.tsx:2474` thay toàn bộ app bằng màn hình "Trải nghiệm tuyệt vời nhất trên máy tính". Chia đôi màn hình laptop 1366px, iPad dọc hoặc kéo hẹp cửa sổ đều làm trang đang mở biến mất, kể cả Studio đang soạn chương. Mọi iPad (theo user agent) cũng bị chặn ở mọi kích thước.
   *Cách sửa:* không bao giờ chặn theo resize. Thay màn chặn bằng một banner nhỏ có thể đóng ("Đọc trên điện thoại tiện hơn với app Mugen"), chỉ hiện trên điện thoại thật.
2. **Bản web trên điện thoại bị tràn ngang ở 390px.** Thẻ "Tiếp tục đọc dở" và ô thống kê "Góc đọc của bạn" bị cắt mép phải. Tiêu đề hero bị cắt cụt. Placeholder ô tìm kiếm bị cắt. Nhãn "Đang ra/Series" chồng lên bìa ở "Dành riêng cho bạn". Ngày giờ trong danh sách chương xuống dòng lộn xộn.
   *Cách sửa:* xem mục Giai đoạn 2.
3. **Độ tương phản chưa đạt 4.5:1.** `--text-muted #737b82` chỉ đạt 4.06:1 trên nền washi và 4.30:1 trên thẻ trắng, mà đây là màu của toàn bộ chữ meta 11–13px. Màu sakura `#e05275` đạt 3.52–3.73:1: link "Đăng ký", các nhãn hồng, chữ trắng trên nút "Đọc ngay". Ở theme Charcoal, chữ muted trên thẻ chỉ đạt 3.95:1.
   *Cách sửa:* theme Washi dùng muted `#5f676e` (5.42:1) và sakura cho chữ/nút `#c2365a` (4.99:1 trên washi, 5.29:1 với chữ trắng). Giữ `#e05275` cho trang trí và cho theme Charcoal (5.02:1). Charcoal dùng muted `#9aa1a8` (6.51:1).
4. **Câu chữ quảng cáo không khớp dữ liệu thật.** "Nền tảng xuất bản Light Novel phi lợi nhuận hàng đầu Việt Nam", "hàng chục ngàn độc giả chân chính", "kết bạn cùng hàng ngàn Wibu", trong khi hệ thống có 30 tài khoản. Màn chặn mobile hứa "Đọc offline, thông báo đẩy, Mobile App Coming Soon", nhưng repo đã có app Expo. Nếu hội đồng hỏi lại thì rất khó trả lời.
   *Cách sửa:* viết lại theo những gì sản phẩm làm được, không dùng con số tự đặt.

### Nên sửa

5. **Bìa nào cũng giống nhau.** Mọi truyện đều dùng chung `default_novel_cover.png`, nên lưới truyện thành một bức tường cùng một hình. Ở theme Charcoal, bìa thành các khối trắng chói. Ở Tủ sách, ảnh thu nhỏ của bộ sưu tập cắt bìa thành mảng xám có chữ kanji bị xén. Đây là điểm yếu thị giác lớn nhất và cũng là cơ hội lớn nhất (xem mục 3).
6. **Trang chủ dài và lặp ý.** Có khoảng 15 khối. Thể loại xuất hiện ba lần (chip, "Xu hướng", "Bản đồ thể loại"). "Xem thêm (5)" nằm cạnh "Xem tất cả". Banner "Bắt đầu hành trình đọc sách" trùng ý với Khám phá. Cột phải hết nội dung khi mới tới khoảng một phần ba trang, nên phần dưới có một khoảng trống lớn.
7. **Nhìn ra ngay là giao diện làm theo khuôn.** Gần như khu nào cũng có nhãn chữ in hoa giãn chữ màu hồng phía trên tiêu đề ("ĐỀ CỬ #1", "TRÍCH ĐOẠN TRUYỆN CẢM HỨNG", "KHÔNG GIAN CỦA RIÊNG BẠN", "DẤU TRANG", "MUGENBUNKO · STUDIO"). Mỗi khu nằm trong một thẻ trắng bo góc với cùng một kiểu đổ bóng. Tab diễn đàn dùng emoji làm icon (✨ 🔥 📢 🖼). Link nào cũng có mũi tên → ở cuối.
8. **Kiểu viết hoa không thống nhất.** Có chỗ viết hoa mọi chữ ("Bảng Xếp Hạng", "Danh Sách Tập & Chương", "Thông Tin Cá Nhân", "Đọc Từ Đầu"), có chỗ viết hoa chữ đầu ("Bộ sưu tập", "Tổng quan"). Tiếng Việt chỉ viết hoa chữ đầu, nên thống nhất theo cách đó.
9. **Trang chi tiết truyện chưa làm tròn vai trang quan trọng nhất.** Bìa nhỏ. Khách không thấy nút lưu vào tủ. Hai hộp "Vui lòng đăng nhập" giống hệt nhau xếp chồng. Khối "Thông báo của tác giả" chiếm nguyên một thẻ chỉ để báo là trống. Cột phải chỉ có thẻ tác giả. Mỗi chương hiện "0 từ" (cần xem dữ liệu hay cách tính).
10. **Thanh phụ "Thư Viện … Vai trò: Khách" có ở mọi trang.** "Vai trò" là từ của hệ thống, không phải của người đọc, và thanh này tốn 40px chiều cao. Chỉ nên giữ breadcrumb ở các trang sâu, còn vai trò chuyển vào menu avatar.
11. **Hệ thống style bị phân mảnh.** `index.css` dài 9.846 dòng với 732 lần `!important`. Toàn bộ CSS có 120 mã màu hex khác nhau và 12 giá trị bo góc (3, 4, 5, 6, 8, 12, 16, 20, 999px…). Font được khai báo theo 4 cách khác nhau. Sửa chỗ nào cũng có rủi ro đè lên chỗ khác.
12. **Diễn đàn và hồ sơ quá tải.** Diễn đàn có ba cột cộng một dải thẻ trượt ngang với tiêu đề bị cắt. Trang hồ sơ của chính mình chủ yếu là form cài đặt, nên phần danh tính (cấp bậc, truyện đã đăng, bài viết) bị đẩy xuống.

### Có thì tốt

13. **Trình đọc** thêm thanh tiến độ mảnh trên đầu, ước lượng thời gian đọc, phím ←/→ để chuyển chương (cần kiểm tra lại), và thẻ cuối chương gồm "Chương sau" cùng bình luận.
14. **Footer** còn thưa và câu chào "Chào mừng bạn tới với MugenBunko" không nói được gì.
15. **Chuyển động:** hero tự chạy kèm thanh tiến độ. Giữ lại, nhưng rà để mọi animation đều tôn trọng `prefers-reduced-motion`.

### Đã làm tốt

- **Trình đọc** là màn hình mạnh nhất: độ dài dòng vừa phải, chữ serif dễ đọc, thanh công cụ gọn. Theme tối ổn.
- **Trang đăng nhập** có hình minh họa kệ sách riêng và form rõ ràng. Đây là trang có cá tính nhất.
- **Admin** có danh sách "Cần xử lý" dễ quét. Header và hero có vòng focus nhìn thấy được khi dùng bàn phím.

## 3. Hướng thẩm mỹ: "文庫棚 · Kệ bunko"

Giữ nhận diện Washi, Sakura và Ai (藍) hiện có. Cái cần thêm là một điểm nhớ được, lấy từ chính thế giới light novel: **cuốn bunko**, tức sách bỏ túi khổ A6. Mỗi nhà xuất bản có màu nhãn riêng trên gáy, và bìa có **obi (帯)**, dải giấy quấn ngang in câu giới thiệu.

Mọi điểm nhấn dồn vào **bìa truyện**. Các phần còn lại cần yên tĩnh và kỷ luật.

### Bìa bunko sinh tự động (`<BunkoCover>`)

```
┌────────────────┐
│ ▌Fantasy    文 │  ← vạch màu nhãn theo thể loại + 1 chữ kanji
│                │
│   Tên truyện   │  ← Literata, tự ngắt dòng; tên ngắn có thể xếp dọc
│   xếp theo     │
│   khổ bìa      │  ← nền màu thể loại, hoa văn truyền thống chìm
│  ░░░░░░░░░░░░  │     (seigaiha, asanoha, kikkō, sayagata) chọn theo id truyện
│  Tác giả       │
├────────────────┤
│ OBI: câu móc   │  ← dải obi: tag nổi bật hoặc trạng thái "Đang ra · 12 ch."
└────────────────┘
```

- Cùng một id truyện luôn ra cùng một bìa. Bìa vẽ bằng SVG và CSS, không cần ảnh, không cần backend.
- Truyện có bìa tải lên thì giữ ảnh thật. Bìa sinh chỉ thay ảnh mặc định.
- Một component dùng cho cả 19 chỗ đang hiển thị bìa, ở ba cỡ: thumb, card, hero.
- Theme Charcoal giảm độ sáng nền bìa nên không còn khối trắng chói.

Màu nhãn theo thể loại lấy từ màu truyền thống Nhật, đã giảm độ chói:

| Thể loại | Màu |
|---|---|
| Fantasy | Ai 藍 `#2f4a6d` |
| Isekai | Wakatake 若竹 `#3f6b5a` |
| Romance | Sakuranezu 桜鼠 `#9e5a68` |
| Sci-Fi | Tetsukon 鉄紺 `#26364a` |
| Slice of Life | Yamabuki 山吹 `#a87a26` |
| Trinh thám | Sumi 墨 `#2b2b2e` |
| Hài hước | Kaki 柿 `#b0613a` |

### Token

| Vai trò | Washi | Charcoal |
|---|---|---|
| Nền | `#faf8f5` | `#121214` |
| Mặt thẻ | `#ffffff` | `#1c1c1f` |
| Chữ chính, mực sumi | `#2a2e30` | `#e2e2e7` |
| Chữ phụ | `#5f676e` | `#9aa1a8` |
| Sakura (chữ, nút) | `#c2365a` | `#e05275` |
| Ai, nền tối cấu trúc | `#1c2d37` | `#293f4c` |

- **Chữ:** **Literata** cho tiêu đề và nội dung đọc. Font này được thiết kế cho đọc dài trên màn hình, hỗ trợ tiếng Việt và có trục optical size nên cỡ lớn trông như font display. **Be Vietnam Pro** thay Inter cho giao diện, vì được làm cho dấu tiếng Việt nên dấu chồng không bị chật. Noto Serif JP chỉ dùng cho chữ kanji ở logo và bìa.
- **Thang chữ** theo tỉ lệ 1.25: 13 / 15 / 17 (thân) / 21 / 26 / 33 / 41px. Trình đọc giữ thang riêng mà người đọc tự chỉnh.
- **Bo góc** chỉ còn ba mức theo cấp bậc: 4px cho chip và input, 10px cho thẻ, 999px cho nút tròn. Bìa sách bo 2px, như góc sách thật.
- **Khoảng cách** theo bước 4px. Các khu phân tách bằng khoảng trắng và tiêu đề, không bọc mỗi khu trong một thẻ.

### Những gì bỏ

- Nhãn in hoa giãn chữ phía trên tiêu đề. Chỉ giữ nơi nó mang thông tin, ví dụ trạng thái truyện.
- Mũi tên → gắn cuối link.
- Emoji làm icon giao diện (emoji trong nội dung người dùng viết thì giữ).
- Đổ bóng giống nhau dưới mọi thẻ.
- Hiệu ứng trồi lên khi cuộn ở từng khu. Chỉ giữ một khoảnh khắc chuyển động, ở kệ đề cử.

> Tự soát: nền kem kết hợp tiêu đề serif là lựa chọn mặc định rất phổ biến. Kế hoạch vẫn giữ vì đây là nhận diện sẵn có của MugenBunko. Sự khác biệt đến từ bìa bunko có màu nhãn và obi, từ màu Ai làm mảng tối thay cho màu đen, và từ việc chọn font theo khả năng hiển thị tiếng Việt thay vì font mặc định.

## 4. Lộ trình

Mỗi giai đoạn là một commit (hoặc vài commit) có ảnh chụp trước và sau ở 390, 768 và 1440px, cả theme sáng lẫn tối. Sau mỗi giai đoạn chạy lại các browser test liên quan, như `test:header:browser`, `test:hero:browser` và `test:navigation:browser`.

| # | Giai đoạn | Nội dung | Kết quả kiểm được |
|---|---|---|---|
| 0 | Nền token | Tạo `src/styles/tokens.css`. Đổi font. Sửa tương phản. Rà chữ hoa thành viết hoa chữ đầu. Chưa đổi bố cục | Không còn cặp màu nào dưới 4.5:1. Ảnh chụp các trang vẫn giữ nguyên bố cục |
| 1 | Bìa bunko | Tạo `BunkoCover`, thay vào 19 chỗ. Sửa ảnh thu nhỏ bộ sưu tập | Lưới truyện phân biệt được từng bộ. Theme tối không còn khối trắng |
| 2 | Di động | Bỏ màn chặn theo resize và thay bằng banner đóng được. Sửa tràn ngang ở 390px cho Trang chủ, Chi tiết, Trình đọc, Diễn đàn, Tủ sách. Sửa bố cục 768–1024px | Không trang nào cuộn ngang ở 360–1440px. Thu cửa sổ không làm mất trang |
| 3 | Trang chủ | Hero thành "kệ đề cử" có một cuốn được kéo ra. Gom còn 7 khu: Đọc tiếp, Chương mới, Xếp hạng, Khám phá, Tuyển tập, Cộng đồng, Lời mời sáng tác. Bỏ các khối trùng. Cân hai cột | Trang ngắn khoảng một nửa. Không còn khối trùng ý |
| 4 | Chi tiết truyện | Bìa lớn có obi. Nút Đọc / Lưu / Chia sẻ, kể cả cho khách. Mục lục theo quyển. Gộp Đánh giá và Bình luận thành tab. Ẩn khối trống | Khách lưu được hoặc được dẫn đi đăng nhập trong một bước |
| 5 | Dọn dấu vết khuôn mẫu | Library, Forum (còn 2 cột), Profile (danh tính đặt trước cài đặt), Studio: bỏ nhãn in hoa, thẻ lồng thẻ, emoji, mũi tên. Bỏ thanh "Vai trò" | Quét ảnh chụp không còn các mẫu ở mục 2.7 |
| 6 | Hoàn thiện | Phần thêm cho trình đọc. Footer. Rà `prefers-reduced-motion`. Rà focus và nhãn cho nút chỉ có icon. Bộ ảnh trước/sau cho báo cáo | Dùng bàn phím đi hết đường tìm truyện → đọc. Có bộ ảnh cho báo cáo |

Nên làm theo thứ tự này: token trước để các bước sau không phải sửa màu hai lần. Bìa làm sớm vì đổi diện mạo nhiều nhất với ít rủi ro nhất. Di động làm trước khi dựng lại trang chủ để bố cục mới sinh ra đã responsive.

### Tiến độ

**GĐ 0 — xong (13/12/2026).**
- Token nằm trong `src/styles/tokens.css`, nạp trước `index.css`.
- Font: Literata cho tiêu đề và phần đọc, Be Vietnam Pro cho giao diện, Noto Serif JP chỉ dùng cho kanji.
- Màu chữ phụ và màu hồng được chỉnh lại ở cả ba theme. Nền hồng có chữ trắng dùng `--sakura-fill`.
- Đã đổi 125 nhãn sang viết hoa chữ đầu. Nhãn eyebrow in hoa để lại cho GĐ 5.

**GĐ 1 — xong (13/12/2026).**
- `src/components/BunkoCover.tsx` và `src/utils/bunkoCover.ts` thay 19 chỗ hiển thị ảnh bìa, cộng với kệ bộ sưu tập và trang bộ sưu tập công khai.
- Truyện có ảnh bìa tải lên vẫn dùng ảnh đó. Nếu ảnh lỗi thì rơi về bìa sinh.
- Bìa tự co theo container query:
  - Từ 120px trở lên: đủ chi tiết.
  - Từ 72 đến 120px: bỏ thể loại và tác giả.
  - Dưới 72px: chỉ còn ấn kanji và obi.
- Trên bìa sinh, nhãn phủ cũ ("Đang ra", "Series", số chương) bị ẩn vì obi đã ghi các thông tin này.

**GĐ 2 — xong (27/12/2026).**
- Bỏ màn chặn điện thoại. Web chạy thẳng ở 320px trở lên, không trang nào cuộn ngang.
- Menu, bảng thông báo, khung chat, Studio và trang quản trị có bố cục riêng cho màn hẹp.

**GĐ 3 — xong (27/12/2026).**
- Trang chủ mở bằng kệ đề cử: năm cuốn, một cuốn được kéo ra (`src/pages/home/HeroShelf.tsx`). Quản trị viên ghim cuốn đứng đầu cho mọi độc giả.
- Kệ tự chuyển, dừng khi trỏ chuột, focus, cuộn khỏi màn hoặc bấm dừng. Người bật giảm chuyển động thì kệ đứng yên.

**GĐ 4 — xong (27/12/2026).**
- Trang truyện có bìa lớn, mục lục theo tập, đánh giá và bình luận đứng riêng từng khu. Khách bấm lưu được dẫn đi đăng nhập rồi quay lại đúng chỗ.

**GĐ 5 — xong (27/12/2026).**
- Mỗi trang có thư mục riêng trong `src/pages/` và file CSS riêng trong `src/styles/`. `index.css` cũ (9.793 dòng) đã bỏ.
- Mỗi trang có đường dẫn thật (`/novel/1/reader/0`). Link kiểu `#/...` cũ vẫn mở đúng chỗ.

**GĐ 6 — xong (27/12/2026).**
- Hộp thoại chung giữ focus và đóng bằng Esc. Có trang 404. Mười hai bài kiểm tra trình duyệt chạy lại ở mỗi lần push.

## 5. Lưu ý

- Nhánh này tách từ `codex/payment-integration`, nên mang theo các commit thanh toán, bản redesign Home ngày 09/11 và các file chưa commit (seed demo, sửa `Forum.tsx`). Khi mở PR vào `main` cần merge nhánh payment trước, hoặc rebase nhánh UI lên `main` và cherry-pick commit Home.
- `.claude/launch.json` chạy backend ở cổng 5055 và frontend ở 5180, vì cổng 5000 đang bị một tiến trình khác dùng.
