# Ghi nhận chơi thử 29/11/2026 — 9 vấn đề

Nguồn: Creator chơi bản QA (`51ddd6f`) và gửi 9 vấn đề. Tài liệu này ghi lại từng vấn đề: đo được gì, nguyên nhân, đã sửa gì, còn gì.
Các quyết định của Creator trong ngày 29/11 được ghi ở cuối và đã chép vào Bible §8.6.

| # | Vấn đề | Trạng thái |
|---|---|---|
| 1a | Rương đứng yên, hiện giờ hồi, mỗi chỗ luôn một loại | **Đã sửa** (ván mới) |
| 1b | Mật độ phế liệu ven đường thấp | Đã đo, **chưa sửa** (cần luật đặt nguồn mới, xem dưới) |
| 2 | Thú đi lùi, giật | **Đã sửa** |
| 3 | Thú theo dấu chân | **Đã sửa** phần thú; quái giữ theo Bible |
| 4 | Xây dựng kỳ, tường đặt trên đất trống, tường là cả khối | **Thiết kế xong, chờ duyệt và bộ hình** (`THIET_KE_XAY_DUNG.md`) |
| 5 | Nhiều món chưa có hình riêng | Đã liệt kê (6 món), chờ hình |
| 6 | Mô tả chung chung, chỉ thay tên | **Đã sửa** (24 món đóng gói) |
| 7 | Rìu đá cần dây thừng, hỏng giữa chừng là kẹt | **Đã sửa** |
| 8 | Trườn qua vật cản khi lăn, và nhanh hơn | **Đã sửa** |
| 9 | Ô dung nham đẹp nhưng lag | **Đã sửa**, hình giữ nguyên |

---

## 1a. Rương

**Trước:** mỗi vị trí rương có một mã cố định và một loại cố định. Lấy hết, rương vẫn đứng đó, hiện "trống · hồi sau …", rồi hồi lại đúng loại đó.

**Quyết định của Creator:** lấy hết thì biến mất, sau đó hồi ngẫu nhiên.

**Luật mới** (`web/src/game/g1b.ts`, `g1bVariantAt`):

- Lấy hết: rương **biến mất ngay** — không còn hình, không chắn đường, không có dòng giờ hồi. Bảng rương đang mở tự đóng.
- Hết thời gian hồi của vị trí đó, vị trí **gieo lại**: 25% lần này **để trống** (gieo lại sau một chu kỳ nữa); còn lại mọc một rương **cùng hạng** với rương đã khảo sát — 40% đúng họ cũ, 60% họ khác cùng hạng.
- Rương không mọc lại khi người chơi đứng trong vòng 26 ô (không "hiện ra trước mắt", không mọc đè lên người).
- **Ván mới** xáo họ rương ngay lúc dựng đảo (lúc đầu không có chỗ trống), nên hai ván không giống nhau.
- Ván đang chơi dở: rương vẫn giữ loại đã khảo sát, chỉ thêm việc biến mất khi lấy hết.

Hạng (hỏng / thấp / vừa / cao) **không đổi**, nên khu nào giàu vẫn giàu như đã duyệt; bảng đồ và tỷ lệ của từng loại rương không bị động tới.

Kiểm thử: `web/tests/playtest-chest-rotation.test.ts` (9 bài).

## 1b. Phế liệu ven đường — chưa sửa

**Đo:** vùng xuất phát có 917 ô đường nhưng chỉ **24 đống phế liệu** (20 kiện phế liệu, 4 xác trạm), trong tổng 5.408 nguồn. Tức khoảng 38 ô đường mới có một đống.

**Vì sao thưa:** phế liệu chỉ được đặt ở ô cách đường 2–3 ô, tỷ lệ gốc 9%, sau đó bị loại nếu 8 ô xung quanh không trống hết, nếu chạm khoáng sản, hoặc nếu làm mất một ô đi được.

