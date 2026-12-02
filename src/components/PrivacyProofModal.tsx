import React, { useRef } from 'react';
import {
  Activity,
  Cpu,
  Database,
  Globe,
  HardDrive,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { useSoundFeedback } from '../hooks/useSoundFeedback';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface PrivacyProofModalProps {
  cartCount: number;
  ordersCount: number;
  waterLogsCount: number;
  quizCompletedCount: number;
  autoWipeOnComplete: boolean;
  onToggleAutoWipe: (nextValue: boolean) => void;
  onWipeSession: () => void;
  onClose: () => void;
}

export const PrivacyProofModal: React.FC<PrivacyProofModalProps> = ({
  cartCount,
  ordersCount,
  waterLogsCount,
  quizCompletedCount,
  autoWipeOnComplete,
  onToggleAutoWipe,
  onWipeSession,
  onClose,
}) => {
  const { playSound } = useSoundFeedback();
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap({
    isOpen: true,
    containerRef: modalRef,
    initialFocusRef: closeBtnRef,
  });

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-[#141413]/75 p-3.5 flex items-center justify-center animate-spring-pop"
      role="dialog"
      aria-modal="true"
      aria-label="Minh bạch Dữ liệu và Kiểm soát Phiên"
    >
      <div
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[88dvh] bg-[#FDF6E9] border-[3px] border-[#141413] rounded-2xl shadow-[6px_6px_0_#141413] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 bg-[#95D5B2] border-b-[2.5px] border-[#141413] px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#0F5C56] border-2 border-[#141413] flex items-center justify-center text-[#FFD166] shrink-0">
              <ShieldCheck className="w-4.5 h-4.5 stroke-[2.4]" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[9.5px] font-bold uppercase text-[#0F5C56]">
                MINH BẠCH PROTOTYPE · ZERO-TRACKING
              </p>
              <h2 className="font-display text-[15px] md:text-[16px] font-extrabold text-[#141413] leading-tight">
                Minh bạch Dữ liệu &amp; Kiểm soát Phiên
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
            aria-label="Đóng minh bạch dữ liệu"
            className="w-8 h-8 rounded-lg bg-white border-2 border-[#141413] flex items-center justify-center cursor-pointer hover:bg-[#F26B50] transition-colors shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3.5 md:p-4 space-y-3">
          {/* Khối 1: Cơ chế dữ liệu trung thực */}
          <section
            aria-label="Cơ chế dữ liệu của prototype"
            className="rounded-xl bg-white border-2 border-[#141413] shadow-[3px_3px_0_#141413] p-3.5 space-y-2.5"
          >
            <p className="font-mono text-[10.5px] font-bold uppercase text-[#0F5C56]">
              1. Cơ chế dữ liệu (Không tài khoản · Không server)
            </p>

            <div className="space-y-2 text-[12px] font-medium text-[#141413]">
              <div className="flex items-start gap-2.5 rounded-lg bg-[#FDF6E9] border border-[#141413]/25 p-2.5">
                <Cpu className="w-4 h-4 text-[#0F5C56] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-[12.5px]">
                    Tìm kiếm, lọc kệ &amp; Quiz 30s
                  </p>
                  <p className="text-[#141413]/80 leading-snug">
                    Chạy hoàn toàn trên RAM thiết bị, không gửi câu trả lời ra server và tự reset khi tải lại trang.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg bg-[#FDF6E9] border border-[#141413]/25 p-2.5">
                <HardDrive className="w-4 h-4 text-[#0F5C56] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-[12.5px]">
                    Giỏ hàng, đơn mẫu &amp; nhật ký nước
                  </p>
                  <p className="text-[#141413]/80 leading-snug">
                    Chỉ lưu tạm trong <code className="font-mono font-bold">sessionStorage</code> của tab này (không dùng <code className="font-mono font-bold">localStorage</code> hay cookie theo dõi). Tự xóa sạch khi đóng tab hoặc bấm Đặt lại phiên.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg bg-[#FDF6E9] border border-[#141413]/25 p-2.5">
                <Globe className="w-4 h-4 text-[#0F5C56] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-[12.5px]">
                    Kết nối ngoài duy nhất
                  </p>
                  <p className="text-[#141413]/80 leading-snug">
                    Tải font chữ từ Google Fonts; chỉ mở Google Maps với tọa độ <em>trạm tủ</em> (không xin GPS hay vị trí người dùng) khi bạn tự bấm nút chỉ đường.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Khối 2: Live Session Inspector */}
          <section
            aria-label="Giám sát dữ liệu trực tiếp trong tab"
            className="rounded-xl bg-white border-2 border-[#141413] shadow-[3px_3px_0_#141413] p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10.5px] font-bold uppercase text-[#0F5C56] flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 shrink-0" />
                <span>2. Giám sát dữ liệu trực tiếp trong tab</span>
              </p>
              <span className="px-2 py-0.5 rounded bg-[#95D5B2] border border-[#141413] font-mono text-[9.5px] font-extrabold text-[#141413]">
                LIVE SESSION
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="rounded-lg bg-[#FDF6E9] border-[1.5px] border-[#141413] px-3 py-2">
                <p className="text-[9.5px] font-bold text-[#141413]/65 uppercase">
                  Túi hàng tạm
                </p>
                <p className="text-[13.5px] font-extrabold text-[#0F5C56] tabular-nums mt-0.5">
                  {cartCount} món trong túi
                </p>
              </div>

              <div className="rounded-lg bg-[#FDF6E9] border-[1.5px] border-[#141413] px-3 py-2">
                <p className="text-[9.5px] font-bold text-[#141413]/65 uppercase">
                  Đơn mẫu trong tab
                </p>
                <p className="text-[13.5px] font-extrabold text-[#0F5C56] tabular-nums mt-0.5">
                  {ordersCount} đơn mẫu
                </p>
              </div>

              <div className="rounded-lg bg-[#FDF6E9] border-[1.5px] border-[#141413] px-3 py-2">
                <p className="text-[9.5px] font-bold text-[#141413]/65 uppercase">
                  Nhật ký ngụy trang
                </p>
                <p className="text-[13.5px] font-extrabold text-[#141413] tabular-nums mt-0.5">
                  {waterLogsCount} lần ghi nước
                </p>
              </div>

              <div className="rounded-lg bg-[#FDF6E9] border-[1.5px] border-[#141413] px-3 py-2">
                <p className="text-[9.5px] font-bold text-[#141413]/65 uppercase">
                  Dữ liệu Quiz 30s
                </p>
                <p className="text-[12.5px] font-extrabold text-[#141413] mt-0.5">
                  {quizCompletedCount > 0
                    ? `RAM (${quizCompletedCount} câu)`
                    : 'Chỉ lưu trên RAM'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#141413]/70">
              <Database className="w-3.5 h-3.5 text-[#0F5C56] shrink-0" />
              <span>0 tài khoản · 0 SĐT · 0 GPS · 0 dữ liệu gửi ra máy chủ.</span>
            </div>
          </section>

          {/* Khối 3: Công tắc kiểm soát */}
          <section
            aria-label="Công tắc kiểm soát phiên"
            className="rounded-xl bg-[#FFD166]/35 border-2 border-[#141413] p-3.5 space-y-3"
          >
            <p className="font-mono text-[10.5px] font-bold uppercase text-[#141413]">
              3. Công tắc kiểm soát dữ liệu
            </p>

            <div className="rounded-xl bg-white border-[2px] border-[#141413] p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-[13px] font-extrabold text-[#141413] leading-snug">
                  Tự xóa đơn khi rời màn hình sau khi đã nhận hàng
                </p>
                <p className="text-[11px] font-medium text-[#141413]/75 leading-snug mt-0.5">
                  Khi đã bấm Đã nhận hàng, bạn vẫn có thể xem xác nhận hoặc gửi đánh giá ẩn danh; đơn sẽ tự động bị xóa sạch ngay khi bạn rời màn hình đơn hàng.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={autoWipeOnComplete}
                aria-label="Tự xóa đơn khi rời màn hình sau khi đã nhận hàng"
                onClick={() => {
                  triggerHaptic('toggle');
                  playSound('toggle');
                  onToggleAutoWipe(!autoWipeOnComplete);
                }}
                className={`relative w-12 h-7 rounded-full border-[2px] border-[#141413] transition-colors cursor-pointer shrink-0 ${
                  autoWipeOnComplete ? 'bg-[#0F5C56]' : 'bg-[#FDF6E9]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full border-[2px] border-[#141413] bg-[#FFD166] transition-transform ${
                    autoWipeOnComplete ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('warning');
                playSound('alert');
                onWipeSession();
                onClose();
              }}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F26B50] hover:bg-[#E95436] border-[2px] border-[#141413] shadow-[3px_3px_0_#141413] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-display text-[13px] font-extrabold text-[#141413] flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Trash2 className="w-4 h-4 stroke-[2.4]" />
              <span>Đặt lại toàn bộ phiên ngay</span>
            </button>
          </section>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 py-2.5 bg-white border-t-2 border-[#141413] flex items-center justify-end">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              playSound('click');
              onClose();
            }}
            className="min-h-[36px] px-4 rounded-xl bg-[#0F5C56] text-[#FDF6E9] border-2 border-[#141413] shadow-[2px_2px_0_#141413] font-display text-[12.5px] font-bold cursor-pointer"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
};
