# Kiểm tra vòng đời Creator Core

Ngày kiểm: 21/11/2026 · nhánh `arena/1fe1361c-soul-of-hero`

## 1. Kết luận

Luật của Core chạy đúng từ đầu đến cuối. Một nhân vật chỉ được phát nguyên liệu thô đã tự làm năng lượng, dựng Workbench, chế Core, dùng đủ ba chiêu, nâng cấp hai lần, dùng đến mòn hết rồi sửa lại. Không bước nào kẹt, không lần từ chối nào bị trừ đồ.

Chỗ chưa ổn nằm ở phần chữ và bố cục, không nằm ở luật. Sáu chỗ đã sửa trong lượt kiểm (mục 4). Ba việc bạn đã quyết ngày 21/11 và ba việc còn để ngỏ nằm ở mục 5.

## 2. Cách kiểm

Mỗi lượt kiểm đi qua nhiều bước liền nhau, đúng như bạn dặn.

| Lớp | Chạy gì | Số bước mỗi lượt |
|---|---|---|
| Luật trò chơi | `web/tests/core-life-cycle.test.ts`: 6 bài, chỉ dùng lệnh thật của trò chơi và vòng lặp thật, đầu vào giống bàn phím và chuột | 12 bước trong bài chính, cộng 5 bài phụ |
| Màn hình | Trình duyệt thật trên bản QA dựng tại máy, tiếng Việt, 1280×720, có ảnh chụp. Chiêu, nút trong thẻ Core, nhặt đồ và tải lại trang dùng phím và chuột thật. Đặt Workbench, nâng cấp Workbench và xếp việc ở Workbench gọi thẳng lệnh của trò chơi | 17 bước trong một lần mở trò chơi |

Hai phép thử ngược đã chạy để chắc bài kiểm bắt được lỗi: bỏ đoạn trừ nguyên liệu khi nâng cấp, và bỏ khóa cấp của chiêu Q / E. Cả hai lần bài kiểm đều báo đỏ, sau đó mã được trả về nguyên trạng.

Bộ kiểm chung của dự án, chạy lại sau các thay đổi ở mục 5: 291 tệp, 1.964 bài đạt, 28 bài bỏ qua sẵn. Một bài đo tốc độ (`npc-runtime-throughput`) quá giới hạn 90 giây khi chạy song song với tệp khác và đạt khi chạy riêng (71 giây). Ba tệp không nằm trong lượt chạy: `audit-closure`, `review-r2-acceptance`, `economic-network-m2`. Riêng `audit-closure` tôi có chạy thử và nó không xong trong 25 phút trên máy này; tôi chưa xác định nguyên nhân.

## 3. Kết quả từng bước

"Luật" là bài vitest. "Màn hình" là trình duyệt với phím thật.

| Bước | Kết quả | Luật | Màn hình |
|---|---|---|---|
| Chế Basic Energy bằng tay (2 Stone + 2 Fiber → 8) | Đúng | ✓ | ✓ bấm nút Chế tạo |
| Chế gói Workbench rồi đặt xuống | Đúng | ✓ | ✓ bằng lệnh |
| Big Bang và Earth Mother's Breath có sẵn công thức; 5 Core còn lại thì chưa | Đúng | ✓ | — |
| Chế Big Bang (30 giây) → Core cấp 1, độ bền 300/300 | Đúng | ✓ | ✓ xếp việc bằng lệnh |
| Core vừa vào túi thì hiện bảng báo, tải lại trang không hiện lại | Đúng | — | ✓ |
| Chuột trái: trừ 1 Basic Energy, mòn 1 | Đúng | ✓ | ✓ |
| Q và E ở cấp 1: bị từ chối, có nói lý do, không trừ gì | Đúng | ✓ | ✓ |
| Đang cầm Core thì Q và E là chiêu, tương tác chuyển sang F | Đúng | — | ✓ |
| Nâng cấp cần Workbench của mình đủ cấp; thiếu thì nói rõ | Đúng | ✓ | — |
| Chế Refined Energy và Fire Essence ở Workbench cấp 2 | Đúng | ✓ | ✓ bằng lệnh |
| Nâng lên cấp 2: trừ đúng hóa đơn một lần, 45 giây, giữ nguyên độ mòn | Đúng | ✓ | ✓ bấm nút trong thẻ Core |
| Đang nâng cấp: không dùng chiêu, không sửa, không nâng tiếp được | Đúng, không trừ gì | ✓ | ✓ |
| Q ở cấp 2: trừ 1 Refined Energy, mòn 4 | Đúng | ✓ | ✓ |
| Nâng lên cấp 3 (Workbench cấp 3, 75 giây) | Đúng | ✓ | ✓ bằng lệnh |
| E ở cấp 3: trừ 1 Refined Energy + 1 Fire Essence, mòn 12 | Đúng | ✓ | ✓ |
| Độ bền không đủ cho chiêu thì từ chối; về 0 thì ngừng hẳn | Đúng | ✓ | ✓ |
| Sửa: +75 mỗi lần, không vượt 300, thiếu đồ thì nói thiếu gì | Đúng | ✓ | ✓ bấm nút Sửa |
| Cất vào rương rồi lấy ra | Vẫn là Core đó: cùng cấp, độ bền, thời gian hồi | ✓ | — |
| Thả xuống đất rồi nhặt lại | Vẫn là Core đó | ✓ | ✓ |
| Chết: Core nằm trong túi xác, hồi sinh rồi lấy lại được | Đúng | ✓ | — |
| Lưu giữa lúc đang nâng cấp rồi tải lại | Xong đúng giờ đã hẹn, không sớm hơn | ✓ | ✓ tải lại trang, Core giữ nguyên |
| Tìm Core trong rương thật trên đảo | Dùng được ngay, không kèm năng lượng | ✓ | — |
| Nghiên cứu Meteor ở Research Table | Mất Core, ra bản vẽ, học được công thức | ✓ | — |
| Cả 7 Core × 3 chiêu | 20 chiêu trừ đúng số đã ghi; chiêu Q của Earth Mother's Breath bị từ chối vì chỗ đứng không đủ đất trống cho mười cây, không trừ gì | ✓ | chỉ Big Bang |
| 4 Field Core: 3 / 3 / 4 / 3 lần dùng, không nạp lại, không ăn năng lượng | Đúng | ✓ | — |