**Vì sao chưa sửa ngay:** vị trí nguồn được ghim theo "luật đặt nguồn" của từng ván (`sourceMap.rules`, hiện là 3 hoặc 4) và được kiểm bằng mã tóm tắt trong bản lưu. Tăng mật độ nghĩa là thêm **luật 5** cho ván mới, đụng khoảng 20 chỗ trong mã (bản lưu, dựng vùng nền, NPC tìm nguồn). Làm được, nhưng nên là một lượt riêng có kiểm thử bản lưu cũ.

**Đề xuất:** luật 5 = luật 4 + nhận cả ô cách đường 1 ô + tỷ lệ gấp đôi, mục tiêu khoảng **1 đống / 12 ô đường** (gấp 3 hiện tại). Chỉ áp dụng ván mới.

## 2. Thú đi lùi, giật

**Đo trên đảo thật** (400 bước 50 ms, mỗi loài 3 tình huống):

| | Trước | Sau |
|---|---|---|
| Hươu / thỏ / gà gô khi người đứng gần: số lần đổi hướng mỗi giây | **17–19** | 0,4–1,8 |
| Cáo, slime khi người đứng gần | 4–6 | 0,2–1,2 |
| Bước đi ngược hướng mặt | 0 | 0 |

Thứ tự hàng trong bộ hình là đúng; không con nào thật sự đi lùi. Cái trông như đi lùi là con thú **đổi mặt liên tục**.

**Nguyên nhân và cách sửa** (`web/src/game/sim.ts`):

1. Thú ăn cỏ ghi nhớ việc nhìn thấy người giống như thú săn mồi. Trong khoảng 72 px đến hết tầm nhìn chúng **chạy về phía người**, tới 72 px thì quay đầu chạy, rồi lại chạy vào. → Thú ăn cỏ không còn "săn": thấy người gần thì bỏ chạy, và chạy tiếp cho tới khi cách 132 px.
2. Hướng đi gần đường chéo làm hình 4 hướng đổi hàng mỗi bước. → Giữ hướng mặt cho tới khi hướng đi lệch hẳn 62°.
3. Lợn rừng / cua / cáo lùi khỏi người ở mốc 30 px rồi bị điểm đi dạo cũ kéo vào lại. → Khi né, điểm đi dạo được đặt luôn ra xa.
4. Quái bắn xa đứng giữa "quá gần" và "trong tầm" cứ bước vào rồi bước ra. → Thấy mục tiêu trong tầm thì đứng yên và quay mặt.
5. Con vật kẹt vào vật cản vẫn chạy hoạt ảnh đi bộ tới 5 giây. → Sau 0,4 giây không tiến được thì đứng lại và chọn điểm khác.

Kiểm thử: `web/tests/wildlife-facing.test.ts` (9 bài).

## 3. Thú theo dấu chân

Trong mã, thú **vốn không** lần theo dấu chân (hàm `encounteredTrace` trả về rỗng cho thú). Cái Creator thấy là lỗi số 1 ở mục 2: hươu, thỏ, gà gô chạy theo người đang đi xa. Đã hết.

**Quyết định của Creator:** giữ nguyên việc **quái** (ma cà rồng, orc, slime, crawler) lần dấu chân về nhà như Bible dòng 116 và K5. Không sửa Bible.

## 4. Xây dựng

Xem `THIET_KE_XAY_DUNG.md`. Creator đã chọn: **tường mỏng nằm trên cạnh ô nền**, và **xây nhanh bằng kéo chuột + mẫu nhà**. Đây là thay đổi lớn nên tách lượt riêng; tài liệu thiết kế có danh sách hình cần vẽ.

## 5. Món chưa có hình riêng

Bộ hình đã duyệt có 157 ô. Trong các món **đang dùng**, chỉ còn **6 món** không có ô riêng, và cả 6 dùng chung một hình "di vật":

`stone_frost`, `stone_magma`, `stone_bog`, `stone_grove`, `stone_tide`, `stone_rust` (đá nguyên tố lấy từ 6 trùm).

19 món khác cũng không có ô nhưng đều là món đã ngừng dùng (chỉ còn trong bản lưu cũ).

**Cần từ Creator:** 6 ô 32×32 cho 6 viên đá, cùng kiểu với bộ 157. Nếu Creator thấy món **khác** đang dùng chung hình, xin gửi tên hoặc ảnh chụp — có thể đó là hai ô trong bộ 157 trông quá giống nhau, việc đó mã không tự phát hiện được.

