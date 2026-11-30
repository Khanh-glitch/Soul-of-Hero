# Nghiên cứu thể loại: tiềm năng chưa khai thác và phần đã thêm

Phạm vi: bản chơi trên trình duyệt (`web/`). Mọi đề xuất được đối chiếu với Gameplay Bible (`web/ref/bible.md`).

## 1. Kết luận ngắn

Tiềm năng lớn nhất mà game chưa dùng là **hiểu biết của người chơi về hòn đảo**.

Soul of Hero có hai điều đi cùng nhau: một hòn đảo cố định (cùng 81 địa điểm, cùng các loài sinh vật, cùng 6 Elder ở mọi ván) và một lần xóa sạch sau 14 ngày. Ghép lại, ngoài tiền đã cất, thứ tích lũy qua các ván là điều người chơi đã học được. Bible đã viết đúng ý này (U6: "tích lũy tiền + hiểu biết qua run, không items/recipe"; J20: "mang ký ức nhưng không mang đồ"), nhưng trong game không có chỗ nào ghi lại hiểu biết đó. Hồ sơ chỉ giữ tiền, thành tựu và lịch sử các ván.

Phần đã thêm trong lượt này: **Ký ức đảo**, một cuốn sổ ghi những gì người chơi tự mình biết về sinh vật và địa điểm, giữ qua các ván. Chi tiết ở mục 5.

## 2. Game đã có gì

Đã kiểm trong code, để không đề xuất thứ đã có:

| Nhóm | Đã có |
| --- | --- |
| Sinh tồn | nhu cầu cơ thể, thời tiết, dấu chân bị sinh vật lần theo |
| Chế tạo | thu nhặt, chế tạo, nghiên cứu; 181 vật phẩm, 111 công thức |
| Nhà và sản xuất | xây dựng, vườn, săn, thuần hóa, điện |
| Khám phá | 81 địa điểm, thẻ khóa và cổng, bản đồ, ghi chú Intel |
| Vận chuyển | xe |
| Chiến đấu | 23 loài sinh vật, 6 Elder |
| Con người | cư dân, tàu sơ tán |
| Cuối ván | Ragnarok 72 giờ cuối, 6 Elder thức dậy, xóa sạch |
| Dẫn dắt | Sổ tay 11 chương, Mốc ngày, Biên niên, Tra cứu, thành tựu |

Chưa có: lén lút, bão tuyết, vật phẩm kể chuyện, câu cá, hiệu ứng tăng sức tạm thời.

Về bề rộng hệ thống, game không thiếu. Khoảng trống nằm ở chỗ khác.

## 3. Thể loại này mạnh và yếu ở đâu

| Nguồn | Điều rút ra | Liên hệ với Soul of Hero |
| --- | --- | --- |
| Luận văn "The Art of Survival Design" (Theseus) | Khi người chơi đã tự cung tự cấp, trải nghiệm rơi từ "lên xuống" xuống "bằng phẳng". Tác giả kết luận nên bắt người chơi sống sót trong một khoảng thời gian định trước. | Game đã làm đúng: ván 336 giờ, Ragnarok ở cuối. |
| r/gamedesign "The curse of farming in survival games" | Có trang trại rồi thì phần "sinh tồn" hết. Cách chữa là một giai đoạn hai và một lý do để rời căn cứ. | Đã có giai đoạn hai: Ragnarok, Elder, sơ tán. |
| r/projectzomboid về cuối game | Thêm cách chế tạo mới không chữa được cuối game nhạt. Người chơi xin sự kiện đe dọa để chuẩn bị. | Elder thức dậy là đúng loại sự kiện này (xem mục 6.2). |
| Rust: lịch xóa máy chủ | Xóa bản đồ thì nhà và đồ mất, nhưng điều người chơi đã học thì còn. Phần được giữ lại đó là lý do người chơi quay lại sau mỗi lần xóa. | Game xóa cả công thức (đúng Bible). Vậy thứ được giữ lại phải là hiểu biết về đảo. |
| Outer Wilds (nhật ký tàu giữ qua vòng lặp) | "Hiểu biết là tiến trình duy nhất". Cuốn nhật ký mới là bản lưu thật. Nếu người chơi không nói được mình đã học gì sau khi chết thì vòng lặp hỏng. | **Khoảng trống chính.** Đảo cố định, xóa sạch, nhưng không có nhật ký hiểu biết. |
| Majora's Mask | Thế giới chạy theo lịch, giới hạn thời gian biến việc "biết đường, biết giờ" thành lối chơi. | Lịch Elder và lịch tàu cố định là đất tốt cho kiểu chơi này. |
| Don't Starve (Klei) | Không hướng dẫn. Người chơi học bằng cách chết, và phải tự nhớ. | Game có sổ tay tùy chọn, nhưng điều học được về sinh vật thì không ghi ở đâu. |
| RimWorld (Tynan Sylvester, GDC) | Game là "máy sinh truyện". Mất mát là một phần của truyện. Người chơi tự gán ý nghĩa nếu hệ thống đọc được. | Cư dân có số phận riêng, nhưng cuối ván chỉ hiện thành 4 con số (xem mục 6.1). |
| "A Review of Dwarf Fortress Reviews" | Muốn sinh truyện, hệ thống cần đọc được, có hậu quả, và đủ rộng. | Hậu quả và độ rộng đã có. Phần đọc được còn yếu. |
| Frostpunk (11 bit) | Con người sống sót cần hy vọng, tức là lý do để sống, không chỉ thức ăn. | Để tham khảo. Không đề xuất gì từ đây. |

