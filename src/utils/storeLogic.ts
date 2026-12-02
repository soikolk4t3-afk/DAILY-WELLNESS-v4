import {
  CartItem,
  DeliveryMethod,
  DistrictFilter,
  EWalletType,
  OrderSnapshot,
  Product,
  ProductReview,
  QuizState,
  SmartLockerLocation,
  VoucherCode,
} from '../types';

export type ShelfFilter =
  | 'all'
  | 'condom'
  | 'contraceptive'
  | 'enhancement'
  | 'lubricant';

const SIZE_ORDER: Record<string, number> = {
  '49mm': 1,
  '52mm': 2,
  '52.5mm': 3,
  '55mm': 4,
  '56mm': 5,
};

export function filterProductsByShelf(
  products: Product[],
  shelfFilter: ShelfFilter
): Product[] {
  if (shelfFilter === 'condom') {
    return products
      .filter((p) => p.category === 'condom')
      .sort(
        (a, b) => (SIZE_ORDER[a.shortWidth] ?? 9) - (SIZE_ORDER[b.shortWidth] ?? 9)
      );
  }
  if (shelfFilter === 'contraceptive') {
    return products.filter((p) => p.category === 'contraceptive');
  }
  if (shelfFilter === 'enhancement') {
    return products.filter((p) => p.category === 'enhancement');
  }
  if (shelfFilter === 'lubricant') {
    return products.filter((p) => p.category === 'lubricant');
  }
  return products;
}

export const COURIER_BASE_FEE_VND = 18000;
export const COURIER_FREESHIP_THRESHOLD_VND = 249000;
export const SV_HCM_15K_MIN_SUBTOTAL_VND = 150000;
export const SV_HCM_15K_DISCOUNT_VND = 15000;

export function calculateCheckoutSummary(
  cart: CartItem[],
  deliveryMethod: DeliveryMethod
): {
  totalQty: number;
  subtotalVnd: number;
  deliveryFeeVnd: number;
  totalVnd: number;
} {
  const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalVnd = cart.reduce(
    (sum, item) => sum + item.product.priceVnd * item.quantity,
    0
  );
  const deliveryFeeVnd =
    cart.length === 0 || deliveryMethod === 'locker'
      ? 0
      : subtotalVnd >= COURIER_FREESHIP_THRESHOLD_VND
      ? 0
      : COURIER_BASE_FEE_VND;
  return {
    totalQty,
    subtotalVnd,
    deliveryFeeVnd,
    totalVnd: subtotalVnd + deliveryFeeVnd,
  };
}

export interface CheckoutPricingBreakdown {
  totalQty: number;
  subtotalVnd: number;
  baseDeliveryFeeVnd: number;
  deliveryFeeVnd: number;
  isAutoFreeship: boolean;
  discountVnd: number;
  appliedVoucherCode: VoucherCode | null;
  voucherStatusNote: string | null;
  totalVnd: number;
}

