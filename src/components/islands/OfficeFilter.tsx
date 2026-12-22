import React, { useState, useEffect, useMemo } from 'react';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';
import { withBase } from '@utils/withBase';

interface Office {
  id: string;
  buildingSlug: string;
  buildingName: string;
  area: number;
  floor: number;
  class: string;
  type: 'cabinet' | 'open-space';
  address: string;
  pricePerSqm: number;
  totalPrice: number;
  photos: string[];
  available: boolean;
  description?: string;
  descriptionEn?: string;
  features?: string[];
  featuresEn?: string[];
  ceilingHeight?: number;
  leaseTerms?: {
    minTerm?: string;
    minTermEn?: string;
    deposit?: string;
    depositEn?: string;
    includes?: string[];
    includesEn?: string[];
    extra?: string[];
    extraEn?: string[];
  };
}

interface TypicalOffice {
  label: string;
  planImage: string;
  area: string;
  buildingClass: string;
  type: string;
  pricePerSqm: string;
  href: string;
}

interface OfficeFilterProps {
  buildingSlug?: string;
  contactPhone?: string;
  contactEmail?: string;
  typicalOffices?: TypicalOffice[];
  locale?: string;
  /** When this building has no offices, suggest checking the other building */
  otherBuildingName?: string;
  otherBuildingOfficesUrl?: string;
  /** Offices baked in at build time so listings are in the static HTML (SEO); refreshed from offices.json on the client */
  initialOffices?: Office[];
  /** Every business centre, so the switcher can show one with no free spaces as a disabled "0".
   *  `href` turns the switcher into links — used on the per-building listings, where
   *  switching centre means navigating to that centre's page. */
  buildings?: { slug: string; name: string; href?: string }[];
  /** Target of the "All" chip when the switcher is in link mode (the /arenda/ listing) */
  allOfficesUrl?: string;
}

/** Copies the leasing address to the clipboard — for people who write from
 *  webmail rather than a desktop mail client. */
function CopyEmail({ email, isEn, tone }: { email: string; isEn: boolean; tone?: 'light' }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      className={`copy-mail${tone === 'light' ? ' copy-mail--light' : ''}${copied ? ' is-copied' : ''}`}
      onClick={copy}
      aria-live="polite"
    >
      {copied
        ? (isEn ? 'Address copied' : 'Адрес скопирован')
        : (isEn ? `Copy ${email}` : `Скопировать ${email}`)}
    </button>
  );
}

function scopeOffices(data: Office[], buildingSlug?: string): Office[] {
  const available = data.filter((o) => o.available);
  return buildingSlug ? available.filter((o) => o.buildingSlug === buildingSlug) : available;
}

function rangeOf(list: Office[], key: 'area' | 'pricePerSqm', fallback: [number, number]): [number, number] {
  if (list.length === 0) return fallback;
  const values = list.map((o) => o[key]);
  return [Math.min(...values), Math.max(...values)];
}