## 6. Mô tả chung chung

**Tìm thấy:** 24 món "đóng gói" (Campfire, Workbench, Furnace, rương, giường, thùng nước mưa…) đều dùng một đoạn: *"{Tên} đã đóng gói. Chế xong mới đặt được; gói cất vào túi đồ…"*. Đoạn này chỉ thay tên, không nói món đó **để làm gì**. Đây chính là các món người chơi biết sẵn từ đầu.

**Sửa:** thẻ món giờ mở đầu bằng mô tả của chính thiết bị ("Nấu ăn bằng chất đốt. Tỏa ấm và sáng khi đang cháy."), sau đó mới tới một câu ngắn về việc đóng gói.

Ngoài ra đã dịch 5 đoạn tiếng Anh của món đã ngừng dùng.

**Còn lại, cần Creator xem:** một số mô tả đúng nhưng quá ngắn ("Chứa được 12 ô.", "Sắt đã luyện.", 4 mũ giáp chỉ ghi "-14% sát thương"). Nếu muốn, lượt sau tôi viết lại toàn bộ 181 mô tả theo một khuôn: *là gì → dùng để làm gì → lấy ở đâu*.

## 7. Rìu đá và độ bền đồ khai thác

**Quyết định của Creator:** sửa trọn gói.

| | Trước | Sau |
|---|---|---|
| Công thức Rìu đá | 3 gỗ + 3 đá + 1 dây thừng | 3 gỗ + 3 đá + **3 sợi** |
| Sửa Rìu đá, Dao sinh tồn | Chỉ ở Bàn chế tạo | **Bằng tay, ngay trong túi đồ** (giá như cũ: rìu 1 đá + 1 gỗ; dao 1 đá + 1 sợi) |
| Tay không | Chỉ hái được cây cỏ | Thêm gỗ và đá, **chậm gấp 6 lần** rìu đá (6 cú một đơn vị) |
| Độ bền Rìu đá | 180 | **240** |

Nhờ vậy không còn tình huống kẹt: rìu hỏng → tay không vẫn lấy được 1 gỗ + 1 đá → sửa tại chỗ.
Cách sửa: mở túi đồ (C), bấm vào rìu, bấm **"Sửa bằng tay"**.

**Độ bền các đồ khai thác khác** (chưa đổi, xin ý kiến):

| Món | Độ bền | Sức với gỗ / đá / quặng | Sửa |
|---|---|---|---|
| Rìu đá | 240 | 3 / 3 / 2 | bằng tay |
| Dao sinh tồn | 300 | 1 / 1 / – | bằng tay |
| Rìu sắt | 400 | 6 / 6 / 5 | Bàn chế tạo: 1 thỏi sắt + 1 gỗ |
| Dao phay (xẻ thịt, không dùng khai thác) | 260 | – | Bàn chế tạo |

Nhận xét: Rìu sắt nhanh gấp đôi Rìu đá nên 400 lần dùng tương đương 800 lần của rìu đá — hợp lý. Tôi đề xuất giữ nguyên, trừ khi Creator thấy còn mòn nhanh.

Kiểm thử: `web/tests/playtest-starter-tools.test.ts` (4 bài).

## 8. Trườn qua vật cản

| | Trước | Sau |
|---|---|---|
| Khi lăn | Không có | **Có, không chờ** |
| Đâm thẳng vào vật: thời gian chờ | 130 ms | **70 ms** |
| Lệch góc được trượt ngay | tới 6 px | tới **8 px** |
| Tốc độ bước ngang | bằng tốc độ đi | **nhanh gấp rưỡi** |

Vẫn không đi xuyên vật; tường dài vẫn chặn; bấm hai phím vào góc vẫn đứng yên.
Kiểm thử: `web/tests/walk-slide.test.ts` (11 bài, có 2 bài mới cho lăn).

## 9. Ô dung nham lag

