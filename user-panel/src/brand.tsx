import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ref, onValue } from 'firebase/database';
import { database } from './firebase';

/**
 * Everything the user sees as "brand" (name, logo, banners, games, payment logos)
 * comes from Firebase `app_config` + `payment_methods`, managed in admin.html.
 * No demo/default brand content is hardcoded here.
 */
export interface BrandInfo {
  name: string;
  logo: string;
  tagline: string;
  marquee: string;
  welcomeTitle: string;
  currency: string;
}
export interface BannerItem { id: string; url: string; link?: string; order: number }
export interface GameItem {
  id: string; name: string; image: string; tag: string; desc: string;
  market: '30s' | '1m' | '3m' | '5m'; active: boolean; order: number;
}
interface BrandCtx {
  brand: BrandInfo;
  banners: BannerItem[];
  games: GameItem[];
  payLogos: Record<string, string>;
  loaded: boolean;
}

const emptyBrand: BrandInfo = { name: '', logo: '', tagline: '', marquee: '', welcomeTitle: '', currency: '৳' };
const Ctx = createContext<BrandCtx>({ brand: emptyBrand, banners: [], games: [], payLogos: {}, loaded: false });

const toList = <T extends { order?: number }>(obj: any): (T & { id: string })[] =>
  obj && typeof obj === 'object'
    ? Object.keys(obj)
        .map((id) => ({ ...(obj[id] || {}), id }))
        .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
    : [];

export const BrandProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [brand, setBrand] = useState<BrandInfo>(emptyBrand);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [games, setGames] = useState<GameItem[]>([]);
  const [payLogos, setPayLogos] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const u1 = onValue(ref(database, 'app_config/brand'), (s) => {
      setBrand({ ...emptyBrand, ...(s.val() || {}) });
      setLoaded(true);
    });
    const u2 = onValue(ref(database, 'app_config/banners'), (s) =>
      setBanners(toList<BannerItem>(s.val()).filter((b) => !!b.url))
    );
    const u3 = onValue(ref(database, 'app_config/games'), (s) =>
      setGames(toList<GameItem>(s.val()).filter((g) => g.active !== false))
    );
    const u4 = onValue(ref(database, 'payment_methods'), (s) => {
      const out: Record<string, string> = {};
      const v = s.val() || {};
      Object.keys(v).forEach((k) => {
        if (v[k] && v[k].logoUrl) {
          out[k.toLowerCase()] = v[k].logoUrl;
        }
      });
      setPayLogos(out);
    });
    return () => { u1(); u2(); u3(); u4(); };
  }, []);

  // Tab title + favicon follow the admin-set brand
  useEffect(() => {
    if (brand.name) document.title = brand.name;
    if (brand.logo) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = brand.logo;
    }
  }, [brand.name, brand.logo]);

  const value = useMemo(() => ({ brand, banners, games, payLogos, loaded }), [brand, banners, games, payLogos, loaded]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useBrand = () => useContext(Ctx);

/** Brand logo from admin panel; if none set, shows the first letter of the brand name. */
export const BrandLogo: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { brand } = useBrand();
  if (brand.logo) return <img src={brand.logo} alt={brand.name} className={className} />;
  return (
    <span className={`inline-flex items-center justify-center font-black text-amber-400 ${className}`}>
      {(brand.name || '•').charAt(0).toUpperCase()}
    </span>
  );
};

/** Payment method logo set from admin panel (Payment Control). Falls back to a letter badge. */
export const PayLogo: React.FC<{ method: string; className?: string }> = ({ method, className = '' }) => {
  const { payLogos } = useBrand();
  const url = payLogos[(method || '').toLowerCase()];
  if (url) return <img src={url} alt={method} className={className} />;
  return (
    <span className={`inline-flex items-center justify-center font-black text-gray-300 bg-white/10 ${className}`}>
      {(method || '?').slice(0, 2)}
    </span>
  );
};
