import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DISTRICT_FILTER_OPTIONS,
  MYTH_VS_FACT_ITEMS,
  PRODUCTS,
  PRODUCT_PACKAGING_PHOTOS,
  SITUATION_GUIDES,
  SMART_LOCKER_LOCATIONS,
  formatVnd,
  getProductPackagingPhoto,
  matchQuizProducts,
} from '../data/mockData';
import { OrderSnapshot } from '../types';
import {
  COURIER_FREESHIP_THRESHOLD_VND,
  ORDER_GENERAL_REVIEW_TARGET,
  addKitProductsToCart,
  buildBankStatementPreview,
  buildBoxLabelLines,
  buildSafeDropoffHint,
  calculateCheckoutPricing,
  calculateCheckoutSummary,
  canConfirmCheckout,
  clampQuantity,
  countOtherPendingOrders,
  createInitialQuizState,
  deleteSingleOrder,
  filterLockersByDistrict,
  filterProductsByShelf,
  formatLockerCompactTitle,
  formatStep2DeliverySummary,
  getMergedProductReviews,
  getOrderReviewTargets,
  isOrderCompleted,
  markOrderCompleted,
  parseQuantityInput,
  shouldTriggerPanicShortcut,
  submitOrderAnonymousReview,
  validateCourierHint,
  wipeCompletedOrderOnLeave,
} from './storeLogic';

test('shouldTriggerPanicShortcut activates only on Escape while store is active', () => {
  assert.equal(
    shouldTriggerPanicShortcut({ key: 'Escape', panicDecoyActive: false }),
    true
  );
  assert.equal(
    shouldTriggerPanicShortcut({ key: 'Esc', panicDecoyActive: false }),
    true
  );
  assert.equal(
    shouldTriggerPanicShortcut({
      key: 'Escape',
      repeat: true,
      panicDecoyActive: false,
    }),
    false
  );
  assert.equal(
    shouldTriggerPanicShortcut({ key: 'Escape', panicDecoyActive: true }),
    false
  );
  assert.equal(
    shouldTriggerPanicShortcut({ key: 'Enter', panicDecoyActive: false }),
    false
  );
});

test('filterProductsByShelf filters all 5 shelf tabs accurately', () => {
  const all = filterProductsByShelf(PRODUCTS, 'all');
  assert.equal(all.length, PRODUCTS.length);

  const condoms = filterProductsByShelf(PRODUCTS, 'condom');
  assert.ok(condoms.length >= 6);
  assert.equal(condoms[0].shortWidth, '49mm');
  assert.ok(condoms.every((p) => p.category === 'condom'));

  const contraceptives = filterProductsByShelf(PRODUCTS, 'contraceptive');
  assert.ok(contraceptives.length >= 3);
  assert.ok(contraceptives.every((p) => p.category === 'contraceptive'));

  const enhancements = filterProductsByShelf(PRODUCTS, 'enhancement');
  assert.ok(enhancements.length >= 3);
  assert.ok(enhancements.every((p) => p.category === 'enhancement'));

  const lubricants = filterProductsByShelf(PRODUCTS, 'lubricant');
  assert.ok(lubricants.length >= 2);
  assert.ok(lubricants.every((p) => p.category === 'lubricant'));
});

test('calculateCheckoutSummary computes locker vs courier fees accurately', () => {
  assert.deepEqual(calculateCheckoutSummary([], 'courier'), {
    totalQty: 0,
    subtotalVnd: 0,
    deliveryFeeVnd: 0,
    totalVnd: 0,
  });

  const lowSubtotalProduct = PRODUCTS.find(
    (p) => p.priceVnd < COURIER_FREESHIP_THRESHOLD_VND
  )!;
  const lowSubtotalCart = [{ product: lowSubtotalProduct, quantity: 1 }];
  assert.deepEqual(calculateCheckoutSummary(lowSubtotalCart, 'courier'), {
    totalQty: 1,
    subtotalVnd: lowSubtotalProduct.priceVnd,
    deliveryFeeVnd: 18000,
    totalVnd: lowSubtotalProduct.priceVnd + 18000,
  });

  const sampleCart = [
    { product: PRODUCTS[0], quantity: 2 },
    { product: PRODUCTS[3], quantity: 1 },
  ];
  const expectedSubtotal = PRODUCTS[0].priceVnd * 2 + PRODUCTS[3].priceVnd;
  assert.ok(expectedSubtotal >= COURIER_FREESHIP_THRESHOLD_VND);

  assert.deepEqual(calculateCheckoutSummary(sampleCart, 'locker'), {
    totalQty: 3,
    subtotalVnd: expectedSubtotal,
    deliveryFeeVnd: 0,
    totalVnd: expectedSubtotal,
  });

  assert.deepEqual(calculateCheckoutSummary(sampleCart, 'courier'), {
    totalQty: 3,
    subtotalVnd: expectedSubtotal,
    deliveryFeeVnd: 0,
    totalVnd: expectedSubtotal,
  });
});

