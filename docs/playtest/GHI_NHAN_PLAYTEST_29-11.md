# Ghi nhận chơi thử 29/11/2026 — 9 vấn đề

Nguồn: Creator chơi bản QA (`51ddd6f`) và gửi 9 vấn đề. Tài liệu này ghi lại từng vấn đề: đo được gì, nguyên nhân, đã sửa gì, còn gì.
Các quyết định của Creator trong ngày 29/11 được ghi ở cuối và đã chép vào Bible §8.6.

| # | Vấn đề | Trạng thái |
|---|---|---|
| 1a | Rương đứng yên, hiện giờ hồi, mỗi chỗ luôn một loại | **Đã sửa** (ván mới) |
| 1b | Mật độ phế liệu ven đường thấp | **Đã sửa** ở lượt 2 (ván mới, gấp khoảng 3 lần) |
| 2 | Thú đi lùi, giật | **Đã sửa** |
| 3 | Thú theo dấu chân | **Đã sửa** phần thú; quái giữ theo Bible |
| 4 | Xây dựng kỳ, tường đặt trên đất trống, tường là cả khối | **Đã làm** ở lượt 2: tường mỏng trên cạnh ô nền, 3 bậc, xây nhanh, 6 mẫu nhà (`THIET_KE_XAY_DUNG.md`) |
| 5 | Nhiều món chưa có hình riêng | **Đã sửa** ở lượt 2: 6 viên đá nguyên tố có hình riêng |
| 6 | Mô tả chung chung, chỉ thay tên | **Đã sửa** (24 món đóng gói; lượt 2 viết lại thêm 14 mô tả quá ngắn) |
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

## 1b. Phế liệu ven đường — đã sửa ở lượt 2

**Đo (luật cũ):** vùng xuất phát có 941 ô đường nhưng chỉ **25 đống phế liệu**: khoảng 38 ô đường mới có một đống.

**Vì sao thưa:** phế liệu chỉ được đặt ở ô cách đường 2–3 ô, tỷ lệ gốc 9%, sau đó bị loại nếu 8 ô xung quanh không trống hết (mà gần như ô ven đường nào cũng có cây đứng cạnh), nếu chạm khoáng sản, hoặc nếu làm mất một ô đi được.

**Sửa:** thêm **luật đặt nguồn 5** cho ván mới. Luật 5 = luật 4 + các đống phế liệu ven đường bổ sung:

- ô cách đường 1–3 ô, đất bằng, trống, đi tới được, không nằm trong vùng bảo vệ;
- được phép đứng **cạnh cây** (đống phế liệu giữ ô của nó; nếu chặn mất lối thì cái cây bên cạnh nhường), nhưng không đứng cạnh đá, khoáng sản hay công trình;
- hai đống bổ sung không chạm nhau;
- loại đống theo đúng tỷ lệ ven đường sẵn có (kiện phế liệu, giá nhiên liệu, xác trạm phát).

| Vùng | Ô đường | Luật 4: số đống (ô đường / đống) | Luật 5: số đống (ô đường / đống) |
|---|---|---|---|
| Vùng xuất phát (hook) | 941 | 25 (37,6) | 73 (12,9) |
| Veyra chính | 1.580 | 46 (34,3) | 151 (10,5) |
| Greywater | 1.596 | 46 (34,7) | 152 (10,5) |

Tức khoảng **1 đống cho mỗi 10–13 ô đường**, gấp 3 lần trước. Số cây mất đi vì nhường chỗ: khoảng 1–2% số cây của vùng.

**Phạm vi:** chỉ ván **mới**. Ván đang chơi giữ nguyên luật 3 hoặc 4 của nó, nên không nguồn nào trong bản lưu cũ đổi chỗ. Không nguồn nào khác (đá, khoáng, bụi cây) bị dời; ở hai vùng, đúng 1 kiện phế liệu của luật 4 bị rút đi vì một đống mới mọc cách đó 2 ô.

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

## 4. Xây dựng — đã làm ở lượt 2

Xem `THIET_KE_XAY_DUNG.md` (đã viết lại theo đúng những gì đã làm). Tóm tắt:

- **Tường mỏng nằm trên cạnh ô nền**, bắt buộc có nền; hàng rào và cổng rào đặt được trên đất trống để quây chuồng.
- **Ba bậc** Gỗ → Đá → Sắt cho nền, tường, cửa sổ, cửa, mái; thanh xây chỉ có gỗ, bậc trên là nâng cấp tại chỗ.
- **Cửa liền khung** là một mảnh.
- **Xây nhanh:** kéo chuột cho nền / mái / dãy tường, **F** để bao quanh hoặc lợp cả nền, **6 mẫu nhà** xoay bằng **R**, phần chưa dựng được ở lại làm bản vẽ.
- **Bản lưu cũ tự đổi** sang tường mỏng một lần, có thông báo số mảnh đã đổi.

## 5. Món chưa có hình riêng — đã sửa ở lượt 2

