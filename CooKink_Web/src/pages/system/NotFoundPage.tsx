import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import logoCooKink from '../../assets/logoCooKink.png';

export default function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <section className="flex min-h-[100dvh] flex-col bg-white text-[#16181d] dark:bg-[#080d18] dark:text-[#f6f8ff]">
      <header className="flex h-[84px] items-center px-6 sm:px-9">
        <Link to="/" className="inline-flex items-center gap-2">
          <img src={logoCooKink} alt="CooKink" className="h-11 w-auto object-contain sm:h-12" />
          <span className="select-none text-[28px] font-['Dancing_Script'] font-bold leading-none sm:text-[32px]">
            <span className="text-[#3b3146] dark:text-[#eaeef7]">CooK</span>
            <span className="ml-1 bg-gradient-to-r from-[#6d59e8] via-[#cd8cff] to-[#9fd4ff] bg-clip-text text-transparent">
              ink
            </span>
          </span>
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 pb-12 pt-6 text-center sm:px-8">
        <div className="mx-auto flex w-full max-w-[820px] flex-col items-center">
          <div className="bg-gradient-to-br from-[#ff3dc8] via-[#9259ff] to-[#23c7f2] bg-clip-text text-[92px] font-black leading-none tracking-normal text-transparent sm:text-[128px] lg:text-[150px]">
            404
          </div>

          <h1 className="mt-10 text-[30px] font-black leading-tight tracking-normal text-black dark:text-white sm:text-[44px] lg:text-[52px]">
            {t('system.notFoundTitle')}
          </h1>

          <div className="mt-6 space-y-2.5 text-[15px] font-bold leading-7 text-[#17191f] dark:text-[#dce6ff] sm:text-[17px]">
            <p>{t('system.notFoundMessage')}</p>
            <p>{t('system.notFoundSuggestion')}</p>
          </div>

          <Link
            to="/"
            className="mt-9 inline-flex h-[48px] items-center justify-center rounded-full bg-gradient-to-r from-[#ff3dc8] via-[#9259ff] to-[#23c7f2] px-6 text-[15px] font-black text-white shadow-[0_14px_28px_rgba(146,89,255,0.22)] transition hover:translate-y-[-1px] hover:shadow-[0_18px_36px_rgba(146,89,255,0.28)]"
          >
            {t('system.notFoundHomeAction')}
          </Link>
        </div>
      </main>

      <footer className="px-5 pb-6 text-center text-[13px] font-extrabold text-[#6f6f76] dark:text-[#aebbd6] sm:text-[15px]">
        {t('system.notFoundCopyright')}
      </footer>
    </section>
  );
}
