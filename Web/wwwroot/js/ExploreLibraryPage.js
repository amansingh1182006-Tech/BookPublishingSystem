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
            b?.categoryName || b?.CategoryName || b?.category || 'General & Miscellaneous'
        );
        const language = safeStr(b?.languageName || b?.LanguageName || b?.language || 'English') || 'English';
        const isbn = safeStr(b?.isbn || b?.Isbn || b?.ISBN || '');
        const cover = safeStr(b?.image || b?.Image || b?.coverImage || DEFAULT_COVER) || DEFAULT_COVER;

        const rawPrice = Number(b?.price ?? b?.Price ?? b?.salePrice ?? 0);
        const isFreeFlag = Boolean(
            b?.isFree || b?.IsFree || b?.free ||
            String(b?.accessType || b?.AccessType || '').toLowerCase() === 'free' ||
            rawPrice === 0
        );

        const createdAt = Date.parse(b?.createdAt || b?.CreatedAt || b?.publishedDate || '') || 0;
        const popularity = Number(b?.readCount ?? b?.ReadCount ?? b?.views ?? b?.Views ?? 0) || (10000 - idx);

        return {
            raw: b,
            id,
            title,
            author,
            category,
            language,
            isbn,
            cover,
            isFree: isFreeFlag,
            createdAt,
            popularity,
            idx
        };
    }

    function ExploreLibraryPage({
        storeBooks = [],
        categoriesList = [],
        getBookAuthorName,
        getBookCategoryName,
        handleOpenBookDetail,
        handleReadAccess,
        openSubscriptionPlansFullScreen,
        user,
        hasActiveSubscription = false,
        initialCategory = 'All',
        initialSearch = '',
        onBackHome
    }) {
        const [searchDraft, setSearchDraft] = useState(initialSearch || '');
        const [searchQuery, setSearchQuery] = useState(initialSearch || '');

        const [selectedCategories, setSelectedCategories] = useState(() =>
            initialCategory && initialCategory !== 'All' ? [initialCategory] : []
        );
        const [selectedAuthors, setSelectedAuthors] = useState([]);
        const [authorFilterText, setAuthorFilterText] = useState('');
        const [showAllAuthors, setShowAllAuthors] = useState(false);

        const [accessType, setAccessType] = useState('all'); // 'all' | 'free' | 'premium'
        const [selectedLanguage, setSelectedLanguage] = useState('All'); // 'All' | 'English' | 'Hindi' | 'Other'
        const [sortBy, setSortBy] = useState('relevance'); // 'relevance' | 'newest' | 'title' | 'author' | 'popular'

        const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
        const [currentPage, setCurrentPage] = useState(1);
        const pageSize = viewMode === 'grid' ? 12 : 10;

        const [openSections, setOpenSections] = useState({
            categories: true,
            authors: true,
            access: true,
            language: true,
            sort: true
        });

        const [newAdditionsOffset, setNewAdditionsOffset] = useState(0);

        useEffect(() => {
            if (initialCategory && initialCategory !== 'All') {
                setSelectedCategories([initialCategory]);
                setCurrentPage(1);
            }
        }, [initialCategory]);

        useEffect(() => {
            if (typeof initialSearch === 'string' && initialSearch !== searchQuery) {
                setSearchDraft(initialSearch);
                setSearchQuery(initialSearch);
                setCurrentPage(1);
            }
        }, [initialSearch]);

        const books = useMemo(() => {
            const list = Array.isArray(storeBooks) ? storeBooks : [];
            return list.map((b, i) => normalizeBook(b, i, getBookAuthorName, getBookCategoryName));
        }, [storeBooks, getBookAuthorName, getBookCategoryName]);

        // Category facets (merge known categories + books categories)
        const categoryFacets = useMemo(() => {
            const counts = new Map();
            const defaults = [
                'Materia Medica',
                'Repertory',
                'Organon & Philosophy',
                'Clinical Therapeutics',
                'Pharmacy',
                'Research & Reference',
                'General & Miscellaneous'
            ];
            defaults.forEach(c => counts.set(c, 0));

            if (Array.isArray(categoriesList)) {
                categoriesList.forEach(c => {
                    const name = safeStr(typeof c === 'string' ? c : (c?.categoryName || c?.CategoryName || c?.name || ''));
                    if (name && !counts.has(name)) counts.set(name, 0);
                });
            }

            books.forEach(bk => {
                const cat = bk.category || 'General & Miscellaneous';
                counts.set(cat, (counts.get(cat) || 0) + 1);
            });

            return Array.from(counts.entries())
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
        }, [books, categoriesList]);

        // Author facets
        const authorFacets = useMemo(() => {
            const counts = new Map();
            books.forEach(bk => {
                const auth = bk.author || 'B. Jain Editorial';
                counts.set(auth, (counts.get(auth) || 0) + 1);
            });
            return Array.from(counts.entries())
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
        }, [books]);

        const visibleAuthors = useMemo(() => {
            const q = authorFilterText.trim().toLowerCase();
            const base = q
                ? authorFacets.filter(a => a.name.toLowerCase().includes(q))
                : authorFacets;
            return showAllAuthors ? base : base.slice(0, 6);
        }, [authorFacets, authorFilterText, showAllAuthors]);

        const accessCounts = useMemo(() => {
            const free = books.filter(b => b.isFree).length;
            const premium = books.length - free;
            return { all: books.length, free, premium };
        }, [books]);

        const languageCounts = useMemo(() => {
            let english = 0, hindi = 0, other = 0;
            books.forEach(b => {
                const l = b.language.toLowerCase();
                if (l.includes('hindi')) hindi++;
                else if (l.includes('english') || !l) english++;
                else other++;
            });
            return { all: books.length, english, hindi, other };
        }, [books]);

        const filteredBooks = useMemo(() => {
            const q = searchQuery.trim().toLowerCase();

            let list = books.filter(bk => {
                if (q) {
                    const hay = `${bk.title} ${bk.author} ${bk.category} ${bk.isbn}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                }

                if (selectedCategories.length > 0) {
                    const matchCat = selectedCategories.some(sel =>
                        bk.category.toLowerCase().includes(sel.toLowerCase()) ||
                        sel.toLowerCase().includes(bk.category.toLowerCase())
                    );
                    if (!matchCat) return false;
                }

                if (selectedAuthors.length > 0) {
                    if (!selectedAuthors.includes(bk.author)) return false;
                }

                if (accessType === 'free' && !bk.isFree) return false;
                if (accessType === 'premium' && bk.isFree) return false;

                if (selectedLanguage !== 'All') {
                    const l = bk.language.toLowerCase();
                    if (selectedLanguage === 'English' && l.includes('hindi')) return false;
                    if (selectedLanguage === 'Hindi' && !l.includes('hindi')) return false;
                    if (selectedLanguage === 'Other' && (l.includes('english') || l.includes('hindi'))) return false;
                }

                return true;
            });

            if (sortBy === 'newest') {
                list = [...list].sort((a, b) => (b.createdAt - a.createdAt) || (b.idx - a.idx));
            } else if (sortBy === 'title') {
                list = [...list].sort((a, b) => a.title.localeCompare(b.title));
            } else if (sortBy === 'author') {
                list = [...list].sort((a, b) => a.author.localeCompare(b.author));
            } else if (sortBy === 'popular') {
                list = [...list].sort((a, b) => b.popularity - a.popularity);
            }

            return list;
        }, [books, searchQuery, selectedCategories, selectedAuthors, accessType, selectedLanguage, sortBy]);

        const totalPages = Math.max(1, Math.ceil(filteredBooks.length / pageSize));
        const safePage = Math.min(currentPage, totalPages);
        const startIdx = (safePage - 1) * pageSize;
        const pageBooks = filteredBooks.slice(startIdx, startIdx + pageSize);

        const newAdditions = useMemo(() => {
            const sorted = [...books].sort((a, b) => (b.createdAt - a.createdAt) || (b.idx - a.idx));
            return sorted.slice(0, 12);
        }, [books]);

        const visibleNewAdditions = useMemo(() => {
            if (newAdditions.length <= 4) return newAdditions;
            const out = [];
            for (let i = 0; i < 4; i++) {
                out.push(newAdditions[(newAdditionsOffset + i) % newAdditions.length]);
            }
            return out;
        }, [newAdditions, newAdditionsOffset]);

        const toggleCategory = (name) => {
            setSelectedCategories(prev =>
                prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name]
            );
            setCurrentPage(1);
        };

        const toggleAuthor = (name) => {
            setSelectedAuthors(prev =>
                prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name]
            );
            setCurrentPage(1);
        };

        const clearAllFilters = () => {
            setSearchDraft('');
            setSearchQuery('');
            setSelectedCategories([]);
            setSelectedAuthors([]);
            setAuthorFilterText('');
            setAccessType('all');
            setSelectedLanguage('All');
            setSortBy('relevance');
            setCurrentPage(1);
        };

        const applySearch = (e) => {
            if (e) e.preventDefault();
            setSearchQuery(searchDraft);
            setCurrentPage(1);
        };

        const triggerChipSearch = (term) => {
            setSearchDraft(term);
            setSearchQuery(term);
            setCurrentPage(1);
        };

        const onReadClick = (bk) => {
            if (typeof handleReadAccess === 'function') {
                handleReadAccess(bk.raw);
            } else if (typeof handleOpenBookDetail === 'function') {
                handleOpenBookDetail(bk.raw);
            }
        };

        const onDetailsClick = (bk) => {
            if (typeof handleOpenBookDetail === 'function') {
                handleOpenBookDetail(bk.raw);
            }
        };

        const pageNumbers = useMemo(() => {
            if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
            const pages = [1];
            if (safePage > 3) pages.push('...');
            for (let p = Math.max(2, safePage - 1); p <= Math.min(totalPages - 1, safePage + 1); p++) {
                pages.push(p);
            }
            if (safePage < totalPages - 2) pages.push('...');
            pages.push(totalPages);
            return pages;
        }, [safePage, totalPages]);

        return (
            <div className="w-full bg-[#F7F9F5] text-[#14261D]">
                {/* HERO EXPLORE BANNER */}
                <section className="w-full border-b border-[#DCE5DC] bg-gradient-to-r from-[#F5F8F3] via-[#ECF3EA] to-[#143526]">
                    <div className="w-full px-4 sm:px-6 lg:px-10 py-7 lg:py-9">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                            <div className="lg:col-span-7 space-y-3.5">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#1F5C3B]">
                                        The Global Homeopathy Reading Platform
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

                                <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#14261D] leading-tight">
                                    Explore Library
                                </h1>
                                <p className="text-xs sm:text-sm text-[#3E5247] max-w-2xl">
                                    Browse and discover a comprehensive catalog of homeopathic books, classics, repertories, materia medica, therapeutics, and more.
                                </p>

                                <form onSubmit={applySearch} className="flex items-center gap-2 max-w-2xl pt-1">
                                    <div className="flex-1 flex items-center gap-2 bg-white border border-[#C6D5C7] focus-within:border-[#1F5C3B] rounded-lg px-3.5 py-2.5 shadow-2xs">
                                        <i className="fa-solid fa-magnifying-glass text-[#566B5F] text-sm"></i>
                                        <input
                                            type="text"
                                            value={searchDraft}
                                            onChange={(e) => setSearchDraft(e.target.value)}
                                            placeholder="Search the library (books, authors, topics, remedies...)"
                                            className="w-full bg-transparent text-xs sm:text-sm text-[#14261D] outline-none"
                                        />
                                        {searchDraft && (
                                            <button
                                                type="button"
                                                onClick={() => { setSearchDraft(''); setSearchQuery(''); setCurrentPage(1); }}
                                                className="text-slate-400 hover:text-slate-700 cursor-pointer">
                                                <i className="fa-solid fa-xmark"></i>
                                            </button>
                                        )}
                                    </div>
                                    <button
                                        type="submit"
                                        className="px-6 py-2.5 rounded-lg bg-[#1F5C3B] hover:bg-[#16452C] text-white text-xs sm:text-sm font-bold cursor-pointer transition shrink-0">
                                        Search
                                    </button>
                                </form>

                                <div className="flex items-center flex-wrap gap-2 pt-1 text-xs">
                                    <span className="font-bold text-[#3E5247]">Popular Searches:</span>
                                    {['Materia Medica', 'Repertory', 'Organon', 'Therapeutics', 'Kent', 'Boericke'].map(tag => (
                                        <button
                                            key={tag}
                                            type="button"
                                            onClick={() => triggerChipSearch(tag)}
                                            className="px-2.5 py-1 rounded-md bg-white/90 hover:bg-[#1F5C3B] hover:text-white text-[#1F5C3B] border border-[#C9D8CA] text-[11px] font-semibold transition cursor-pointer">
                                            {tag}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Right visual book-spine showcase (7th image inspired) */}
                            <div className="lg:col-span-5 hidden sm:grid grid-cols-1 gap-2.5">
                                {[
                                    { label: 'MATERIA MEDICA', term: 'Materia Medica', tone: 'from-[#2A1B12] to-[#4A2E1B] border-[#C8A24A]/50' },
                                    { label: 'REPERTORY', term: 'Repertory', tone: 'from-[#1E242B] to-[#36414D] border-[#C8A24A]/40' },
                                    { label: 'THERAPEUTICS', term: 'Therapeutics', tone: 'from-[#172B21] to-[#284A39] border-[#C8A24A]/40' }
                                ].map(card => (
                                    <button
                                        key={card.label}
                                        type="button"
                                        onClick={() => triggerChipSearch(card.term)}
                                        className={`w-full py-5 px-6 rounded-xl bg-gradient-to-r ${card.tone} border text-left text-[#F3D999] font-serif tracking-[0.22em] text-sm sm:text-base font-bold shadow-md hover:scale-[1.01] transition cursor-pointer flex items-center justify-between`}>
                                        <span>{card.label}</span>
                                        <i className="fa-solid fa-chevron-right text-xs opacity-80"></i>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* PREMIUM READER CALLOUT STRIP */}
                <section className="w-full bg-white border-b border-[#DCE5DC]">
                    <div className="w-full px-4 sm:px-6 lg:px-10 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                            <div className="flex items-center gap-2">
                                <i className="fa-solid fa-crown text-[#C8A24A] text-base"></i>
                                <span className="font-bold text-sm sm:text-base text-[#14261D]">Premium Reader</span>
                            </div>
                            <div className="text-xl sm:text-2xl font-extrabold text-[#14261D]">
                                ₹5,999 <span className="text-xs font-medium text-[#566B5F]">/ year</span>
                            </div>
                            <div className="text-xs text-[#3E5247] space-y-0.5">
                                <div>✓ Complete access to the entire library ({books.length.toLocaleString()} books)</div>
                                <div>✓ Read unlimited books across all categories</div>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => openSubscriptionPlansFullScreen && openSubscriptionPlansFullScreen(null, { source: 'explore-library' })}
                            className="px-5 py-2.5 rounded-lg bg-[#EAB308] hover:bg-[#CA8A04] text-[#14261D] font-extrabold text-xs sm:text-sm cursor-pointer transition shrink-0">
                            {hasActiveSubscription ? 'Manage Subscription' : 'Subscribe to Premium'}
                        </button>
                    </div>
                </section>

                {/* MAIN SIDEBAR + CATALOG */}
                <section className="w-full px-4 sm:px-6 lg:px-10 py-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* LEFT FILTER SIDEBAR */}
                        <aside className="lg:col-span-3 bg-white rounded-xl border border-[#DCE5DC] p-4 space-y-4">
                            <div className="flex items-center justify-between pb-2.5 border-b border-[#E7EDE7]">
                                <div className="flex items-center gap-2 font-bold text-sm text-[#14261D]">
                                    <i className="fa-solid fa-filter text-[#1F5C3B] text-xs"></i>
                                    <span>Filter Library</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={clearAllFilters}
                                    className="text-xs font-semibold text-[#1F5C3B] hover:underline cursor-pointer">
                                    Clear All
                                </button>
                            </div>

                            {/* Categories */}
                            <div className="border-b border-[#E7EDE7] pb-3">
                                <button
                                    type="button"
                                    onClick={() => setOpenSections(s => ({ ...s, categories: !s.categories }))}
                                    className="w-full flex items-center justify-between text-xs font-bold text-[#14261D] mb-2 cursor-pointer">
                                    <span className="flex items-center gap-2">
                                        <i className="fa-solid fa-book text-[#1F5C3B]"></i>
                                        Categories
                                    </span>
                                    <i className={`fa-solid fa-chevron-${openSections.categories ? 'up' : 'down'} text-[10px] text-slate-400`}></i>
                                </button>
                                {openSections.categories && (
                                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                                        {categoryFacets.map(cat => {
                                            const checked = selectedCategories.includes(cat.name);
                                            return (
                                                <label key={cat.name} className="flex items-center justify-between gap-2 text-xs text-[#3E5247] cursor-pointer hover:text-[#1F5C3B]">
                                                    <span className="flex items-center gap-2 min-w-0">
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={() => toggleCategory(cat.name)}
                                                            className="accent-[#1F5C3B] rounded cursor-pointer"
                                                        />
                                                        <span className="truncate">{cat.name}</span>
                                                    </span>
                                                    <span className="text-[11px] text-slate-400 shrink-0">({cat.count.toLocaleString()})</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Authors */}
                            <div className="border-b border-[#E7EDE7] pb-3">
                                <button
                                    type="button"
                                    onClick={() => setOpenSections(s => ({ ...s, authors: !s.authors }))}
                                    className="w-full flex items-center justify-between text-xs font-bold text-[#14261D] mb-2 cursor-pointer">
                                    <span className="flex items-center gap-2">
                                        <i className="fa-solid fa-user text-[#1F5C3B]"></i>
                                        Authors
                                    </span>
                                    <i className={`fa-solid fa-chevron-${openSections.authors ? 'up' : 'down'} text-[10px] text-slate-400`}></i>
                                </button>
                                {openSections.authors && (
                                    <div className="space-y-2">
                                        <input
                                            type="text"
                                            value={authorFilterText}
                                            onChange={(e) => setAuthorFilterText(e.target.value)}
                                            placeholder="Search authors..."
                                            className="w-full px-2.5 py-1.5 rounded-md border border-[#CFD9CE] text-xs outline-none focus:border-[#1F5C3B]"
                                        />
                                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                            {visibleAuthors.map(auth => {
                                                const checked = selectedAuthors.includes(auth.name);
                                                return (
                                                    <label key={auth.name} className="flex items-center justify-between gap-2 text-xs text-[#3E5247] cursor-pointer hover:text-[#1F5C3B]">
                                                        <span className="flex items-center gap-2 min-w-0">
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => toggleAuthor(auth.name)}
                                                                className="accent-[#1F5C3B] cursor-pointer"
                                                            />
                                                            <span className="truncate">{auth.name}</span>
                                                        </span>
                                                        <span className="text-[11px] text-slate-400 shrink-0">({auth.count})</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                        {authorFacets.length > 6 && (
                                            <button
                                                type="button"
                                                onClick={() => setShowAllAuthors(v => !v)}
                                                className="text-[11px] font-semibold text-[#1F5C3B] hover:underline cursor-pointer">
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
                                    <span className="flex items-center gap-2">
                                        <i className="fa-solid fa-lock text-[#1F5C3B]"></i>
                                        Access Type
                                    </span>
                                    <i className={`fa-solid fa-chevron-${openSections.access ? 'up' : 'down'} text-[10px] text-slate-400`}></i>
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
                                                    <input
                                                        type="radio"
                                                        name="exploreAccessType"
                                                        checked={accessType === opt.id}
                                                        onChange={() => { setAccessType(opt.id); setCurrentPage(1); }}
                                                        className="accent-[#1F5C3B] cursor-pointer"
                                                    />
                                                    <span>{opt.label}</span>
                                                </span>
                                                <span className="text-[11px] text-slate-400">({opt.count.toLocaleString()})</span>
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
                                    <span className="flex items-center gap-2">
                                        <i className="fa-solid fa-globe text-[#1F5C3B]"></i>
                                        Language
                                    </span>
                                    <i className={`fa-solid fa-chevron-${openSections.language ? 'up' : 'down'} text-[10px] text-slate-400`}></i>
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
                                                    <input
                                                        type="radio"
                                                        name="exploreLanguage"
                                                        checked={selectedLanguage === opt.id}
                                                        onChange={() => { setSelectedLanguage(opt.id); setCurrentPage(1); }}
                                                        className="accent-[#1F5C3B] cursor-pointer"
                                                    />
                                                    <span>{opt.label}</span>
                                                </span>
                                                <span className="text-[11px] text-slate-400">({opt.count.toLocaleString()})</span>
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
                                    <span className="flex items-center gap-2">
                                        <i className="fa-solid fa-arrow-down-short-wide text-[#1F5C3B]"></i>
                                        Sort By
                                    </span>
                                    <i className={`fa-solid fa-chevron-${openSections.sort ? 'up' : 'down'} text-[10px] text-slate-400`}></i>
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
                                                <input
                                                    type="radio"
                                                    name="exploreSortBy"
                                                    checked={sortBy === opt.id}
                                                    onChange={() => { setSortBy(opt.id); setCurrentPage(1); }}
                                                    className="accent-[#1F5C3B] cursor-pointer"
                                                />
                                                <span>{opt.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </aside>

                        {/* RIGHT RESULTS AREA */}
                        <div className="lg:col-span-9 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#DCE5DC]">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <i className="fa-solid fa-book-open text-[#1F5C3B]"></i>
                                    <h2 className="text-lg sm:text-xl font-bold text-[#14261D]">
                                        {filteredBooks.length.toLocaleString()} Books in Library
                                    </h2>
                                    <span className="text-xs text-[#566B5F]">
                                        Showing {filteredBooks.length === 0 ? 0 : startIdx + 1} – {Math.min(startIdx + pageSize, filteredBooks.length)} of {filteredBooks.length.toLocaleString()} results
                                    </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs text-[#566B5F] mr-1">View:</span>
                                    <button
                                        type="button"
                                        onClick={() => { setViewMode('grid'); setCurrentPage(1); }}
                                        className={`w-8 h-8 rounded-md border flex items-center justify-center text-xs cursor-pointer ${viewMode === 'grid' ? 'bg-[#1F5C3B] text-white border-[#1F5C3B]' : 'bg-white text-[#3E5247] border-[#CFD9CE]'}`}
                                        title="Grid View">
                                        <i className="fa-solid fa-grip"></i>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setViewMode('list'); setCurrentPage(1); }}
                                        className={`w-8 h-8 rounded-md border flex items-center justify-center text-xs cursor-pointer ${viewMode === 'list' ? 'bg-[#1F5C3B] text-white border-[#1F5C3B]' : 'bg-white text-[#3E5247] border-[#CFD9CE]'}`}
                                        title="List View">
                                        <i className="fa-solid fa-list"></i>
                                    </button>
                                </div>
                            </div>

                            {/* Active filter chips */}
                            {(searchQuery || selectedCategories.length > 0 || selectedAuthors.length > 0 || accessType !== 'all' || selectedLanguage !== 'All') && (
                                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                    {searchQuery && (
                                        <button type="button" onClick={() => { setSearchQuery(''); setSearchDraft(''); }} className="px-2.5 py-1 rounded-full bg-[#E4F0E7] text-[#1F5C3B] font-semibold cursor-pointer">
                                            Query: "{searchQuery}" ×
                                        </button>
                                    )}
                                    {selectedCategories.map(c => (
                                        <button key={c} type="button" onClick={() => toggleCategory(c)} className="px-2.5 py-1 rounded-full bg-[#E4F0E7] text-[#1F5C3B] font-semibold cursor-pointer">
                                            {c} ×
                                        </button>
                                    ))}
                                    {selectedAuthors.map(a => (
                                        <button key={a} type="button" onClick={() => toggleAuthor(a)} className="px-2.5 py-1 rounded-full bg-[#E4F0E7] text-[#1F5C3B] font-semibold cursor-pointer">
                                            {a} ×
                                        </button>
                                    ))}
                                    {accessType !== 'all' && (
                                        <button type="button" onClick={() => setAccessType('all')} className="px-2.5 py-1 rounded-full bg-[#E4F0E7] text-[#1F5C3B] font-semibold cursor-pointer">
                                            {accessType === 'free' ? 'Free' : 'Premium'} ×
                                        </button>
                                    )}
                                    {selectedLanguage !== 'All' && (
                                        <button type="button" onClick={() => setSelectedLanguage('All')} className="px-2.5 py-1 rounded-full bg-[#E4F0E7] text-[#1F5C3B] font-semibold cursor-pointer">
                                            {selectedLanguage} ×
                                        </button>
                                    )}
                                </div>
                            )}

                            {pageBooks.length === 0 ? (
                                <div className="bg-white rounded-xl border border-[#DCE5DC] p-10 text-center space-y-2">
                                    <p className="text-sm font-bold text-[#14261D]">No books match your current filters.</p>
                                    <button
                                        type="button"
                                        onClick={clearAllFilters}
                                        className="px-4 py-2 rounded-lg bg-[#1F5C3B] text-white text-xs font-bold cursor-pointer">
                                        Reset All Filters
                                    </button>
                                </div>
                            ) : viewMode === 'grid' ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {pageBooks.map(bk => {
                                        const canRead = bk.isFree || hasActiveSubscription;
                                        return (
                                            <div key={bk.id} className="bg-white rounded-xl border border-[#DCE5DC] p-3.5 flex flex-col justify-between hover:border-[#1F5C3B] transition">
                                                <div>
                                                    <div
                                                        onClick={() => onDetailsClick(bk)}
                                                        className="w-full h-44 bg-[#F4F7F4] rounded-lg p-2.5 flex items-center justify-center overflow-hidden mb-3 cursor-pointer">
                                                        <img
                                                            src={bk.cover}
                                                            alt={bk.title}
                                                            loading="lazy"
                                                            onError={(e) => { e.currentTarget.src = DEFAULT_COVER; }}
                                                            className="max-h-full max-w-full object-contain"
                                                        />
                                                    </div>
                                                    <h3
                                                        onClick={() => onDetailsClick(bk)}
                                                        className="text-sm font-bold text-[#14261D] line-clamp-2 hover:text-[#1F5C3B] cursor-pointer"
                                                        title={bk.title}>
                                                        {bk.title}
                                                    </h3>
                                                    <p className="text-xs text-[#566B5F] line-clamp-1 mt-0.5">{bk.author}</p>
                                                    <div className="mt-2">
                                                        <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F1F5F2] text-[#3E5247] border border-[#DCE5DC] truncate max-w-full">
                                                            {bk.category}
                                                        </span>
                                                    </div>
                                                    <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold">
                                                        {bk.isFree ? (
                                                            <span className="text-[#1F5C3B]">
                                                                <i className="fa-solid fa-gift mr-1"></i>Free
                                                            </span>
                                                        ) : hasActiveSubscription ? (
                                                            <span className="text-[#1F5C3B]">✓ Included</span>
                                                        ) : (
                                                            <span className="text-[#9A6B0C]">
                                                                <i className="fa-solid fa-crown mr-1"></i>Premium
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="mt-3 space-y-1.5">
                                                    {canRead ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => onReadClick(bk)}
                                                            className="w-full py-1.5 rounded-lg bg-[#1F5C3B] hover:bg-[#16452C] text-white text-xs font-bold cursor-pointer">
                                                            <i className="fa-solid fa-book-open mr-1.5"></i>Read Now
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => openSubscriptionPlansFullScreen && openSubscriptionPlansFullScreen(bk.raw, { source: 'explore-library' })}
                                                            className="w-full py-1.5 rounded-lg bg-[#FDF3D7] hover:bg-[#F9E6B0] text-[#7A5308] border border-[#E5C97B] text-xs font-bold cursor-pointer">
                                                            <i className="fa-solid fa-lock mr-1.5"></i>Unlock Premium
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => onDetailsClick(bk)}
                                                        className="w-full py-1.5 rounded-lg bg-white hover:bg-[#F5F8F5] text-[#14261D] border border-[#CFD9CE] text-xs font-semibold cursor-pointer">
                                                        View Details
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {pageBooks.map(bk => {
                                        const canRead = bk.isFree || hasActiveSubscription;
                                        return (
                                            <div key={bk.id} className="bg-white rounded-xl border border-[#DCE5DC] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#1F5C3B] transition">
                                                <div className="flex items-center gap-4 min-w-0">
                                                    <img
                                                        src={bk.cover}
                                                        alt={bk.title}
                                                        onError={(e) => { e.currentTarget.src = DEFAULT_COVER; }}
                                                        className="w-16 h-20 object-contain bg-[#F4F7F4] rounded-md p-1 shrink-0"
                                                    />
                                                    <div className="min-w-0 space-y-1">
                                                        <h3 className="text-sm font-bold text-[#14261D] truncate">{bk.title}</h3>
                                                        <p className="text-xs text-[#566B5F] truncate">{bk.author}</p>
                                                        <div className="flex items-center gap-2 text-[11px]">
                                                            <span className="px-2 py-0.5 rounded bg-[#F1F5F2] text-[#3E5247]">{bk.category}</span>
                                                            <span className={bk.isFree ? 'text-[#1F5C3B] font-bold' : 'text-[#9A6B0C] font-bold'}>
                                                                {bk.isFree ? 'Free' : hasActiveSubscription ? '✓ Included' : 'Premium'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    {canRead ? (
                                                        <button type="button" onClick={() => onReadClick(bk)} className="px-4 py-2 rounded-lg bg-[#1F5C3B] text-white text-xs font-bold cursor-pointer">
                                                            Read Now
                                                        </button>
                                                    ) : (
                                                        <button type="button" onClick={() => openSubscriptionPlansFullScreen && openSubscriptionPlansFullScreen(bk.raw, { source: 'explore-library' })} className="px-4 py-2 rounded-lg bg-[#FDF3D7] text-[#7A5308] border border-[#E5C97B] text-xs font-bold cursor-pointer">
                                                            Unlock Premium
                                                        </button>
                                                    )}
                                                    <button type="button" onClick={() => onDetailsClick(bk)} className="px-4 py-2 rounded-lg border border-[#CFD9CE] text-xs font-semibold cursor-pointer">
                                                        View Details
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* PAGINATION */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-center gap-1.5 pt-4 flex-wrap">
                                    <button
                                        type="button"
                                        disabled={safePage <= 1}
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        className="px-3 py-1.5 rounded-md border border-[#CFD9CE] bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer">
                                        &lt; Previous
                                    </button>
                                    {pageNumbers.map((p, idx) =>
                                        p === '...' ? (
                                            <span key={`dots-${idx}`} className="px-2 text-xs text-slate-400">...</span>
                                        ) : (
                                            <button
                                                key={p}
                                                type="button"
                                                onClick={() => setCurrentPage(p)}
                                                className={`w-8 h-8 rounded-md text-xs font-bold cursor-pointer ${p === safePage ? 'bg-[#1F5C3B] text-white' : 'bg-white border border-[#CFD9CE] text-[#14261D]'}`}>
                                                {p}
                                            </button>
                                        )
                                    )}
                                    <button
                                        type="button"
                                        disabled={safePage >= totalPages}
                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                        className="px-3 py-1.5 rounded-md border border-[#CFD9CE] bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer">
                                        Next &gt;
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* NEW ADDITIONS TO THE LIBRARY */}
                {newAdditions.length > 0 && (
                    <section className="w-full bg-white border-t border-[#DCE5DC] py-8">
                        <div className="w-full px-4 sm:px-6 lg:px-10 space-y-4">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2.5">
                                    <i className="fa-solid fa-seedling text-[#1F5C3B] text-lg"></i>
                                    <h2 className="text-xl font-bold text-[#14261D]">New Additions to the Library</h2>
                                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EEF6F0] text-[#1F5C3B] border border-[#CFE0D4]">
                                        Recently Added
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => { setSortBy('newest'); setCurrentPage(1); window.scrollTo({ top: 380, behavior: 'smooth' }); }}
                                    className="text-xs font-bold text-[#1F5C3B] hover:underline cursor-pointer">
                                    View All New Additions →
                                </button>
                            </div>

                            <div className="relative flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setNewAdditionsOffset(o => (o - 1 + newAdditions.length) % newAdditions.length)}
                                    className="w-8 h-8 rounded-full border border-[#CFD9CE] bg-white hover:bg-[#EEF6F0] flex items-center justify-center shrink-0 cursor-pointer">
                                    <i className="fa-solid fa-chevron-left text-xs"></i>
                                </button>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 flex-1">
                                    {visibleNewAdditions.map(bk => (
                                        <div
                                            key={`new-${bk.id}`}
                                            onClick={() => onDetailsClick(bk)}
                                            className="bg-[#FAFBF9] rounded-xl border border-[#E3EAE2] hover:border-[#1F5C3B] p-3.5 cursor-pointer transition space-y-2">
                                            <div className="w-full h-36 bg-white rounded-lg p-2 flex items-center justify-center overflow-hidden">
                                                <img
                                                    src={bk.cover}
                                                    alt={bk.title}
                                                    onError={(e) => { e.currentTarget.src = DEFAULT_COVER; }}
                                                    className="max-h-full max-w-full object-contain"
                                                />
                                            </div>
                                            <h3 className="text-xs sm:text-sm font-bold text-[#14261D] line-clamp-2">{bk.title}</h3>
                                            <p className="text-[11px] text-[#566B5F] truncate">{bk.author}</p>
                                            <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-[#EEF6F0] text-[#3E5247]">
                                                {bk.category}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setNewAdditionsOffset(o => (o + 1) % newAdditions.length)}
                                    className="w-8 h-8 rounded-full border border-[#CFD9CE] bg-white hover:bg-[#EEF6F0] flex items-center justify-center shrink-0 cursor-pointer">
                                    <i className="fa-solid fa-chevron-right text-xs"></i>
                                </button>
                            </div>
                        </div>
                    </section>
                )}
            </div>
        );
    }

    window.ExploreLibraryPage = ExploreLibraryPage;
})();