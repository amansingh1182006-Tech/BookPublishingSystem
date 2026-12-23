function BookDetailPage({
    book,
    storeBooks = [],
    categoriesList = [],
    user,
    hasEverPurchasedPlan = false,
    checkUserPlanHistory,
    setPendingBookForPlan,
    openAuthModal,
    changeNavState,
    triggerToast,
    handleReadAccess,
    handleOpenSingleBookCheckoutWithSuggestion,
    onReadBook,
    onOpenBook,
    getBookAuthorName,
    getBookCategoryName,
    setSelectedCategoryFilter,
    onSelectRelatedBook,
    onBackToCatalog
}) {
    const [activeTab, setActiveTab] = React.useState('details'); // 'details' | 'chapters'
    const [selectedSection, setSelectedSection] = React.useState('');
    const [isFavourite, setIsFavourite] = React.useState(false);
    const [newsletterEmail, setNewsletterEmail] = React.useState('');
    const [relatedOffset, setRelatedOffset] = React.useState(0);
    const [extraMeta, setExtraMeta] = React.useState(null);

    React.useEffect(() => {
        setActiveTab('details');
        setSelectedSection('');
        setRelatedOffset(0);
        setExtraMeta(null);
    }, [book]);

    const extractYearFromValue = (val) => {
        if (val === undefined || val === null) return '';
        if (typeof val === 'number') {
            if (val >= 1800 && val <= 2100) return String(Math.floor(val));
            return '';
        }
        const str = String(val).trim();
        if (!str || str.toUpperCase() === 'N/A' || str === '0' || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined') {
            return '';
        }

        // Direct 4-digit year match (e.g., 2024, 1998, 2026-01-15)
        const yearMatch = str.match(/\b(18\d{2}|19\d{2}|20\d{2})\b/);
        if (yearMatch) return yearMatch[1];

        const parsed = new Date(str);
        if (!Number.isNaN(parsed.getTime())) {
            const yr = parsed.getFullYear();
            if (yr >= 1800 && yr <= 2100) return String(yr);
        }
        return '';
    };

    const getCleanString = (val) => {
        if (val === undefined || val === null) return '';
        const s = String(val).trim();
        if (!s || s.toUpperCase() === 'N/A' || s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined') {
            return '';
        }
        return s;
    };

    const bookKeyId = getCleanString(
        book?.id || book?.Id || book?.bookId || book?.raw?.id || book?.raw?.Id
    );
    const failedMetaIdsRef = React.useRef(new Set());

    React.useEffect(() => {
        if (!book || typeof book !== 'object') return;
        const targetId = bookKeyId;
        if (!targetId) return;
        if (failedMetaIdsRef.current.has(targetId)) return;

        const controller = new AbortController();
        let cancelled = false;

        const fetchBookMetaFallback = async () => {
            const endpoints = [
                `/api/single-book/book-preview/${encodeURIComponent(targetId)}`,
                `/api/author/book/${encodeURIComponent(targetId)}`
            ];

            for (const url of endpoints) {
                if (cancelled) return;
                try {
                    const res = await fetch(url, { signal: controller.signal });
                    if (res.status === 404) {
                        continue;
                    }
                    if (res.ok) {
                        const data = typeof window.safeJsonParse === 'function'
                            ? await window.safeJsonParse(res)
                            : await res.json();
                        const nested =
                            (data && typeof data.book === 'object' && data.book) ||
                            (data && typeof data.data === 'object' && data.data) ||
                            (data && typeof data.result === 'object' && data.result) ||
                            (data && typeof data.item === 'object' && data.item) ||
                            data;
                        if (!cancelled && nested && typeof nested === 'object') {
                            setExtraMeta(nested);
                            return;
                        }
                    }
                } catch (err) {
                    if (err?.name === 'AbortError') return;
                }
            }

            if (!cancelled) {
                failedMetaIdsRef.current.add(targetId);
            }
        };

        fetchBookMetaFallback();
        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [bookKeyId]);

    if (!book) return null;

    const pickFilledObject = (target, source) => {
        if (!source || typeof source !== 'object') return target;
        Object.keys(source).forEach((k) => {
            const val = source[k];
            if (val !== null && val !== undefined && String(val).trim() !== '' && String(val).trim().toUpperCase() !== 'N/A') {
                target[k] = val;
            }
        });
        return target;
    };

    const mergedBook = {};
    pickFilledObject(mergedBook, book?.raw);
    pickFilledObject(mergedBook, book?.meta);
    pickFilledObject(mergedBook, book?.details);
    pickFilledObject(mergedBook, book?.bookDetails);
    pickFilledObject(mergedBook, book);
    pickFilledObject(mergedBook, extraMeta);
    pickFilledObject(mergedBook, extraMeta?.book);
    pickFilledObject(mergedBook, extraMeta?.details);

    const bookId = getCleanString(mergedBook.id || mergedBook.Id || mergedBook.bookId);
    const coverSrc = getCleanString(mergedBook.image || mergedBook.Image || mergedBook.coverImage || mergedBook.coverUrl) || '/images/default-cover.png';
    const title = getCleanString(mergedBook.itemName || mergedBook.ItemName || mergedBook.name || mergedBook.title) || 'Untitled Edition';
    const author = typeof getBookAuthorName === 'function'
        ? getBookAuthorName(mergedBook)
        : (getCleanString(mergedBook.authorName || mergedBook.AuthorName || mergedBook.author) || 'Author');
    const category = typeof getBookCategoryName === 'function'
        ? getBookCategoryName(mergedBook)
        : (getCleanString(mergedBook.categoryName || mergedBook.CategoryName) || 'Homeopathy');

    const isbnCandidates = [
        mergedBook.isbn,
        mergedBook.ISBN,
        mergedBook.Isbn,
        mergedBook.isbnNo,
        mergedBook.IsbnNo,
        mergedBook.isbnNumber,
        mergedBook.IsbnNumber,
        mergedBook.isbn13,
        mergedBook.ISBN13,
        mergedBook.isbn10,
        mergedBook.ISBN10,
        mergedBook.bookIsbn,
        mergedBook.BookIsbn
    ];
    const isbn = isbnCandidates.map(getCleanString).find(Boolean) || 'N/A';

    const edition = getCleanString(mergedBook.edition || mergedBook.Edition) || 'Standard Edition';

    const yearCandidates = [
        mergedBook.publishingYear,
        mergedBook.PublishingYear,
        mergedBook.publicationYear,
        mergedBook.PublicationYear,
        mergedBook.publishYear,
        mergedBook.PublishYear,
        mergedBook.pubYear,
        mergedBook.PubYear,
        mergedBook.yearOfPublication,
        mergedBook.YearOfPublication,
        mergedBook.yearOfPub,
        mergedBook.YearOfPub,
        mergedBook.publishedYear,
        mergedBook.PublishedYear,
        mergedBook.releaseYear,
        mergedBook.ReleaseYear,
        mergedBook.editionYear,
        mergedBook.EditionYear,
        mergedBook.copyrightYear,
        mergedBook.CopyrightYear,
        mergedBook.firstPublished,
        mergedBook.FirstPublished,
        mergedBook.year,
        mergedBook.Year,
        mergedBook.publishedDate,
        mergedBook.PublishedDate,
        mergedBook.publicationDate,
        mergedBook.PublicationDate,
        mergedBook.publishDate,
        mergedBook.PublishDate,
        mergedBook.datePublished,
        mergedBook.DatePublished,
        mergedBook.dateOfPublication,
        mergedBook.DateOfPublication,
        mergedBook.releaseDate,
        mergedBook.ReleaseDate,
        mergedBook.createdDate,
        mergedBook.CreatedDate,
        mergedBook.createdAt,
        mergedBook.CreatedAt,
        mergedBook.createdOn,
        mergedBook.CreatedOn
    ];

    const STORAGE_KEY = 'bjain_book_publishing_years_v1';

    const saveBookPublishingYear = (idOrIsbn, year) => {
        const cleanYear = extractYearFromValue(year);
        if (!idOrIsbn || !cleanYear) return;
        try {
            const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
            current[String(idOrIsbn)] = cleanYear;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
        } catch (_) { }
    };

    let cachedYears = {};
    try {
        cachedYears = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
    } catch (_) {
        cachedYears = {};
    }

    const cachedYear =
        extractYearFromValue(cachedYears[bookId]) ||
        extractYearFromValue(cachedYears[isbn]) ||
        '';

    const safeBooksForYear = Array.isArray(storeBooks) ? storeBooks : [];
    const matchedStoreBook = safeBooksForYear.find((item) => {
        const itemId = getCleanString(item?.id || item?.Id || item?.bookId);
        return bookId && itemId && String(itemId) === String(bookId);
    });

    const storeYear = matchedStoreBook
        ? extractYearFromValue(
            matchedStoreBook.publishingYear ||
            matchedStoreBook.publicationYear ||
            matchedStoreBook.year
        )
        : '';

    const pubYear =
        yearCandidates.map(extractYearFromValue).find(Boolean) ||
        storeYear ||
        cachedYear ||
        String(new Date().getFullYear());

    const pages = getCleanString(
        mergedBook.noOfPages ||
        mergedBook.NoOfPages ||
        mergedBook.pages ||
        mergedBook.Pages ||
        mergedBook.totalPages ||
        mergedBook.TotalPages ||
        mergedBook.pageCount ||
        mergedBook.PageCount
    ) || 'N/A';

    const bookType = getCleanString(mergedBook.itemType || mergedBook.ItemType) || 'Book';
    const affiliation = getCleanString(
        mergedBook.authorAffiliation ||
        mergedBook.AuthorAffiliation ||
        mergedBook.publisherName ||
        mergedBook.PublisherName ||
        mergedBook.vendorName ||
        mergedBook.VendorName
    ) || 'B. Jain Publishers';
    const description = getCleanString(
        mergedBook.description ||
        mergedBook.Description ||
        mergedBook.shortDescription ||
        mergedBook.ShortDescription
    ) || `${title} by ${author} — available in ${category}.`;

    const sectionsList = Array.isArray(mergedBook.sections) && mergedBook.sections.length > 0
        ? mergedBook.sections
        : ['Section 1: Overview & Introduction', 'Section 2: Core Reference & Case Notes', 'Section 3: Index & Appendix'];

    const chaptersList = Array.isArray(mergedBook.chapters) && mergedBook.chapters.length > 0
        ? mergedBook.chapters
        : sectionsList.map((sec, idx) => ({
            id: idx + 1,
            title: typeof sec === 'string' ? sec : (sec.title || `Chapter ${idx + 1}`),
            page: sec.page || (idx + 1) * 12
        }));

    const safeBooks = Array.isArray(storeBooks) ? storeBooks : [];
    const sameCategoryBooks = safeBooks.filter(item => {
        const itemId = item.id || item.Id;
        if (String(itemId) === String(bookId)) return false;
        const itemCat = typeof getBookCategoryName === 'function'
            ? getBookCategoryName(item)
            : (item.categoryName || '');
        return String(itemCat).toLowerCase() === String(category).toLowerCase();
    });

    const relatedPool = sameCategoryBooks.length > 0
        ? sameCategoryBooks
        : safeBooks.filter(item => String(item.id || item.Id) !== String(bookId));

    const visibleRelated = relatedPool.slice(relatedOffset, relatedOffset + 4);

    const isCurrentBookUnlocked = Boolean(
        mergedBook?.isUnlocked === true ||
        mergedBook?.hasAccess === true ||
        mergedBook?.isFree === true
    );

    const openSubscriptionPlansView = (bkItem) => {
        if (!bkItem) return;
        if (typeof setPendingBookForPlan === 'function') {
            setPendingBookForPlan(bkItem);
        }

        if (typeof window.openSubscriptionPlansFullScreen === 'function') {
            window.openSubscriptionPlansFullScreen(bkItem);
        }

        window.dispatchEvent(
            new CustomEvent('bjain:open-subscription-plans', {
                detail: {
                    section: 'subscription',
                    fullScreen: true,
                    fromLockedBookAction: true,
                    userInitiated: true,
                    pendingBook: bkItem
                }
            })
        );

        if (typeof changeNavState === 'function') {
            changeNavState({
                activeTab: user?.isLoggedIn ? 'reader-profile' : 'subscription',
                profileSection: 'subscription',
                section: 'subscription',
                pendingBook: bkItem
            });
        }

        window.scrollTo({ top: 0, behavior: 'auto' });
        if (typeof triggerToast === 'function') {
            triggerToast('This book is locked. Please choose a Subscription Plan.');
        }
    };

    const handleBuyClick = async (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (!user?.isLoggedIn) {
            if (typeof setPendingBookForPlan === 'function') setPendingBookForPlan(mergedBook);
            if (typeof openAuthModal === 'function') openAuthModal('login');
            return;
        }

        if (!isCurrentBookUnlocked) {
            openSubscriptionPlansView(mergedBook);
            return;
        }

        if (typeof handleOpenSingleBookCheckoutWithSuggestion === 'function') {
            handleOpenSingleBookCheckoutWithSuggestion(mergedBook);
        }
    };

    const handleReadClick = async (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (!user?.isLoggedIn) {
            if (typeof setPendingBookForPlan === 'function') setPendingBookForPlan(mergedBook);
            if (typeof openAuthModal === 'function') openAuthModal('login');
            return;
        }

        if (!isCurrentBookUnlocked) {
            if (typeof setPendingBookForPlan === 'function') setPendingBookForPlan(mergedBook);
            openSubscriptionPlansView(mergedBook);
            return;
        }

        const bookPayload = {
            ...mergedBook,
            id: bookId || mergedBook.id || mergedBook.bookId,
            bookId: bookId || mergedBook.bookId || mergedBook.id,
            isUnlocked: true,
            hasAccess: true
        };

        if (typeof handleReadAccess === 'function') {
            await handleReadAccess(bookPayload);
        } else if (typeof onReadBook === 'function') {
            await onReadBook(bookPayload);
        } else if (typeof onOpenBook === 'function') {
            await onOpenBook(bookPayload);
        } else if (typeof triggerToast === 'function') {
            triggerToast('Reader handler not connected on this page.', 'error');
        }
    };

    return (
        <section id="book-detail-page" className="bg-[#F4F6F9] m-0 p-0 pb-8 border-b border-slate-200 min-h-screen">
            <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-3">

                {/* TOP ACTION & BREADCRUMB BAR */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4 bg-white px-4 py-2.5 rounded-xl border border-slate-200/90 shadow-xs">
                    <button
                        type="button"
                        onClick={() => {
                            if (typeof onBackToCatalog === 'function') onBackToCatalog();
                            else if (typeof changeNavState === 'function') changeNavState({ activeTab: 'store' });
                        }}
                        className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emeraldLight/80 hover:bg-emeraldPrimary text-emeraldPrimary hover:text-white border border-emeraldPrimary/30 hover:border-emeraldPrimary text-xs font-semibold shadow-2xs transition-all duration-200 cursor-pointer">
                        <span className="w-5 h-5 rounded-full bg-white/90 group-hover:bg-white/20 text-emeraldPrimary group-hover:text-white flex items-center justify-center transition-colors">
                            <i className="fa-solid fa-arrow-left text-[10px] group-hover:-translate-x-0.5 transition-transform"></i>
                        </span>
                        <span>Back to Catalog</span>
                    </button>

                    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 truncate max-w-full">
                        <span className="hover:text-navyDark transition">Home</span>
                        <i className="fa-solid fa-chevron-right text-[9px] text-slate-300"></i>
                        <span className="hover:text-navyDark transition">{category}</span>
                        <i className="fa-solid fa-chevron-right text-[9px] text-slate-300"></i>
                        <span className="text-navyDark font-semibold truncate">{title}</span>
                    </nav>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

                    {/* LEFT SIDEBAR: CATEGORIES, TESTIMONIALS & NEWSLETTERS */}
                    <aside className="lg:col-span-3 space-y-4">
                        <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-xs">
                            <div className="bg-navyDark text-white px-4 py-2.5 flex items-center justify-between">
                                <span className="text-xs font-semibold tracking-wide uppercase">Categories</span>
                                <i className="fa-solid fa-layer-group text-white/70 text-xs"></i>
                            </div>
                            <div className="p-2 max-h-[300px] overflow-y-auto space-y-0.5 text-xs">
                                {(Array.isArray(categoriesList) && categoriesList.length > 0
                                    ? categoriesList.map(c => c.categoryName || c.name).filter(Boolean)
                                    : ['Materia Medica', 'Repertory', 'Organon', 'Clinical', 'Pharmacy']
                                ).map(catName => {
                                    const isActive = String(catName).toLowerCase() === String(category).toLowerCase();
                                    return (
                                        <button
                                            key={catName}
                                            type="button"
                                            onClick={() => {
                                                setSelectedCategoryFilter && setSelectedCategoryFilter(catName);
                                                changeNavState && changeNavState({ activeTab: 'store' });
                                            }}
                                            className={`w-full text-left px-3 py-2 flex items-center gap-2.5 transition cursor-pointer rounded-lg ${isActive
                                                ? 'bg-emeraldLight text-emeraldPrimary font-semibold border border-emeraldPrimary/20'
                                                : 'text-slate-700 hover:bg-slate-50 border border-transparent'}`}>
                                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? 'bg-emeraldPrimary' : 'bg-slate-300'}`}></span>
                                            <span className="truncate">{catName}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="p-2.5 bg-slate-50 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedCategoryFilter && setSelectedCategoryFilter('All');
                                        changeNavState && changeNavState({ activeTab: 'store' });
                                    }}
                                    className="w-full bg-navyDark hover:bg-emeraldPrimary text-white text-xs font-semibold py-2 rounded-lg transition cursor-pointer shadow-2xs">
                                    All Categories
                                </button>
                            </div>
                        </div>

                        {/* TESTIMONIALS */}
                        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-xs space-y-2.5">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                <h3 className="text-xs font-semibold text-navyDark uppercase tracking-wide">
                                    Testimonials
                                </h3>
                                <i className="fa-solid fa-quote-right text-emeraldPrimary/40 text-sm"></i>
                            </div>
                            <p className="text-xs text-slate-600 italic leading-relaxed">
                                "Structured reference editions and clear indexing make case review and study fast and reliable."
                            </p>
                            <div className="pt-1 flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-emeraldLight text-emeraldPrimary font-bold text-[10px] flex items-center justify-center">
                                    RV
                                </div>
                                <div>
                                    <div className="text-xs font-semibold text-navyDark leading-tight">Dr. R. K. Verma</div>
                                    <div className="text-[11px] text-slate-500">Clinical Practitioner</div>
                                </div>
                            </div>
                        </div>

                        {/* NEWSLETTERS */}
                        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-xs space-y-2.5">
                            <h3 className="text-xs font-semibold text-navyDark uppercase tracking-wide border-b border-slate-100 pb-2">
                                Newsletters
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Subscribe for new releases, editions, and library updates.
                            </p>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    if (!newsletterEmail.trim()) return;
                                    triggerToast && triggerToast('Subscribed to newsletter updates.');
                                    setNewsletterEmail('');
                                }}
                                className="space-y-2">
                                <input
                                    type="email"
                                    required
                                    value={newsletterEmail}
                                    onChange={(e) => setNewsletterEmail(e.target.value)}
                                    placeholder="Your Email"
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs outline-none focus:border-emeraldPrimary focus:ring-2 focus:ring-emeraldPrimary/15 transition"
                                />
                                <button
                                    type="submit"
                                    className="w-full bg-emeraldPrimary hover:bg-emeraldHover text-white text-xs font-semibold py-2 rounded-lg transition cursor-pointer shadow-2xs">
                                    Subscribe
                                </button>
                            </form>
                        </div>
                    </aside>

                    {/* RIGHT MAIN CONTENT */}
                    <div className="lg:col-span-9 space-y-5">

                        {/* TOP BOOK SUMMARY CARD */}
                        <div className="bg-white rounded-xl border border-slate-200/90 p-4 sm:p-6 shadow-xs">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">

                                {/* COVER + SHARE */}
                                <div className="md:col-span-4 space-y-3">
                                    <div className="aspect-[3/4] bg-gradient-to-b from-creamBg to-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-center shadow-inner">
                                        <img
                                            src={coverSrc}
                                            alt={title}
                                            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/default-cover.png'; }}
                                            className="max-h-full max-w-full w-auto h-auto object-contain rounded-md shadow-md"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-[11px] font-medium text-slate-600">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (navigator.clipboard) navigator.clipboard.writeText(window.location.href);
                                                triggerToast && triggerToast('Book link copied to share.');
                                            }}
                                            className="bg-slate-50 hover:bg-emeraldLight hover:text-emeraldPrimary border border-slate-200 rounded-lg py-2 flex items-center justify-center gap-1.5 cursor-pointer transition">
                                            <i className="fa-solid fa-share-nodes text-xs"></i>
                                            <span>Refer</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => triggerToast && triggerToast('Recommendation noted.')}
                                            className="bg-slate-50 hover:bg-emeraldLight hover:text-emeraldPrimary border border-slate-200 rounded-lg py-2 flex items-center justify-center gap-1.5 cursor-pointer transition">
                                            <i className="fa-solid fa-building-columns text-xs"></i>
                                            <span>Recommend</span>
                                        </button>
                                    </div>
                                </div>

                                {/* TITLE, META BADGES, DESCRIPTION, SECTION DROPDOWN & BUTTONS */}
                                <div className="md:col-span-8 space-y-4">
                                    <div className="space-y-2 border-b border-slate-100 pb-3.5">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emeraldLight text-emeraldPrimary border border-emeraldPrimary/20">
                                                {category}
                                            </span>
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                                                {edition}
                                            </span>
                                            {pubYear !== 'N/A' && (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                                                    {pubYear}
                                                </span>
                                            )}
                                        </div>

                                        <h1 className="text-xl sm:text-2xl font-bold text-navyDark leading-snug tracking-tight">
                                            {title}
                                        </h1>
                                        <p className="text-xs sm:text-sm text-slate-500">
                                            by <span className="font-semibold text-slate-800">{author}</span>
                                        </p>
                                    </div>

                                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                                        {description}
                                    </p>

                                    {/* QUICK SPEC STRIP */}

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                        <div className="bg-slate-50/90 border border-slate-200/80 rounded-lg px-3 py-2">
                                            <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Year</div>
                                            <div className="text-xs font-bold text-navyDark mt-0.5">{pubYear}</div>
                                        </div>
                                        <div className="bg-slate-50/90 border border-slate-200/80 rounded-lg px-3 py-2">
                                            <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Pages</div>
                                            <div className="text-xs font-bold text-navyDark mt-0.5">{pages}</div>
                                        </div>
                                        <div className="bg-slate-50/90 border border-slate-200/80 rounded-lg px-3 py-2">
                                            <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Type</div>
                                            <div className="text-xs font-bold text-navyDark mt-0.5">{bookType}</div>
                                        </div>
                                        <div className="bg-slate-50/90 border border-slate-200/80 rounded-lg px-3 py-2">
                                            <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">ISBN</div>
                                            <div className="text-[11px] font-bold text-navyDark mt-0.5 font-mono truncate">{isbn}</div>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-semibold text-slate-600 block">Jump to Section</label>
                                        <select
                                            aria-label="Select Section"
                                            value={selectedSection}
                                            onChange={(e) => setSelectedSection(e.target.value)}
                                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 outline-none focus:border-emeraldPrimary focus:ring-2 focus:ring-emeraldPrimary/15 transition">
                                            <option value="">Select Section</option>
                                            {sectionsList.map((sec, i) => {
                                                const label = typeof sec === 'string' ? sec : (sec.title || `Section ${i + 1}`);
                                                return <option key={i} value={label}>{label}</option>;
                                            })}
                                        </select>
                                        <p className="text-[11px] text-slate-400">
                                            {selectedSection
                                                ? `Selected: ${selectedSection}`
                                                : 'Choose a section above to jump directly.'}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                                        <button
                                            type="button"
                                            onClick={handleBuyClick}
                                            className="bg-emeraldPrimary hover:bg-emeraldHover text-white font-semibold px-5 py-2.5 rounded-lg text-xs cursor-pointer transition shadow-sm hover:shadow">
                                            {isCurrentBookUnlocked ? 'Buy Extra Copy' : 'Unlock / Buy Plan'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleReadClick}
                                            className="bg-navyDark hover:bg-navyDeep text-white font-semibold px-5 py-2.5 rounded-lg text-xs cursor-pointer transition shadow-sm hover:shadow">
                                            {isCurrentBookUnlocked ? 'Read Book' : '🔒 Read Book (Plans)'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsFavourite(prev => !prev);
                                                triggerToast && triggerToast('Favourites list updated.');
                                            }}
                                            className={`text-xs font-semibold px-4 py-2.5 rounded-lg border transition cursor-pointer ${isFavourite
                                                ? 'bg-goldLight text-navyDark border-goldAccent'
                                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`}>
                                            {isFavourite ? 'In Favourites' : 'Add to Favourites'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* TABS: BOOK DETAIL | CHAPTERS */}
                        <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-xs">
                            <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2.5 gap-2 text-xs font-semibold">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('details')}
                                    className={`px-4 py-2 rounded-t-lg border-t border-x transition cursor-pointer ${activeTab === 'details'
                                        ? 'bg-white text-navyDark border-slate-200 -mb-px shadow-2xs'
                                        : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'}`}>
                                    Book Detail
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('chapters')}
                                    className={`px-4 py-2 rounded-t-lg border-t border-x transition cursor-pointer ${activeTab === 'chapters'
                                        ? 'bg-white text-navyDark border-slate-200 -mb-px shadow-2xs'
                                        : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'}`}>
                                    Chapters
                                </button>
                            </div>

                            {activeTab === 'details' ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <tbody className="divide-y divide-slate-100">
                                            <tr className="hover:bg-slate-50/60 transition">
                                                <th className="py-2.5 px-4 font-semibold text-slate-600 w-44 bg-slate-50/70 align-top">Author</th>
                                                <td className="py-2.5 px-4 text-slate-800 font-medium">{author}</td>
                                            </tr>
                                            <tr className="hover:bg-slate-50/60 transition">
                                                <th className="py-2.5 px-4 font-semibold text-slate-600 bg-slate-50/70 align-top">Affiliation / Publisher</th>
                                                <td className="py-2.5 px-4 text-slate-700">{affiliation}</td>
                                            </tr>
                                            <tr className="hover:bg-slate-50/60 transition">
                                                <th className="py-2.5 px-4 font-semibold text-slate-600 bg-slate-50/70">ISBN</th>
                                                <td className="py-2.5 px-4 text-slate-800 font-mono">{isbn}</td>
                                            </tr>
                                            <tr className="hover:bg-slate-50/60 transition">
                                                <th className="py-2.5 px-4 font-semibold text-slate-600 bg-slate-50/70">Category</th>
                                                <td className="py-2.5 px-4 text-slate-800">{category}</td>
                                            </tr>
                                            <tr className="hover:bg-slate-50/60 transition">
                                                <th className="py-2.5 px-4 font-semibold text-slate-600 bg-slate-50/70">Edition</th>
                                                <td className="py-2.5 px-4 text-slate-800">{edition}</td>
                                            </tr>
                                            <tr className="hover:bg-slate-50/60 transition">
                                                <th className="py-2.5 px-4 font-semibold text-slate-600 bg-slate-50/70">Publishing Year</th>
                                                <td className="py-2.5 px-4 text-slate-800 font-semibold">{pubYear}</td>
                                            </tr>
                                            <tr className="hover:bg-slate-50/60 transition">
                                                <th className="py-2.5 px-4 font-semibold text-slate-600 bg-slate-50/70">Pages</th>
                                                <td className="py-2.5 px-4 text-slate-800">{pages}</td>
                                            </tr>
                                            <tr className="hover:bg-slate-50/60 transition">
                                                <th className="py-2.5 px-4 font-semibold text-slate-600 bg-slate-50/70">Book Type</th>
                                                <td className="py-2.5 px-4 text-slate-800">{bookType}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="p-4 space-y-2 text-xs">
                                    {chaptersList.map((ch, idx) => (
                                        <div
                                            key={ch.id || idx}
                                            className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200/80 hover:border-emeraldPrimary/40 transition">
                                            <span className="font-semibold text-navyDark">{ch.title}</span>
                                            <button
                                                type="button"
                                                onClick={handleReadClick}
                                                className="text-emeraldPrimary font-semibold hover:underline cursor-pointer shrink-0 ml-3">
                                                Open Reader →
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* RELATED BOOKS */}
                        {visibleRelated.length > 0 && (
                            <div className="bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3.5">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                                    <h2 className="text-sm font-bold text-navyDark">
                                        Related Books
                                    </h2>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setRelatedOffset(prev => Math.max(0, prev - 1))}
                                            disabled={relatedOffset === 0}
                                            className="w-7 h-7 rounded-full bg-emeraldPrimary hover:bg-emeraldHover disabled:bg-slate-300 text-white flex items-center justify-center text-[11px] cursor-pointer transition">
                                            <i className="fa-solid fa-chevron-left"></i>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setRelatedOffset(prev => (prev + 4 < relatedPool.length ? prev + 1 : 0))}
                                            className="w-7 h-7 rounded-full bg-emeraldPrimary hover:bg-emeraldHover text-white flex items-center justify-center text-[11px] cursor-pointer transition">
                                            <i className="fa-solid fa-chevron-right"></i>
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                                    {visibleRelated.map(rel => {
                                        const relCover = rel.image || rel.Image || '/images/default-cover.png';
                                        const relTitle = rel.itemName || rel.ItemName || 'Book Title';
                                        const relAuthor = typeof getBookAuthorName === 'function' ? getBookAuthorName(rel) : (rel.authorName || '');
                                        return (
                                            <div
                                                key={rel.id || rel.Id}
                                                onClick={() => {
                                                    if (typeof onSelectRelatedBook === 'function') onSelectRelatedBook(rel);
                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                }}
                                                className="group border border-slate-200/90 hover:border-emeraldPrimary rounded-xl p-3 bg-slate-50/50 hover:bg-white flex flex-col justify-between cursor-pointer transition-all duration-200 hover:shadow-sm">
                                                <div>
                                                    <div className="aspect-[3/4] bg-white rounded-lg p-2 flex items-center justify-center border border-slate-100 mb-2.5 overflow-hidden">
                                                        <img
                                                            src={relCover}
                                                            alt={relTitle}
                                                            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/default-cover.png'; }}
                                                            className="max-h-full max-w-full w-auto h-auto object-contain group-hover:scale-[1.03] transition-transform duration-200"
                                                        />
                                                    </div>
                                                    <h3 className="text-xs font-semibold text-navyDark line-clamp-2 leading-snug group-hover:text-emeraldPrimary transition-colors">
                                                        {relTitle}
                                                    </h3>
                                                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{relAuthor}</p>
                                                </div>
                                                <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-end text-[11px] font-semibold text-emeraldPrimary">
                                                    <span>View →</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </section>
    );
}
window.BookDetailPage = BookDetailPage;