export function calculateCheckoutPricing(
  cart: CartItem[],
  deliveryMethod: DeliveryMethod,
  voucherCode: VoucherCode | null = null
): CheckoutPricingBreakdown {
  const summary = calculateCheckoutSummary(cart, deliveryMethod);
  const baseDeliveryFeeVnd =
    cart.length === 0 || deliveryMethod === 'locker' ? 0 : COURIER_BASE_FEE_VND;
  const isAutoFreeship =
    cart.length > 0 &&
    deliveryMethod === 'courier' &&
    summary.subtotalVnd >= COURIER_FREESHIP_THRESHOLD_VND;

  let discountVnd = 0;
  let appliedVoucherCode: VoucherCode | null = null;
  let voucherStatusNote: string | null = null;

  if (cart.length > 0 && voucherCode === 'KTX-FREESHIP') {
    if (deliveryMethod === 'locker') {
      voucherStatusNote = 'Tủ Smart Locker đã luôn miễn phí 0đ';
    } else if (isAutoFreeship) {
      voucherStatusNote = 'Đơn từ 249.000đ đã tự động Freeship Giao thả 30p';
    } else {
      discountVnd = summary.deliveryFeeVnd;
      appliedVoucherCode = 'KTX-FREESHIP';
      voucherStatusNote = 'Đã trừ 100% phí Giao thả 30p (-18.000đ)';
    }
  } else if (cart.length > 0 && voucherCode === 'SV-HCM-15K') {
    if (summary.subtotalVnd >= SV_HCM_15K_MIN_SUBTOTAL_VND) {
      discountVnd = Math.min(SV_HCM_15K_DISCOUNT_VND, summary.subtotalVnd);
      appliedVoucherCode = 'SV-HCM-15K';
      voucherStatusNote = 'Đã giảm 15.000đ ưu đãi đơn từ 150.000đ';
    } else {
      const missing = SV_HCM_15K_MIN_SUBTOTAL_VND - summary.subtotalVnd;
      voucherStatusNote = `Cần thêm ${missing.toLocaleString('vi-VN').replace(/,/g, '.')}đ để áp dụng SV-HCM-15K`;
    }
  }

  const totalVnd = Math.max(
    0,
    summary.subtotalVnd + summary.deliveryFeeVnd - discountVnd
  );

  return {
    totalQty: summary.totalQty,
    subtotalVnd: summary.subtotalVnd,
    baseDeliveryFeeVnd,
    deliveryFeeVnd: summary.deliveryFeeVnd,
    isAutoFreeship,
    discountVnd,
    appliedVoucherCode,
    voucherStatusNote,
    totalVnd,
  };
}

export function addKitProductsToCart(
  cart: CartItem[],
  kitProducts: Product[]
): CartItem[] {
  let nextCart = [...cart];
  for (const product of kitProducts) {
    const existing = nextCart.find((item) => item.product.id === product.id);
    if (existing) {
      nextCart = nextCart.map((item) =>
        item.product.id === product.id
          ? { ...item, quantity: clampQuantity(item.quantity + 1) }
          : item
      );
    } else {
      nextCart.push({ product, quantity: 1 });
    }
  }
  return nextCart;
}

const DISTRICT_READABLE_NAMES: Record<Exclude<DistrictFilter, 'ALL'>, string> = {
  'Q.1': 'Quận 1',
  'Q.3': 'Quận 3',
  'Q.4': 'Quận 4',
  'Q.5': 'Quận 5',
  'Q.7': 'Quận 7',
  'Q.10': 'Quận 10',
  'Q.12': 'Quận 12',
  'Bình Thạnh': 'Bình Thạnh',
  'Gò Vấp': 'Gò Vấp',
  'Phú Nhuận': 'Phú Nhuận',
  'Tân Bình': 'Tân Bình',
  'Tân Phú': 'Tân Phú',
  'Thủ Đức': 'TP. Thủ Đức',
};

export function buildSafeDropoffHint(
  chipLabel: string,
  district: DistrictFilter
): string {
  const cleanChip = chipLabel.trim();
  if (!cleanChip) return '';
  if (district === 'ALL') {
    return `${cleanChip} (TP.HCM)`;
  }
  return `${cleanChip}, ${DISTRICT_READABLE_NAMES[district]}`;
}

export interface BankStatementPreview {
  providerLabel: string;
  merchantName: string;
  transactionContent: string;
  amountLabel: string;
}

