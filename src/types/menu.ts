export type Category = {
  id: string;
  name: string;
  order: number;
};

export type Dish = {
  id: string;
  name: string;
  categoryId: string;
  image: string;
  image960?: string;
  imageAlt: string;
  order: number;
  isPublished: boolean;
  description?: string;
};

export type WeddingPackage = {
  id: string;
  name: string;
  image: string;
  image960?: string;
  imageAlt: string;
  dishIds: string[];
  order: number;
  isPublished: boolean;
  description?: string;
};

export type SelectionBasket = {
  dishIds: string[];
  packageIds?: string[];
};

export type EventInquiry = {
  guestName?: string;
  contact?: string;
  eventDate?: string;
  eventLocation?: string;
  note?: string;
};

export type ShopInfo = {
  shopName: string;
  menuTitle: string;
  tagline: string;
  ownerName: string;
  phones: readonly string[];
  addresses: readonly string[];
  serviceNotes: readonly string[];
  telegramUsername: string;
  fallbackImage: string;
};
