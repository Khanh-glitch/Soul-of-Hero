# Hệ xây dựng mới — tường mỏng trên cạnh ô nền (29/11/2026)

Trạng thái: **đã viết mã và chạy được trên bản QA**. Creator đã duyệt hai hướng lớn (tường mỏng trên cạnh ô nền; xây nhanh bằng kéo chuột và mẫu nhà) và trả lời 5 câu hỏi ở cuối bản đề xuất. Mục 1–3 là bối cảnh (giữ nguyên từ bản đề xuất). Mục 4–9 mô tả **đúng những gì đã làm**.

Hình của bộ mới hiện do mã tự vẽ (theo đúng kiểu điểm ảnh của game). Mục 8 liệt kê hình nếu Creator muốn vẽ tay để thay.

## 1. Hệ cũ và vì sao thấy kỳ

- Mọi mảnh chiếm **cả một ô 16×16**: nền, tường, cửa, mái đều là "một ô".
- Tường đặt được trên **đất trống**; chỉ mái mới đòi có nền.
- Tường là một khối đặc. Nhà 3×3 ô nền mà xây tường thì chỉ còn 1 ô bên trong; muốn phòng 2×2 phải chiếm 4×4.
- Mỗi lần đặt là một cú bấm cho một ô; không kéo được, không có mẫu.
- Có 6 mảnh "tam giác / mái dốc / đầu hồi" ghi rõ trong mô tả là *chưa có vật lý riêng* — chúng chỉ khác hình.

## 2. Last Island làm gì cho việc xây nhanh

Từ các hướng dẫn cộng đồng của Last Island of Survival và các game cùng dòng (bản vẽ xây dựng + búa):

1. **Cầm "bản vẽ xây dựng"** trên tay → mở vòng chọn mảnh (nền, tường, khung cửa, khung cửa sổ, cầu thang, mái…).
2. **Nền trước.** Tường, khung cửa, cửa sổ **bám vào cạnh của nền**; trần bám lên đầu tường. Bóng mờ xanh = đặt được, đỏ = không.
3. Mảnh vừa đặt là bậc rẻ nhất. **Cầm búa** để nâng: gỗ → đá → sắt → thép.
4. Cửa chỉ lắp được vào **khung cửa**, không lắp vào tường đặc; thêm khóa.
5. **Tủ dụng cụ** (tool cabinet) giữ quyền xây trong vùng và chứa vật liệu bảo trì.
6. Tường / cửa có bảng "bao nhiêu thuốc nổ thì vỡ" theo bậc vật liệu — đây là phần phục vụ đánh nhà giữa người chơi.

Nguồn đã đọc (29/11): bảng phá tường / cửa của cộng đồng Last Island (xác nhận các bậc gỗ – đá – sắt – thép, tường lớn, cổng lớn, tủ dụng cụ): <https://www.reddit.com/r/LastIslandSurvival/>; hướng dẫn xây của game cùng dòng dùng đúng vòng "bản vẽ → nền → khung cửa → búa nâng cấp": <https://steamcommunity.com/sharedfiles/filedetails/?id=3088908659>. Tôi chưa tự chơi Last Island; phần trên dựa vào các nguồn này và tài liệu nghiên cứu Last Island đã có trong Bible §8.

Điều làm nó **nhanh**: mảnh tự bám vào chỗ hợp lệ, một cú bấm một mảnh, không phải canh từng ô; và việc "làm cho chắc" tách ra thành bước nâng cấp sau.

## 3. Giữ gì, bỏ gì cho Soul of Hero

Game này nhìn từ trên xuống, ô 16 px, một người chơi, đánh quái chứ không đánh nhà nhau; xây dựng là thú vui hơn là sống còn.