test('calculateCheckoutPricing applies freeship >= 249k and Zero-ID vouchers accurately', () => {
  const under150Product = PRODUCTS.find((p) => p.priceVnd < 150000)!;
  const under150Cart = [{ product: under150Product, quantity: 1 }];

  // KTX-FREESHIP removes 18k fee on courier < 249k
  const ktxCourier = calculateCheckoutPricing(
    under150Cart,
    'courier',
    'KTX-FREESHIP'
  );
  assert.equal(ktxCourier.deliveryFeeVnd, 18000);
  assert.equal(ktxCourier.discountVnd, 18000);
  assert.equal(ktxCourier.totalVnd, under150Product.priceVnd);
  assert.equal(ktxCourier.appliedVoucherCode, 'KTX-FREESHIP');

  // KTX-FREESHIP on locker yields 0 discount and voucher status note
  const ktxLocker = calculateCheckoutPricing(
    under150Cart,
    'locker',
    'KTX-FREESHIP'
  );
  assert.equal(ktxLocker.discountVnd, 0);
  assert.equal(ktxLocker.appliedVoucherCode, null);
  assert.ok(ktxLocker.voucherStatusNote);

  // SV-HCM-15K rejects orders < 150k
  const svRejected = calculateCheckoutPricing(
    under150Cart,
    'locker',
    'SV-HCM-15K'
  );
  assert.equal(svRejected.discountVnd, 0);
  assert.equal(svRejected.appliedVoucherCode, null);
  assert.ok(svRejected.voucherStatusNote);

  // SV-HCM-15K subtracts 15k for orders >= 150k on both locker and courier
  const over150Cart = [{ product: PRODUCTS[0], quantity: 1 }]; // 215.000đ
  const svLocker = calculateCheckoutPricing(
    over150Cart,
    'locker',
    'SV-HCM-15K'
  );
  assert.equal(svLocker.discountVnd, 15000);
  assert.equal(svLocker.totalVnd, PRODUCTS[0].priceVnd - 15000);
  assert.equal(svLocker.appliedVoucherCode, 'SV-HCM-15K');

  const svCourier = calculateCheckoutPricing(
    over150Cart,
    'courier',
    'SV-HCM-15K'
  );
  assert.equal(svCourier.deliveryFeeVnd, 18000);
  assert.equal(svCourier.discountVnd, 15000);
  assert.equal(svCourier.totalVnd, PRODUCTS[0].priceVnd + 18000 - 15000);
});

test('matchQuizProducts returns accurate top 2-3 products for all 3 goal branches', () => {
  assert.equal(formatVnd(215000), '215.000đ');

  const condomResults = matchQuizProducts({
    goal: 'condom',
    preference: 'snug-49',
    budget: '160-240',
  });
  assert.ok(condomResults.length >= 2 && condomResults.length <= 3);
  assert.equal(condomResults[0].matchLabel, 'Khớp nhất #1');
  assert.equal(condomResults[0].product.id, 'okamoto-harmony');
  assert.ok(condomResults.every((r) => r.product.category === 'condom'));

  const contraceptiveResults = matchQuizProducts({
    goal: 'contraceptive',
    preference: 'emergency-72h',
    budget: 'under-160',
  });
  assert.ok(contraceptiveResults.length >= 2 && contraceptiveResults.length <= 3);
  assert.equal(contraceptiveResults[0].product.id, 'postinor-1');
  assert.ok(contraceptiveResults[0].timingNote);
  assert.ok(
    contraceptiveResults.every((r) => r.product.category === 'contraceptive')
  );

  const enhancementResults = matchQuizProducts({
    goal: 'enhancement',
    preference: 'warm-tingle',
    budget: 'over-240',
  });
  assert.ok(enhancementResults.length >= 2 && enhancementResults.length <= 3);
  assert.equal(enhancementResults[0].product.id, 'durex-intense-gel');
  assert.ok(
    enhancementResults.every(
      (r) =>
        r.product.category === 'enhancement' ||
        r.product.category === 'lubricant'
    )
  );
});

