import React, { useState, useEffect } from 'react';
import site from '../site.config.js';
import './App.css';
import Aurora from './Aurora.jsx';
import ThemePanel from './ThemePanel.jsx';
import { themes } from './themes.js';

const TG_URL = site.telegramUrl;

/* ===== ВАЛЮТЫ ===== */
const CURRENCIES = [
  { code: 'USD', name: 'Доллар США', symbol: '$' },
  { code: 'EUR', name: 'Евро', symbol: '€' },
  { code: 'RUB', name: 'Российский рубль', symbol: '₽' },
  { code: 'CNY', name: 'Китайский юань', symbol: '¥' },
  { code: 'KZT', name: 'Казахстанский тенге', symbol: '₸' },
  { code: 'USDT', name: 'Tether USDT', symbol: '₮' },
  { code: 'BTC', name: 'Bitcoin', symbol: '₿' },
  { code: 'ETH', name: 'Ethereum', symbol: 'Ξ' },
];

const RATES = {
  USD: 1,
  EUR: 0.92,
  RUB: 92.5,
  CNY: 7.25,
  KZT: 470,
  USDT: 1,
  BTC: 0.0000122,
  ETH: 0.00032,
};

const CRYPTO = ['USDT', 'BTC', 'ETH'];

function getSpread(give, get) {
  const giveIsCrypto = CRYPTO.includes(give);
  const getIsCrypto = CRYPTO.includes(get);

  // Крипта → валюта: +2.5%
  if (giveIsCrypto && !getIsCrypto) return 1.025;

  // Валюта → крипта: −3%
  if (!giveIsCrypto && getIsCrypto) return 0.97;

  return 1;
}

function getCurrencyMeta(code) {
  return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
}

/* ===== ИКОНКИ ===== */
function ShieldCheckIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M12 3l8 3v6c0 4.5-3.5 8.5-8 9-4.5-.5-8-4.5-8-9V6l8-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function BoltIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
    </svg>
  );
}

function PercentIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <line x1="19" y1="5" x2="5" y2="19" />
      <circle cx="7" cy="7" r="2.5" />
      <circle cx="17" cy="17" r="2.5" />
    </svg>
  );
}

function TelegramIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M21.5 3.5L2.5 11l5.5 2 2 6 3-3.5 5 4 3.5-16zM10 14l8-7-10 6.5z" />
    </svg>
  );
}

function ArrowsDownUpIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M7 3v18M3 7l4-4 4 4M17 21V3M13 17l4 4 4-4" />
    </svg>
  );
}

function CaretDownIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function ClockIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </svg>
  );
}

/* ===== CURRENCY SELECT ===== */
function CurrencySelect({ value, onChange, label }) {
  const meta = getCurrencyMeta(value);
  return (
    <div className="currency-select">
      <span className="currency-select-symbol" aria-hidden="true">{meta.symbol}</span>
      <span className="currency-select-code" aria-hidden="true">{meta.code}</span>
      <CaretDownIcon className="currency-select-caret" />
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {CURRENCIES.map((currency) => (
          <option key={currency.code} value={currency.code}>
            {currency.code} — {currency.name}
          </option>
        ))}
      </select>
    </div>
  );
}