Đường dẫn nguồn ở mục 8.

## 4. Bảng khoảng trống

| Tiềm năng của thể loại | Hiện trạng | Hợp Bible? | Quyết định |
| --- | --- | --- | --- |
| Hiểu biết về đảo giữ qua các ván | Không có. Hồ sơ chỉ có tiền, thành tựu, lịch sử ván. | Có: U6, J20. | **Đã thêm** (mục 5). |
| Sổ sinh vật ghi theo điều mình gặp | Không có. Cách đánh, lượng máu, đồ rơi của 23 loài sinh vật và 6 Elder chỉ nằm trong code. | Có: chỉ là hiểu biết, không cho đồ. | **Đã thêm** (mục 5). |
| Thấy được mối đe dọa đang tới | Elder thức dậy ở cuối ván. Chưa đo người chơi nhận ra rõ tới đâu. | Có điều kiện: Bible cấm cảnh báo biết điều người chơi chưa thấy. | Đề xuất (mục 6.2). |
| Số phận cư dân mình đã gặp | Chỉ có 4 con số tổng ở màn hình kết thúc. | Có điều kiện: số phận cư dân không được cho điểm, tiền hay thứ mang sang ván sau. | Đề xuất (mục 6.1). |
| Kỹ năng tăng theo số lần dùng | Không có. | **Không**: ván hai khác ván một nhờ hiểu biết, không nhờ cấp độ. | Không làm. |
| Nhiệm vụ do cư dân giao | Không có. | **Không**: cấm hệ nhiệm vụ thứ hai. | Không làm. |
| PvP, súng, nhà giữ vĩnh viễn | Không có. | **Không**: Bible loại bỏ. | Không làm. |

## 5. Đã thêm: Ký ức đảo

### 5.1. Người chơi thấy gì

- Trong sổ hành trình (phím `J`) có thêm thẻ thứ năm, **Ký ức đảo**.
- Trang trái là danh sách sinh vật đã gặp. Trang phải là những gì đã biết về con đang chọn.
- Khi biết thêm điều mới, nhật ký trong game báo một dòng, ví dụ "Ký ức đảo: đã ghi Bristleback Boar."
- Màn hình kết thúc ván, cột "Giữ lại trong hồ sơ", có thêm dòng "Ký ức đảo: N sinh vật · M địa điểm".
- Ở ván sau, sổ mở ra đã có sẵn những gì ván trước ghi được. Mục nào mới biết ở ván này thì có nhãn "lượt này".
- Trên bản đồ (phím `M`), thẻ của một địa điểm ghi thêm "Từng tới ở N lượt trước."

Trang sinh vật, sau khi bị nó đánh trúng và thấy nó gục:

![Trang sinh vật](ky-uc-dao-trang-sinh-vat.png)

Màn hình kết thúc ván:

![Màn hình kết thúc ván](ky-uc-dao-ket-thuc-van.png)

Sổ ở ván sau, không còn nhãn "lượt này":

