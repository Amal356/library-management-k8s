import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { listCategories, searchBooks } from '../services/books';
import { loansOf } from '../services/loans';
import { useSession } from '../session';
import { categoryName, count } from '../format';
import useRequest from '../useRequest';
import BookIndex from '../ui/BookIndex';
import { Empty, Failure, Loading } from '../ui/States';

// The filters are stored in the address, so Back and shared links keep them
export default function Catalogue() {
  const { user } = useSession();
  const [address, setAddress] = useSearchParams();
  const search = address.get('q') || '';
  const category = address.get('category') || '';
  const page = Number(address.get('page')) || 1;
  const [typed, setTyped] = useState(search);

  const go = (filters, options) => setAddress(
    Object.fromEntries(Object.entries({ q: search, category, ...filters }).filter(([, value]) => value)), options
  );

  useEffect(() => setTyped(search), [search]);
  useEffect(() => {
    const next = typed.trim();
    if (next === search) return undefined;
    const pause = setTimeout(() => go({ q: next }, { replace: true }), 300);
    return () => clearTimeout(pause);
  }); // restarted at each render: only the last keystroke triggers the search

  const categories = useRequest(listCategories, []);
  const mine = useRequest(() => loansOf(user.id, 'active'), [user.id]);
  const { data, error, reload } = useRequest(
    () => searchBooks({ search, category, page }), [search, category, page]
  );

  let results;
  if (error) results = <Failure title="Le catalogue ne répond pas" onRetry={reload} />;
  else if (!data) results = <Loading>Chargement du catalogue…</Loading>;
  else if (!data.books.length) {
    results = (
      <Empty title={search ? `Aucun livre pour « ${search} »` : 'Aucun livre dans cette catégorie'}
        text={search ? "Vérifiez l'orthographe, ou cherchez par auteur." : 'Choisissez une autre catégorie.'}>
        <button type="button" className="button" onClick={() => { setTyped(''); setAddress({}); }}>Voir tout le catalogue</button>
      </Empty>
    );
  } else {
    const { pages } = data.pagination;
    results = (
      <>
        <BookIndex books={data.books} borrowedIds={(mine.data || []).map((loan) => loan.book_id)} />
        {pages > 1 && (
          <nav className="pages" aria-label="Pages du catalogue">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button type="button" key={n} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`}
                onClick={() => { go({ page: n }); window.scrollTo(0, 0); }}>{n}</button>
            ))}
          </nav>
        )}
      </>
    );
  }

  return (
    <>
      <div className="heading">
        <h1>Catalogue</h1>
        {data && <p role="status">{count(data.pagination.total, 'livre')}</p>}
      </div>
      <div className="filters" role="search">
        <label className="entry">Titre, auteur ou ISBN
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </label>
        <label className="entry">Catégorie
          <select value={category} onChange={(e) => go({ category: e.target.value })}>
            <option value="">Toutes</option>
            {(categories.data || []).map(({ id, name }) => <option key={id} value={name}>{categoryName(name)}</option>)}
          </select>
        </label>
      </div>
      {results}
    </>
  );
}
