import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CreditCard, Clock, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PremiumStatusCard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const premiumInfo = user?.premium;

  const { planName, daysPassed, daysRemaining, progressPercent, formattedExpireDate } = useMemo(() => {
    if (!premiumInfo?.startDate || !premiumInfo?.expireDate) {
      let fallbackName = 'Gói Premium';
      if (premiumInfo?.plan === 'yearly') fallbackName = 'Gói 1 Năm';
      else if (premiumInfo?.plan === 'monthly') fallbackName = 'Gói 1 Tháng';

      return {
        planName: fallbackName,
        daysTotal: 0,
        daysPassed: 0,
        daysRemaining: 0,
        progressPercent: 0,
        formattedExpireDate: 'Chưa có thông tin',
      };
    }

    const start = new Date(premiumInfo.startDate);
    const expire = new Date(premiumInfo.expireDate);
    const now = new Date();

    const totalTime = expire.getTime() - start.getTime();
    const passedTime = now.getTime() - start.getTime();
    const remainingTime = expire.getTime() - now.getTime();

    const dTotal = Math.max(1, Math.round(totalTime / (1000 * 3600 * 24)));
    const dPassed = Math.max(0, Math.round(passedTime / (1000 * 3600 * 24)));
    const dRemaining = Math.max(0, Math.round(remainingTime / (1000 * 3600 * 24)));

    let percent = (dPassed / dTotal) * 100;
    if (percent < 0) percent = 0;
    if (percent > 100) percent = 100;

    let planName = 'Gói Premium';
    if (premiumInfo.plan === 'yearly') planName = 'Gói 1 Năm';
    else if (premiumInfo.plan === 'monthly') planName = 'Gói 1 Tháng';

    const formattedExpireDate = expire.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

    return {
      planName,
      daysTotal: dTotal,
      daysPassed: dPassed,
      daysRemaining: dRemaining,
      progressPercent: percent,
      formattedExpireDate,
    };
  }, [premiumInfo]);

  if (!premiumInfo?.isActive) return null;

  return (
    <section className="mx-auto w-full max-w-[800px] mt-8">
      <div className="relative overflow-hidden rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm dark:border-[#33415f] dark:bg-[#172237] sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[20px] font-bold text-slate-900 dark:text-white">
              Thông tin gói cước
            </h2>
            <p className="mt-1 text-[15px] text-slate-500 dark:text-slate-400">
              Bạn đang sử dụng <strong className="text-[#9333ea] dark:text-[#c084fc]">{planName}</strong>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f3e8ff] text-[#9333ea] dark:bg-[#3b2c6e] dark:text-[#d8b4fe]">
              <CreditCard size={24} />
            </div>
            <div>
              <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">Ngày hết hạn</p>
              <p className="text-[16px] font-bold text-slate-900 dark:text-white">{formattedExpireDate}</p>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-2xl bg-slate-50 p-5 dark:bg-[#111827]">
          <div className="mb-2 flex items-center justify-between text-[14px] font-bold text-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <Clock size={16} className="text-slate-400" />
              Đã dùng {daysPassed} ngày
            </span>
            <span className="text-[#9333ea] dark:text-[#c084fc]">Còn lại {daysRemaining} ngày</span>
          </div>
          
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div 
              className="h-full rounded-full bg-gradient-to-r from-[#6d59e8] to-[#cd8cff] transition-all duration-1000 dark:from-[#7c3aed] dark:to-[#4f46e5]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 font-bold text-slate-700 transition hover:bg-slate-50 dark:border-[#33415f] dark:bg-[#1f2937] dark:text-slate-200 dark:hover:bg-[#374151]">
            Quản lý thanh toán
          </button>
          <button className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6d59e8] to-[#9333ea] px-6 font-bold text-white transition hover:opacity-90 dark:from-[#7c3aed] dark:to-[#4f46e5]">
            Gia hạn gói <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
};

export default PremiumStatusCard;