![Sổ ở ván sau](ky-uc-dao-van-sau.png)

Thẻ địa điểm trên bản đồ. Ảnh này dùng một bản ghi tôi viết tay vào hồ sơ ("đã tới Westmouth ở 2 ván trước") để xem dòng chữ hiển thị ra sao:

![Thẻ địa điểm](ky-uc-dao-the-ban-do.png)

### 5.2. Mỗi điều chỉ được ghi khi có bằng chứng

| Việc xảy ra với người chơi | Điều được ghi |
| --- | --- |
| Thấy một con còn sống, trong tầm nhìn, không bị che | Tên, nơi sống, có đi đêm không |
| Bị nó đánh trúng | Tính khí, kiểu tấn công, thời gian lấy đà, sát thương |
| Thấy một con gục trong tầm nhìn | Máu, và **những món thật sự rơi lần đó** |
| Thuần được một con | Nó ăn gì, mấy lần |
| Tới một địa điểm | Số ván từng tới |

Sổ không lấy danh sách đồ rơi từ bảng thiết kế. Bristleback Boar có bốn món có thể rơi, trong đó nanh chỉ rơi khoảng 3 trên 10 lần. Ở một lần chạy thử, con lợn rơi ba món và sổ ghi ba món. Ở lần khác nó rơi cả bốn và sổ ghi bốn. Dưới danh sách luôn có dòng "Chỉ ghi những gì bạn thấy rơi. Có thể còn thứ khác."

Xác chết nằm sẵn không tính là đã gặp. Một con chết ngoài tầm nhìn không dạy được gì. Lửa, dung nham và bẫy không ghi vào sinh vật nào.

Code cũng nhớ được yêu cầu của cổng (cần điện hay cần thẻ), lấy từ ghi chú Intel của ván. Trên Veyra phần này hiện **không bao giờ có dữ liệu**, vì lý do nêu ở mục 7. Đừng tính nó là tính năng đang chạy. *(Cập nhật 21/11/2026: đã sửa, xem mục 7.)*

### 5.3. Vì sao không trái luật xóa sạch

- Ký ức đảo không phải vật phẩm, công thức, điểm hay tiền. Không có luật chơi nào đọc nó. Một bài kiểm thử liệt kê đúng những tệp được phép dùng mô-đun này (ba tệp engine để ghi và xác thực, bốn tệp giao diện để hiển thị) và báo lỗi nếu có tệp khác dùng tới.
- Hàng trong thùng đồ **không** được nhớ.
- Ván có dùng công cụ QA không để lại ký ức.
- Bỏ ván vẫn giữ ký ức: điều đã thấy thì đã thấy. Bỏ ván vẫn không giữ tiền chưa cất, như cũ.

Đây là cách tôi hiểu U6 và J20. Bible không có câu nào gọi tên "sổ sinh vật", nên nếu bạn muốn hiểu hẹp hơn (ký ức chỉ nằm trong đầu người chơi), phần giữ qua ván tắt được bằng một dòng trong `endRun`, còn sổ trong ván vẫn dùng được. Tôi chưa sửa Bible.

### 5.4. Kỹ thuật

| Phần | Tệp |
| --- | --- |
| Luật ghi, xác thực, gộp qua ván, mô hình đọc | `web/src/game/island-memory.ts` (mới) |
| Ghi khi gặp, khi bị đánh | `web/src/game/sim.ts` |
| Ghi khi thấy gục, khi thuần, gộp vào hồ sơ lúc kết thúc ván | `web/src/game/engine.ts` |
| Trường mới `RunState.lore`, `Profile.memory` (tùy chọn) | `web/src/game/core.ts` |
| Từ chối bản lưu có ký ức sai định dạng | `web/src/game/persist.ts` |
| Giao diện | `web/src/ui/IslandMemory.tsx` (mới), `Journey.tsx`, `Title.tsx`, `ExpeditionMap.tsx`, `journey.css` |
| Tiếng Việt | `web/i18n/vi/13-island-memory.txt` |
| Kiểm thử | `web/tests/island-memory.test.ts` (36 bài), `web/tests/island-memory-ui.test.tsx` (10 bài) |

Bản đồ và `mapDigest` không đổi. Hai trường mới là tùy chọn, nên bản lưu không có chúng vẫn qua được bước kiểm tra.

### 5.5. Đã kiểm

