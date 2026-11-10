export interface BestSellerProduct {
  productId: number;
  title: string;
  thumbnailUrl?: string | null;
  assetType: string;
  price: number;
  totalQuantity: number;
  totalRevenue: number;
  orderCount: number;
  percentage: number;
}