**Đo trong trình duyệt** (hồ dung nham khoảng 440 ô quanh người chơi, thời gian một khung hình; máy đo không có card đồ họa nên con số tuyệt đối trên máy Creator sẽ khác, tỷ lệ trước/sau mới là điều cần nhìn):

| | Trước | Sau |
|---|---|---|
| Đất thường, ban ngày | 17 ms | 17 ms |
| Dung nham, ban ngày | **68 ms** | **18 ms** |
| Dung nham, ban đêm | **68 ms** | **17 ms** |

**Nguyên nhân chính:** hiệu ứng hơi nóng dịch từng dòng điểm ảnh. Mỗi dòng đọc từ chính khung hình đang vẽ, và trình duyệt phải chép **cả khung hình** trước mỗi lần như vậy — tới 360 lần một khung.

**Sửa (giữ nguyên cách nhìn):**

1. Hơi nóng: chép khung hình **một lần**, mọi dòng đọc từ bản chép. Theo cách tính thì hình không đổi; tôi chưa đo từng điểm ảnh cho phần này.
2. Viền dung nham: nhớ cạnh nào giáp đá trong nửa giây thay vì hỏi lại 4 lần mỗi ô mỗi khung.
3. Ánh sáng ban đêm (tới 250 đèn dung nham): vùng chiếu tính một lần thay vì hai, và được giữ lại cho đèn không di chuyển; đèn không bị tường che thì bỏ bước cắt; các vòng sáng được "đóng dấu" từ hình vẽ sẵn.

Mục 3 lệch tối đa 6/255 mỗi kênh màu so với cách cũ (do làm tròn); trung bình lệch 0,8/255.

**Chưa đo:** các ô nhiều chi tiết khác ngoài dung nham. Nếu Creator còn thấy lag ở đâu, xin cho biết khu nào để tôi đo đúng chỗ.

---

## Kết quả kiểm thử

Chạy toàn bộ 294 tệp kiểm thử sau khi sửa: 288 tệp đạt ngay, 6 tệp hỏng vì còn giữ luật cũ. Cả 6 đã được sửa cho đúng luật mới và chạy lại đạt:

| Tệp | Vì sao hỏng | Sửa |
|---|---|---|
| `g1b-lifecycle` | Chờ dòng "empty · restocks in…" và rương hồi ngay cạnh người chơi | Viết lại theo luật mới: rương biến mất, không hồi khi người chơi đứng gần, hồi từng chu kỳ |
| `g1b-ecology-runtime` | Rương mới của ván xáo trộn có thêm loại đã gieo | Chấp nhận trường loại rương ở ván xáo trộn |
| `arena1-round2-newgame-routes` | Bot chế rìu bằng dây thừng; rìu mòn hết giữa chừng | Bot chế bằng sợi và **sửa rìu bằng tay** như người chơi |
| `wp3-veyra-recycler-integration` | Chế rìu thiếu sợi | Hái thêm sợi |
| `item-crafting-master` | Bảng công thức ghi rìu = dây thừng | Sinh lại bảng `ITEM_CRAFTING_MASTER` |
| `npc-mechanic-fetch` | Coi 180 là độ bền đầy của rìu | Dùng độ bền đầy lấy từ bảng món |

Kiểm tra kiểu dữ liệu (`tsc`) sạch cho cả mã game và mã kiểm thử. Nút "Sửa bằng tay" đã được bấm thử trong trình duyệt (tiếng Việt và tiếng Anh): rìu 30 → 240, trừ 1 đá + 1 gỗ.

**Chưa kiểm:** tôi chưa tự chơi một ván dài trên bản mới; cảm giác trườn qua vật cản và dáng thú cần Creator chơi thử. Bài `g1a-r1-play` vốn đang tắt nên phần sửa trong đó chưa chạy.

---

## Quyết định của Creator ngày 29/11

1. Rương: lấy hết thì biến mất, sau đó hồi ngẫu nhiên.
2. Dấu chân: giữ cho quái như Bible; thú không săn người.
3. Rìu đá: sửa trọn gói.
4. Tường: mỏng, nằm trên cạnh ô nền, bắt buộc có nền.
5. Xây nhanh: kéo chuột đặt hàng loạt và có mẫu nhà.