test('clampQuantity and parseQuantityInput enforce 1..99 and recover empty or 0 to 1', () => {
  assert.equal(clampQuantity(0), 1);
  assert.equal(clampQuantity(-5), 1);
  assert.equal(clampQuantity(15), 15);
  assert.equal(clampQuantity(120), 99);
  assert.equal(clampQuantity(Number.NaN), 1);

  assert.equal(parseQuantityInput(''), 1);
  assert.equal(parseQuantityInput('   '), 1);
  assert.equal(parseQuantityInput('0'), 1);
  assert.equal(parseQuantityInput('-3'), 1);
  assert.equal(parseQuantityInput('abc'), 1);
  assert.equal(parseQuantityInput('12'), 12);
  assert.equal(parseQuantityInput('99'), 99);
  assert.equal(parseQuantityInput('100', 1, 99), 99);
  assert.equal(parseQuantityInput('250'), 99);
});

test('markOrderCompleted locks status to COMPLETED irreversibly', () => {
  const initialOrders: OrderSnapshot[] = [
    {
      id: 'ord-1',
      orderCode: 'DW-8822',
      otpDigits: '492 - 817',
      deliveryMethod: 'locker',
      lockerLocation: SMART_LOCKER_LOCATIONS[0],
      courierAddressHint: '',
      eWallet: 'Momo',
      totalVnd: 215000,
      readyEstimate: 'Sẵn sàng sau 20 phút',
      itemCount: 1,
      itemsSummary: 'Durex Invisible ×1',
      productIds: [PRODUCTS[0].id],
      createdAtLabel: '23:10',
      status: 'ready',
    },
  ];

  assert.equal(isOrderCompleted(initialOrders[0]), false);

  const completed = markOrderCompleted(initialOrders, 'ord-1', '23:15');
  assert.equal(completed[0].status, 'COMPLETED');
  assert.equal(completed[0].completedAtLabel, '23:15');
  assert.equal(isOrderCompleted(completed[0]), true);

  // Calling again does not toggle back to ready or overwrite completedAtLabel
  const repeated = markOrderCompleted(completed, 'ord-1', '23:20');
  assert.equal(repeated[0].status, 'COMPLETED');
  assert.equal(repeated[0].completedAtLabel, '23:15');
});

