export const SHIFT_PRESETS = {
  day: [
    {
      id: 'ai-project',
      title: 'Làm dự án AI',
      scheduledTime: '05:15',
      durationMinutes: 45,
      icon: '💻',
      accent: '#38BDF8',
      category: 'Dự án',
    },
    {
      id: 'workout',
      title: 'Tập thể dục',
      scheduledTime: '06:00',
      durationMinutes: 60,
      icon: '💪',
      accent: '#4ADE80',
      category: 'Sức khỏe',
    },
    {
      id: 'chinese',
      title: 'Học Tiếng Trung',
      scheduledTime: '20:45',
      durationMinutes: 60,
      icon: '🏮',
      accent: '#FB7185',
      category: 'Ngoại ngữ',
    },
  ],
  night: [
    {
      id: 'workout',
      title: 'Tập thể dục (Sau ngủ)',
      scheduledTime: '16:00',
      durationMinutes: 60,
      icon: '💪',
      accent: '#4ADE80',
      category: 'Sức khỏe',
    },
    {
      id: 'ai-project',
      title: 'Làm dự án AI',
      scheduledTime: '17:45',
      durationMinutes: 45,
      icon: '💻',
      accent: '#38BDF8',
      category: 'Dự án',
    },
    {
      id: 'chinese',
      title: 'Học Tiếng Trung',
      scheduledTime: '18:30',
      durationMinutes: 60,
      icon: '🏮',
      accent: '#FB7185',
      category: 'Ngoại ngữ',
    },
  ],
};

export const DEFAULT_PRESETS = SHIFT_PRESETS.day;

export const PEPE_MOODS = {
  chill: {
    image: 'pepe/pepe-chill.jpg',
    emoji: '🍿',
    label: 'Hóng drama',
    badgeColor: '#FFE600',
    quotes: [
      'Ngồi ăn bắp chờ bro bấm Bắt đầu nè 🍿',
      'Đổi lịch thoải mái nha, miễn hôm nay có làm là 10 điểm!',
      'Chạm vào tui để nghe tiếng meme tếu táo đi bro 🐸',
    ],
  },
  hype: {
    image: 'pepe/pepe-hype.jpg',
    emoji: '🔥',
    label: 'Cháy hết mình',
    badgeColor: '#4ADE80',
    quotes: [
      'Quá cháy bro ơi! Giữ nhịp này nha 🔥',
      'Đỉnh nóc kịch trần! Sắp xong thêm 1 ải rồi!',
    ],
  },
  flex: {
    image: 'pepe/pepe-flex.jpg',
    emoji: '💪',
    label: 'Cơ bắp cuồn cuộn',
    badgeColor: '#4ADE80',
    quotes: [
      'Tập xong ăn bữa chính giàu đạm là vào cơ không vào mỡ 💪',
      'Body nét căng rồi đó bro, ráng thêm vài hiệp nữa!',
    ],
  },
  nerd: {
    image: 'pepe/pepe-nerd.jpg',
    emoji: '💻',
    label: 'Cày code / HSK',
    badgeColor: '#38BDF8',
    quotes: [
      'Code mượt như sunsilk, não nhảy số cực nhanh 💻',
      'Học thêm vài chữ Hán nữa là thành đại sư rồi bro 🏮',
    ],
  },
  angry: {
    image: 'pepe/pepe-angry.jpg',
    emoji: '💢',
    label: 'Giận dỗi nhắc nhở',
    badgeColor: '#FF5757',
    quotes: [
      'Ê bro! Có việc đang làm dang dở kìa, bỏ ngang là tui dỗi á 😤',
      'Tui chống nạnh nhìn bro đó, làm nốt đi rồi nghỉ 🐸',
    ],
  },
  sleep: {
    image: 'pepe/pepe-sleep.jpg',
    emoji: '😴',
    label: 'Ngủ sâu đốt mỡ',
    badgeColor: '#818CF8',
    quotes: [
      'Ca đêm 8h sáng về ngủ một mạch tới 15h30, ĐỪNG ăn no rồi nằm nha bro! 😴',
      'Ngủ đủ 7 tiếng mới giảm được mỡ bụng đó bro ơi!',
    ],
  },
  boss: {
    image: 'pepe/pepe-boss.jpg',
    emoji: '😎',
    label: 'Tổng tài',
    badgeColor: '#C084FC',
    quotes: [
      'Phong thái tổng tài đi làm 12 tiếng vẫn cân hết KPI 😎',
      'Không gì cản được bước chân bro đâu!',
    ],
  },
  win: {
    image: 'pepe/pepe-win.jpg',
    emoji: '🏆',
    label: '10 điểm không có nhưng',
    badgeColor: '#38BDF8',
    quotes: [
      '10 ĐIỂM! Xong 1 kèo quá mượt luôn bro ơi 🎉',
      'Tuyệt đối điện ảnh! Chuỗi Streak sáng rực luôn rồi 🔥',
    ],
  },
};

export const CATEGORY_ACCENTS = [
  { label: 'Xanh Cyber', color: '#38BDF8', icon: '💻' },
  { label: 'Xanh Lá', color: '#4ADE80', icon: '💪' },
  { label: 'Đỏ Đô', color: '#FB7185', icon: '🏮' },
  { label: 'Vàng Arcade', color: '#FFE600', icon: '⚡' },
  { label: 'Tím Mộng Mơ', color: '#C084FC', icon: '🧠' },
];