function formatNumber(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export default function OfficeFilter({
  buildingSlug,
  contactPhone = '+7 (812) 336-55-64',
  contactEmail = 'arenda@ukanm.ru',
  typicalOffices = [],
  locale = 'ru',
  otherBuildingName,
  otherBuildingOfficesUrl,
  initialOffices,
  buildings = [],
  allOfficesUrl,
}: OfficeFilterProps) {
  const isEn = locale === 'en';
  const officesDataUrl = withBase('/data/offices.json');

  const initialScoped = initialOffices ? scopeOffices(initialOffices, buildingSlug) : [];
  const [initAreaMin, initAreaMax] = rangeOf(initialScoped, 'area', [0, 1000]);
  const [initPriceMin, initPriceMax] = rangeOf(initialScoped, 'pricePerSqm', [0, 5000]);

  const [offices, setOffices] = useState<Office[]>(initialScoped);
  /** Every free office across both centres — the switcher counts come from here,
   *  so a scoped page can still say how many are free at the other centre. */
  const [allOffices, setAllOffices] = useState<Office[]>(
    initialOffices ? scopeOffices(initialOffices) : []
  );
  const [loading, setLoading] = useState(!initialOffices);

  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');
  const [selectedFloors, setSelectedFloors] = useState<number[]>([]);
  const [areaMin, setAreaMin] = useState<number>(initAreaMin);
  const [areaMax, setAreaMax] = useState<number>(initAreaMax);
  const [priceMin, setPriceMin] = useState<number>(initPriceMin);
  const [priceMax, setPriceMax] = useState<number>(initPriceMax);
  const [selectedType, setSelectedType] = useState<string>('all');

  // For multi-office browsing: current index for arrow navigation
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    fetch(officesDataUrl)
      .then((res) => res.json())
      .then((data: Office[]) => {
        const scoped = scopeOffices(data, buildingSlug);
        setOffices(scoped);
        setAllOffices(scopeOffices(data));

        if (scoped.length > 0) {
          const [aMin, aMax] = rangeOf(scoped, 'area', [0, 1000]);
          const [pMin, pMax] = rangeOf(scoped, 'pricePerSqm', [0, 5000]);
          setAreaMin(aMin);
          setAreaMax(aMax);
          setPriceMin(pMin);
          setPriceMax(pMax);
        }

        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [buildingSlug, officesDataUrl]);

  const buildingOptions = useMemo(() => {
    const slugs = [...new Set(offices.map((o) => o.buildingSlug))];
    return slugs.map((slug) => ({
      slug,
      name: offices.find((o) => o.buildingSlug === slug)?.buildingName || slug,
    }));
  }, [offices]);

  const floorOptions = useMemo(() => {
    return [...new Set(offices.map((o) => o.floor))].sort((a, b) => a - b);
  }, [offices]);

  const dataAreaMin = useMemo(() => offices.length > 0 ? Math.min(...offices.map((o) => o.area)) : 0, [offices]);
  const dataAreaMax = useMemo(() => offices.length > 0 ? Math.max(...offices.map((o) => o.area)) : 1000, [offices]);
  const dataPriceMin = useMemo(() => offices.length > 0 ? Math.min(...offices.map((o) => o.pricePerSqm)) : 0, [offices]);
  const dataPriceMax = useMemo(() => offices.length > 0 ? Math.max(...offices.map((o) => o.pricePerSqm)) : 5000, [offices]);

  const filteredOffices = useMemo(() => {
    return offices.filter((o) => {
      if (selectedBuilding !== 'all' && o.buildingSlug !== selectedBuilding) return false;
      if (selectedFloors.length > 0 && !selectedFloors.includes(o.floor)) return false;
      if (o.area < areaMin || o.area > areaMax) return false;
      if (o.pricePerSqm < priceMin || o.pricePerSqm > priceMax) return false;
      if (selectedType !== 'all' && o.type !== selectedType) return false;
      return true;
    });
  }, [offices, selectedBuilding, selectedFloors, areaMin, areaMax, priceMin, priceMax, selectedType]);

  const toggleFloor = (floor: number) => {
    setSelectedFloors((prev) =>
      prev.includes(floor) ? prev.filter((f) => f !== floor) : [...prev, floor]
    );
  };

  if (loading) {
    return <div className="office-filter__loading">{isEn ? 'Loading offices...' : 'Загрузка предложений...'}</div>;
  }

  // ─── Switcher data: every business centre, with its number of free spaces ───
  const countSource = allOffices.length ? allOffices : offices;
  const counts = new Map<string, number>();
  countSource.forEach((o) => counts.set(o.buildingSlug, (counts.get(o.buildingSlug) ?? 0) + 1));

  const centres = (buildings.length
    ? buildings
    : [...new Map(countSource.map((o) => [o.buildingSlug, { slug: o.buildingSlug, name: o.buildingName }])).values()]
  ).map((b) => ({ ...b, count: counts.get(b.slug) ?? 0 }));

  const linkMode = Boolean(buildingSlug && allOfficesUrl && centres.some((c) => c.href));
  const allCount = countSource.length;

  const telHref = `tel:${contactPhone.replace(/[\s()-]/g, '')}`;

  const switcherLabel = isEn ? 'Business centre' : 'Бизнес-центр';
  const noneLabel = isEn ? 'No free spaces at the moment' : 'Сейчас свободных помещений нет';

  /* Scoped page: the chips navigate between the two centres and the full listing. */
  const linkSwitcher = linkMode ? (
    <div className="office-browse__switch" role="group" aria-label={switcherLabel}>
      <a className="office-browse__chip" href={allOfficesUrl}>
        {isEn ? 'All' : 'Все'}<span className="office-browse__chip-count">{allCount}</span>
      </a>
      {centres.map((b) => {
        const isCurrent = b.slug === buildingSlug;
        const label = (
          <>{b.name}<span className="office-browse__chip-count">{b.count}</span></>
        );
        if (isCurrent) {
          return (
            <span key={b.slug} className="office-browse__chip is-active" aria-current="page">{label}</span>
          );
        }
        if (b.count === 0 || !b.href) {
          return (
            <span key={b.slug} className="office-browse__chip is-disabled" title={noneLabel}>{label}</span>
          );
        }
        return (
          <a key={b.slug} className="office-browse__chip" href={b.href}>{label}</a>
        );
      })}
    </div>
  ) : null;

  const switcher = linkMode ? linkSwitcher : (!buildingSlug && centres.length > 1) ? (
    <div className="office-browse__switch" role="group" aria-label={isEn ? 'Business centre' : 'Бизнес-центр'}>
      <button
        type="button"
        className={`office-browse__chip${selectedBuilding === 'all' && offices.length > 0 ? ' is-active' : ''}`}
        onClick={() => { setSelectedBuilding('all'); setCurrentIndex(0); }}
        disabled={offices.length === 0}
      >
        {isEn ? 'All' : 'Все'}<span className="office-browse__chip-count">{offices.length}</span>
      </button>
      {centres.map((b) => (
        <button
          key={b.slug}
          type="button"
          className={`office-browse__chip${selectedBuilding === b.slug ? ' is-active' : ''}`}
          onClick={() => { setSelectedBuilding(b.slug); setCurrentIndex(0); }}
          disabled={b.count === 0}
          title={b.count === 0 ? noneLabel : undefined}
        >
          {b.name}<span className="office-browse__chip-count">{b.count}</span>
        </button>
      ))}
    </div>
  ) : null;

  // ─── Nothing free here (or anywhere) ───
  if (offices.length === 0) {
    /* On a page scoped to one centre, the other centre may still have space —
       then the note points there instead of saying everything is let. */
    const elsewhere = linkMode ? centres.find((c) => c.slug !== buildingSlug && c.count > 0 && c.href) : undefined;
    return (
      <div className="office-filter">
        <div className="office-browse">{switcher}</div>
        <div className="office-note">
          <h2 className="office-note__title">
            {elsewhere
              ? (isEn ? 'No free spaces in this building right now' : 'В этом здании сейчас нет свободных помещений')
              : (isEn ? 'All spaces are currently let' : 'Сейчас все помещения заняты')}
          </h2>
          {/* The waiting-list sentence always stands; the pointer to the other
              building is added only when that building actually has space. */}
          <p className="office-note__text">
            {isEn
              ? 'You can call the leasing department and we will add you to the waiting list for this building.'
              : 'Вы можете позвонить в коммерческий отдел — внесём вас в лист ожидания по этому зданию.'}
            {elsewhere && (isEn
              ? ` There ${elsewhere.count === 1 ? 'is also a space' : 'are also spaces'} available in the neighbouring building.`
              : ` Также предлагаем рассмотреть ${elsewhere.count === 1 ? 'свободное помещение' : 'свободные помещения'} в соседнем здании.`)}
          </p>
          {elsewhere && (
            <a className="btn btn--primary office-note__cta" href={elsewhere.href}>
              {isEn ? `See spaces in ${elsewhere.name}` : `Смотреть помещения в ${elsewhere.name}`}
            </a>
          )}
          <div className="office-note__contacts">
            <a href={telHref} className="office-note__phone">{contactPhone}</a>
            <a href={`mailto:${contactEmail}`} className="office-note__email">{contactEmail}</a>
          </div>
        </div>
      </div>
    );
  }

  // ─── Browse: switcher (+ list when there is more than one space) + the sheet ───
  const visible = filteredOffices;
  const current = visible[Math.min(currentIndex, visible.length - 1)] ?? visible[0];
  const showList = visible.length > 1;

  const select = (i: number) => {
    setCurrentIndex(i);
    if (typeof document !== 'undefined') {
      const el = document.getElementById('office-sheet');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="office-filter">
      <div className="office-browse">
        {switcher}

        {showList && (
          <div className="office-browse__list" role="list">
            <div className="office-browse__head" aria-hidden="true">
              <span>{isEn ? 'Space' : 'Помещение'}</span>
              <span>{isEn ? 'Area' : 'Площадь'}</span>
              <span>{isEn ? 'Floor' : 'Этаж'}</span>
              <span>{isEn ? 'Layout' : 'Планировка'}</span>
              <span>{isEn ? 'Rate' : 'Ставка'}</span>
              <span>{isEn ? 'Per month' : 'В месяц'}</span>
            </div>
            {visible.map((o, i) => (
              <button
                key={o.id}
                type="button"
                role="listitem"
                className={`office-browse__row${current && o.id === current.id ? ' is-active' : ''}`}
                onClick={() => select(i)}
                aria-current={current && o.id === current.id ? 'true' : undefined}
              >
                <span className="office-browse__cell office-browse__cell--name">
                  <span className="office-browse__office">
                    {isEn ? `Office ${o.id.split('-').pop()}` : `Офис №${o.id.split('-').pop()}`}
                  </span>
                  <span className="office-browse__building">{o.buildingName}</span>
                </span>
                <span className="office-browse__cell">
                  <span className="office-browse__mob-label">{isEn ? 'Area' : 'Площадь'}</span>
                  {String(o.area).replace('.', isEn ? '.' : ',')} {isEn ? 'm²' : 'м²'}
                </span>
                <span className="office-browse__cell">
                  <span className="office-browse__mob-label">{isEn ? 'Floor' : 'Этаж'}</span>
                  {o.floor}
                </span>
                <span className="office-browse__cell">
                  <span className="office-browse__mob-label">{isEn ? 'Layout' : 'Планировка'}</span>
                  {o.type === 'cabinet' ? (isEn ? 'Private office' : 'Кабинетная') : 'Open space'}
                </span>
                <span className="office-browse__cell">
                  <span className="office-browse__mob-label">{isEn ? 'Rate' : 'Ставка'}</span>
                  {formatNumber(o.pricePerSqm)} ₽/{isEn ? 'm²' : 'м²'}
                </span>
                <span className="office-browse__cell office-browse__cell--price">
                  <span className="office-browse__mob-label">{isEn ? 'Per month' : 'В месяц'}</span>
                  {formatNumber(o.totalPrice)} ₽
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {current && (
        <div id="office-sheet" className="office-browse__sheet">
          <OfficeDetailView
            office={current}
            isEn={isEn}
            contactPhone={contactPhone}
            contactEmail={contactEmail}
          />
        </div>
      )}
    </div>
  );
}




// ─── Reusable detail view for a single office (used in both single and tab modes) ───
function OfficeDetailView({
  office,
  isEn,
  contactPhone,
  contactEmail,
}: {
  office: Office;
  isEn: boolean;
  contactPhone: string;
  contactEmail: string;
}) {
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  const number = office.id.split('-').pop() ?? office.id;
  const buildingName = isEn
    ? (office.buildingSlug === 'anm' ? 'Business Center ANM' : 'Business Loft Fidel')
    : office.buildingName;
  const address = isEn
    ? (office.buildingSlug === 'anm' ? 'Obukhovskoy Oborony Ave. 70, bldg. 2' : 'Obukhovskoy Oborony Ave. 70')
    : office.address;
  const title = isEn ? `Office ${number}` : `Офис №${number}`;
  const typeLabel = office.type === 'cabinet'
    ? (isEn ? 'Private offices' : 'Кабинетная')
    : (isEn ? 'Open space' : 'Open space');
  const description = isEn ? office.descriptionEn : office.description;
  const features = isEn ? office.featuresEn : office.features;
  const terms = office.leaseTerms;
  const minTerm = isEn ? terms?.minTermEn : terms?.minTerm;
  const deposit = isEn ? terms?.depositEn : terms?.deposit;
  const includes = isEn ? terms?.includesEn : terms?.includes;
  const extra = isEn ? terms?.extraEn : terms?.extra;
  const area = String(office.area).replace('.', isEn ? '.' : ',');
  const sqm = isEn ? 'm²' : 'м²';

  // Photos first, floor plan last (like a presentation sheet)
  const isPlan = (p: string) => /plan/i.test(p);
  const photos = [...office.photos.filter((p) => !isPlan(p)), ...office.photos.filter(isPlan)];
  const planIndex = photos.findIndex(isPlan);
  /* The mosaic shows photographs only — the floor plan has its own place in
     the terms band below, and showing it twice read as a duplicate. */
  const gallery = photos.filter((p) => !isPlan(p));
  const tiles = gallery.slice(0, 6);
  const hiddenCount = gallery.length - tiles.length;

  const specs: { label: string; value: string }[] = [
    { label: isEn ? 'Area, m²' : 'Площадь, м²', value: area },
    { label: isEn ? 'Rent per month' : 'Цена за месяц', value: `${formatNumber(office.totalPrice)} ₽` },
    { label: isEn ? 'Floor' : 'Этаж', value: String(office.floor) },
    { label: isEn ? 'Layout' : 'Планировка', value: typeLabel },
    { label: isEn ? 'Class' : 'Класс', value: office.class },
    ...(office.ceilingHeight ? [{ label: isEn ? 'Ceiling height' : 'Высота потолков', value: `${String(office.ceilingHeight).replace('.', isEn ? '.' : ',')} ${isEn ? 'm' : 'м'}` }] : []),
    { label: isEn ? `Rate per ${sqm}` : `Ставка за ${sqm}`, value: `${formatNumber(office.pricePerSqm)} ₽` },
    ...(minTerm ? [{ label: isEn ? 'Lease term' : 'Срок аренды', value: minTerm }] : []),
    ...(deposit ? [{ label: isEn ? 'Security deposit' : 'Обеспечительный платёж', value: deposit }] : []),
  ];

  const subject = encodeURIComponent(isEn
    ? `Viewing request: ${title}, ${buildingName}`
    : `Запрос на просмотр: ${title}, ${buildingName}`);
  /* The letter opens already written: the visitor only adds their name and
     presses send — no form, no data collected on our side. */
  const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
  const body = encodeURIComponent(isEn
    ? `Good afternoon,\n\nI am interested in ${title} in ${buildingName} (${office.area} m², floor ${office.floor}).\nPlease let me know when a viewing would be possible.\n\n${pageUrl}\n\n--\nName:\nCompany:\nPhone:`
    : `Добрый день!\n\nИнтересует ${title} в ${buildingName} (${office.area} м², этаж ${office.floor}).\nПодскажите, когда можно посмотреть помещение.\n\n${pageUrl}\n\n--\nИмя:\nКомпания:\nТелефон:`);
  const mailHref = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
  const telHref = `tel:${contactPhone.replace(/[\s()-]/g, '')}`;

  return (
    <article className="office-detail">
      <header className="office-detail__head">
        <div>
          <p className="office-detail__eyebrow">
            <span className="office-detail__status">{isEn ? 'Available' : 'Свободно'}</span>
            <span>{buildingName}</span>
            <span aria-hidden="true">·</span>
            <span>{address}</span>
          </p>
          <h2 className="office-detail__title">{title}</h2>
        </div>
      </header>

      <div className="office-detail__layout">
        <div className="office-detail__info">
          <dl className="office-detail__specs">
            {specs.map((s) => (
              <div key={s.label} className="office-detail__spec">
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>

          {description && <p className="office-detail__description">{description}</p>}

          {features && features.length > 0 && (
            <ul className="office-detail__features">
              {features.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          )}

        </div>

        <div className="office-detail__media">
          {tiles.length > 0 ? (
            <div className={`office-detail__mosaic office-detail__mosaic--${Math.min(tiles.length, 6)}`}>
              {tiles.map((p, i) => (
                <button
                  key={p}
                  type="button"
                  className={`office-detail__tile${isPlan(p) ? ' office-detail__tile--plan' : ''}`}
                  onClick={() => setLightboxIndex(i)}
                  aria-label={`${isEn ? 'Open photo' : 'Открыть фото'} ${i + 1}`}
                >
                  <img
                    src={withBase(p)}
                    alt={`${title}, ${buildingName} — ${isPlan(p) ? (isEn ? 'floor plan' : 'планировка') : `${isEn ? 'photo' : 'фото'} ${i + 1}`}`}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                  {i === tiles.length - 1 && hiddenCount > 0 && (
                    <span className="office-detail__more">+{hiddenCount}</span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="office-detail__placeholder">
              <span>{isEn ? 'Photos coming soon' : 'Фото скоро появятся'}</span>
            </div>
          )}
        </div>
      </div>

      {(includes?.length || extra?.length || planIndex >= 0) ? (
        <div className="office-detail__terms-band">
          {includes && includes.length > 0 && (
            <div className="office-detail__term">
              <dt>{isEn ? 'Included in the rent' : 'Включено в стоимость'}</dt>
              <dd>{includes.join(', ')}</dd>
            </div>
          )}
          {extra && extra.length > 0 && (
            <div className="office-detail__term">
              <dt>{isEn ? 'Paid separately' : 'Оплачивается отдельно'}</dt>
              <dd>{extra.join(', ')}</dd>
            </div>
          )}
          {planIndex >= 0 && (
            <div className="office-detail__term office-detail__term--doc">
              <dt>{isEn ? 'Floor plan' : 'Планировка'}</dt>
              <dd>
                {/* A thumbnail carries far more at the moment of decision than a text link */}
                <button type="button" className="office-detail__plan" onClick={() => setLightboxIndex(planIndex)}>
                  <span className="office-detail__plan-thumb">
                    <img
                      src={withBase(photos[planIndex])}
                      alt={isEn ? `Floor plan of ${title}` : `Планировка ${title}`}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="office-detail__plan-label">
                    {isEn ? 'Open the plan' : 'Открыть планировку'}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                      <path d="M4 4h16v16H4z" /><path d="M4 12h9v8M13 4v5h7" />
                    </svg>
                  </span>
                </button>
              </dd>
            </div>
          )}
        </div>
      ) : null}

      <footer className="office-detail__cta">
        <div className="office-detail__price">
          <span className="office-detail__price-label">{isEn ? 'Monthly rent' : 'Аренда в месяц'}</span>
          <span className="office-detail__price-value">{formatNumber(office.totalPrice)} ₽</span>
          <span className="office-detail__price-note">
            {formatNumber(office.pricePerSqm)} ₽/{sqm} · {isEn ? 'direct lease from the owner' : 'прямая аренда от собственника'}
          </span>
        </div>
        <div className="office-detail__actions">
          <a href={telHref} className="office-detail__phone">{contactPhone}</a>
          <div className="office-detail__mail">
            <a href={mailHref} className="btn btn--primary btn--wide">{isEn ? 'Write about this office' : 'Написать об этом офисе'}</a>
            <CopyEmail email={contactEmail} isEn={isEn} />
          </div>
        </div>
      </footer>

      <Lightbox
        open={lightboxIndex >= 0}
        close={() => setLightboxIndex(-1)}
        index={Math.max(lightboxIndex, 0)}
        slides={photos.map((p) => ({ src: withBase(p) }))}
        controller={{ closeOnBackdropClick: true }}
      />
    </article>
  );
}
