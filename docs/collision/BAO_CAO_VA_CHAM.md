# Kiểm tra va chạm vô hình (bản web)

Phạm vi: game web trong `web/`, thế giới Veyra. Câu hỏi: chỗ nào người chơi bị chặn mà trên màn hình không có gì.

## Cách kiểm tra

1. Đọc luật di chuyển: `moveBody` (`sim.ts`) hỏi `solidFor` (`core-sites.ts`), `solidFor` đọc lưới va chạm `blockGrid` (`engine.ts`). Mỗi ô 16 px thuộc một loại: trống, tường địa hình, nguồn tài nguyên, công trình, nước lội được, dung nham, thang.
2. Quét dữ liệu cả 81 địa điểm: với mỗi ô bị chặn, tìm lý do nhìn thấy được (ô tường, vách đá, nước sâu, cây hoặc đá, đồ đạc có hình vẽ, rương). Ô nào bị chặn mà không có lý do thì ghi lại.
3. Dựng bản QA, chạy trong Chromium không màn hình, vẽ lưới va chạm đè lên ảnh chụp, rồi cho nhân vật đi thật vào chỗ nghi ngờ.

## Lỗi chính: tường của những ngôi nhà không bao giờ được vẽ

Ở 67 trên 81 địa điểm có những ô đất trông trống hoàn toàn nhưng không đi qua được. Tổng cộng 2.755 ô, trong đó 141 ô nằm ngay trên đường. Chúng xếp thành các khung chữ nhật kín khoảng 13 × 10 ô: người chơi không vào được bên trong, và đi ngang qua bãi cỏ thì đụng "tường".

![Khung vô hình trên bãi cỏ ở Meridian, viền đỏ là ô bị chặn](truoc-o-vuong-vo-hinh.png)

![Một khung khác cắt ngang con đường đất phía bắc kho lưu trữ](truoc-chan-ngang-duong.png)

Nguyên nhân: mỗi cửa sổ bản đồ có các mặt nạ kinh tế (`walkable`, `cargoPassable`, `slope`). Các mặt nạ này được biên dịch theo bố cục "kit" tự sinh của từng địa điểm (`window.ts`, `paddedPoiTiles`). Nhưng cả 81 địa điểm nay đều là bản dựng tay (`AUTHORED_SITES`), nên nhà kit không còn được vẽ (`slicePoisForWindow` bỏ qua chúng). Vòng tường của nhà kit vẫn nằm lại trong mặt nạ, và `cellClass` biến mọi ô có `walkable = 0` thành tường.

Những thứ cùng bị chặn theo, vì đều đọc chung lưới này: quái, xe kéo, xe máy, tên bắn, tầm nhìn của quái.

### Cách sửa

Không sửa thẳng mặt nạ được: `mapDigest` băm cả `walkable` lẫn `cargoPassable`, và `persist.ts` từ chối bản lưu có digest khác. Sửa mặt nạ nghĩa là mọi bản lưu đang đứng gần một địa điểm sẽ không mở lại được.

Thay vào đó, luật di chuyển hỏi một hàm mới, `veyraOpenGround` (`engine.ts`): ở tầng trệt của Veyra, ô hiển thị trên màn hình quyết định, không phải mặt nạ. Ô là đất trống (không phải nước sâu, vách đá, tường, dung nham, nước lội) thì mặt nạ không được chặn. Ba chỗ dùng hàm này:

| Ai | Chỗ sửa |
|---|---|
| Người chơi, quái, tên, tầm nhìn | `cellClass` trong `engine.ts` |
| Xe kéo | `solidFor` trong `core-sites.ts` |
| Xe máy (kể cả độ dốc = 1 của tường kit) | `vehicleCell` trong `motorbike.ts` |

Tường thật, vách đá, nước sâu giữ nguyên. Digest bản đồ không đổi nên bản lưu cũ vẫn mở được.

Phần thế giới nằm ngoài màn hình được mô phỏng bằng một hàm đọc riêng, `globalCellTileAndClass` (`engine.ts`). Hàm này nhận cùng hai luật (`globalOpenGround`), để cư dân và quái ở xa đi theo đúng bản đồ mà người chơi sẽ thấy khi tới nơi. Nếu không, một cư dân đã bước vào chỗ từng là khung kín sẽ bị nhốt lại ngay khi người chơi đi xa.

