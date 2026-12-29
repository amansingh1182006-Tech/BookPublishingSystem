(function () {
    const { useState, useMemo, useEffect } = React;

    const DEFAULT_COVER = '/images/default-cover.png';

    function safeStr(v) {
        return (v == null ? '' : String(v)).trim();
    }

    function normalizeBook(b, idx, getBookAuthorName, getBookCategoryName) {
        const id = b?.id ?? b?.Id ?? b?.itemNo ?? b?.ItemNo ?? `book-${idx}`;
        const title = safeStr(b?.itemName ?? b?.ItemName ?? b?.title ?? 'Untitled Edition');
        const author = safeStr(
            (typeof getBookAuthorName === 'function' ? getBookAuthorName(b) : '') ||
            b?.authorName || b?.AuthorName || b?.author || 'B. Jain Editorial'
        );
        const category = safeStr(
            (typeof getBookCategoryName === 'function' ? getBookCategoryName(b) : '') ||
            b?.categoryName || b?.CategoryName || b?.category || 'General'
        );
        const subcategory = safeStr(
            b?.subCategoryName || b?.SubCategoryName || b?.subcategory || b?.subCategory || ''
        );
        const language = safeStr(b?.languageName || b?.LanguageName || b?.language || 'English') || 'English';
        const cover = safeStr(b?.image || b?.Image || b?.coverImage || DEFAULT_COVER) || DEFAULT_COVER;
        const price = Number(b?.price ?? b?.Price ?? b?.salePrice ?? 0);
        const isFree = Boolean(
            b?.isFree || b?.IsFree || b?.free ||
            String(b?.accessType || b?.AccessType || '').toLowerCase() === 'free' ||
            price === 0
        );
        const createdAt = Date.parse(b?.createdAt || b?.CreatedAt || b?.publishedDate || '') || 0;
        const popularity = Number(b?.readCount ?? b?.ReadCount ?? b?.views ?? b?.Views ?? 0) || (10000 - idx);

        return { raw: b, id, title, author, category, subcategory, language, cover, isFree, createdAt, popularity, idx };
    }

    function CategoryBooksPage({
        categoryName = 'All',
        storeBooks = [],
        categoriesList = [],
        getBookAuthorName,
        getBookCategoryName,
        handleOpenBookDetail,
        handleReadAccess,
        openSubscriptionPlansFullScreen,
        onSelectCategory,
        hasActiveSubscription = false,
        onBackHome
    }) {
        const activeCategory = safeStr(categoryName) || 'All';

        const [selectedSubcategories, setSelectedSubcategories] = useState([]);
        const [selectedAuthors, setSelectedAuthors] = useState([]);
        const [authorSearch, setAuthorSearch] = useState('');
        const [showAllAuthors, setShowAllAuthors] = useState(false);
        const [accessType, setAccessType] = useState('all'); // all | free | premium
        const [languageFilter, setLanguageFilter] = useState('All'); // All | English | Hindi | Other
        const [sortBy, setSortBy] = useState('relevance'); // relevance | newest | title | author | popular
        const [viewMode, setViewMode] = useState('grid'); // grid | list
        const [currentPage, setCurrentPage] = useState(1);

        const [openSections, setOpenSections] = useState({
            subcategories: true,
            authors: true,
            access: true,
            language: true,
            sort: true
        });

        const pageSize = viewMode === 'grid' ? 12 : 10;

        useEffect(() => {
            setSelectedSubcategories([]);
            setSelectedAuthors([]);
            setAuthorSearch('');
            setAccessType('all');
            setLanguageFilter('All');
            setSortBy('relevance');
            setCurrentPage(1);
        }, [activeCategory]);

        const normalizedAll = useMemo(() => {
            const list = Array.isArray(storeBooks) ? storeBooks : [];
            return list.map((b, i) => normalizeBook(b, i, getBookAuthorName, getBookCategoryName));
        }, [storeBooks, getBookAuthorName, getBookCategoryName]);

        // Strict category match (user ne jo category click ki hai sirf wahi)
        const categoryBooks = useMemo(() => {
            if (!activeCategory || activeCategory.toLowerCase() === 'all') return normalizedAll;
            const target = activeCategory.toLowerCase();
            return normalizedAll.filter(bk => {
                const cat = bk.category.toLowerCase();
                const rawCode = safeStr(bk.raw?.categoryCode || bk.raw?.CategoryCode).toLowerCase();
                return cat === target || cat.includes(target) || (rawCode && rawCode === target);
            });
        }, [normalizedAll, activeCategory]);

        const subcategoryFacets = useMemo(() => {
            const map = new Map();
            categoryBooks.forEach(bk => {
                const sub = bk.subcategory || bk.category || 'General';
                map.set(sub, (map.get(sub) || 0) + 1);
            });
            return Array.from(map.entries())
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
        }, [categoryBooks]);

        const authorFacets = useMemo(() => {
            const map = new Map();
            categoryBooks.forEach(bk => {
                const auth = bk.author || 'B. Jain Editorial';
                map.set(auth, (map.get(auth) || 0) + 1);
            });
            return Array.from(map.entries())
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
        }, [categoryBooks]);

        const visibleAuthors = useMemo(() => {
            const q = authorSearch.trim().toLowerCase();
            const base = q ? authorFacets.filter(a => a.name.toLowerCase().includes(q)) : authorFacets;
            return showAllAuthors ? base : base.slice(0, 5);
        }, [authorFacets, authorSearch, showAllAuthors]);

        const accessCounts = useMemo(() => {
            const free = categoryBooks.filter(b => b.isFree).length;
            return { all: categoryBooks.length, free, premium: categoryBooks.length - free };
        }, [categoryBooks]);

        const languageCounts = useMemo(() => {
            let english = 0, hindi = 0, other = 0;
            categoryBooks.forEach(b => {
                const l = b.language.toLowerCase();
                if (l.includes('hindi')) hindi++;
                else if (l.includes('english') || !l) english++;
                else other++;
            });
            return { all: categoryBooks.length, english, hindi, other };
        }, [categoryBooks]);

        const filteredBooks = useMemo(() => {
            let list = categoryBooks.filter(bk => {
                if (selectedSubcategories.length > 0) {
                    const sub = bk.subcategory || bk.category || 'General';
                    if (!selectedSubcategories.includes(sub)) return false;
                }
                if (selectedAuthors.length > 0 && !selectedAuthors.includes(bk.author)) return false;
                if (accessType === 'free' && !bk.isFree) return false;
                if (accessType === 'premium' && bk.isFree) return false;
                if (languageFilter !== 'All') {
                    const l = bk.language.toLowerCase();
                    if (languageFilter === 'English' && l.includes('hindi')) return false;
                    if (languageFilter === 'Hindi' && !l.includes('hindi')) return false;
                    if (languageFilter === 'Other' && (l.includes('english') || l.includes('hindi'))) return false;
                }
                return true;
            });

            if (sortBy === 'newest') list = [...list].sort((a, b) => (b.createdAt - a.createdAt) || (b.idx - a.idx));
            else if (sortBy === 'title') list = [...list].sort((a, b) => a.title.localeCompare(b.title));
            else if (sortBy === 'author') list = [...list].sort((a, b) => a.author.localeCompare(b.author));
            else if (sortBy === 'popular') list = [...list].sort((a, b) => b.popularity - a.popularity);

            return list;
        }, [categoryBooks, selectedSubcategories, selectedAuthors, accessType, languageFilter, sortBy]);

        const curatedBooks = useMemo(() => categoryBooks.slice(0, 5), [categoryBooks]);

        const totalPages = Math.max(1, Math.ceil(filteredBooks.length / pageSize));
        const safePage = Math.min(currentPage, totalPages);
        const startIdx = (safePage - 1) * pageSize;
        const pageBooks = filteredBooks.slice(startIdx, startIdx + pageSize);

        const clearFilters = () => {
            setSelectedSubcategories([]);
            setSelectedAuthors([]);
            setAuthorSearch('');
            setAccessType('all');
            setLanguageFilter('All');
            setSortBy('relevance');
            setCurrentPage(1);
        };

        const renderBookCard = (bk) => {
            const canRead = bk.isFree || hasActiveSubscription;
            return (
                <div key={bk.id} className="bg-white rounded-xl border border-[#DCE5DC] p-3 flex flex-col justify-between hover:border-[#1F5C3B] transition">
                    <div>
                        <div
                            onClick={() => handleOpenBookDetail?.(bk.raw)}
                            className="w-full h-40 bg-[#F4F7F4] rounded-lg p-2 flex items-center justify-center overflow-hidden mb-2.5 cursor-pointer">
                            <img
                                src={bk.cover}
                                alt={bk.title}
                                loading="lazy"
                                onError={(e) => { e.currentTarget.src = DEFAULT_COVER; }}
                                className="max-h-full max-w-full object-contain"
                            />
                        </div>
                        <h3
                            onClick={() => handleOpenBookDetail?.(bk.raw)}
                            className="text-xs sm:text-sm font-bold text-[#14261D] line-clamp-2 hover:text-[#1F5C3B] cursor-pointer"
                            title={bk.title}>
                            {bk.title}
                        </h3>
                        <p className="text-[11px] text-[#566B5F] line-clamp-1 mt-0.5">{bk.author}</p>
                        <div className="mt-1.5">
                            <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EEF6F0] text-[#1F5C3B] border border-[#CFE0D4] truncate max-w-full">
                                {bk.category}
                            </span>
                        </div>
                        <div className="mt-1.5 text-[11px] font-bold">
                            {bk.isFree ? (
                                <span className="text-[#1F5C3B]"><i className="fa-solid fa-gift mr-1"></i>Free</span>
                            ) : hasActiveSubscription ? (
                                <span className="text-[#1F5C3B]">✓ Included</span>
                            ) : (
                                <span className="text-[#9A6B0C]"><i className="fa-solid fa-crown mr-1"></i>Premium</span>
                            )}
                        </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                        {canRead ? (
                            <button
                                type="button"
                                onClick={() => (handleReadAccess ? handleReadAccess(bk.raw) : handleOpenBookDetail?.(bk.raw))}
                                className="w-full py-1.5 rounded-lg bg-[#1F5C3B] hover:bg-[#16452C] text-white text-xs font-bold cursor-pointer">
                                <i className="fa-solid fa-book-open mr-1"></i>Read Now
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => openSubscriptionPlansFullScreen?.(bk.raw, { source: 'category-books' })}
                                className="w-full py-1.5 rounded-lg bg-[#FDF3D7] hover:bg-[#F9E6B0] text-[#7A5308] border border-[#E5C97B] text-xs font-bold cursor-pointer">
                                <i className="fa-solid fa-lock mr-1"></i>Unlock Premium
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => handleOpenBookDetail?.(bk.raw)}
                            className="w-full py-1.5 rounded-lg bg-white hover:bg-[#F5F8F5] text-[#14261D] border border-[#CFD9CE] text-xs font-semibold cursor-pointer">
                            View Details
                        </button>
                    </div>
                </div>
            );
        };

        return (
            <div className="w-full bg-[#F7F9F5] text-[#14261D]">
                {/* HERO BANNER */}
                <section className="w-full border-b border-[#DCE5DC] bg-gradient-to-r from-[#F4F8F3] via-[#EBF3E9] to-[#173A2A]">
                    <div className="w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                            <div className="lg:col-span-7 space-y-3">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#1F5C3B]">
                                        Explore by Category
                                    </span>
                                    {typeof onBackHome === 'function' && (
                                        <button
                                            type="button"
                                            onClick={onBackHome}
                                            className="text-xs font-bold text-[#1F5C3B] hover:underline cursor-pointer">
                                            ← Back to Home
                                        </button>
                                    )}
                                </div>
                                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#14261D]">{activeCategory}</h1>
                                <p className="text-xs sm:text-sm text-[#3E5247] max-w-2xl">
                                    Showing verified homeopathy publications under <strong>{activeCategory}</strong> ({categoryBooks.length} books).
                                </p>

                                {/* Quick Category Switcher (admin added categories) */}
                                {Array.isArray(categoriesList) && categoriesList.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                        {categoriesList.map(cat => {
                                            const name = safeStr(cat?.categoryName || cat?.CategoryName || cat?.name);
                                            if (!name) return null;
                                            const isAct = name.toLowerCase() === activeCategory.toLowerCase();
                                            return (
                                                <button
                                                    key={cat.id || name}
                                                    type="button"
                                                    onClick={() => onSelectCategory?.(name)}
                                                    className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition ${isAct
                                                        ? 'bg-[#1F5C3B] text-white border-[#1F5C3B]'
                                                        : 'bg-white text-[#1F5C3B] border-[#C9D8CA] hover:bg-[#EEF6F0]'}`}>
                                                    {name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="lg:col-span-5 hidden sm:grid grid-cols-1 gap-2">
                                {['MATERIA MEDICA', 'REPERTORY', 'THERAPEUTICS'].map(spine => (
                                    <div
                                        key={spine}
                                        className="py-4 px-5 rounded-xl bg-gradient-to-r from-[#1E2A23] to-[#2F4A3B] border border-[#C8A24A]/40 text-[#F3D999] font-serif tracking-[0.2em] text-xs sm:text-sm font-bold flex items-center justify-between">
                                        <span>{spine}</span>
                                        <i className="fa-solid fa-book-bookmark text-xs opacity-75"></i>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* FREE / PREMIUM STRIP */}
                <section className="w-full bg-white border-b border-[#DCE5DC]">
                    <div className="w-full px-4 sm:px-6 lg:px-10 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs">
                            <div className="flex items-center gap-2">
                                <i className="fa-solid fa-book-open text-[#1F5C3B]"></i>
                                <span><strong>Free Reader:</strong> {accessCounts.free} free titles in {activeCategory}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <i className="fa-solid fa-crown text-[#C8A24A]"></i>
                                <span><strong>Premium Reader:</strong> ₹5,999 / year ({normalizedAll.length} total books)</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => openSubscriptionPlansFullScreen?.(null, { source: 'category-books' })}
                            className="px-4 py-2 rounded-lg bg-[#EAB308] hover:bg-[#CA8A04] text-[#14261D] font-extrabold text-xs cursor-pointer shrink-0">
                            {hasActiveSubscription ? 'Manage Subscription' : 'Unlock Premium >'}
                        </button>
                    </div>
                </section>

                {/* CURATED IN CATEGORY */}
                {curatedBooks.length > 0 && (
                    <section className="w-full px-4 sm:px-6 lg:px-10 pt-6">
                        <div className="bg-white rounded-xl border border-[#DCE5DC] p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm sm:text-base font-bold text-[#14261D] flex items-center gap-2">
                                    <i className="fa-solid fa-star text-[#C8A24A]"></i>
                                    <span>Curated in {activeCategory}</span>
                                </h2>
                                <span className="text-xs text-[#566B5F]">Top {curatedBooks.length} titles</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                                {curatedBooks.map(renderBookCard)}
                            </div>
                        </div>
                    </section>
                )}

                {/* SIDEBAR + FILTERED BOOKS */}
                <section className="w-full px-4 sm:px-6 lg:px-10 py-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* LEFT FILTER SIDEBAR */}
                        <aside className="lg:col-span-3 bg-white rounded-xl border border-[#DCE5DC] p-4 space-y-4">
                            <div className="flex items-center justify-between pb-2 border-b border-[#E7EDE7]">
                                <span className="font-bold text-sm text-[#14261D] flex items-center gap-2">
                                    <i className="fa-solid fa-filter text-[#1F5C3B] text-xs"></i> Filter Books
                                </span>
                                <button type="button" onClick={clearFilters} className="text-xs font-semibold text-[#1F5C3B] hover:underline cursor-pointer">
                                    Clear All
                                </button>
                            </div>

                            {/* Subcategories */}
                            <div className="border-b border-[#E7EDE7] pb-3">
                                <button
                                    type="button"
                                    onClick={() => setOpenSections(s => ({ ...s, subcategories: !s.subcategories }))}
                                    className="w-full flex items-center justify-between text-xs font-bold text-[#14261D] mb-2 cursor-pointer">
                                    <span>Subcategories</span>
                                    <i className={`fa-solid fa-chevron-${openSections.subcategories ? 'up' : 'down'} text-[10px]`}></i>
                                </button>
                                {openSections.subcategories && (
                                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                                        {subcategoryFacets.map(sub => (
                                            <label key={sub.name} className="flex items-center justify-between text-xs text-[#3E5247] cursor-pointer">
                                                <span className="flex items-center gap-2 min-w-0">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedSubcategories.includes(sub.name)}
                                                        onChange={() => {
                                                            setSelectedSubcategories(prev =>
                                                                prev.includes(sub.name) ? prev.filter(x => x !== sub.name) : [...prev, sub.name]
                                                            );
                                                            setCurrentPage(1);
                                                        }}
                                                        className="accent-[#1F5C3B]"
                                                    />
                                                    <span className="truncate">{sub.name}</span>
                                                </span>
                                                <span className="text-[11px] text-slate-400">({sub.count})</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Authors */}
                            <div className="border-b border-[#E7EDE7] pb-3">
                                <button
                                    type="button"
                                    onClick={() => setOpenSections(s => ({ ...s, authors: !s.authors }))}
                                    className="w-full flex items-center justify-between text-xs font-bold text-[#14261D] mb-2 cursor-pointer">
                                    <span>Authors</span>
                                    <i className={`fa-solid fa-chevron-${openSections.authors ? 'up' : 'down'} text-[10px]`}></i>
                                </button>
                                {openSections.authors && (
                                    <div className="space-y-2">
                                        <input
                                            type="text"
                                            value={authorSearch}
                                            onChange={(e) => setAuthorSearch(e.target.value)}
                                            placeholder="Search authors..."
                                            className="w-full px-2.5 py-1.5 rounded-md border border-[#CFD9CE] text-xs outline-none focus:border-[#1F5C3B]"
                                        />
                                        <div className="space-y-1.5 max-h-40 overflow-y-auto">
                                            {visibleAuthors.map(a => (
                                                <label key={a.name} className="flex items-center justify-between text-xs text-[#3E5247] cursor-pointer">
                                                    <span className="flex items-center gap-2 min-w-0">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedAuthors.includes(a.name)}
                                                            onChange={() => {
                                                                setSelectedAuthors(prev =>
                                                                    prev.includes(a.name) ? prev.filter(x => x !== a.name) : [...prev, a.name]
                                                                );
                                                                setCurrentPage(1);
                                                            }}
                                                            className="accent-[#1F5C3B]"
                                                        />
                                                        <span className="truncate">{a.name}</span>
                                                    </span>
                                                    <span className="text-[11px] text-slate-400">({a.count})</span>
                                                </label>
                                            ))}
                                        </div>
                                        {authorFacets.length > 5 && (
                                            <button type="button" onClick={() => setShowAllAuthors(v => !v)} className="text-[11px] font-semibold text-[#1F5C3B] hover:underline cursor-pointer">
                                                {showAllAuthors ? '- Show Less' : '+ Show More'}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Access Type */}
                            <div className="border-b border-[#E7EDE7] pb-3">
                                <button
                                    type="button"
                                    onClick={() => setOpenSections(s => ({ ...s, access: !s.access }))}
                                    className="w-full flex items-center justify-between text-xs font-bold text-[#14261D] mb-2 cursor-pointer">
                                    <span>Access Type</span>
                                    <i className={`fa-solid fa-chevron-${openSections.access ? 'up' : 'down'} text-[10px]`}></i>
                                </button>
                                {openSections.access && (
                                    <div className="space-y-1.5 text-xs">
                                        {[
                                            { id: 'all', label: 'All Access Types', count: accessCounts.all },
                                            { id: 'free', label: 'Free', count: accessCounts.free },
                                            { id: 'premium', label: 'Premium', count: accessCounts.premium }
                                        ].map(opt => (
                                            <label key={opt.id} className="flex items-center justify-between text-[#3E5247] cursor-pointer">
                                                <span className="flex items-center gap-2">
                                                    <input type="radio" name="catAccess" checked={accessType === opt.id} onChange={() => { setAccessType(opt.id); setCurrentPage(1); }} className="accent-[#1F5C3B]" />
                                                    <span>{opt.label}</span>
                                                </span>
                                                <span className="text-[11px] text-slate-400">({opt.count})</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Language */}
                            <div className="border-b border-[#E7EDE7] pb-3">
                                <button
                                    type="button"
                                    onClick={() => setOpenSections(s => ({ ...s, language: !s.language }))}
                                    className="w-full flex items-center justify-between text-xs font-bold text-[#14261D] mb-2 cursor-pointer">
                                    <span>Language</span>
                                    <i className={`fa-solid fa-chevron-${openSections.language ? 'up' : 'down'} text-[10px]`}></i>
                                </button>
                                {openSections.language && (
                                    <div className="space-y-1.5 text-xs">
                                        {[
                                            { id: 'All', label: 'All Languages', count: languageCounts.all },
                                            { id: 'English', label: 'English', count: languageCounts.english },
                                            { id: 'Hindi', label: 'Hindi', count: languageCounts.hindi },
                                            { id: 'Other', label: 'Other', count: languageCounts.other }
                                        ].map(opt => (
                                            <label key={opt.id} className="flex items-center justify-between text-[#3E5247] cursor-pointer">
                                                <span className="flex items-center gap-2">
                                                    <input type="radio" name="catLang" checked={languageFilter === opt.id} onChange={() => { setLanguageFilter(opt.id); setCurrentPage(1); }} className="accent-[#1F5C3B]" />
                                                    <span>{opt.label}</span>
                                                </span>
                                                <span className="text-[11px] text-slate-400">({opt.count})</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Sort By */}
                            <div>
                                <button
                                    type="button"
                                    onClick={() => setOpenSections(s => ({ ...s, sort: !s.sort }))}
                                    className="w-full flex items-center justify-between text-xs font-bold text-[#14261D] mb-2 cursor-pointer">
                                    <span>Sort By</span>
                                    <i className={`fa-solid fa-chevron-${openSections.sort ? 'up' : 'down'} text-[10px]`}></i>
                                </button>
                                {openSections.sort && (
                                    <div className="space-y-1.5 text-xs">
                                        {[
                                            { id: 'relevance', label: 'Relevance (default)' },
                                            { id: 'newest', label: 'Newest First' },
                                            { id: 'title', label: 'Title (A – Z)' },
                                            { id: 'author', label: 'Author (A – Z)' },
                                            { id: 'popular', label: 'Most Popular' }
                                        ].map(opt => (
                                            <label key={opt.id} className="flex items-center gap-2 text-[#3E5247] cursor-pointer">
                                                <input type="radio" name="catSort" checked={sortBy === opt.id} onChange={() => { setSortBy(opt.id); setCurrentPage(1); }} className="accent-[#1F5C3B]" />
                                                <span>{opt.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </aside>

                        {/* RIGHT BOOKS LIST */}
                        <div className="lg:col-span-9 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#DCE5DC]">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <h2 className="text-lg sm:text-xl font-bold text-[#14261D]">
                                        All {activeCategory} Books ({filteredBooks.length.toLocaleString()})
                                    </h2>
                                    <span className="text-xs text-[#566B5F]">
                                        Showing {filteredBooks.length === 0 ? 0 : startIdx + 1} – {Math.min(startIdx + pageSize, filteredBooks.length)} of {filteredBooks.length.toLocaleString()} books
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs text-[#566B5F]">View:</span>
                                    <button type="button" onClick={() => { setViewMode('grid'); setCurrentPage(1); }} className={`w-8 h-8 rounded-md border text-xs cursor-pointer ${viewMode === 'grid' ? 'bg-[#1F5C3B] text-white border-[#1F5C3B]' : 'bg-white text-[#3E5247] border-[#CFD9CE]'}`}>
                                        <i className="fa-solid fa-grip"></i>
                                    </button>
                                    <button type="button" onClick={() => { setViewMode('list'); setCurrentPage(1); }} className={`w-8 h-8 rounded-md border text-xs cursor-pointer ${viewMode === 'list' ? 'bg-[#1F5C3B] text-white border-[#1F5C3B]' : 'bg-white text-[#3E5247] border-[#CFD9CE]'}`}>
                                        <i className="fa-solid fa-list"></i>
                                    </button>
                                </div>
                            </div>

                            {pageBooks.length === 0 ? (
                                <div className="bg-white rounded-xl border border-[#DCE5DC] p-10 text-center space-y-2">
                                    <p className="text-sm font-bold text-[#14261D]">No books found in "{activeCategory}" with current filters.</p>
                                    <button type="button" onClick={clearFilters} className="px-4 py-2 rounded-lg bg-[#1F5C3B] text-white text-xs font-bold cursor-pointer">
                                        Reset Filters
                                    </button>
                                </div>
                            ) : viewMode === 'grid' ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {pageBooks.map(renderBookCard)}
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {pageBooks.map(bk => {
                                        const canRead = bk.isFree || hasActiveSubscription;
                                        return (
                                            <div key={bk.id} className="bg-white rounded-xl border border-[#DCE5DC] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                <div className="flex items-center gap-4 min-w-0">
                                                    <img src={bk.cover} alt={bk.title} onError={(e) => { e.currentTarget.src = DEFAULT_COVER; }} className="w-14 h-20 object-contain bg-[#F4F7F4] rounded p-1 shrink-0" />
                                                    <div className="min-w-0">
                                                        <h3 className="text-sm font-bold text-[#14261D] truncate">{bk.title}</h3>
                                                        <p className="text-xs text-[#566B5F] truncate">{bk.author}</p>
                                                        <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded bg-[#EEF6F0] text-[#1F5C3B]">{bk.category}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    {canRead ? (
                                                        <button type="button" onClick={() => (handleReadAccess ? handleReadAccess(bk.raw) : handleOpenBookDetail?.(bk.raw))} className="px-4 py-2 rounded-lg bg-[#1F5C3B] text-white text-xs font-bold cursor-pointer">Read Now</button>
                                                    ) : (
                                                        <button type="button" onClick={() => openSubscriptionPlansFullScreen?.(bk.raw, { source: 'category-books' })} className="px-4 py-2 rounded-lg bg-[#FDF3D7] text-[#7A5308] border border-[#E5C97B] text-xs font-bold cursor-pointer">Unlock Premium</button>
                                                    )}
                                                    <button type="button" onClick={() => handleOpenBookDetail?.(bk.raw)} className="px-4 py-2 rounded-lg border border-[#CFD9CE] text-xs font-semibold cursor-pointer">View Details</button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {totalPages > 1 && (
                                <div className="flex items-center justify-center gap-1.5 pt-4 flex-wrap">
                                    <button type="button" disabled={safePage <= 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} className="px-3 py-1.5 rounded-md border border-[#CFD9CE] bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer">
                                        &lt; Previous
                                    </button>
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                                        <button key={p} type="button" onClick={() => setCurrentPage(p)} className={`w-8 h-8 rounded-md text-xs font-bold cursor-pointer ${p === safePage ? 'bg-[#1F5C3B] text-white' : 'bg-white border border-[#CFD9CE]'}`}>
                                            {p}
                                        </button>
                                    ))}
                                    <button type="button" disabled={safePage >= totalPages} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} className="px-3 py-1.5 rounded-md border border-[#CFD9CE] bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer">
                                        Next &gt;
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        );
    }

    window.CategoryBooksPage = CategoryBooksPage;
})();