test('submitOrderAnonymousReview saves review once into order and product session reviews', () => {
  const order: OrderSnapshot = {
    id: 'ord-2',
    orderCode: 'DW-8823',
    otpDigits: '511 - 209',
    deliveryMethod: 'locker',
    lockerLocation: SMART_LOCKER_LOCATIONS[0],
    courierAddressHint: '',
    eWallet: 'ZaloPay',
    totalVnd: 215000,
    readyEstimate: 'Sẵn sàng sau 20 phút',
    itemCount: 1,
    itemsSummary: 'Durex Invisible ×1',
    productIds: [PRODUCTS[0].id],
    createdAtLabel: '23:10',
    completedAtLabel: '23:16',
    status: 'COMPLETED',
  };

  // Reject invalid 0-star submission
  const invalidAttempt = submitOrderAnonymousReview({
    orders: [order],
    orderId: 'ord-2',
    sessionReviewsByProductId: {},
    rating: 0,
    tags: ['Đóng gói siêu kín'],
    comment: 'Tốt',
    submittedAtLabel: '23:17',
  });
  assert.equal(invalidAttempt.didSubmit, false);

  const submitted = submitOrderAnonymousReview({
    orders: [order],
    orderId: 'ord-2',
    sessionReviewsByProductId: {},
    rating: 5,
    tags: ['Đóng gói siêu kín', 'Lấy tủ OTP mượt'],
    comment: 'Hộp trơn rất kín đáo',
    submittedAtLabel: '23:17',
  });
  assert.equal(submitted.didSubmit, true);
  assert.equal(submitted.orders[0].reviewSubmitted?.rating, 5);
  assert.deepEqual(submitted.orders[0].reviewSubmitted?.tags, [
    'Đóng gói siêu kín',
    'Lấy tủ OTP mượt',
  ]);

  const merged = getMergedProductReviews(
    PRODUCTS[0],
    submitted.sessionReviewsByProductId
  );
  assert.equal(merged.length, PRODUCTS[0].reviews.length + 1);
  assert.equal(merged[0].author, 'Khách ẩn danh');
  assert.equal(
    merged[0].comment,
    'Đóng gói siêu kín · Lấy tủ OTP mượt — Hộp trơn rất kín đáo'
  );

  // Duplicate submission is blocked
  const duplicate = submitOrderAnonymousReview({
    orders: submitted.orders,
    orderId: 'ord-2',
    sessionReviewsByProductId: submitted.sessionReviewsByProductId,
    rating: 4,
    tags: [],
    comment: 'Spam',
    submittedAtLabel: '23:18',
  });
  assert.equal(duplicate.didSubmit, false);
});

test('canConfirmCheckout enforces non-empty courierHint for courier delivery and locker for locker delivery', () => {
  assert.equal(
    canConfirmCheckout({
      deliveryMethod: 'courier',
      selectedLocker: SMART_LOCKER_LOCATIONS[0],
      courierHint: '',
    }),
    false
  );
  assert.equal(
    canConfirmCheckout({
      deliveryMethod: 'courier',
      selectedLocker: SMART_LOCKER_LOCATIONS[0],
      courierHint: '   ',
    }),
    false
  );
  assert.equal(
    canConfirmCheckout({
      deliveryMethod: 'courier',
      selectedLocker: null,
      courierHint: 'Bàn bảo vệ KTX Khu B',
    }),
    true
  );
  assert.equal(
    canConfirmCheckout({
      deliveryMethod: 'locker',
      selectedLocker: null,
      courierHint: 'Bàn bảo vệ',
    }),
    false
  );
  assert.equal(
    canConfirmCheckout({
      deliveryMethod: 'locker',
      selectedLocker: SMART_LOCKER_LOCATIONS[0],
      courierHint: '',
    }),
    true
  );
});

test('deleteSingleOrder removes only target order and countOtherPendingOrders counts remaining ready orders', () => {
  const baseOrder: OrderSnapshot = {
    id: 'ord-a',
    orderCode: 'DW-8801',
    otpDigits: '111 - 222',
    deliveryMethod: 'locker',
    lockerLocation: SMART_LOCKER_LOCATIONS[0],
    courierAddressHint: '',
    eWallet: 'Momo',
    totalVnd: 215000,
    readyEstimate: 'Sẵn sàng sau 20 phút',
    itemCount: 1,
    itemsSummary: 'Durex Invisible ×1',
    createdAtLabel: '20:00',
    status: 'COMPLETED',
  };
  const pendingOrder: OrderSnapshot = {
    ...baseOrder,
    id: 'ord-b',
    orderCode: 'DW-8802',
    otpDigits: '333 - 444',
    status: 'ready',
  };
  const anotherCompleted: OrderSnapshot = {
    ...baseOrder,
    id: 'ord-c',
    orderCode: 'DW-8803',
    status: 'COMPLETED',
  };

  const list = [baseOrder, pendingOrder, anotherCompleted];
  assert.equal(countOtherPendingOrders(list, 'ord-a'), 1);
  assert.equal(countOtherPendingOrders(list, 'ord-b'), 0);

  const afterDelete = deleteSingleOrder(list, 'ord-a');
  assert.deepEqual(
    afterDelete.map((o) => o.id),
    ['ord-b', 'ord-c']
  );
});

test('createInitialQuizState initializes empty questions state cleanly', () => {
  assert.deepEqual(createInitialQuizState(), {
    phase: 'questions',
    stepIndex: 0,
    answers: { goal: '', preference: '', budget: '' },
    results: [],
  });
});

