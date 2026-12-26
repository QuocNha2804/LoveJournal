import { AppSettings, CoupleProfile, DiaryNote, FoodItem, PlaceItem } from '@/types/journal';

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultProfile(): CoupleProfile {
  return {
    partnerAName: '',
    partnerBName: '',
    startDate: daysAgoISO(120),
    coupleBio: '',
    onboarded: false,
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  language: 'vi',
  customCategories: [],
};

export function createSamplePlaces(): PlaceItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'place_sample_1',
      name: 'Bún Đậu Phố Cổ Quận 1',
      category: 'food',
      address: '21 Lý Tự Trọng, Bến Nghé, Quận 1, TP. Hồ Chí Minh',
      lat: 10.7789,
      lng: 106.7014,
      image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&q=80',
      notes: 'Quán ruột cuối tuần của hai đứa, mắm tôm thơm ngon và đậu rán giòn rụm.',
      rating: 5,
      visitDate: daysAgoISO(18),
      tags: ['món ruột', 'cuối tuần'],
      isFavorite: true,
      isWishlist: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'place_sample_2',
      name: 'Tiệm Cà Phê Mơ Hoàng Hôn',
      category: 'cafe',
      address: '42 Nguyễn Huệ, Bến Nghé, Quận 1, TP. Hồ Chí Minh',
      lat: 10.7745,
      lng: 106.7037,
      image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80',
      notes: 'View ban công siêu xinh lúc chiều tà, nhạc acoustic nhẹ nhàng.',
      rating: 5,
      visitDate: daysAgoISO(9),
      tags: ['sống ảo', 'view đẹp'],
      isFavorite: true,
      isWishlist: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'place_sample_3',
      name: 'Hồ Hoàn Kiếm — Dạo Bộ Chiều Thu',
      category: 'fun',
      address: 'Đinh Tiên Hoàng, Hàng Trống, Hoàn Kiếm, Hà Nội',
      lat: 21.0285,
      lng: 105.8542,
      image: 'https://images.unsplash.com/photo-1555921015-5532091f6026?w=800&q=80',
      notes: 'Nơi muốn nắm tay nhau đi dạo ăn kem Tràng Tiền vào chuyến du lịch sắp tới.',
      rating: 4,
      visitDate: '',
      tags: ['du lịch', 'lãng mạn'],
      isFavorite: false,
      isWishlist: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createSampleFoods(): FoodItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'food_sample_1',
      name: 'Bún Đậu Mắm Tôm Đặc Biệt',
      image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&q=80',
      notes: 'Lần đầu đi ăn anh còn ngại không dám gọi mắm tôm, giờ thì mê hơn cả em!',
      rating: 5,
      date: daysAgoISO(18),
      tags: ['món ruột', 'lần đầu đi ăn'],
      placeId: 'place_sample_1',
      isFavorite: true,
      isWishlist: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'food_sample_2',
      name: 'Trà Sữa Trân Châu Đường Đen',
      image: 'https://images.unsplash.com/photo-1558857563-b371033873b8?w=800&q=80',
      notes: 'Mỗi khi em buồn chỉ cần một ly ít đá 50% đường là cười tít mắt ngay.',
      rating: 5,
      date: daysAgoISO(7),
      tags: ['ăn vặt', 'món ruột'],
      placeId: 'place_sample_2',
      isFavorite: true,
      isWishlist: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'food_sample_3',
      name: 'Mì Ý Sốt Kem Nấm Tự Nấu',
      image: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=800&q=80',
      notes: 'Cuối tuần hai đứa cùng vào bếp, tuy hơi mặn xíu nhưng ngon nhất thế giới!',
      rating: 4,
      date: daysAgoISO(3),
      tags: ['món tự nấu', 'cuối tuần'],
      isFavorite: false,
      isWishlist: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createSampleNotes(): DiaryNote[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'note_sample_1',
      date: daysAgoISO(9),
      title: 'Buổi chiều ngắm hoàng hôn ở phố đi bộ',
      content:
        'Hôm nay trời mát rượi, hai đứa ngồi ban công quán cà phê nói đủ thứ chuyện trên đời. Chụp được bao nhiêu tấm ảnh dễ thương!',
      mood: '🥰',
      image: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=800&q=80',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'note_sample_2',
      date: daysAgoISO(3),
      title: 'Chủ nhật nấu ăn cùng nhau',
      content:
        'Lần đầu tiên cùng nhau nấu mì Ý sốt kem nấm. Căn bếp hơi bừa bộn một chút nhưng tiếng cười thì đầy ắp cả nhà.',
      mood: '🍝',
      createdAt: now,
      updatedAt: now,
    },
  ];
}