- Toàn bộ bộ kiểm thử: 288 tệp, 1.945 bài qua, 0 hỏng, 28 bỏ qua (số bỏ qua giống trước lượt này). Tệp `island-memory-ui.test.tsx` được viết sau lần chạy đó và chạy riêng: 10 bài qua. `tsc` sạch ở cả hai cấu hình.
- Bốn lần cố ý làm hỏng code, lần nào cũng có bài báo lỗi, rồi đã khôi phục: cho phép ghi một con gục ngoài tầm nhìn, tính xác chết là đã gặp, cho ván QA để lại ký ức cùng với lấy đồ rơi từ bảng thiết kế, và bỏ giới hạn tầm nhìn.
- Chạy thật trên trình duyệt (bản QA, 1280×720, tiếng Việt), nhiều lần: đi lại gần sinh vật, bị đánh trúng, giết một con bằng chuột, mở sổ, bỏ ván, xem màn hình kết thúc, bắt đầu ván mới, mở sổ lại. Sổ ghi đúng những gì đã xảy ra, ván hai mở ra với ký ức của ván một, không có lỗi JavaScript, hai trang sổ và thẻ bản đồ không tràn khung.
- Một lần chạy đã đi tới một địa điểm thật (`po_rc_kestrel`): màn hình kết thúc ghi "1 địa điểm" và hồ sơ lưu đúng địa điểm đó.

### 5.6. Chưa kiểm và giới hạn

- Dòng "Từng tới ở N lượt trước" trên thẻ bản đồ mới được nhìn trên trình duyệt với bản ghi viết tay (ảnh ở 5.1). Đường đi thật, từ lúc tới nơi ở ván một đến lúc thẻ hiện ở ván hai, được kiểm bằng bài kiểm thử trên đảo thật, chưa được chơi trọn trên trình duyệt.
- Chưa thấy trên trình duyệt: trang của Elder và trang của con đã thuần. Hai phần này chỉ có bài kiểm thử.
- Giao diện ở cỡ 640×360 chưa được kiểm bằng cách nào.
- Chưa thử trên điện thoại và Safari.
- Elder chưa có ảnh riêng trong sổ. Elder hiện dấu "?" cho tới khi bạn có viên đá của nó.
- Sổ không nói còn bao nhiêu sinh vật chưa gặp. Tôi cố ý không ghi "x/29", vì con số đó tiết lộ điều người chơi chưa thấy.
- "Thấy gục" tính mọi lần sinh vật gục trong tầm nhìn của bạn, kể cả khi không phải bạn ra đòn cuối.
- Sinh vật mới chỉ được báo bằng một dòng nhật ký, chưa có mục Biên niên.
- Thế giới vẫn chạy khi sổ đang mở, giống các trang sổ khác.

## 6. Đề xuất tiếp theo (chưa làm)

Xếp theo giá trị cho người chơi so với công sức. Cả ba cần bạn quyết trước khi làm.

### 6.1. Danh sách người đã gặp ở cuối ván

Màn hình kết thúc hiện số phận cư dân bằng bốn con số: tới vùng nước an toàn, sống sót trên đảo, chết, không rõ. Nếu thêm tên những người bạn đã gặp trong ván, kèm số phận của từng người, thì con số thành câu chuyện mà không cần viết tiểu sử. Không điểm, không thưởng, đúng Bible. Công sức: nhỏ tới vừa.

### 6.2. Thấy được Elder đang tới

Elder thức dậy ở cuối ván là đúng loại "sự kiện đe dọa để chuẩn bị" mà các nguồn nói sẽ chữa cuối game nhạt. Tôi chưa đo trong lúc chơi xem người chơi nhận ra việc này rõ tới đâu, nên bước đầu là chơi thử 72 giờ cuối và ghi lại người chơi thấy gì, nghe gì. Nếu yếu, cách làm hợp Bible là để người trong cuộc kể (cư dân, lính gác), không để giao diện tự biết điều người chơi chưa thấy. Công sức: vừa.

### 6.3. Ký ức đảo cho lịch và tuyến đường

Ghi thêm giờ tàu rời bến đã thấy và hướng Elder đã đi. Đây là phần "biết giờ, biết đường" của Majora's Mask. Cần quyết trước là nhớ những điều này qua ván có làm mất phần khám phá của ván sau không.