| Của Last Island | Quyết định | Lý do |
|---|---|---|
| Nền trước, tường bám cạnh nền | **Giữ** | Đúng điều Creator yêu cầu; phòng dùng trọn diện tích |
| Bóng mờ xanh / đỏ, một bấm một mảnh | **Giữ**, thêm kéo chuột | Nhìn từ trên xuống thì kéo chuột còn nhanh hơn góc nhìn thứ ba |
| Khung cửa rồi mới lắp cửa | **Gộp**: đặt "cửa" lên cạnh là có luôn khung | Bớt một bước không đem lại lựa chọn nào |
| Búa nâng cấp gỗ → đá → sắt | **Giữ 3 bậc** (bỏ thép) | Quái ban đêm là lý do để nâng; 3 bậc đủ |
| Tủ dụng cụ | **Đã có** (Territory Cabinet) | Giữ nguyên luật bảo trì hiện tại |
| Tầng lầu, gác mái, cầu thang | **Bỏ** | Chiều cao không thêm lối chơi trong góc nhìn này |
| Nền / tường tam giác, mái dốc, đầu hồi | **Bỏ** (6 mảnh hiện có nghỉ hưu) | Hiện chỉ là hình, không có vật lý; làm rối bảng chọn |
| Bảng thuốc nổ theo bậc | **Bỏ** | Không có đánh nhà giữa người chơi |
| Bậc "cành cây" tạm trước khi nâng | **Bỏ** | Bậc gỗ là bậc đầu |

## 4. Mô hình đã làm

**Nền** vẫn là ô 16×16. **Mọi thứ dựng đứng nằm trên CẠNH của ô.**

```
   cạnh Bắc
  ┌────────┐
  │        │  cạnh Đông        Mỗi ô có 4 cạnh: Bắc, Đông, Nam, Tây.
  │  nền   │                   Cạnh chung giữa hai ô chỉ chứa một mảnh.
  └────────┘
```

| Mảnh | Cần nền? | Chặn đi lại | Chặn tầm nhìn | Làm kín phòng |
|---|---|---|---|---|
| Tường | Có (một trong hai ô kề phải có nền của mình) | Có | Có | Có |
| Cửa sổ | Có | Có | Không | Có |
| Cửa (liền khung), đóng | Có | Có | Có | Có |
| Cửa, mở | Có | Không | Không | Không |
| Hàng rào | **Không** (đặt trên đất trống) | Có | Không | Không bao giờ |
| Cổng rào, đóng / mở | Không | Có / Không | Không | Không bao giờ |

- Va chạm là một dải mỏng **16×3 px** trên đường biên ô. Hai ô hai bên **vẫn trống**: nhà 3×3 ô nền dùng được đủ 9 ô.
- Đặt tường mà chưa có nền: game từ chối và nói *"Hãy lát nền trước: tường đứng trên cạnh của ô nền."*
- **Phòng kín** = loang trên các ô, bị chặn bởi tường, cửa sổ, cửa đóng. Kín + có mái = chỗ trú, như luật cũ.
- **Mái** và **đồ đặt trong nhà** (giường, rương, bàn chế tạo…) vẫn theo ô. Mái nằm trên đầu tường nên **lợp được từ cả trong lẫn ngoài phòng**; nền và đồ đặt trong nhà thì không với qua tường được.
- **Với tay, bắn, đánh** dừng ở mọi mảnh đang đóng. **Nhìn** xuyên qua cửa sổ, hàng rào, cổng.
- **Quái và thú** tìm đường vòng qua cạnh bị chặn, không vòng được thì đập mảnh gần nhất. **NPC** bị tường mỏng chặn như người chơi.
- **Chuồng thú:** hàng rào + cổng đóng quây kín là thành chuồng; mở cổng là thú ra được.
- **Xe máy** bị mọi mảnh đang đóng chặn lại; đi qua được cổng mở.
- **Tháo nền:** không tháo được ô nền đang đỡ tường (*"Hãy tháo các bức tường đang đứng trên ô nền này trước."*). Nền bị phá thì tường mất chỗ dựa cũng sập theo.
- **Đổi mảnh tại chỗ:** đặt cửa hoặc cửa sổ lên một đoạn tường cùng bậc là đổi luôn (giữ tỷ lệ hư hại, chỉ trả phần chênh vật liệu; đổi ngược lại thì nhận lại phần chênh). Hàng rào ↔ cổng cũng vậy.

