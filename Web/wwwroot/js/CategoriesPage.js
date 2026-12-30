(function () {
    const { useState, useMemo } = React;

    const CARD_THEMES = [
        { icon: 'fa-pills', bg: 'bg-emeraldLight', text: 'text-emeraldPrimary', ring: 'hover:border-emeraldPrimary' },
        { icon: 'fa-list-check', bg: 'bg-amber-50', text: 'text-amber-600', ring: 'hover:border-amber-500' },
        { icon: 'fa-book-journal-whills', bg: 'bg-blue-50', text: 'text-blue-600', ring: 'hover:border-blue-500' },
        { icon: 'fa-stethoscope', bg: 'bg-purple-50', text: 'text-purple-600', ring: 'hover:border-purple-500' },
        { icon: 'fa-vial', bg: 'bg-teal-50', text: 'text-teal-600', ring: 'hover:border-teal-600' },
        { icon: 'fa-book-medical', bg: 'bg-rose-50', text: 'text-rose-600', ring: 'hover:border-rose-500' }
    ];

    function getThemeForCategory(name, idx) {
        const lower = String(name || '').toLowerCase();
        if (lower.includes('materia')) return CARD_THEMES[0];
        if (lower.includes('repertory')) return CARD_THEMES[1];
        if (lower.includes('organon')) return CARD_THEMES[2];
        if (lower.includes('clinical')) return CARD_THEMES[3];
        if (lower.includes('pharmacy')) return CARD_THEMES[4];
        return CARD_THEMES[idx % CARD_THEMES.length];
    }

    function CategoriesPage({
        categoriesList = [],
        storeBooks = [],
        getBookCategoryName,
        onSelectCategory,
        onBackHome
    }) {
        const [query, setQuery] = useState('');

        const normalizedCategories = useMemo(() => {
            const rawList = Array.isArray(categoriesList) ? categoriesList : [];
            const seen = new Set();
            const merged = [];

            rawList.forEach((c, idx) => {
                const name = String(c?.categoryName || c?.CategoryName || c?.name || '').trim();
                if (!name) return;
                const key = name.toLowerCase();
                if (seen.has(key)) return;
                seen.add(key);

                const count = (Array.isArray(storeBooks) ? storeBooks : []).filter((b) => {
                    const bCat = typeof getBookCategoryName === 'function'
                        ? getBookCategoryName(b)
                        : (b?.categoryName || b?.CategoryName || b?.categoryCode || '');
                    const bCode = String(b?.categoryCode || b?.CategoryCode || '').toLowerCase();
                    const codeMatch = c?.categoryCode && bCode === String(c.categoryCode).toLowerCase();
                    return String(bCat || '').toLowerCase().includes(key) || codeMatch;
                }).length;

                merged.push({
                    id: c?.id ?? c?.categoryCode ?? `${key}-${idx}`,
                    name,
                    description: String(c?.description || c?.Description || '').trim() ||
                        `Explore verified homeopathy editions, clinical notes, and publications in ${name}.`,
                    count,
                    theme: getThemeForCategory(name, idx)
                });
            });

            return merged;
        }, [categoriesList, storeBooks, getBookCategoryName]);

        const filteredCategories = useMemo(() => {
            const q = query.trim().toLowerCase();
            if (!q) return normalizedCategories;
            return normalizedCategories.filter(
                (c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
            );
        }, [normalizedCategories, query]);

        return (
            <section className="w-full py-6 sm:py-10">
                <div className="max-w-7xl mx-auto space-y-6">
                    {/* Header Card */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-emeraldPrimary">
                                Curated Library
                            </span>
                            <h1 className="text-xl sm:text-2xl font-extrabold text-navyDark mt-0.5">
                                All Homeopathy Book Categories ({filteredCategories.length})
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                Kisi bhi category card par click karein aur uski books ka page open karein.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="relative min-w-[210px]">
                                <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                                <input
                                    type="text"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Search category..."
                                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emeraldPrimary"
                                />
                            </div>

                            {typeof onBackHome === 'function' && (
                                <button
                                    type="button"
                                    onClick={onBackHome}
                                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-2 cursor-pointer transition shrink-0"
                                >
                                    <i className="fa-solid fa-arrow-left"></i>
                                    <span>Back to Home</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Dynamic Categories Cards Grid */}
                    {filteredCategories.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
                            <p className="text-sm font-bold text-navyDark">Koi category nahi mili.</p>
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery('')}
                                    className="text-xs font-bold text-emeraldPrimary hover:underline cursor-pointer"
                                >
                                    Reset Search
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                            {filteredCategories.map((cat) => (
                                <div
                                    key={cat.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => onSelectCategory?.(cat.name)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            onSelectCategory?.(cat.name);
                                        }
                                    }}
                                    className={`bg-white rounded-2xl p-4 border border-slate-200 ${cat.theme.ring} hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between`}
                                >
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className={`w-10 h-10 ${cat.theme.bg} ${cat.theme.text} rounded-xl flex items-center justify-center text-base shrink-0`}>
                                                <i className={`fa-solid ${cat.theme.icon}`}></i>
                                            </div>
                                            <span className="text-[11px] font-semibold bg-slate-50 border border-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                                                {cat.count} {cat.count === 1 ? 'Title' : 'Titles'}
                                            </span>
                                        </div>

                                        <h2 className="font-bold text-navyDark text-sm sm:text-base leading-snug group-hover:text-emeraldPrimary transition-colors">
                                            {cat.name}
                                        </h2>
                                        <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                                            {cat.description}
                                        </p>
                                    </div>

                                    <div className={`mt-4 pt-3 border-t border-slate-100 text-xs font-bold ${cat.theme.text} flex items-center justify-between`}>
                                        <span>Browse Titles</span>
                                        <i className="fa-solid fa-arrow-right text-[11px] group-hover:translate-x-1 transition-transform"></i>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        );
    }

    window.CategoriesPage = CategoriesPage;
})();