test('filterLockersByDistrict returns all lockers for ALL and narrows to chosen district', () => {
  const all = filterLockersByDistrict(SMART_LOCKER_LOCATIONS, 'ALL');
  assert.equal(all.length, SMART_LOCKER_LOCATIONS.length);

  const q10 = filterLockersByDistrict(SMART_LOCKER_LOCATIONS, 'Q.10');
  assert.ok(q10.length >= 1);
  assert.ok(q10.every((loc) => loc.districtShort === 'Q.10'));
});

test('multi-product order review targets only the chosen product or general order without cloning', () => {
  const multiOrder: OrderSnapshot = {
    id: 'ord-multi',
    orderCode: 'DW-8890',
    otpDigits: '123 - 456',
    deliveryMethod: 'locker',
    lockerLocation: SMART_LOCKER_LOCATIONS[0],
    courierAddressHint: '',
    eWallet: 'Momo',
    totalVnd: 350000,
    readyEstimate: 'Sẵn sàng sau 20 phút',
    itemCount: 2,
    itemsSummary: `${PRODUCTS[0].shortName} ×1, ${PRODUCTS[1].shortName} ×1`,
    productIds: [PRODUCTS[0].id, PRODUCTS[1].id],
    createdAtLabel: '21:00',
    completedAtLabel: '21:15',
    status: 'COMPLETED',
  };

  const targets = getOrderReviewTargets(multiOrder, PRODUCTS);
  assert.equal(targets.length, 2);

  // Choosing a specific product attaches the review ONLY to that product
  const specificResult = submitOrderAnonymousReview({
    orders: [multiOrder],
    orderId: 'ord-multi',
    sessionReviewsByProductId: {},
    rating: 5,
    tags: ['Đúng mô tả'],
    comment: 'Rất mỏng và êm',
    submittedAtLabel: '21:18',
    targetProductId: PRODUCTS[1].id,
    targetProductLabel: PRODUCTS[1].shortName,
  });
  assert.equal(specificResult.didSubmit, true);
  assert.equal(
    (specificResult.sessionReviewsByProductId[PRODUCTS[1].id] ?? []).length,
    1
  );
  assert.equal(
    (specificResult.sessionReviewsByProductId[PRODUCTS[0].id] ?? []).length,
    0
  );
  assert.equal(
    specificResult.orders[0].reviewSubmitted?.targetProductLabel,
    PRODUCTS[1].shortName
  );

  // Choosing ORDER_GENERAL records review on the order without duplicating to every product
  const generalResult = submitOrderAnonymousReview({
    orders: [multiOrder],
    orderId: 'ord-multi',
    sessionReviewsByProductId: {},
    rating: 4,
    tags: ['Đóng gói siêu kín'],
    comment: 'Đóng gói chung rất kỹ',
    submittedAtLabel: '21:19',
    targetProductId: ORDER_GENERAL_REVIEW_TARGET,
  });
  assert.equal(generalResult.didSubmit, true);
  assert.deepEqual(generalResult.sessionReviewsByProductId, {});
  assert.equal(
    generalResult.orders[0].reviewSubmitted?.targetProductId,
    ORDER_GENERAL_REVIEW_TARGET
  );
});

test('formatLockerCompactTitle and formatStep2DeliverySummary produce concise checkout labels', () => {
  const goVapLocker = SMART_LOCKER_LOCATIONS.find(
    (loc) => loc.districtShort === 'Gò Vấp'
  );
  assert.ok(goVapLocker);
  assert.equal(
    formatLockerCompactTitle(goVapLocker),
    'Smart Locker Nguyễn Văn Bảo · Q. Gò Vấp'
  );
  assert.equal(
    formatLockerCompactTitle(SMART_LOCKER_LOCATIONS[0]),
    'Smart Locker ĐH Bách Khoa · Q.10'
  );

  assert.equal(
    formatStep2DeliverySummary({
      deliveryMethod: 'locker',
      selectedLocker: goVapLocker,
      districtFilter: 'ALL',
      courierHint: '',
    }),
    'Smart Locker Nguyễn Văn Bảo · Q. Gò Vấp'
  );

  assert.equal(
    formatStep2DeliverySummary({
      deliveryMethod: 'courier',
      selectedLocker: goVapLocker,
      districtFilter: 'Q.3',
      courierHint: '192 Võ Văn Tần',
    }),
    'Giao thả 30p · Q.3'
  );
});