## 5. Ba bậc: Gỗ → Đá → Sắt

Thanh xây chỉ có bậc **Gỗ**. Đá và Sắt là **nâng cấp tại chỗ** (cần Territory Cabinet, như luật cũ); mảnh giữ nguyên tỷ lệ hư hại.

| Mảnh | Gỗ | Đá | Sắt |
|---|---|---|---|
| Nền | 4 gỗ · 120 máu | 6 đá · 260 | 2 thỏi sắt + 2 đá · 520 |
| Tường, Cửa sổ | 5 gỗ · 160 | 8 đá + 1 gỗ · 380 | 3 thỏi sắt + 2 đá · 700 |
| Cửa | 6 gỗ + 1 dây thừng · 140 | 4 gỗ + 6 đá + 1 dây thừng · 300 | 4 thỏi sắt · 420 |
| Mái | 2 gỗ + 5 sợi · 80 (mái tranh) | 5 đá · 200 (ngói đá) | 2 thỏi sắt · 420 (tôn sắt) |
| Hàng rào / Cổng rào | 2 gỗ · 100 / 3 gỗ + 1 dây thừng · 100 | — | — |

Các con số trên là **tạm tính** (đánh dấu `SOH_PROVISIONAL` trong mã) để Creator chỉnh sau khi chơi thử.

## 6. Xây nhanh (đã làm)

Bấm **B** mở thanh xây. Bốn trang: **Nền · Tường · Mái · Nhà mẫu**. Phím số chọn mảnh trong trang.

| Thao tác | Kết quả |
|---|---|
| Bấm | Đặt một mảnh. Với tường: mảnh bám vào **cạnh gần con trỏ nhất**. |
| Kéo (nền, mái) | Cả hình chữ nhật, tối đa 12×12. |
| Kéo (tường, hàng rào) | Một dãy thẳng dọc theo cạnh, tối đa 16 mảnh. |
| **F** rồi bấm vào nền (trang Tường) | "Bao quanh": tường mọc trên mọi cạnh ngoài của mảng nền đó, bỏ qua cạnh đã có mảnh. |
| **F** rồi kéo trên đất trống (hàng rào) | Quây một hình chữ nhật thành chuồng. |
| **F** rồi bấm vào nền (trang Mái) | "Lợp cả nền". |
| Trang Nhà mẫu, **R** | Xoay mẫu 90°. Bấm để trải cả căn. |
| Nâng cấp + **Shift**+bấm | Nâng mọi mảnh cùng loại trong tầm với (mỗi mảnh tự trả vật liệu). |

**Màu bóng mờ:** xanh = dựng được ngay · vàng = chờ (xa quá, thiếu vật liệu, hoặc chờ nền bên dưới) · đỏ = không đặt được ở đó · cam = mảnh đang được công cụ sửa / tháo / nâng trỏ vào.

**Bản vẽ:** khi thả chuột, mọi mảnh dựng được sẽ dựng ngay (nền trước, rồi tường, rồi mái). Phần còn lại **ở lại làm bản vẽ**: đi lại gần hoặc mang thêm vật liệu tới là game tự dựng tiếp, chừng nào thanh xây còn mở. Nút "Bản vẽ N ✕" để bỏ. Bản vẽ **không được lưu** khi thoát game.

**Tầm xây:** 4,6 ô quanh nhân vật, không xây xuyên tường.

**Sáu mẫu nhà** (tất cả bậc gỗ, **không giảm giá**, trả theo từng mảnh):

