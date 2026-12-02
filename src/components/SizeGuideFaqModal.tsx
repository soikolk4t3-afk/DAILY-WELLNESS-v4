import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  HelpCircle,
  PackagePlus,
  Plus,
  Ruler,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CartItem, Product } from '../types';
import {
  MYTH_VS_FACT_ITEMS,
  PRODUCTS,
  SITUATION_GUIDES,
  formatVnd,
} from '../data/mockData';
import { triggerHaptic } from '../utils/haptics';
import { useSoundFeedback } from '../hooks/useSoundFeedback';
import { useFocusTrap } from '../hooks/useFocusTrap';

export type SizeGuideModalTab = 'situations' | 'guide' | 'myths';

interface SizeGuideFaqModalProps {
  initialTab?: SizeGuideModalTab;
  cart?: CartItem[];
  onAddToCart?: (product: Product) => void;
  onAddKitToCart?: (products: Product[]) => void;
  onSelectProduct?: (product: Product) => void;
  onOpenPrivacyProof?: () => void;
  onClose: () => void;
  onStartQuiz?: () => void;
}

export const SizeGuideFaqModal: React.FC<SizeGuideFaqModalProps> = ({
  initialTab = 'situations',
  cart = [],
  onAddToCart,
  onAddKitToCart,
  onSelectProduct,
  onOpenPrivacyProof,
  onClose,
  onStartQuiz,
}) => {
  const { playSound } = useSoundFeedback();
  const [activeTab, setActiveTab] = useState<SizeGuideModalTab>(initialTab);
  const [expandedMythIds, setExpandedMythIds] = useState<Record<string, boolean>>(
    { [MYTH_VS_FACT_ITEMS[0].id]: true }
  );
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap({
    isOpen: true,
    containerRef: modalRef,
    initialFocusRef: closeBtnRef,
  });

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const switchTab = (nextTab: SizeGuideModalTab) => {
    triggerHaptic('toggle');
    playSound('toggle');
    setActiveTab(nextTab);
  };

  const toggleMyth = (id: string) => {
    triggerHaptic('toggle');
    playSound('toggle');
    setExpandedMythIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-[#141413]/75 p-3.5 flex items-center justify-center animate-spring-pop"
      role="dialog"
      aria-modal="true"
      aria-label="Cẩm nang chọn nhanh: Tình huống, Đo size và Hiểu đúng"
    >
      <div
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[88dvh] bg-[#FDF6E9] border-[3px] border-[#141413] rounded-2xl shadow-[6px_6px_0_#141413] flex flex-col overflow-hidden"
      >
        {/* Header Modal */}
        <div className="shrink-0 bg-[#FFD166] border-b-[2.5px] border-[#141413] px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#0F5C56] border-2 border-[#141413] flex items-center justify-center text-[#FFD166] shrink-0">
              {activeTab === 'situations' ? (
                <Sparkles className="w-4 h-4 stroke-[2.4]" />
              ) : activeTab === 'myths' ? (
                <HelpCircle className="w-4 h-4 stroke-[2.4]" />
              ) : (
                <Ruler className="w-4 h-4 stroke-[2.4]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[9.5px] font-bold uppercase text-[#141413]/75">
                CẨM NANG &amp; COMBO BẢN THỬ
              </p>
              <h2 className="font-display text-[15.5px] font-extrabold text-[#141413] leading-tight">
                Tình huống · Đo size · Hiểu đúng
              </h2>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              playSound('click');
              onClose();
            }}
            aria-label="Đóng cẩm nang"
            className="w-8 h-8 rounded-lg bg-white border-2 border-[#141413] flex items-center justify-center cursor-pointer hover:bg-[#F26B50] transition-colors shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* 3 Tabs ngắn gọn 2 từ — đồng bộ font-display */}
        <div
          role="tablist"
          aria-label="Danh mục cẩm nang"
          className="shrink-0 grid grid-cols-3 border-b-[2px] border-[#141413] bg-white"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'situations'}
            onClick={() => switchTab('situations')}
            className={`min-h-[42px] px-1.5 font-display text-[12.5px] font-bold flex items-center justify-center gap-1.5 border-r border-[#141413] transition-colors cursor-pointer leading-tight text-center whitespace-nowrap ${
              activeTab === 'situations'
                ? 'bg-[#95D5B2] text-[#141413]'
                : 'bg-white text-[#141413]/70 hover:bg-[#FDF6E9]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Tình huống</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'guide'}
            onClick={() => switchTab('guide')}
            className={`min-h-[42px] px-1.5 font-display text-[12.5px] font-bold flex items-center justify-center gap-1.5 border-r border-[#141413] transition-colors cursor-pointer leading-tight text-center whitespace-nowrap ${
              activeTab === 'guide'
                ? 'bg-[#95D5B2] text-[#141413]'
                : 'bg-white text-[#141413]/70 hover:bg-[#FDF6E9]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5 shrink-0" />
            <span>Đo size</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'myths'}
            onClick={() => switchTab('myths')}
            className={`min-h-[42px] px-1.5 font-display text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer leading-tight text-center whitespace-nowrap ${
              activeTab === 'myths'
                ? 'bg-[#95D5B2] text-[#141413]'
                : 'bg-white text-[#141413]/70 hover:bg-[#FDF6E9]'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Hiểu đúng</span>
          </button>
        </div>

        {/* Nội dung chính theo Tab — Single Source of Truth */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3.5 space-y-2.5">
          {activeTab === 'situations' ? (
            <>
              <p className="font-mono text-[10.5px] font-bold text-[#0F5C56]">
                Chọn tình huống để xem combo ghép sẵn hoặc bấm &ldquo;Thêm cả Combo&rdquo; 1 chạm.
              </p>

              {SITUATION_GUIDES.map((sit) => {
                const kitProducts = sit.kitProductIds
                  .map((id) => PRODUCTS.find((p) => p.id === id))
                  .filter((p): p is Product => Boolean(p));
                if (kitProducts.length === 0) return null;

                const kitTotalVnd = kitProducts.reduce(
                  (sum, item) => sum + item.priceVnd,
                  0
                );
                const allInCart = kitProducts.every((kp) =>
                  cart.some((c) => c.product.id === kp.id)
                );
                const isSizingSituation =
                  sit.id === 'sit-snug' || sit.id === 'sit-large';

                return (
                  <article
                    key={sit.id}
                    className="rounded-xl bg-white border-2 border-[#141413] shadow-[3px_3px_0_#141413] p-3 space-y-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="inline-block px-2 py-0.5 rounded bg-[#FFD166] border border-[#141413] font-mono text-[9.5px] font-bold text-[#141413]">
                          {sit.tag}
                        </span>
                        <span className="inline-block px-2 py-0.5 rounded bg-[#95D5B2]/60 border border-[#141413]/40 font-mono text-[9.5px] font-bold text-[#0F5C56]">
                          {sit.kitLabel}
                        </span>
                      </div>
                      <h3 className="font-display text-[13.5px] font-extrabold text-[#141413] leading-snug break-words">
                        {sit.title}
                      </h3>
                    </div>

                    <ul className="space-y-1">
                      {sit.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="text-[11.5px] font-medium text-[#141413]/85 flex items-start gap-1.5 leading-snug"
                        >
                          <Check className="w-3.5 h-3.5 text-[#0F5C56] stroke-[2.8] shrink-0 mt-0.5" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    {isSizingSituation && (
                      <button
                        type="button"
                        onClick={() => switchTab('guide')}
                        className="font-display text-[12px] font-bold text-[#0F5C56] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>→ Xem cách đo chu vi 15s ở tab Đo size</span>
                      </button>
                    )}

                    {/* Danh sách món trong Combo */}
                    <div className="rounded-xl bg-[#FDF6E9] border border-[#141413]/25 p-2 space-y-1.5">
                      {kitProducts.map((kp) => {
                        const qtyInCart =
                          cart.find((c) => c.product.id === kp.id)?.quantity ?? 0;
                        return (
                          <div
                            key={kp.id}
                            className="flex items-center justify-between gap-2 text-[11.5px]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (!onSelectProduct) return;
                                onClose();
                                onSelectProduct(kp);
                              }}
                              className="min-w-0 flex-1 text-left cursor-pointer hover:underline"
                            >
                              <span className="font-display font-extrabold text-[#0F5C56]">
                                {kp.shortName}
                              </span>{' '}
                              <span className="font-mono text-[10.5px] text-[#141413]/75">
                                ({kp.packSize})
                              </span>
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[11px] font-bold text-[#141413] tabular-nums">
                                {formatVnd(kp.priceVnd)}
                              </span>
                              {qtyInCart > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-[#95D5B2] border border-[#141413] font-mono text-[9.5px] font-bold">
                                  ×{qtyInCart}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10px] font-bold text-[#141413]/70">
                          {sit.reasonBadge}
                        </p>
                        <p className="font-mono text-[12.5px] font-extrabold text-[#0F5C56] tabular-nums">
                          Tổng kit ({kitProducts.length} món): {formatVnd(kitTotalVnd)}
                        </p>
                      </div>

                      {(onAddKitToCart || onAddToCart) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (onAddKitToCart) {
                              onAddKitToCart(kitProducts);
                            } else if (onAddToCart) {
                              kitProducts.forEach((kp) => onAddToCart(kp));
                            }
                          }}
                          className={`min-h-[42px] px-3.5 rounded-xl border-[2px] border-[#141413] shadow-[2px_2px_0_#141413] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none font-display text-[12.5px] font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
                            allInCart
                              ? 'bg-[#141413] text-[#FFD166]'
                              : 'bg-[#95D5B2] hover:bg-[#FFD166] text-[#141413]'
                          }`}
                        >
                          {kitProducts.length > 1 ? (
                            <PackagePlus className="w-4 h-4 shrink-0" />
                          ) : (
                            <Plus className="w-4 h-4 stroke-[2.8] shrink-0" />
                          )}
                          <span>
                            {kitProducts.length > 1
                              ? allInCart
                                ? 'Đã có Combo (+1)'
                                : 'Thêm cả Combo'
                              : allInCart
                                ? 'Trong túi (+1)'
                                : 'Thêm nhanh'}
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </>
          ) : activeTab === 'guide' ? (
            <div className="space-y-3">
              {/* Khối 1: Công thức đo chu vi 15 giây + Bảng 3 mức size */}
              <section
                aria-label="Cách đo chu vi 15 giây và bảng quy đổi size"
                className="rounded-xl bg-white border-2 border-[#141413] shadow-[3px_3px_0_#141413] p-3.5 space-y-3"
              >
                <div className="space-y-1">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#0F5C56]">
                    BƯỚC ĐO NHANH 15 GIÂY
                  </p>
                  <h3 className="font-display text-[14.5px] font-extrabold text-[#141413] leading-snug">
                    Công thức quy đổi chu vi sang size bao
                  </h3>
                  <p className="text-[12.5px] font-medium text-[#141413]/85 leading-relaxed">
                    Quấn sợi dây hoặc thước dây quanh phần thân lúc cương, sau đó lấy{' '}
                    <strong className="text-[#0F5C56]">
                      Chu vi (mm) ÷ 2 = Size bao phù hợp
                    </strong>{' '}
                    (VD: 10,4cm = 104mm ÷ 2 ≈ 52mm).
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-[#FDF6E9] border-[1.5px] border-[#141413] p-2.5 text-center">
                    <p className="font-mono text-[10.5px] font-bold text-[#141413]/75">
                      &lt; 10cm
                    </p>
                    <p className="font-display text-[15px] font-extrabold text-[#0F5C56] mt-0.5">
                      49mm
                    </p>
                    <p className="text-[11px] font-semibold text-[#141413]/80">
                      Ôm sát
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#FFD166]/45 border-[1.5px] border-[#141413] p-2.5 text-center">
                    <p className="font-mono text-[10.5px] font-bold text-[#141413]/80">
                      10–11cm
                    </p>
                    <p className="font-display text-[15px] font-extrabold text-[#141413] mt-0.5">
                      52mm
                    </p>
                    <p className="text-[11px] font-semibold text-[#141413]/85">
                      Phổ thông
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#95D5B2]/55 border-[1.5px] border-[#141413] p-2.5 text-center">
                    <p className="font-mono text-[10.5px] font-bold text-[#141413]/80">
                      &gt; 11cm
                    </p>
                    <p className="font-display text-[15px] font-extrabold text-[#0F5C56] mt-0.5">
                      55–56mm
                    </p>
                    <p className="text-[11px] font-semibold text-[#141413]/85">
                      Size lớn
                    </p>
                  </div>
                </div>
              </section>

              {/* Khối 2: So sánh nhanh độ mỏng & chất liệu */}
              <section
                aria-label="So sánh nhanh độ mỏng và chất liệu"
                className="rounded-xl bg-white border-2 border-[#141413] shadow-[3px_3px_0_#141413] p-3.5 space-y-2.5"
              >
                <div className="space-y-0.5">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#0F5C56]">
                    THÔNG SỐ VẬT LIỆU
                  </p>
                  <h3 className="font-display text-[14.5px] font-extrabold text-[#141413] leading-snug">
                    So sánh độ mỏng &amp; chất liệu
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#95D5B2]/30 border-[1.5px] border-[#141413] p-2.5 space-y-1">
                    <p className="font-mono text-[11px] font-extrabold text-[#0F5C56]">
                      0.01–0.02mm · Polyurethane
                    </p>
                    <p className="text-[12px] font-medium text-[#141413]/85 leading-snug">
                      Non-Latex 100%, siêu mỏng và truyền nhiệt nhanh nhất, không mùi cao su.
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#FDF6E9] border-[1.5px] border-[#141413] p-2.5 space-y-1">
                    <p className="font-mono text-[11px] font-extrabold text-[#141413]">
                      0.03–0.04mm · Latex siêu mỏng
                    </p>
                    <p className="text-[12px] font-medium text-[#141413]/85 leading-snug">
                      Cao su tự nhiên co giãn ôm khít, cân bằng giữa cảm giác thật và giá tiết kiệm.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => switchTab('situations')}
                  className="font-display text-[12px] font-bold text-[#0F5C56] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Dị ứng Latex? Xem Combo gợi ý ở tab Tình huống →</span>
                </button>
              </section>

              {onOpenPrivacyProof && (
                <div className="rounded-xl bg-[#FDF6E9] border border-[#141413]/30 px-3 py-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPrivacyProof();
                    }}
                    className="font-display text-[12px] font-bold text-[#0F5C56] hover:underline inline-flex items-center gap-1.5 cursor-pointer text-left"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Thắc mắc dữ liệu &amp; quyền riêng tư? Xem Minh bạch dữ liệu →
                    </span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <p className="font-mono text-[10.5px] font-bold text-[#0F5C56]">
                Chạm từng câu hỏi nhanh để kiểm chứng lầm tưởng phổ biến trong 15 giây.
              </p>

              {MYTH_VS_FACT_ITEMS.map((item) => {
                const isRevealed = Boolean(expandedMythIds[item.id]);
                const isMyth = item.verdict === 'LẦM TƯỞNG';

                return (
                  <article
                    key={item.id}
                    className="rounded-xl bg-white border-2 border-[#141413] shadow-[3px_3px_0_#141413] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleMyth(item.id)}
                      aria-expanded={isRevealed}
                      className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isRevealed
                          ? 'bg-[#FFD166]/45'
                          : 'bg-white hover:bg-[#FDF6E9]'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <span className="inline-block px-2 py-0.5 rounded bg-[#FDF6E9] border border-[#141413] font-mono text-[9.5px] font-bold text-[#0F5C56]">
                          HỎI NHANH 15S
                        </span>
                        <p className="font-display text-[13px] font-extrabold text-[#141413] leading-snug break-words">
                          {item.myth}
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-[#141413] shrink-0 transition-transform duration-200 ${
                          isRevealed ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isRevealed && (
                      <div className="px-3 py-2.5 border-t-[2px] border-[#141413] bg-[#FDF6E9] space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded border border-[#141413] font-mono text-[9.5px] font-extrabold ${
                              isMyth
                                ? 'bg-[#F26B50] text-[#141413]'
                                : 'bg-[#95D5B2] text-[#141413]'
                            }`}
                          >
                            {item.verdict}
                          </span>
                          <p className="font-display text-[12.5px] font-extrabold text-[#0F5C56]">
                            {item.factTitle}
                          </p>
                        </div>
                        <p className="text-[12px] font-medium text-[#141413]/85 leading-relaxed">
                          {item.factDetail}
                        </p>

                        {item.id === 'myth-size-measure' && (
                          <button
                            type="button"
                            onClick={() => switchTab('guide')}
                            className="font-display text-[12px] font-bold text-[#0F5C56] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Chuyển sang tab Đo size →</span>
                          </button>
                        )}

                        {item.id === 'myth-ec-timing' && (
                          <button
                            type="button"
                            onClick={() => switchTab('situations')}
                            className="font-display text-[12px] font-bold text-[#0F5C56] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Xem Combo xử lý 72h ở tab Tình huống →</span>
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </>
          )}
        </div>

        {/* Footer Modal */}
        <div className="shrink-0 px-3.5 py-2.5 bg-white border-t-2 border-[#141413] flex items-center justify-between gap-2">
          {onOpenPrivacyProof ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPrivacyProof();
              }}
              className="flex items-center gap-1 font-mono text-[10.5px] font-bold text-[#0F5C56] hover:underline cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Kiểm chứng riêng tư</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold text-[#0F5C56]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Tra cứu trên thiết bị</span>
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {onStartQuiz && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartQuiz();
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#FFD166] hover:bg-[#95D5B2] border-2 border-[#141413] shadow-[2px_2px_0_#141413] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none font-display text-[13px] font-extrabold text-[#141413] cursor-pointer transition-all whitespace-nowrap"
              >
                Lọc Size 30s →
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl bg-[#0F5C56] hover:bg-[#0C4C47] text-[#FDF6E9] border-2 border-[#141413] shadow-[2px_2px_0_#141413] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none font-display text-[13px] font-extrabold cursor-pointer transition-all whitespace-nowrap"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
