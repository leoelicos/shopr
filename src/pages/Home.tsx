import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDeferredValue, useEffect, useId, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Icon } from '../components/Icon';
import { PageTitle } from '../components/PageTitle';
import { ProductCard } from '../components/ProductCard';
import { ErrorNotice, Loading } from '../components/Status';
import type { ProductSort } from '../gql/graphql';
import { plural } from '../lib/format';
import { gql } from '../lib/graphql';
import { CategoriesDocument, ProductsDocument } from '../lib/queries';
import { announce } from '../store/announcer';
import './Home.css';

const SORTS: Array<{ value: ProductSort; label: string }> = [
  { value: 'FEATURED', label: 'Featured' },
  { value: 'PRICE_ASC', label: 'Price: low to high' },
  { value: 'PRICE_DESC', label: 'Price: high to low' },
  { value: 'NAME', label: 'Name: A to Z' },
];
const isSort = (v: string | null): v is ProductSort => SORTS.some((s) => s.value === v);

function useCatalogParams() {
  const [params, setParams] = useSearchParams();
  const sortParam = params.get('sort');
  const state = {
    category: params.get('category') ?? '',
    search: params.get('q') ?? '',
    sort: isSort(sortParam) ? sortParam : ('FEATURED' as ProductSort),
    inStockOnly: params.get('stock') === '1',
  };
  /** Filters live in the URL: shareable, bookmarkable and Back-button friendly. */
  const update = (patch: Partial<typeof state>) => {
    const next = { ...state, ...patch };
    const p = new URLSearchParams();
    if (next.category) p.set('category', next.category);
    if (next.search) p.set('q', next.search);
    if (next.sort !== 'FEATURED') p.set('sort', next.sort);
    if (next.inStockOnly) p.set('stock', '1');
    setParams(p, { replace: true, preventScrollReset: true });
  };
  return [state, update] as const;
}

function Hero() {
  return (
    <section className="hero">
      <div className="container hero-inner">
        <p className="eyebrow rise">Snacks · Home · Gadgets · Books · Toys</p>
        <PageTitle title="Small things, fast" className="hero-title rise">
          Small things,
          <br />
          <span className="hero-accent">fast.</span>
        </PageTitle>
        <p className="hero-lede rise" style={{ '--i': 2 } as React.CSSProperties}>
          A tiny, honest shop. Twelve good things, real stock levels, free shipping and a checkout that takes
          seconds.
        </p>
        <div className="actions rise" style={{ '--i': 3 } as React.CSSProperties}>
          <a href="#catalog" className="btn btn-primary btn-lg">
            Browse the shop <Icon name="arrow" />
          </a>
          <Link to="/signup" className="btn btn-lg">
            Create an account
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [filters, update] = useCatalogParams();
  const searchId = useId();
  const sortId = useId();
  const deferredSearch = useDeferredValue(filters.search);

  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await gql(CategoriesDocument)).categories,
    staleTime: Infinity,
  });

  const filter = {
    category: filters.category || null,
    search: deferredSearch.trim() || null,
    sort: filters.sort,
    inStockOnly: filters.inStockOnly,
  };
  const products = useQuery({
    queryKey: ['products', filter],
    queryFn: async () => (await gql(ProductsDocument, { filter })).products,
    placeholderData: keepPreviousData,
  });

  // Announce result counts after the user changes filters (not on first load).
  const count = products.data?.length;
  const settled = !products.isPlaceholderData && count !== undefined;
  const firstAnnounce = useRef(true);
  useEffect(() => {
    if (!settled) return;
    if (firstAnnounce.current) {
      firstAnnounce.current = false;
      return;
    }
    const t = setTimeout(() => announce(`${plural(count, 'product')} shown.`), 400);
    return () => clearTimeout(t);
  }, [settled, count, filter.category, filter.search, filter.sort, filter.inStockOnly]);

  const activeCategory = categories.data?.find((c) => c.slug === filters.category);
  const hasFilters = Boolean(filters.category || filters.search || filters.inStockOnly);

  return (
    <>
      <Hero />
      <section id="catalog" className="container catalog" aria-labelledby="catalog-title">
        <div className="catalog-head">
          <h2 id="catalog-title" className="section-title">
            {activeCategory ? activeCategory.name : 'Everything'}
          </h2>
          <p className="catalog-count mono" aria-hidden={!settled}>
            {count !== undefined && plural(count, 'product')}
          </p>
        </div>

        <search className="filters" aria-label="Filter products">
          <form className="filters-form" onSubmit={(e) => e.preventDefault()}>
            <div className="field field-search">
              <label htmlFor={searchId}>Search</label>
              <div className="input-icon">
                <Icon name="search" size={18} />
                <input
                  id={searchId}
                  type="search"
                  name="q"
                  value={filters.search}
                  onChange={(e) => update({ search: e.target.value })}
                  placeholder="Try “coffee”"
                  autoComplete="off"
                  enterKeyHint="search"
                  maxLength={80}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor={sortId}>Sort by</label>
              <select
                id={sortId}
                value={filters.sort}
                onChange={(e) => update({ sort: e.target.value as ProductSort })}
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="check">
              <input
                type="checkbox"
                checked={filters.inStockOnly}
                onChange={(e) => update({ inStockOnly: e.target.checked })}
              />
              In stock only
            </label>

            <fieldset className="chips">
              <legend>Category</legend>
              <label className="chip">
                <input
                  type="radio"
                  name="category"
                  value=""
                  checked={filters.category === ''}
                  onChange={() => update({ category: '' })}
                />
                All
              </label>
              {categories.data?.map((c) => (
                <label className="chip" key={c.id}>
                  <input
                    type="radio"
                    name="category"
                    value={c.slug}
                    checked={filters.category === c.slug}
                    onChange={() => update({ category: c.slug })}
                  />
                  {c.name}
                </label>
              ))}
            </fieldset>
          </form>
        </search>

        {products.isPending ? (
          <Loading label="Loading products…" />
        ) : products.error ? (
          <ErrorNotice error={products.error} onRetry={() => void products.refetch()} />
        ) : products.data.length === 0 ? (
          <div className="empty">
            <Icon name="search" size={40} />
            <p>Nothing matches those filters.</p>
            {hasFilters && (
              <button
                type="button"
                className="btn"
                onClick={() => update({ category: '', search: '', inStockOnly: false })}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className="grid" aria-busy={products.isPlaceholderData} aria-label="Products">
            {products.data.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} index={i} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