## 7. Lỗi có sẵn, phát hiện trong lúc làm (chưa sửa)

Ghi chú Intel của bản đồ (thẻ "Tin tức") không ghi được gì trên Veyra. Tôi đã chạy thử ở ô xuất phát của một ván thử, tại địa điểm `po_viaduct`:

- Lệnh xem thùng đồ ở địa điểm trả về "không có gì để ghi". Lý do: mẫu khóa hợp lệ trong `expedition-intel.ts` chỉ nhận mã địa điểm gồm chữ thường và số, còn mọi mã địa điểm của Veyra có gạch dưới (`po_…`).
- Thế giới Veyra không có bảng `poiAccess` mà lệnh xem cổng dựa vào, nên yêu cầu của cổng cũng không được ghi.

Hệ quả: thẻ "Tin tức" trống trên Veyra, và phần "nhớ yêu cầu của cổng" của Ký ức đảo cũng trống theo. Lỗi này có từ trước lượt này. Tôi mới thử ở một ô, chưa thử các địa điểm khác. Tôi không sửa vì nó đổi cách hoạt động của một hệ thống khác ngoài yêu cầu. Sửa phần thùng đồ là đổi một mẫu khóa. Phần cổng cần nối với hệ cổng mà Veyra đang dùng.

**Cập nhật 21/11/2026: đã sửa.** Cửa niêm phong, máy phát và rương đã mở trên Veyra nay để lại ghi chép, và Ký ức đảo nhớ được cổng sau khi ván kết thúc. Chi tiết và phần chưa làm (cửa cần mặt nạ lọc) nằm ở mục 7 của `docs/core/KIEM_TRA_CORE.md`.

## 8. Nguồn

1. Luận văn "The Art of Survival Design" — https://www.theseus.fi/bitstream/10024/872026/3/Richard_Ned.pdf
2. r/gamedesign, "The curse of farming in survival games" — https://www.reddit.com/r/gamedesign/comments/19776rt/the_curse_of_farming_in_survival_games/
3. r/gamedesign, về cư dân và nhiệm vụ trong game sinh tồn — https://www.reddit.com/r/gamedesign/comments/xy9vl1/survival_craft_needs_generated_npcs_quests/
4. r/projectzomboid, về cuối game — https://www.reddit.com/r/projectzomboid/comments/1j5ltwu/
5. r/gamedev, đọc game sinh tồn theo tháp Maslow — https://www.reddit.com/r/gamedev/comments/2jig90/
6. Lịch xóa máy chủ Rust — https://mc-node.net/blog/en/rust-server-wipe-schedule/ và https://www.reddit.com/r/playrust/comments/oalzn6/
7. Outer Wilds, "hiểu biết là tiến trình duy nhất" — https://www.reddit.com/r/patientgamers/comments/1gpjf3h/ và https://www.anuflora.com/game/?p=6511
8. Outer Wilds, nhật ký tàu — https://dev.to/wlz/why-outer-wilds-bet-on-unity-the-thesis-engine-behind-a-22-minute-solar-system-3kg0
9. Majora's Mask — một chủ đề trên IGN Boards và một bài đánh giá trên newplayerready.co.uk. Tôi không giữ được địa chỉ đầy đủ của hai trang này.
10. Don't Starve — https://kleiforums.com/forums/topic/147664-how-to-play-no-tutorial/ và https://www.gamedeveloper.com/design/layering-challenges-in-klei-s-survival-sim-i-oxygen-not-included-i-
11. Tynan Sylvester, bài nói về RimWorld ở GDC 2017 — https://media.gdcvault.com/gdc2017/Presentations/Sylvester_Tynan_RimWorld_Contrarian_Ridiculous.pdf
12. "A Review of Dwarf Fortress Reviews" — https://www.pixelatedplaygrounds.com/sidequests/2024/8/28/a-review-of-dwarf-fortress-reviews
13. PC Gamer, phỏng vấn nhóm làm Frostpunk — https://www.pcgamer.com/frostpunk-developers-on-hope-misery-and-the-ultimately-terrifying-book-of-laws/

Tôi chỉ đọc đoạn trích mà công cụ tìm kiếm trả về, không đọc toàn văn từng trang. Sandbox không mở được các trang này trực tiếp.