test('expanded HCMC Smart Lockers cover 14 locations across 13 districts including 2 Thu Duc pins', () => {
  assert.equal(SMART_LOCKER_LOCATIONS.length, 14);
  assert.equal(DISTRICT_FILTER_OPTIONS.length, 13);

  const coveredDistricts = new Set(
    SMART_LOCKER_LOCATIONS.map((loc) => loc.districtShort)
  );
  const requiredDistricts = [
    'Q.4',
    'Q.5',
    'Phú Nhuận',
    'Tân Phú',
    'Q.12',
    'Thủ Đức',
  ] as const;
  for (const requiredDistrict of requiredDistricts) {
    assert.ok(coveredDistricts.has(requiredDistrict));
  }

  const thuDucLockers = filterLockersByDistrict(
    SMART_LOCKER_LOCATIONS,
    'Thủ Đức'
  );
  assert.equal(thuDucLockers.length, 2);
});

test('Scenario kits, Myth vs Fact items, addKitProductsToCart, and discretion helpers behave accurately', () => {
  assert.equal(SITUATION_GUIDES.length, 5);
  assert.equal(MYTH_VS_FACT_ITEMS.length, 6);
  for (const guide of SITUATION_GUIDES) {
    assert.ok(guide.kitProductIds.length >= 1);
    assert.ok(Boolean(guide.kitLabel && guide.kitLabel.length > 0));
  }

  const initialCart = [{ product: PRODUCTS[0], quantity: 98 }];
  const afterKit = addKitProductsToCart(initialCart, [PRODUCTS[0], PRODUCTS[1]]);
  assert.equal(afterKit.length, 2);
  assert.equal(afterKit[0].quantity, 99);
  assert.equal(afterKit[1].quantity, 1);

  assert.equal(
    buildSafeDropoffHint('Bàn bảo vệ KTX', 'Q.1'),
    'Bàn bảo vệ KTX, Quận 1'
  );
  assert.equal(
    buildSafeDropoffHint('Tủ nhận đồ tòa nhà', 'ALL'),
    'Tủ nhận đồ tòa nhà (TP.HCM)'
  );

  const bank = buildBankStatementPreview({
    eWallet: 'Momo',
    orderCode: 'DW-8821',
    totalVnd: 215000,
  });
  assert.equal(bank.merchantName, 'CTY TNHH HAU CAN DW HCM');
  assert.equal(
    bank.transactionContent,
    'TT DON HANG #DW-8821 - VAT TU CA NHAN'
  );
  assert.equal(bank.amountLabel, '-215.000đ');

  const boxLines = buildBoxLabelLines({
    orderCode: 'DW-8821',
    nickname: 'Minh',
  });
  assert.equal(boxLines.sender, 'Kho Logistics DW-HCM');
  assert.equal(boxLines.recipient, 'Minh');
  assert.equal(boxLines.contents, 'Vật tư cá nhân');
  assert.equal(boxLines.orderRef, 'Mã #DW-8821');
});

test('matchQuizProducts prioritizes in-budget items and never labels over-budget items as Giá hợp lý', () => {
  const snugUnder160 = matchQuizProducts({
    goal: 'condom',
    preference: 'snug-49',
    budget: 'under-160',
  });

  assert.equal(snugUnder160[0].product.id, 'durex-jeans');
  assert.equal(snugUnder160[0].product.priceVnd, 135000);
  assert.ok(
    snugUnder160[0].reasons.some((r) => r.includes('135.000đ'))
  );

  const overBudgetEntries = snugUnder160.filter(
    (item) => item.product.priceVnd > 160000
  );
  assert.ok(overBudgetEntries.length >= 1);
  for (const entry of overBudgetEntries) {
    assert.ok(
      entry.reasons.every((r) => !r.toLowerCase().includes('giá hợp lý'))
    );
    assert.ok(entry.reasons.some((r) => r.includes('Vượt ngân sách')));
  }
});