export function buildBankStatementPreview(params: {
  eWallet: EWalletType;
  orderCode: string;
  totalVnd: number;
}): BankStatementPreview {
  const cleanCode = params.orderCode.replace(/^#/, '');
  const providerLabel =
    params.eWallet === 'Momo'
      ? 'Thông báo Ví MoMo'
      : params.eWallet === 'ZaloPay'
      ? 'Thông báo ZaloPay'
      : 'Biến động VietQR / Ngân hàng';

  return {
    providerLabel,
    merchantName: 'CTY TNHH HAU CAN DW HCM',
    transactionContent: `TT DON HANG #${cleanCode} - VAT TU CA NHAN`,
    amountLabel: `-${params.totalVnd.toLocaleString('vi-VN').replace(/,/g, '.')}đ`,
  };
}

export interface BoxLabelPreviewLines {
  sender: string;
  recipient: string;
  contents: string;
  orderRef: string;
}

export function buildBoxLabelLines(params: {
  orderCode: string;
  nickname: string;
}): BoxLabelPreviewLines {
  const cleanCode = params.orderCode.replace(/^#/, '');
  const cleanNickname = params.nickname.trim() || 'Khách DW';
  return {
    sender: 'Kho Logistics DW-HCM',
    recipient: cleanNickname,
    contents: 'Vật tư cá nhân',
    orderRef: `Mã #${cleanCode}`,
  };
}

export function validateCourierHint(hint: string): {
  valid: boolean;
  error: string | null;
} {
  const trimmed = hint.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Nhập điểm thả hàng hoặc chạm 1 quận / chip ở trên để tiếp tục.',
    };
  }
  const meaningfulChars = trimmed.replace(/\s+/g, '');
  const letters = trimmed.match(/\p{L}/gu) ?? [];
  if (meaningfulChars.length < 5 || letters.length < 3) {
    return {
      valid: false,
      error:
        'Nhập điểm thả cụ thể hơn (ít nhất 5 ký tự có chữ, VD: Cổng KTX, Bàn bảo vệ...)',
    };
  }
  return { valid: true, error: null };
}

export function canConfirmCheckout(params: {
  deliveryMethod: DeliveryMethod;
  selectedLocker: SmartLockerLocation | null;
  courierHint: string;
}): boolean {
  if (params.deliveryMethod === 'locker') {
    return Boolean(params.selectedLocker);
  }
  return validateCourierHint(params.courierHint).valid;
}

export function filterLockersByDistrict(
  lockers: SmartLockerLocation[],
  districtFilter: DistrictFilter
): SmartLockerLocation[] {
  if (districtFilter === 'ALL') return lockers;
  return lockers.filter((loc) => loc.districtShort === districtFilter);
}

export function formatLockerCompactTitle(
  locker: Pick<SmartLockerLocation, 'name' | 'districtShort'>
): string {
  const cleanName = locker.name
    .replace(/^Tủ\s+/i, '')
    .replace(/\s*\([^)]+\)\s*$/, '')
    .trim();
  const districtLabel =
    locker.districtShort === 'Thủ Đức'
      ? 'TP. Thủ Đức'
      : locker.districtShort.startsWith('Q.')
      ? locker.districtShort
      : `Q. ${locker.districtShort}`;
  return `${cleanName} · ${districtLabel}`;
}

export function formatStep2DeliverySummary(params: {
  deliveryMethod: DeliveryMethod;
  selectedLocker: SmartLockerLocation | null;
  districtFilter: DistrictFilter;
  courierHint: string;
}): string {
  if (params.deliveryMethod === 'locker') {
    return params.selectedLocker
      ? formatLockerCompactTitle(params.selectedLocker)
      : 'Tủ Smart Locker 24/7';
  }
  if (params.districtFilter !== 'ALL') {
    return `Giao thả 30p · ${params.districtFilter}`;
  }
  const trimmedHint = params.courierHint.trim();
  return trimmedHint ? `Giao thả 30p · ${trimmedHint}` : 'Giao thả 30p';
}

export function deleteSingleOrder(
  orders: OrderSnapshot[],
  orderId: string
): OrderSnapshot[] {
  return orders.filter((order) => order.id !== orderId);
}

export function wipeCompletedOrderOnLeave(params: {
  orders: OrderSnapshot[];
  leavingOrderId: string | null;
  autoWipeOnComplete: boolean;
}): { orders: OrderSnapshot[]; wipedOrderId: string | null } {
  if (!params.autoWipeOnComplete || !params.leavingOrderId) {
    return { orders: params.orders, wipedOrderId: null };
  }
  const leavingOrder = params.orders.find(
    (order) => order.id === params.leavingOrderId
  );
  if (!leavingOrder || !isOrderCompleted(leavingOrder)) {
    return { orders: params.orders, wipedOrderId: null };
  }
  return {
    orders: deleteSingleOrder(params.orders, leavingOrder.id),
    wipedOrderId: leavingOrder.id,
  };
}