![Sau khi sửa: nhân vật đi xuyên qua chỗ từng là khung vô hình](sau-di-xuyen-qua.png)

## Lỗi phụ tìm thấy khi quét: bước từ sàn tầng trên xuống sông

Ở tầng trên và tầng hầm, mọi ô ngoài sàn đều không đứng được, trừ một trường hợp: ô sông hoặc nước nông bên dưới. Loại "nước lội được" thắng mặt nạ, nên từ sàn gỗ ở Verdant Timberyard có thể bước ra sông và đi dọc sông trong khi vẫn ở "tầng 1". Đã sửa trong `cellClass`: ngoài tầng trệt, ô nước không thuộc sàn cũng là tường.

![Tầng 1 sau khi sửa: mọi ô ngoài sàn, kể cả sông, đều viền đỏ](tang-tren-sau-khi-sua.png)

## Những thứ đã kiểm và không có lỗi

- Cây, đá, mỏ: ô chặn trùng với gốc hình vẽ. Nguồn đã khai thác hết thì không chặn.
- Đồ đạc và mốc kiến trúc (5.533 ô): ô nào chặn cũng có hình vẽ, không có vật nào chặn mà thiếu hình.
- Rương, tiền, máy bán, máy phát: chặn đúng một ô, có hình.

## Tự lách qua vật cản (thêm theo yêu cầu, 21/11)

Trước đây nhân vật đi thẳng vào một gốc cây hay tảng đá thì đứng yên tại chỗ. Giờ nhân vật tự lách sang bên gần nhất rồi đi tiếp theo hướng đang bấm.

![Đang lách: bấm W thẳng vào tảng đá, nhân vật trượt sang phải](truon-dang-lach.png)

![Vài giây sau: đã qua tảng đá và đi tiếp lên trên](truon-da-qua.png)

Luật, nằm trong `web/src/game/slide.ts`:

- Chỉ áp dụng khi bấm **một** hướng và bị chặn. Bấm chéo thì game vốn đã trượt dọc tường.
- Nhân vật tìm khe hở gần nhất ở hai bên, trong tầm 24 px (một ô rưỡi), rồi đi ngang tới đó bằng tốc độ đi bộ. Đủ để vòng qua cây, đá, thùng hàng, góc nhà, hoặc lọt vào cửa nằm ngay cạnh.
- Sượt góc (khe hở cách không quá 6 px) thì lách ngay. Đâm chính diện thì phải giữ phím 0,13 giây mới lách, để đi tới rương rồi dừng lại không bị trôi đi.
- Tường dài hơn tầm tìm vẫn chặn như cũ. Nhân vật không đi ngang xuyên qua vật khác để tới khe hở, và bước ngang cũng qua đúng phép kiểm va chạm của mọi bước đi khác.
- Không áp dụng khi lăn, khi bị đẩy lùi, khi ngồi xe máy. Quái và cư dân không dùng luật này.

Ba con số (tầm 24 px, ngưỡng 6 px, 0,13 giây) nằm ở đầu tệp, đổi được ngay nếu bạn thấy lách quá nhạy hoặc quá lì.

## Kho cư dân: hàng cùng loại gộp chung một ô (quyết định 21/11)

Cư dân đi chung lưới va chạm với người chơi, nên sau khi sửa tường vô hình họ đi đường ngắn hơn và lịch làm việc lệch đi vài giây. Việc đó làm lộ một lỗi có sẵn ở kho của Hook: kho có 12 ô, mỗi lần giao hàng lại chiếm một ô trống mới (một ô `fiber` × 1, thêm một ô `fiber` × 1...), nên kho đầy rất nhanh và vụ thu hoạch kẹt trong ba lô người hái.

Đã sửa trong `depositHumanOutputs` (`humanworld.ts`) và `joinStoredStacks` (`human-pantry.ts`): món hàng trơn (chỉ có tên và số lượng) được đổ vào chồng cùng loại đang có trong kho, nếu cả lô vừa chồng đó. Không thì mới dùng ô trống như trước. Hàng mang hồ sơ riêng không gộp: bữa ăn đã trả công, bình có mức nước, đồ có độ bền. Sổ giao hàng vẫn ghi lô nào đổ vào chồng nào.

