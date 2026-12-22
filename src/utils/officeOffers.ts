import { absoluteUrl } from '@utils/seo';

interface OfficeRecord {
  available: boolean;
  area: number;
  floor: number;
  totalPrice: number;
  buildingSlug: string;
  buildingName: string;
  address: string;
}

/**
 * ItemList of Offer/OfficeSpace for the currently available offices.
 * Used by /arenda/ and by each building's own listing (scoped with `slug`),
 * so every listing page carries structured data matching its visible rows.
 */
export function officeOffersJsonLd(
  offices: OfficeRecord[],
  { locale = 'ru', slug }: { locale?: string; slug?: string } = {}
) {
  const isEn = locale === 'en';
  const available = offices.filter((o) => o.available && (!slug || o.buildingSlug === slug));
  if (available.length === 0) return undefined;

  const scopeName = slug
    ? available[0].buildingName
    : isEn
      ? 'Elizarovskaya metro'
      : 'м. Елизаровская';

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: isEn ? `Available offices — ${scopeName}` : `Свободные офисы — ${scopeName}`,
    itemListElement: available.map((o, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Offer',
        name: isEn
          ? `Office ${o.area} m², floor ${o.floor}, ${o.buildingSlug === 'anm' ? 'Business Center ANM' : 'Business Loft Fidel'}`
          : `Офис ${String(o.area).replace('.', ',')} м², ${o.floor} этаж, ${o.buildingName}`,
        url: absoluteUrl(`${isEn ? '/en' : ''}/buildings/${o.buildingSlug}/offices/`),
        businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
        availability: 'https://schema.org/InStock',
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: o.totalPrice,
          priceCurrency: 'RUB',
          unitText: isEn ? 'month' : 'месяц',
          unitCode: 'MON',
        },
        seller: { '@id': `${absoluteUrl('/')}#organization` },
        itemOffered: {
          '@type': 'OfficeSpace',
          floorSize: { '@type': 'QuantitativeValue', value: o.area, unitCode: 'MTK' },
          address: {
            '@type': 'PostalAddress',
            streetAddress: isEn
              ? 'Pr. Obukhovskoy Oborony, 70' + (o.buildingSlug === 'anm' ? ' bldg. 2' : '')
              : o.address,
            addressLocality: isEn ? 'Saint Petersburg' : 'Санкт-Петербург',
            addressCountry: 'RU',
          },
        },
      },
    })),
  };
}