export function countOtherPendingOrders(
  orders: OrderSnapshot[],
  currentOrderId: string
): number {
  return orders.filter(
    (order) => order.id !== currentOrderId && !isOrderCompleted(order)
  ).length;
}

export function createInitialQuizState(): QuizState {
  return {
    phase: 'questions',
    stepIndex: 0,
    answers: {
      goal: '',
      preference: '',
      budget: '',
    },
    results: [],
  };
}

export function shouldTriggerPanicShortcut(params: {
  key: string;
  repeat?: boolean;
  panicDecoyActive: boolean;
}): boolean {
  if (params.panicDecoyActive) return false;
  if (params.repeat) return false;
  return params.key === 'Escape' || params.key === 'Esc';
}

export const MIN_CART_QTY = 1;
export const MAX_CART_QTY = 99;

export function clampQuantity(
  qty: number,
  min: number = MIN_CART_QTY,
  max: number = MAX_CART_QTY
): number {
  if (!Number.isFinite(qty)) return min;
  const rounded = Math.trunc(qty);
  if (rounded < min) return min;
  if (rounded > max) return max;
  return rounded;
}

export function parseQuantityInput(
  rawValue: string,
  min: number = MIN_CART_QTY,
  max: number = MAX_CART_QTY
): number {
  const trimmed = rawValue.trim();
  if (!trimmed) return min;
  const parsed = Number.parseInt(trimmed, 10);
  if (Number.isNaN(parsed) || parsed <= 0) return min;
  return clampQuantity(parsed, min, max);
}

export const ANONYMOUS_REVIEW_TAGS: ReadonlyArray<string> = [
  'Đóng gói siêu kín',
  'Lấy tủ OTP mượt',
  'Đúng mô tả',
  'Giao đúng hẹn',
];

export function isOrderCompleted(
  order: Pick<OrderSnapshot, 'status'> | null | undefined
): boolean {
  if (!order) return false;
  return order.status === 'COMPLETED' || order.status === 'picked_up';
}

export function markOrderCompleted(
  orders: OrderSnapshot[],
  orderId: string,
  completedAtLabel: string
): OrderSnapshot[] {
  return orders.map((order) => {
    if (order.id !== orderId) return order;
    if (isOrderCompleted(order)) {
      return order.status === 'COMPLETED'
        ? order
        : { ...order, status: 'COMPLETED' };
    }
    return {
      ...order,
      status: 'COMPLETED',
      completedAtLabel,
    };
  });
}

export function buildAnonymousReviewComment(
  tags: string[],
  comment: string
): string {
  const cleanComment = comment.trim();
  const cleanTags = tags.map((t) => t.trim()).filter(Boolean);
  if (cleanTags.length > 0 && cleanComment) {
    return `${cleanTags.join(' · ')} — ${cleanComment}`;
  }
  if (cleanComment) {
    return cleanComment;
  }
  if (cleanTags.length > 0) {
    return cleanTags.join(' · ');
  }
  return 'Trải nghiệm kín đáo, hài lòng.';
}

export const ORDER_GENERAL_REVIEW_TARGET = 'ORDER_GENERAL';

export interface OrderReviewTargetOption {
  id: string;
  label: string;
}

export function getOrderReviewTargets(
  order: Pick<OrderSnapshot, 'productIds'>,
  products: Product[]
): OrderReviewTargetOption[] {
  const uniqueIds = Array.from(new Set(order.productIds ?? []));
  return uniqueIds.map((id) => {
    const matched = products.find((p) => p.id === id);
    return {
      id,
      label: matched ? matched.shortName : id,
    };
  });
}