Kịch bản vườn Hook, 6 hạt giống:

| Hạt giống | Bản gốc | Sau sửa va chạm | Sau khi gộp chồng |
|---|---|---|---|
| 7606 | qua | kẹt | qua |
| 7607 | qua | qua | qua |
| 7608 | qua | qua | qua |
| 7609 | kẹt | kẹt | qua |
| 1 | qua | qua | qua |
| 2 | kẹt | kẹt | qua |

Hạt giống của hai bài `npc-natural-hook-garden` và `npc-hook-kitchen` đã trả về 7606 như ban đầu.

Hai bài kiểm thử cũ phải sửa vì hành vi đổi có chủ ý:

- `npc-hook-boar-stew`: đoạn cuối từng kiểm rằng đầu bếp ôm nồi hầm đứng chờ trước kho đầy 12/12. Giờ kho còn chỗ nên nồi hầm được cất vào kho; đoạn cuối kiểm việc đó. Phần chờ trước kho đầy vẫn được kiểm ở `npc-paid-work`, `npc-causal-needs` và `npc-pantry-unload`.
- `b2-perception`: bài kiểm "chạy vào tường không để lại dấu chân" dùng một khối tường đơn. Một khối đơn nay bị lách qua, nên bài dùng bức tường dài 7 ô.

Giới hạn: luật gộp chỉ áp dụng lúc cư dân giao hàng. Các ô trùng loại đã có sẵn trong kho từ trước không tự dồn lại, và túi đồ của người chơi không đổi.

## Vùng chặn khít theo hình vẽ (bạn quyết định: "ok sửa đi")

Một vật chiếm trọn các ô 16 px, nhưng hình của nó thường hẹp hơn ô. Người chơi vì thế bị chặn bởi khoảng đất trống cạnh vật. Nay người chơi đi bộ chỉ bị chặn ở đúng chỗ có hình.

![Cột đèn ở làng Hook: khung xanh là vùng chặn mới, khung vàng đứt nét là ô chặn cũ, khung trắng là thân nhân vật](prop-art-lamp.png)

**Cách làm.** Với từng vật và từng ô nó chiếm, tôi đo trên chính hình của vật khung chữ nhật nhỏ nhất bao hết các điểm ảnh có màu trong ô đó. Bảng đo nằm ở `web/src/veyra05/prop-art.ts` (91 loại vật, 243 ô). Khi di chuyển, thân nhân vật được so với khung này thay vì cả ô.

**Số đo.** Tính trên cả 243 ô, hình chỉ phủ 77 % diện tích; 23 % còn lại là đất trống từng chặn người chơi. 43 trên 91 loại vật trống từ một phần tư trở lên. Vài trường hợp (px trống ở trái, phải, trên, dưới):

| Vật | Ô chiếm | Trái | Phải | Trên | Dưới |
|---|---|---|---|---|---|
| `lantern` (cột đèn) | 16×16 | 5 | 5 | 0 | 1 |
| `bollard` | 16×16 | 4 | 4 | 3 | 1 |
| `bench` (ghế dài) | 16×16 | 1 | 1 | 6 | 1 |
| `ore_pile`, `coal_pile` | 16×16 | 0 | 0 | 5 và 4 | 1 |
| `table` | 16×16 | 0 | 0 | 3 | 1 |
| `f03_chimney`, `fish_drying_rack` | 48×16 | 11 | 11 | 0 | 4 và 2 |
| `c04_reed_screen`, `c02_industrial_chimney` | 48×16 | 9 | 9 | 0 | 2 và 4 |
| `market_stall` | 48×16 | 5 | 5 | 0 | 1 |
| `boat_hull` | 48×16 | 4 | 4 | 0 | 1 |

