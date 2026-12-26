// Kho câu chuyện & sự tích Tết Việt Nam gắn với từng vật thể 3D tương tác
export const TET_STORIES = {
  kitchen: {
    id: 'kitchen',
    kicker: 'Sự Tích Dân Gian',
    title: 'Bếp Bánh Chưng & Hoàng Tử Lang Liêu',
    story:
      'Tương truyền thời vua Hùng thứ sáu, hoàng tử Lang Liêu nghèo khó nhưng hiếu thảo được thần báo mộng dùng gạo nếp, đậu xanh và thịt heo gói thành bánh chưng vuông tượng trưng cho Đất, bánh giầy tròn tượng trưng cho Trời. Cả gia đình quây quần bên bếp củi đỏ lửa suốt đêm giao thừa đã trở thành nét ấm áp không thể thiếu của Tết Việt.',
    wish: 'Ý nghĩa: Lòng hiếu thảo & sự sum vầy gia đình.',
    animType: 'banhchung',
    camPos: [-1.15, 0.72, 2.05],
    camTarget: [-3.45, -0.02, -0.25],
  },
  cayNeu: {
    id: 'cayNeu',
    kicker: 'Sự Tích Ngày Tết',
    title: 'Cây Nêu Ngày Tết',
    story:
      'Ngày xưa quỷ chiếm hết đất đai khiến dân nghèo khổ. Đức Phật dạy người dân thương lượng mua lại mảnh đất "bằng bóng chiếc áo cà sa" rồi dùng cây tre cao dựng lên che cả trời đất. Từ đó mỗi dịp Tết đến, người Việt dựng cây nêu treo cờ đỏ, đèn lồng và khánh đất kêu leng keng để cầu bình an và xua điều dữ.',
    wish: 'Ý nghĩa: Che chở bình an, đón năm mới thuận hòa.',
    animType: 'cayneu',
    camPos: [-1.8, 1.85, 2.75],
    camTarget: [-4.65, 1.25, -1.95],
  },
  peachTree: {
    id: 'peachTree',
    kicker: 'Huyền Thoại Mùa Xuân',
    title: 'Sắc Hoa Đào Xua Tan Bóng Lạnh',
    story:
      'Theo truyền thuyết núi Sóc Sơn, có cây đào cổ thụ tỏa bóng che mát và xua đuổi yêu ma. Vì không thể luôn mang theo cành đào thật, người dân vẽ hình hoặc cắm cành đào tươi trong nhà mỗi dịp xuân về để gửi gắm ước mong một năm mới sinh sôi, may mắn và hạnh phúc.',
    wish: 'Ý nghĩa: Khởi đầu mới tươi sáng & viên mãn.',
    animType: 'peach',
    camPos: [-1.45, 1.55, 1.55],
    camTarget: [-3.35, 0.85, -2.25],
  },
  dog: {
    id: 'dog',
    kicker: 'Kỷ Niệm Làng Quê',
    title: 'Chú Chó Vàng Canh Bếp Đêm 30',
    story:
      'Trong ký ức tuổi thơ vùng quê, đêm giao thừa trời se lạnh, chú chó vàng luôn cuộn tròn bên cạnh bếp củi nấu bánh chưng để sưởi ấm và canh nồi bánh cùng ông bà. Tiếng sủa giòn vang đón khách đầu năm còn là lời chúc "gâu – giàu" đem tài lộc đến nhà.',
    wish: 'Ý nghĩa: Trung thành, bình yên & tài lộc.',
    animType: 'dog',
    camPos: [-1.3, 0.45, 2.0],
    camTarget: [-2.65, -0.35, 0.45],
  },
  cat: {
    id: 'cat',
    kicker: 'Phong Tục Dân Gian',
    title: 'Đôi Mèo Sưởi Ấm Cạnh Chú Chó',
    story:
      'Mèo là linh vật thân thiết trong 12 con giáp Việt Nam (năm Mão). Đêm giáp Tết se lạnh, hai chú mèo mướp cuộn tròn ngay cạnh chú chó vàng bên bếp lửa bánh chưng, khe khẽ kêu "meo meo" gợi trọn nhịp sống bình yên, ấm áp của ngày Tết quê.',
    wish: 'Ý nghĩa: Dịu dàng, bình yên & sung túc.',
    animType: 'cat',
    camPos: [-0.9, 0.55, 2.55],
    camTarget: [-2.55, -0.35, 1.02],
  },
  chicken: {
    id: 'chicken',
    kicker: 'Tục Xưa Đầu Năm',
    title: 'Tiếng Gà Gáy Gọi Bình Minh Mùng Một',
    story:
      'Tiếng gà gáy sớm mùng Một được xem là âm thanh gọi mặt trời xuân thức dậy, xua tan bóng tối năm cũ. Đàn gà mổ thóc bên chồng rơm vàng còn tượng trưng cho sự no ấm, đủ đầy và chăm chỉ suốt bốn mùa.',
    wish: 'Ý nghĩa: Sung túc, bình minh rạng rỡ.',
    animType: 'chicken',
    camPos: [-1.05, 0.42, 1.85],
    camTarget: [-2.2, -0.45, -1.25],
  },
  haystack: {
    id: 'haystack',
    kicker: 'Hình Ảnh Quê Hương',
    title: 'Cây Rơm Vàng Sau Vụ Mùa',
    story:
      'Mỗi khi gặt lúa xong, người nông dân xếp rơm thành cây cao hình chóp ngang mái hiên ở góc sân để dành nhóm bếp nấu bánh chưng ngày Tết và làm thức ăn cho trâu bò. Cây rơm vàng rực dưới nắng xuân là biểu tượng của mùa màng bội thu.',
    wish: 'Ý nghĩa: No ấm, bội thu & gắn bó đất trời.',
    animType: 'haystack',
    camPos: [2.1, 1.7, 1.8],
    camTarget: [4.95, 0.95, -2.55],
  },
  kumquat: {
    id: 'kumquat',
    kicker: 'Lộc Xuân Đầu Năm',
    title: 'Cây Quất Trĩu Quả',
    story:
      'Trong tiếng Hán Việt, "quất" đồng âm với "cát" nghĩa là điều tốt lành. Một chậu quất đẹp ngày Tết hội đủ tứ quý: lá xanh mướt, hoa trắng tinh, quả chín vàng cam và chồi lộc non vươn lên tượng trưng cho gia đạo đủ đầy, phát tài.',
    wish: 'Ý nghĩa: Cát tường, sum xuê & thịnh vượng.',
    animType: 'kumquat',
    camPos: [2.4, 0.9, 2.6],
    camTarget: [4.12, 0.25, 0.98],
  },
  platter: {
    id: 'platter',
    kicker: 'Phong Tục Cổ Truyền',
    title: 'Ý Nghĩa Mâm Ngũ Quả',
    story:
      'Mâm ngũ quả năm sắc đặt giữa ngày Tết thể hiện quy luật ngũ hành và ước nguyện đủ đầy. Nải chuối xanh ôm lấy quả bưởi vàng như bàn tay chở che, xen sắc cam quýt và đỏ rực của thanh long, gửi trọn mong ước bình an, tài lộc và đoàn viên.',
    wish: 'Ý nghĩa: Phúc · Lộc · Thọ · Khang · Ninh.',
    animType: 'platter',
    camPos: [-0.9, 1.05, 0.65],
    camTarget: [-0.98, 0.16, -0.88],
  },
  candyBox: {
    id: 'candyBox',
    kicker: 'Ngọt Ngào Ngày Xuân',
    title: 'Hộp Mứt Tết & Phong Bao Lì Xì',
    story:
      'Đầu năm mời khách một khay mứt dừa, mứt gừng, hạt dưa đỏ tượng trưng cho lời chúc một năm ngọt ngào, ấm lòng. Phong bao lì xì đỏ trao tay không nằm ở giá trị vật chất mà gửi gắm lời chúc sức khỏe, học giỏi và bình an cho con trẻ, người già.',
    wish: 'Ý nghĩa: Ngọt ngào, may mắn & gắn kết.',
    animType: 'candy',
    camPos: [2.7, 0.95, 1.95],
    camTarget: [3.08, 0.12, 0.62],
  },
  teaSet: {
    id: 'teaSet',
    kicker: 'Nét Đẹp Giao Tiếp',
    title: 'Chén Trà Xuân Khai Vị',
    story:
      '"Khách đến nhà không trà cũng bánh" — chén trà nóng hương sen hoặc hương lài mở đầu câu chuyện đầu xuân thêm thân tình, gắn kết hàng xóm và con cháu phương xa sum họp bên bàn trúc ngày Tết.',
    wish: 'Ý nghĩa: Hiếu khách, thanh tao & ấm tình thân.',
    animType: 'tea',
    camPos: [2.6, 1.0, 0.65],
    camTarget: [2.98, 0.12, -0.88],
  },
  decor: {
    id: 'decor',
    kicker: 'Không Khí Ngày Tết',
    title: 'Pháo Đỏ, Câu Đối & Quạt Giấy',
    story:
      'Sắc đỏ rực của câu đối, dây pháo và quạt giấy xòe tượng trưng cho niềm vui, xua đi mệt nhọc năm cũ và chào đón nguồn năng lượng mới tràn đầy hứng khởi cùng thông điệp Chúc Mừng Năm Mới đến mọi nhà.',
    wish: 'Ý nghĩa: Rộn ràng, hân hoan & vạn sự như ý.',
    animType: 'decor',
    camPos: [0.5, 1.6, 2.35],
    camTarget: [0.4, 1.35, -3.28],
  },
};