Bộ hình đã duyệt có 157 ô. Trong các món **đang dùng**, chỉ có **6 món** không có ô riêng và dùng chung một hình "di vật": 6 viên đá nguyên tố lấy từ 6 trùm (`stone_frost`, `stone_magma`, `stone_bog`, `stone_grove`, `stone_tide`, `stone_rust`).

**Sửa:** mỗi viên giờ có hình riêng do mã vẽ, cùng một dáng đá dựng đứng nhưng khác màu và khác ký hiệu: băng (tinh thể tuyết), dung nham (ngọn lửa trên vết nứt), đầm lầy (giọt nước), rừng (cái cây), thủy triều (hai con sóng), gỉ sét (bánh răng). Tấm hình 157 ô của Creator không bị đụng tới.

19 món khác cũng không có ô nhưng đều là món đã ngừng dùng (chỉ còn trong bản lưu cũ).

Nếu Creator thấy món **khác** đang dùng chung hình, xin gửi tên hoặc ảnh chụp — có thể đó là hai ô trong bộ 157 trông quá giống nhau, việc đó mã không tự phát hiện được.

## 6. Mô tả chung chung

**Tìm thấy:** 24 món "đóng gói" (Campfire, Workbench, Furnace, rương, giường, thùng nước mưa…) đều dùng một đoạn: *"{Tên} đã đóng gói. Chế xong mới đặt được; gói cất vào túi đồ…"*. Đoạn này chỉ thay tên, không nói món đó **để làm gì**. Đây chính là các món người chơi biết sẵn từ đầu.

**Sửa:** thẻ món giờ mở đầu bằng mô tả của chính thiết bị ("Nấu ăn bằng chất đốt. Tỏa ấm và sáng khi đang cháy."), sau đó mới tới một câu ngắn về việc đóng gói.

Ngoài ra đã dịch 5 đoạn tiếng Anh của món đã ngừng dùng.

**Lượt 2 viết lại thêm 14 mô tả quá ngắn**, theo khuôn *là gì → dùng để làm gì → lấy ở đâu*:

- 4 tinh chất (Lửa, Thiên nhiên, Nước, Linh hồn): trước chỉ ghi "Vật liệu nạp chiêu đặc trưng"; giờ nói rõ nạp chiêu **E** của Core hệ nào, mỗi lượt tốn gì, tối đa mấy lượt.
- 6 món giáp chỉ ghi "-14% sát thương": giờ nói là giáp gì, làm bằng gì, giảm bao nhiêu, nặng bao nhiêu.
- 4 mẫu vật (nanh sói, mắt Crawler, ngà lợn, sừng bọ): trước chỉ ghi "Nghiên cứu ở bàn nghiên cứu"; giờ nói con nào rơi ra, nghiên cứu thì học được công thức gì, và mẫu vật mất đi.

**Còn lại:** các mô tả ngắn khác ("Chứa được 12 ô.", "Sắt đã luyện.") đúng nhưng vẫn ngắn. Nếu Creator muốn, tôi viết lại toàn bộ theo cùng khuôn ở một lượt riêng.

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

## Kết quả kiểm thử lượt 2

**Kiểm thử mới** (6 tệp, 54 bài, đều đạt; cộng tệp tiếng Việt sẵn có):

| Tệp | Kiểm gì |
|---|---|
| `edge-walls` (11) | Luật của mảnh mỏng: cần nền, va chạm ở biên, phòng kín, đổi tường ↔ cửa, tầm nhìn, hàng rào không làm kín, tháo nền, nâng 3 bậc, lưu / đọc |
| `legacy-walls` (6) | Bản lưu cũ tự đổi sang mảnh mỏng, giữ phòng và chỗ trú, chỉ đổi một lần |
| `build-plan` (16) | Kéo hình chữ nhật, dãy tường, bao quanh, lợp cả nền, 6 mẫu nhà dựng xong là phòng kín |
| `edge-hammer` (9) | Con trỏ → bản vẽ, dựng cả mẫu nhà theo lượt, công cụ sửa / tháo chọn đúng mảnh, chuồng rào, cửa mỏng, xe máy |
| `edge-followups` (7) | Lợp mái từ ngoài tường, người sống sót bị mảnh mỏng chặn và đi vòng, bản vẽ giữ chỗ khi cửa sổ bản đồ dời, 6 viên đá nguyên tố mỗi viên một hình |
| `roadside-salvage` (5) | Luật 5: mật độ, không nguồn nào khác bị dời, lưu / đọc, ván cũ giữ luật cũ |
| `i18n-vi` (7, sẵn có) | 111 dòng tiếng Việt mới cho thanh xây, thông báo, mô tả |

**Toàn bộ bộ kiểm thử:** chạy 299 trên 301 tệp (286 trong `tests/`, 13 trong `src/`). Lượt đầu 287 tệp đạt, 11 tệp hỏng, 1 tệp không chạy xong (xem dưới). Cả 11 tệp hỏng đã sửa và chạy lại đạt:

| Tệp | Vì sao hỏng | Sửa |
|---|---|---|
| `pa1-building-ontology`, `pa1-recipe-migration` | Ghim danh sách 15 mảnh của bộ cũ | Ghim bộ mới (7 mảnh trên thanh xây) và thử dựng / tháo từng mảnh trên cạnh ô |
| `arena1-round2-mechanics` | Lắp khóa điện vào cửa khối | Lắp vào cửa mỏng; đồng thời sửa mã để khóa điện nhận đúng cửa nằm trên cạnh và xác định đúng phía trong / ngoài |
| `b1-storage` | Bản lưu cũ sau khi đọc có thêm dấu "đã kiểm bộ xây" | Thêm dấu đó vào kết quả mong đợi |
| `g1a-industrial-salvage`, `collision-phantom-walls`, `region-prebuild` | Ghim "ván mới = luật 4" | Ván mới = luật 5 |
| `npc-natural-cook` | Ghim đúng một đầu bếp có nguyên liệu sau 1 phút; bản đồ luật 5 khác nên có ba | Giữ luật gốc: mọi món có nguyên liệu đều phải có một lần giao hàng thật trong sổ |
| `item-ontology-v2`, `item-crafting-master` | Bảng sinh tự động lệch vì thêm mảnh mới | Sinh lại bảng |
| `npc-runtime-throughput` | Quá 90 giây khi chạy chung hai luồng | Chạy riêng đạt (81,7 giây; bản trước lượt này cũng 81,6 giây, tức không chậm đi) |

**Không chạy tới kết thúc** (ba tệp tua hàng trăm giờ game, Creator đã loại khỏi điều kiện nghiệm thu từ 21/11): `tests/economic-network-m2` (dừng sau 25 phút; bản trước lượt này cũng không xong trong 25 phút), `src/veyra05/audit-closure`, `src/veyra05/review-r2-acceptance`.

Kiểm tra kiểu dữ liệu (`tsc`) sạch cho cả mã game và mã kiểm thử.

**Bấm thử trong trình duyệt** (bản QA, Chromium không màn hình):

- Tiếng Việt: mở thanh xây, kéo nền 4×3, **F** bao quanh, đổi một đoạn tường thành cửa, lợp cả nền, mở trang Nhà mẫu, ba công cụ nâng / sửa / tháo. Dòng trạng thái và thông báo đều ra tiếng Việt; game lưu được (không bị từ chối lưu) sau khi dựng.
- Dựng trọn cả 6 mẫu nhà (nhà gỗ 38 mảnh, hai phòng 72, xưởng 94, nhà có sân 74, chuồng 39, pháo đài 98) bằng cách đi vòng quanh cho bản vẽ tự dựng: không sót mảnh, không lỗi. Thử thêm bậc đá và bậc sắt để xem hình.
- 6 viên đá nguyên tố hiện 6 hình khác nhau trong túi đồ.

**Ba lỗi tìm ra khi kiểm và đã sửa:**

1. Đứng ngoài một phòng đã kín thì không lợp được mái ("có tường chắn lối tới ô đó"), phải mở cửa vào trong. Nay mái lợp được từ cả hai phía tường; tầm với 4 ô giữ nguyên.
2. Người sống sót cần tới một ô nằm sau hàng rào thì đứng yên ở phía bên này và coi như đã tới. Nay "đứng cạnh đích" chỉ tính khi không có mảnh mỏng chắn giữa; họ đi vòng.
3. Đổi tường thành cửa, hoặc nâng bậc, làm mất phần lẻ của độ bền, nên mảnh vừa dựng hiện "139/140". Nay giữ đúng tỷ lệ.

**Điều thấy được nhưng chưa sửa:** ở một số ván (2 trong 8 hạt giống thử), điểm xuất phát nằm trong vùng bản đồ cấm xây ("giữ lối vào và đường đi thông thoáng"), nên trong vòng 4 ô quanh người chơi chỉ có 5 đến 8 ô đặt được nền. Luật này có từ trước lượt sửa (bản luật 4 cho kết quả y hệt); người chơi phải đi ra xa vài ô mới xây được. Game có báo lý do, nhưng người mới dễ tưởng thanh xây hỏng.

**Chưa kiểm:** tôi chưa tự chơi một ván dài có quái đập tường mỏng và thú trong chuồng rào; hai việc đó mới chỉ có kiểm thử theo luật (đường đi, va chạm), chưa có ai nhìn bằng mắt.

---

## Quyết định của Creator ngày 29/11

1. Rương: lấy hết thì biến mất, sau đó hồi ngẫu nhiên.
2. Dấu chân: giữ cho quái như Bible; thú không săn người.
3. Rìu đá: sửa trọn gói.
4. Tường: mỏng, nằm trên cạnh ô nền, bắt buộc có nền.
5. Xây nhanh: kéo chuột đặt hàng loạt và có mẫu nhà.

Trả lời thêm sau báo cáo lượt 1 (đã làm ở lượt 2): giữ **3 bậc** Gỗ → Đá → Sắt; bản lưu cũ **tự đổi** sang tường mỏng; cửa **gộp khung và cánh**; không cần tường thấp, **hàng rào là đủ**; thêm mẫu nhà (hiện có 6); mã **tự vẽ** hình bộ mới và 6 viên đá; làm luôn **luật 5** cho phế liệu ven đường; viết lại các mô tả quá ngắn.