**Đính chính.** Bảng ở bản báo cáo trước ghi sai một số con số (ví dụ thân thuyền trống 9 px mỗi bên, đống than trống 5 px mỗi bên). Số đúng, đo trực tiếp trên hình, là bảng trên: thân thuyền trống 4 px mỗi bên, đống than rộng kín ô và chỉ trống 4 px phía trên. Tôi không còn giữ cách đo của lần trước nên không nói được vì sao nó lệch.

**Tên bắn cũng theo hình.** Mũi tên, đạn của quái và của cư dân nay bay qua phần đất trống trong ô của vật và chỉ dừng khi chạm hình. Nếu không sửa chỗ này thì người chơi đứng lấn vào ô của vật sẽ không bắn ra được và cũng không bị bắn trúng.

**Những gì giữ nguyên.** Vật vẫn chiếm trọn ô đối với mọi thứ khác: xây dựng, tìm đường của cư dân, bước đi của quái, xe kéo, xe máy, tầm nhìn, tệp lưu. Đồ đạc trong nhà không xê dịch, digest bản đồ không đổi, tệp lưu cũ vẫn mở được. Một ô có thêm thứ khác chặn (tường, nước, cây, đá, công trình của người chơi) thì vẫn chặn cả ô.

**Hai chỗ phải làm thêm vì vật nay mỏng hơn một ô.**

- Bước lăn dài tới 9,5 px mỗi nhịp (190 px/giây, nhịp dài nhất 50 ms), dài hơn bề dày cột đèn (6 px), nên có thể nhảy qua cột. Mỗi bước di chuyển của người chơi nay quét cả dải mà mép trước đi qua. Khi tôi tắt phần quét, bài kiểm "lăn vào cột đèn" thất bại.
- Hai điểm dò ở hai góc thân cách nhau 6 px, có thể kẹp một vật hẹp ở giữa. Phép quét dùng cả chiều ngang thân nên không lọt.

**Giới hạn, nói thẳng.**

- Vùng chặn là khung chữ nhật quanh hình, không phải từng điểm ảnh. Với vật hình tam giác như đống than, hai góc trên của khung vẫn là đất trống, tối đa khoảng 7 px. Tính năng tự lách xử lý được chỗ này.
- Về di chuyển, chỉ người chơi đi bộ, lăn hoặc bị đẩy lùi dùng vùng chặn mới. Quái, cư dân và xe vẫn dừng ở mép ô. Người chơi có thể đứng lấn vào ô của vật vài px (nhiều nhất 7 px, cạnh ống khói và giàn phơi cá), nơi quái không bước tới được. Theo mã thì quái vẫn nhìn thấy và tìm đường tới ô sát bên; tôi chưa chơi thử tình huống đó.
- Bảng đo là tệp sinh ra từ hình. Nếu ai sửa hình hoặc số ô của một vật thì phải sinh lại bảng. Bản QA có `__sohPropArt()` trong console: trả về bảng đo từ hình đang chạy và danh sách `drift` các vật lệch so với bảng. Lần chạy trên bản cuối: 91 loại, `drift` rỗng.

## Elder không còn bị tường vô hình cản (bạn quyết định: "quan trọng là sự thật")

Hai phép kiểm trong `humanworld.ts` vẫn đọc mặt nạ cũ nên còn thấy các khung tường vô hình:

- `elderRouteExists`: Elder có đường đi bộ tới một khu dân cư hay không.
- `elderCrossingOpen`: lính gác có đường bắn thẳng tới Elder hay không.

Nay cả hai coi một ô là đất trống khi ô đó hiển thị là đất trống ở tầng trệt, giống luật va chạm của người chơi. Tường thật, vách đá và vùng chưa biết vẫn chặn.

**Đo trên toàn đảo** (68 khu có người, mỗi khu thử 8 hướng tiếp cận từ cách 40 ô, tổng 544 lượt; và 1.880 đường bắn thẳng dài 30 ô từ chỗ cư dân đứng):

| | Trước | Sau |
|---|---|---|
| Lượt tiếp cận có đường | 428 | 435 |
| Đường bắn thẳng thông | 755 | 854 |