export function submitOrderAnonymousReview(params: {
  orders: OrderSnapshot[];
  orderId: string;
  sessionReviewsByProductId: Record<string, ProductReview[]>;
  rating: number;
  tags: string[];
  comment: string;
  submittedAtLabel: string;
  targetProductId?: string;
  targetProductLabel?: string;
}): {
  orders: OrderSnapshot[];
  sessionReviewsByProductId: Record<string, ProductReview[]>;
  didSubmit: boolean;
} {
  const targetOrder = params.orders.find((o) => o.id === params.orderId);
  if (!targetOrder || !isOrderCompleted(targetOrder)) {
    return {
      orders: params.orders,
      sessionReviewsByProductId: params.sessionReviewsByProductId,
      didSubmit: false,
    };
  }
  if (targetOrder.reviewSubmitted) {
    return {
      orders: params.orders,
      sessionReviewsByProductId: params.sessionReviewsByProductId,
      didSubmit: false,
    };
  }

  const safeRating = Math.min(5, Math.max(1, Math.trunc(params.rating)));
  if (!Number.isFinite(params.rating) || params.rating < 1) {
    return {
      orders: params.orders,
      sessionReviewsByProductId: params.sessionReviewsByProductId,
      didSubmit: false,
    };
  }

  const cleanTags = Array.from(
    new Set(params.tags.map((t) => t.trim()).filter(Boolean))
  );
  const cleanComment = params.comment.trim();
  const composedComment = buildAnonymousReviewComment(cleanTags, cleanComment);
  const district =
    targetOrder.deliveryMethod === 'locker'
      ? targetOrder.lockerLocation.districtShort
      : 'TP.HCM';

  const productIds =
    targetOrder.productIds && targetOrder.productIds.length > 0
      ? Array.from(new Set(targetOrder.productIds))
      : [];

  const nextReviewsMap: Record<string, ProductReview[]> = {
    ...params.sessionReviewsByProductId,
  };

  let resolvedTargetId = ORDER_GENERAL_REVIEW_TARGET;
  let resolvedTargetLabel = 'Đánh giá chung cho đơn hàng';

  if (productIds.length === 1) {
    if (params.targetProductId !== ORDER_GENERAL_REVIEW_TARGET) {
      resolvedTargetId = productIds[0];
      resolvedTargetLabel = params.targetProductLabel ?? productIds[0];
    }
  } else if (
    productIds.length > 1 &&
    params.targetProductId &&
    params.targetProductId !== ORDER_GENERAL_REVIEW_TARGET &&
    productIds.includes(params.targetProductId)
  ) {
    resolvedTargetId = params.targetProductId;
    resolvedTargetLabel =
      params.targetProductLabel ?? params.targetProductId;
  }

  if (
    resolvedTargetId !== ORDER_GENERAL_REVIEW_TARGET &&
    productIds.includes(resolvedTargetId)
  ) {
    const existing = nextReviewsMap[resolvedTargetId] ?? [];
    const newReview: ProductReview = {
      id: `rev-${targetOrder.id}-${resolvedTargetId}`,
      author: 'Khách ẩn danh',
      district,
      rating: safeRating,
      comment: composedComment,
      verifiedDate: 'Vừa xong',
    };
    nextReviewsMap[resolvedTargetId] = [newReview, ...existing];
  }

  const nextOrders = params.orders.map((order) =>
    order.id === targetOrder.id
      ? {
          ...order,
          reviewSubmitted: {
            rating: safeRating,
            tags: cleanTags,
            comment: cleanComment,
            submittedAtLabel: params.submittedAtLabel,
            targetProductId: resolvedTargetId,
            targetProductLabel: resolvedTargetLabel,
          },
        }
      : order
  );

  return {
    orders: nextOrders,
    sessionReviewsByProductId: nextReviewsMap,
    didSubmit: true,
  };
}

export function getMergedProductReviews(
  product: Product,
  sessionReviewsByProductId: Record<string, ProductReview[]>
): ProductReview[] {
  const sessionList = sessionReviewsByProductId[product.id] ?? [];
  if (sessionList.length === 0) return product.reviews;
  return [...sessionList, ...product.reviews];
}