Trình duyệt không báo lỗi nào trong các lượt chạy.

## 4. Đã sửa trong lượt này

1. **Tên năng lượng sai.** Bốn chỗ trên màn hình gọi là "Energy Cell" và "Refined Cell", trong khi món đồ tên là Basic Energy và Refined Energy. Người chơi tìm "cell" trong bảng chế tạo sẽ không ra gì. Đã đổi về đúng tên món đồ.
2. **Bảng báo có Core mới bị cắt chữ và sai nghĩa.** Dòng mô tả dài quá nên bị cắt giữa chừng. Tiêu đề ghi "RECOVERED" (tìm lại được) cả khi Core do chính bạn chế. Nay dòng dưới vừa một hàng: tên Core, cấp, chuột trái tốn 1 Basic Energy. Tiêu đề thì tách theo nguồn gốc của Core, xem mục 5.
3. **Phần Core chưa có tiếng Việt.** Bảng báo, thẻ bảo dưỡng, tên 21 chiêu, dòng nhắc khi ngắm và mọi câu từ chối đều còn tiếng Anh. Đã thêm 85 câu vào sổ dịch (`web/i18n/vi/14-creator-core.txt`). Tên món đồ vẫn giữ tiếng Anh theo quy ước của trò chơi.
4. **Nút Sửa nằm dưới mép màn hình.** Chọn Core trong túi thì thẻ bảo dưỡng mở ra ở cuối cột, hàng Sửa bị khuất và không có dấu hiệu nào báo phải cuộn. Nay chọn Core thì cột tự cuộn cho thấy trọn thẻ.

5. **Giữ Q hoặc E khi chưa dùng được vẫn hiện lời mời ngắm.** Ở cấp 1, giữ Q thì dòng trên cùng vẫn ghi "Q: bom hẹn giờ · thả phím để ném", thả phím mới bị từ chối. Nay dòng đó đổi sang màu đỏ và nói ngay lý do ngay khi giữ phím: chưa đủ cấp, đang nâng cấp, đang hồi, mòn quá, hay thiếu năng lượng gì.
6. **Ghi chú hướng dẫn Core còn ghi phím R.** Ô phím của ghi chú "Năng lượng cho Creator Core" ghi "Q · E · R". R là phím nạp của kiểu cũ, nay không còn. Đã bỏ chữ R, còn "Q · E".

Ảnh sau khi sửa: `core-01-bang-bao.png`, `core-02-the-bao-duong.png`, `core-03-ngam-q.png`, `core-04-tu-choi.png`, `tin-tuc-veyra.png` trong thư mục này.

## 5. Quyết định của bạn và việc còn để ngỏ

Đã quyết ngày 21/11/2026 và đã làm:

1. **Bible cập nhật theo trò chơi.** Bỏ câu "R nạp năng lượng vào Core" và câu "nạp lại bằng ba kho năng lượng". Thêm một mục luật Creator Core V2 vào §0.2 của `web/ref/bible.md`, kèm một dòng nhật ký ở §8.6.
2. **Core đang nâng cấp vẫn mang đi được.** Giữ nguyên, và đã ghi vào Bible là bạn đồng ý.
3. **Bảng báo tách theo nguồn gốc.** Core bạn tự chế hiện bảng nhỏ kiểu xưởng: "XƯỞNG · ĐÃ CHẾ XONG CREATOR CORE" (`core-05-tu-che.png`). Core nhặt, mở rương hay nhận từ nguồn khác hiện bảng lớn: "MÓN HIẾM · TÌM ĐƯỢC CREATOR CORE" (`core-06-tim-duoc.png`). Để phân biệt, Core ra từ việc chế của chính người chơi mang một dấu `made` trên món đồ. Dấu này đi theo Core qua rương, mặt đất, túi xác và tệp lưu. Core chế trước bản này không có dấu, nên nếu lấy lại từ rương sẽ hiện là "tìm được".

Còn để ngỏ:

4. **Dải chiêu chỉ hiện khi giữ Q hoặc E.** Lúc bình thường, thanh nhanh đã cho thấy cấp, số lần dùng còn lại và độ bền bằng mã ngắn (Lv, LMB, Q, E, Dur). Tên chiêu thì chỉ thấy khi ngắm. Tôi để nguyên.
5. **Mã thừa.** `CoreDiscoveryCard` không được dùng ở đâu. Hai bảng thiết kế (`creator-contract.ts`, `item-crafting-design.ts`) còn ghi sức chứa 40 / 12 / 4 của kiểu nạp cũ, nay trái với Bible. Chúng không hiện trong trò chơi. Tôi chưa sửa.
6. **Sửa từ 0 lên đầy cần bốn lần.** Mỗi lần +75 và trả một hóa đơn. Đúng theo luật đã duyệt; tôi chỉ nêu để bạn biết cảm giác khi chơi.

Hai sửa nhỏ đi kèm: thẻ bảo dưỡng ghi "Workbench nào cũng được" cho việc sửa, trong khi luật đòi Workbench của chính bạn, nay ghi "Workbench của bạn · cấp nào cũng được". Dòng nhật ký hành trình khi có Core ghi "recovered" và nhắc "ba kho năng lượng", nay ghi đã chế hay tìm được.

## 6. Chưa kiểm

- Chưa bấm thật nút xếp việc trong bảng Workbench cho Core; bước đó trên màn hình đi bằng lệnh.
- Trên màn hình mới thử Big Bang. Sáu Core còn lại chỉ được kiểm ở lớp luật, chưa xem hiệu ứng.
- Chưa thử trên bản Vercel đã đăng, trên điện thoại, Safari, hay cửa sổ 640×360.
- Chưa thử nhân vật máy dùng Core, Core trên xe và trong thùng hàng.
- Rương có Core trên đảo: bài kiểm mở một rương mà ván có hạt giống 101 xếp Core vào. Tỉ lệ ra Core đã có bài riêng từ trước, lượt này không chạy lại riêng.

## 7. Việc đi kèm: tab Tin tức của bản đồ trên Veyra

Đây là lỗi tôi báo ở lượt trước. Trên Veyra, tab Bản đồ · Tin tức không bao giờ có gì, và Ký ức đảo không học được cổng nào.

Có hai nguyên nhân. Mã chỉ nhận tên địa điểm gồm chữ và số, trong khi mọi địa điểm trên Veyra có dấu gạch dưới (`po_falls`). Ngoài ra cửa niêm phong, máy phát và rương trên Veyra thuộc hệ rương mới, mà lệnh ghi chép không đọc hệ đó.

Đã sửa cả hai. Nay thử một cửa niêm phong thì ghi lại nó cần thẻ gì và có cần điện không. Xem máy phát thì ghi có máy phát. Mở rương thì ghi đã thấy gì, kể cả bản vẽ. Khi ván kết thúc, Ký ức đảo giữ lại các cổng.

Đảo có năm cửa niêm phong: Academy cần thẻ xanh lá, Falls cần điện, Meridian cần thẻ xanh dương và điện, Archive có hai cửa cần thẻ tím và điện. Bài kiểm `web/tests/veyra-intel.test.ts` đứng trước cả năm cửa thật và thấy đủ sáu ghi chép. Hai phép thử ngược đều bị bắt.

Trên màn hình tôi mới xem cách tab này vẽ các ghi chép (ảnh `tin-tuc-veyra.png`, ghi chép được đặt sẵn vào ván). Tôi chưa tự đi bộ tới một cửa trong trình duyệt.

Cửa cần mặt nạ lọc chưa được ghi, vì sổ tin tức chưa có loại ghi chép cho mặt nạ.