- Đường bắn tăng 99, ở 32 trên 68 khu. Đây là thay đổi lớn hơn: lính gác bắn được Elder ở nhiều chỗ trước đây bị "địa hình" cản mà không ai thấy gì.
- Đường tiếp cận tăng 7. Trong đó 2 lượt là do khung vô hình thật sự bịt kín (phía đông Kestrel, một khung 13×11 ô nhốt 99 ô đất trống). 5 lượt còn lại là do giới hạn tìm kiếm, xem dưới.
- Ở vị trí xuất phát của sáu Elder, kết quả với khu gần nhất không đổi (5 trên 6 tới được, trước và sau). Thay đổi chỉ lộ ra khi Elder đã rời hang.

**Giới hạn tìm kiếm tăng từ 3.000 lên 6.000 ô.** Phép tìm đường dừng sau một số ô nhất định và coi đó là "không có đường". Với 3.000 ô, nó từ chối 4 lượt thật ra có đường (lượt dài nhất cần 4.352 ô), và sau khi gỡ khung vô hình thì một lượt trước đây tìm được lại bị từ chối vì có nhiều đất trống hơn để dò. Tôi tăng lên 6.000 để cả 4 lượt đều ra đúng. Chi phí: khoảng 22 ms cho lượt tệ nhất khi địa hình đã dựng sẵn, so với 10 ms ở mức 3.000. Đây vẫn là một giới hạn: đường cần hơn 6.000 ô vẫn bị từ chối.

**Thấy trong lúc đo, chưa động tới.**

- Argus không có đường từ hang tới khu Archive, trước cũng như sau, kể cả khi cho dò 200.000 ô (dò hết 48.224 ô thì cạn). Không phải do khung vô hình. Tôi chưa tìm hiểu cái gì bịt vùng đó.
- Meridian: cả 8 hướng đều không tới được điểm đông người nhất, trước cũng như sau. Game có luật dự phòng là chọn người gần nhất mà Elder đi tới được; tôi chưa kiểm luật đó ở Meridian.
- Đường bắn của lính gác vẫn bị nước chặn (sông, biển), vì phép kiểm coi nước là không qua được. Tôi để nguyên vì đây là luật chơi, không phải tường vô hình.

## Còn để ngỏ

1. **Tầng trên.** Bạn đã thử và thấy phần bên dưới hơi mờ là đủ, nên để nguyên. Mép sàn vẫn không có lan can.
2. **Quái, cư dân và xe vẫn dừng ở mép ô của vật**, như nói ở mục vùng chặn. Nếu muốn chúng cũng theo hình vẽ thì cần một vòng riêng, vì tìm đường của chúng tính theo ô.
3. Ba điều thấy ở mục Elder: Argus và Archive, Meridian, đường bắn qua nước.

## Kiểm thử

`web/tests/collision-phantom-walls.test.ts` (5 bài):

- Cả 81 địa điểm: không còn ô đất trống nào mang loại "tường địa hình"; mọi ô tường, vách, nước sâu vẫn chặn.
- Meridian: ba ô từng bị chặn nay cho người, quái, xe kéo và xe máy đi qua; tường kho lưu trữ vẫn chặn.
- Cũng ba ô đó khi Meridian nằm ngoài màn hình: mở; tường kho lưu trữ vẫn chặn; sông dưới sàn tầng 1 của Timberyard vẫn chặn.
- Digest bản đồ của cửa sổ Meridian giữ nguyên giá trị `f6d24108`.
- Timberyard tầng 1: mọi ô ngoài sàn đều chặn, kể cả sông.

Khi tắt phần sửa trong cửa sổ đang hiển thị, bài 1, 2 và 5 thất bại. Bài digest qua ở cả hai trạng thái, vì phần sửa không đụng tới mặt nạ. Khi tắt riêng phần sửa cho vùng ngoài màn hình, chỉ bài 3 thất bại.

Trong trình duyệt (bản QA, Chromium không màn hình), với bản dựng cuối:

