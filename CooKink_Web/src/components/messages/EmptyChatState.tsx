import React from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle } from 'lucide-react';

const EmptyChatState: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="flex h-full min-h-0 flex-1 items-center justify-center bg-[#f8faff] px-6 text-center dark:bg-[#0f1726]">
      <div className="max-w-md">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#eef3ff] text-[#5146E8] dark:bg-[#1b2a46] dark:text-[#9db7ff]">
          <MessageCircle size={34} />
        </div>
        <h2 className="mt-5 text-[22px] font-extrabold text-[#172033] dark:text-[#f4f7ff]">
          {t('messages.empty.title')}
        </h2>
        <p className="mt-2 text-[15px] font-semibold leading-relaxed text-[#738099] dark:text-[#aebbd6]">
          {t('messages.empty.subtitle')}
        </p>
      </div>
    </div>
  );
};

export default EmptyChatState;