| Phím | Mẫu | Gồm |
|---|---|---|
| 1 | Nhà gỗ 4×3 | Một phòng, một cửa, ba cửa sổ (38 mảnh) |
| 2 | Nhà hai phòng 6×4 | Phòng khách + phòng ngủ có cửa thông, cửa trước và cửa sau (72 mảnh) |
| 3 | Xưởng chữ L | Gian xưởng, kho, hiên có mái |
| 4 | Nhà có sân | Nhà hai phòng + sân rào có cổng (74 mảnh) |
| 5 | Chuồng và bãi quây | Bãi rào có cổng + gian chuồng có mái mở ra bãi |
| 6 | Pháo đài 7×7 | Tường bao, sân trong lộ thiên, tháp có mái ở giữa (98 mảnh) |

## 7. Bản lưu cũ

Creator chọn: **tự đổi sang tường mỏng**. Lần đầu mở một bản lưu cũ, game đổi một lần duy nhất và báo đúng số mảnh đã đổi:

| Mảnh cũ (cả khối) | Thành |
|---|---|
| Tường gỗ / đá | Tường mỏng gỗ / đá |
| Tường cửa sổ | Cửa sổ gỗ |
| Tường thấp, cột, hàng rào khối | Hàng rào |
| Cửa gỗ | Cửa gỗ (nếu nằm giữa hàng rào thì thành cổng rào) |
| Cửa sắt | Cửa sắt |
| Khung cửa | Bỏ (cửa mới đã liền khung) |
| Nền tam giác | Nền gỗ |
| Trần, mái dốc, đầu hồi | Mái tranh |
| Cửa điện | Giữ nguyên |

- Khối tường nằm cạnh phần đất được bao kín sẽ thành tường mỏng trên **cạnh giáp với căn phòng**, nên phòng giữ nguyên kích thước, mái và chỗ trú; ô mà khối tường từng chiếm trở thành đất trống bên ngoài.
- Tỷ lệ hư hại và trạng thái đóng / mở của cửa được giữ. **Không hoàn vật liệu** phần chênh.
- 13 mảnh khối cũ không còn trên thanh xây.

## 8. Hình

Toàn bộ hình của bộ mới đang do **mã tự vẽ**: tường / cửa sổ / cửa cho 3 bậc × 2 hướng (ngang, dọc), cửa mở, hàng rào, cổng, 2 lớp vết nứt, nền sắt, mái sắt. Game chạy đủ mà không cần thêm tệp hình nào.

Nếu Creator muốn vẽ tay để thay, danh sách là (ô = 16×16, nhân vật cao khoảng 24 px):

| Mảnh | Mỗi bậc Gỗ / Đá / Sắt cần |
|---|---|
| Tường | 1 hình ngang (chạy Đông–Tây), 1 hình dọc (chạy Bắc–Nam) |
| Cửa sổ | ngang, dọc |
| Cửa | ngang đóng, ngang mở, dọc đóng, dọc mở |

Thêm: hàng rào (ngang, dọc), cổng rào (đóng / mở × 2 hướng), 2 lớp vết nứt, nền sắt, mái sắt. Tổng khoảng **34 hình nhỏ**. Định dạng: PNG nền trong suốt, không khử răng cưa.

Sáu viên **đá nguyên tố** của 6 trùm (trước dùng chung một hình "di vật") giờ mỗi viên có hình riêng do mã vẽ: băng (tinh thể tuyết), dung nham (ngọn lửa trên vết nứt), đầm lầy (giọt nước), rừng (cái cây), thủy triều (hai con sóng), gỉ sét (bánh răng).

## 9. Việc còn lại và điều cần Creator xem

1. **Chơi thử cảm giác xây**: kéo nền, kéo tường, F bao quanh, đặt mẫu nhà. Đây là phần mã không tự đánh giá được.
2. **Giá và máu của 3 bậc** ở mục 5 là tạm tính.
3. **Bản vẽ không lưu**: nếu Creator muốn bản vẽ còn nguyên sau khi thoát game, đó là một việc riêng (đụng tới định dạng bản lưu).
4. **Hình vẽ tay** (mục 8) nếu Creator muốn thay hình do mã vẽ.