| Thử | Trước | Sau |
|---|---|---|
| Meridian, giữ `W` 3,5 giây từ ô (150,62) | dừng ở (150,59) | tới (150,46) |
| Meridian, giữ `S` 3,5 giây từ ô (148,102) | dừng ở (148,105) | tới (148,117) |
| Timberyard tầng 1, đi ra khỏi sàn về phía sông | đi được dọc sông | dừng ở mép sàn |
| Meridian, giữ `W` 2,5 giây thẳng vào tảng đá ở ô (143,69) | không chạy trong trình duyệt | lách 12 px sang phải, tới ô (144,61) |
| Meridian, giữ `W` 2 giây vào tường kho lưu trữ | không chạy trong trình duyệt | đứng yên, không lệch ngang |
| Hook, đi lên dọc mép trái cột đèn, thân cách hình 1 px | không chạy trong trình duyệt | đi thẳng 131 px, không lệch ngang |
| Hook, đi lên dọc mép phải cột đèn | không chạy trong trình duyệt | đi thẳng 131 px, không lệch ngang |
| Hook, giữ `D` 2,5 giây thẳng vào cột đèn | không chạy trong trình duyệt | lách 10 px xuống dưới rồi đi tiếp qua cột |

`web/tests/walk-slide.test.ts` (9 bài): trên bản đồ vẽ tay, kiểm vòng qua đá theo cả bốn hướng, chọn bên gần hơn, lách ngay khi sượt góc, chờ giữ phím khi đâm chính diện, tường dài và góc kín vẫn chặn, không đi ngang xuyên vật khác; trong game thật ở Meridian, nhân vật đi thẳng vào 3 vật cản đơn trở lên và ra được phía bên kia, còn tường kho lưu trữ vẫn chặn đứng. Khi tắt bước lách trong `sim.ts`, bài "đi qua vật cản đơn" thất bại.

`web/tests/prop-art-collision.test.ts` (15 bài): phép đo hình (cột đèn, vật rộng nhiều ô, điểm ảnh mờ không tính); bảng đo có đủ dòng cho mọi ô của mọi vật và mọi khung nằm trong ô; cách ghép khung khi hai vật chung ô; và trong game thật ở làng Hook: ô cột đèn vẫn là ô chặn với quái và xe nhưng người chơi chỉ bị chặn ở 6 px có hình, đi dọc hai bên cột không lệch một px, đâm thẳng thì dừng sát cột, giữ phím thì lách vòng qua, lăn vào thì dừng trước cột, mũi tên bay qua phần trống và dừng ở cột. Khi cho người chơi dùng lại cả ô, 4 bài thất bại; khi tắt phần quét, bài lăn thất bại; khi cho tên dùng lại cả ô, bài mũi tên thất bại.

`web/tests/elder-phantom-walls.test.ts` (6 bài), trên khung vô hình phía đông Kestrel: địa hình đúng như mô tả (khung là đất trống mà mặt nạ gọi là tường, bên cạnh là một bức tường thật); Elder đi ra, đi vào khung được; lính gác có đường bắn xuyên khung; tường thật vẫn chặn cả đường đi lẫn đường bắn; vùng ngoài bản đồ không bao giờ qua được. Khi cho hai phép kiểm đọc lại mặt nạ, bài 2 và 3 thất bại.

`web/tests/npc-store-stacks.test.ts` (6 bài): luật gộp chồng, và hai hạt giống từng kẹt (7609, 2) nay giao đủ 3 `crop`.

Toàn bộ bộ kiểm thử với bản cuối (gồm vùng chặn theo hình và phép kiểm Elder), mỗi tệp một tiến trình: 287 tệp, 1.909 bài qua, 0 thất bại, 28 bỏ qua. Không bài cũ nào phải sửa. Ba tệp không chạy là ba tệp mô phỏng dài đã được loại khỏi nghiệm thu từ 21/11 (`src/veyra05/audit-closure`, `src/veyra05/review-r2-acceptance`, `tests/economic-network-m2`); ở lần chạy đầu chúng vượt giới hạn 25 phút mỗi tệp, nên các thay đổi này chưa được kiểm bằng ba tệp đó.

Bản QA có thêm `window.__sohBlock()` (chỉ đọc) trả về lưới va chạm của cửa sổ hiện tại, dùng để vẽ đè lên ảnh chụp. Thêm `__sohPropBoxes()` (khung chặn theo hình của cửa sổ hiện tại) và `__sohPropArt()` (đo lại hình, so với bảng).
