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

## Còn để ngỏ

1. **Vùng chặn rộng hơn hình vẽ.** Một số vật chặn rộng hơn hình của nó, nên trước đây người chơi đụng phải khoảng không ở hai bên. Các trường hợp lệch nhiều nhất (px):

   | Vật | Vùng chặn | Hình vẽ rộng | Trống mỗi bên |
   |---|---|---|---|
   | `boat_hull`, `fish_drying_rack` | 48 | 30 | 9 |
   | `f03_chimney` | 48 | 34 | 7 |
   | `market_stall`, `c04_reed_screen`, `furnace_big` | 48 | 36 | 6 |
   | `lantern` | 16 | 6 | 5 |
   | `coal_pile`, `ore_pile` | 16 | 7 | 4 đến 6 |

   Tính năng tự lách ở trên làm việc này đỡ khó chịu hẳn: đụng mép là trượt qua. Thu nhỏ vùng chặn cho khít hình thì phải đổi cách đồ đạc tự xếp trong nhà, nên tôi chưa động vào.

2. **Elder vẫn tính đường theo tường vô hình cũ.** Khi quyết định có kéo tới tấn công một khu dân cư hay không, Elder kiểm xem có đường đi bộ tới đó không (`elderCrossingOpen`, `elderRouteExists` trong `humanworld.ts`). Phép kiểm này vẫn thấy các khung vô hình. Gỡ ra thì có thể Elder tới được nhiều khu hơn, tức game khó hơn. Chưa đo là bao nhiêu khu.

3. **Tầng trên.** Bạn đã thử và thấy phần bên dưới hơi mờ là đủ, nên để nguyên. Mép sàn vẫn không có lan can.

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

`web/tests/walk-slide.test.ts` (9 bài): trên bản đồ vẽ tay, kiểm vòng qua đá theo cả bốn hướng, chọn bên gần hơn, lách ngay khi sượt góc, chờ giữ phím khi đâm chính diện, tường dài và góc kín vẫn chặn, không đi ngang xuyên vật khác; trong game thật ở Meridian, nhân vật đi thẳng vào 3 vật cản đơn trở lên và ra được phía bên kia, còn tường kho lưu trữ vẫn chặn đứng. Khi tắt bước lách trong `sim.ts`, bài "đi qua vật cản đơn" thất bại.

`web/tests/npc-store-stacks.test.ts` (6 bài): luật gộp chồng, và hai hạt giống từng kẹt (7609, 2) nay giao đủ 3 `crop`.

Toàn bộ bộ kiểm thử với bản cuối, mỗi tệp một tiến trình: 285 tệp, 1.887 bài qua, 1 thất bại, 28 bỏ qua. Bài thất bại là `b2-perception` nói ở trên; sau khi sửa bài đó, chạy lại riêng tệp: 38 trên 38 qua. Ba tệp không chạy là ba tệp mô phỏng dài đã được loại khỏi nghiệm thu từ 21/11 (`src/veyra05/audit-closure`, `src/veyra05/review-r2-acceptance`, `tests/economic-network-m2`); ở lần chạy đầu chúng vượt giới hạn 25 phút mỗi tệp, nên các thay đổi này chưa được kiểm bằng ba tệp đó.

Bản QA có thêm `window.__sohBlock()` (chỉ đọc) trả về lưới va chạm của cửa sổ hiện tại, dùng để vẽ đè lên ảnh chụp.