function App() {
  const [themeName, setThemeName] = useState(site.theme);
  const theme = themes[themeName];
  const [giveCurrency, setGiveCurrency] = useState('USD');
  const [getCurrency, setGetCurrency] = useState('USDT');
  const [giveAmount, setGiveAmount] = useState(1000);
  const [rates, setRates] = useState(RATES);
  const [rateStatus, setRateStatus] = useState('Загрузка курсов…');

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let active = true;
    const url = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json';
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Курсы недоступны');
        return response.json();
      })
      .then((data) => {
        if (!data?.usd) throw new Error('Нет данных о курсах');
        if (!active) return;
        const next = { ...RATES };
        let complete = true;
        for (const { code } of CURRENCIES) {
          if (code === 'USD') continue;
          const value = data.usd[code.toLowerCase()];
          if (Number.isFinite(value) && value > 0) next[code] = value;
          else complete = false;
        }
        setRates(next);
        setRateStatus(complete ? 'Курсы обновлены' : 'Часть курсов справочная');
      })
      .catch(() => {
        if (active) setRateStatus('Справочные курсы · уточните у менеджера');
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  const amount = Number(String(giveAmount).replace(/\s/g, '').replace(',', '.'));
  const validAmount = Number.isFinite(amount) && amount > 0;
  const result = validAmount
    ? (amount / rates[giveCurrency]) * rates[getCurrency] * getSpread(giveCurrency, getCurrency)
    : 0;
  const formatAmount = (value, currency) => new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: currency === 'BTC' || currency === 'ETH' ? 8 : 2,
  }).format(value);
  const getAmount = formatAmount(result, getCurrency);

  const handleSwap = () => {
    setGiveCurrency(getCurrency);
    setGetCurrency(giveCurrency);
  };

  const spread = getSpread(giveCurrency, getCurrency);
  const effectiveRate = (rates[getCurrency] / rates[giveCurrency]) * spread;

  const message = `Здравствуйте! Хочу обменять ${giveAmount} ${giveCurrency} на ${getCurrency}.`;
  const telegramUrl = new URL(TG_URL);
  // Пригласительные ссылки и переходники открываются в исходном виде.
  // Предзаполнение сообщения поддерживается для прямой ссылки на пользователя.
  const directChat = /^(www\.)?(t\.me|telegram\.me)$/.test(telegramUrl.hostname)
    && /^\/[A-Za-z0-9_]{5,}\/?$/.test(telegramUrl.pathname)
    && !['joinchat', 'share', 'addstickers', 'proxy', 'socks'].includes(telegramUrl.pathname.split('/')[1]);
  if (directChat && validAmount) telegramUrl.searchParams.set('text', message);
  const tgLink = telegramUrl.href;
  return (
    <div className="page" style={{
      '--hue': theme.hue, '--secondary-hue': theme.secondaryHue,
      '--button-top': `${theme.buttonTop}%`, '--button-middle': `${theme.buttonMiddle}%`, '--button-bottom': `${theme.buttonBottom}%`,
    }}>
      <div className="ambient-light" aria-hidden="true" />
      <Aurora hue={theme.hue} secondaryHue={theme.secondaryHue} />
      <div className="container">
        <header className="header">
          <a className="brand" href="#top" aria-label={`${site.companyName}, в начало`}>{site.companyName}</a>
          <div className="header-badge">
            <ShieldCheckIcon className="header-shield" />
            <span>Перевод только<br />при встрече</span>
          </div>
        </header>

        <main id="top">
          <section className="hero" aria-labelledby="hero-title">
            <h1 id="hero-title"><span>Ваши средства.</span><span className="hero-accent">Ваш выбор.</span></h1>
            <p className="hero-subtitle">Наличные и цифровые активы — покупка и продажа при личной встрече.</p>
            <div className="hero-coins" role="group" aria-label="Выберите криптовалюту">
              {[['USDT', '₮'], ['BTC', '₿'], ['ETH', 'Ξ']].map(([code, symbol]) => (
                <button key={code} type="button" aria-pressed={getCurrency === code}
                  onClick={() => { setGiveCurrency('USD'); setGetCurrency(code); }}>
                  <span className="coin-symbol" aria-hidden="true">{symbol}</span>{code}
                </button>
              ))}
            </div>

            <section className="calculator" aria-label="Калькулятор обмена">
              <div className="calc-field">
                <label className="calc-label" htmlFor="give-amount">Отдаю</label>
                <div className="calc-row">
                  <input id="give-amount" type="text" inputMode="decimal" autoComplete="off" maxLength={18}
                    aria-describedby="calculation-note" aria-invalid={!validAmount && giveAmount !== ''}
                    className="calc-input" value={giveAmount}
                    onChange={(event) => {
                      if (/^[0-9\s]*([.,][0-9]*)?$/.test(event.target.value)) setGiveAmount(event.target.value);
                    }} />
                  <CurrencySelect value={giveCurrency} onChange={setGiveCurrency} label="Валюта, которую отдаёте" />
                </div>
              </div>
              <div className="calc-swap-row">
                <button type="button" className="calc-swap" onClick={handleSwap} aria-label="Поменять валюты местами">
                  <ArrowsDownUpIcon className="calc-swap-icon" />
                </button>
              </div>
              <div className="calc-field received-field">
                <label className="calc-label" htmlFor="get-amount">Получаю</label>
                <div className="calc-row">
                  <input id="get-amount" type="text" className="calc-input" value={getAmount} readOnly />
                  <CurrencySelect value={getCurrency} onChange={setGetCurrency} label="Валюта, которую получаете" />
                </div>
              </div>
              <div className="quick-amounts" role="group" aria-label="Быстрые суммы">
                {[1000, 5000, 10000].map(value => (
                  <button key={value} type="button" onClick={() => setGiveAmount(value)} aria-pressed={amount === value}>
                    {new Intl.NumberFormat('ru-RU').format(value)}
                  </button>
                ))}
              </div>
              <div className="calc-rate">
                <ArrowsDownUpIcon className="rate-icon" />
                <span>Курс: 1 {giveCurrency} ≈ {new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 8 }).format(effectiveRate)} {getCurrency}</span>
              </div>
              <a href={tgLink} target="_blank" rel="noopener noreferrer" className="cta-button">
                <TelegramIcon className="telegram-icon" />
                <span>Получить курс в Telegram</span>
              </a>
              <p className="calculation-note" id="calculation-note" role="status">
                {validAmount ? `${rateStatus}. Расчёт предварительный.` : 'Введите сумму больше нуля.'}
              </p>
            </section>
          </section>

          <section className="features" aria-label="Преимущества обмена">
            <div className="feature">
              <BoltIcon className="feature-icon" />
              <h2>Быстро</h2>
              <p>Обмен за 10 минут</p>
            </div>
            <div className="feature">
              <ShieldCheckIcon className="feature-icon" />
              <h2>Безопасно</h2>
              <p>Только личная встреча</p>
            </div>
            <div className="feature">
              <PercentIcon className="feature-icon" />
              <h2>Выгодно</h2>
              <p>Лучшие курсы в городе</p>
            </div>
          </section>
        </main>

        <footer className="footer">
          <div className="footer-grid">
            <div className="footer-col">
              <ClockIcon className="footer-icon" />
              <h2>24/7</h2>
              <p>Ежедневно,<br />без выходных</p>
            </div>
            <div className="footer-col">
              <ShieldCheckIcon className="footer-icon" />
              <h2>Безопасность</h2>
              <p>Переводы только<br />при личной встрече</p>
            </div>
            <a className="footer-col footer-contact" href={TG_URL} target="_blank" rel="noopener noreferrer">
              <TelegramIcon className="footer-icon" />
              <h2>Telegram <span aria-hidden="true">↗</span></h2>
              <p>Связаться<br />с менеджером</p>
            </a>
          </div>
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} {site.companyName}. Все права защищены.</p>
            <p className="footer-disclaimer">Информация на сайте не является публичной офертой. Курс уточняйте у менеджера.</p>
          </div>
        </footer>
      </div>
      {import.meta.env.DEV && <ThemePanel selected={themeName} onChange={setThemeName} />}
    </div>
  );
}

export default App;