test('validateCourierHint rejects punctuation/short strings and accepts meaningful drop-off locations', () => {
  assert.equal(validateCourierHint('?').valid, false);
  assert.equal(validateCourierHint('???').valid, false);
  assert.equal(validateCourierHint('   ').valid, false);
  assert.equal(validateCourierHint('12345').valid, false);
  assert.equal(validateCourierHint('ab??').valid, false);

  assert.equal(validateCourierHint('Bàn bảo vệ KTX Khu B').valid, true);
  assert.equal(validateCourierHint('Cổng A ĐH BK').valid, true);

  assert.equal(
    canConfirmCheckout({
      deliveryMethod: 'courier',
      selectedLocker: SMART_LOCKER_LOCATIONS[0],
      courierHint: '?',
    }),
    false
  );
});

test('wipeCompletedOrderOnLeave deletes only the completed order when enabled and keeps ready orders intact', () => {
  const baseOrder: OrderSnapshot = {
    id: 'ord-completed',
    orderCode: 'DW-8901',
    otpDigits: '111 - 222',
    deliveryMethod: 'locker',
    lockerLocation: SMART_LOCKER_LOCATIONS[0],
    courierAddressHint: '',
    eWallet: 'Momo',
    totalVnd: 215000,
    readyEstimate: 'Sẵn sàng sau 20 phút',
    itemCount: 1,
    itemsSummary: 'Durex Invisible ×1',
    createdAtLabel: '20:00',
    status: 'COMPLETED',
  };
  const readyOrder: OrderSnapshot = {
    ...baseOrder,
    id: 'ord-ready',
    orderCode: 'DW-8902',
    status: 'ready',
  };

  const disabledResult = wipeCompletedOrderOnLeave({
    orders: [baseOrder, readyOrder],
    leavingOrderId: 'ord-completed',
    autoWipeOnComplete: false,
  });
  assert.equal(disabledResult.wipedOrderId, null);
  assert.equal(disabledResult.orders.length, 2);

  const enabledResult = wipeCompletedOrderOnLeave({
    orders: [baseOrder, readyOrder],
    leavingOrderId: 'ord-completed',
    autoWipeOnComplete: true,
  });
  assert.equal(enabledResult.wipedOrderId, 'ord-completed');
  assert.deepEqual(
    enabledResult.orders.map((o) => o.id),
    ['ord-ready']
  );

  // Leaving a ready order does not wipe it even when enabled
  const leavingReady = wipeCompletedOrderOnLeave({
    orders: [baseOrder, readyOrder],
    leavingOrderId: 'ord-ready',
    autoWipeOnComplete: true,
  });
  assert.equal(leavingReady.wipedOrderId, null);
  assert.equal(leavingReady.orders.length, 2);
});

test('getProductPackagingPhoto maps all verified real packaging photos on disk and keeps generic prototype SKUs null', () => {
  assert.equal(Object.keys(PRODUCT_PACKAGING_PHOTOS).length, 13);

  const mappedProducts = PRODUCTS.filter(
    (p) => getProductPackagingPhoto(p) !== null
  );
  assert.equal(mappedProducts.length, 13);

  for (const product of mappedProducts) {
    const photo = getProductPackagingPhoto(product);
    assert.ok(photo);
    assert.ok(
      photo.src.startsWith('/assets/products/'),
      `Expected /assets/products/ path for ${product.id}`
    );
    const diskPath = path.join(process.cwd(), 'public', photo.src);
    assert.ok(
      fs.existsSync(diskPath),
      `Missing real product packaging asset on disk: ${diskPath}`
    );
    assert.ok(photo.alt.includes(product.packSize), `Alt missing packSize for ${product.id}`);
    assert.ok(photo.versionLabel.includes(product.packSize), `Version label missing packSize for ${product.id}`);
  }

  for (const unmappedId of ['ky-duration-gel', 'stud-gentle-spray']) {
    const genericItem = PRODUCTS.find((p) => p.id === unmappedId);
    assert.ok(genericItem);
    assert.equal(getProductPackagingPhoto(genericItem), null);
  }
});
