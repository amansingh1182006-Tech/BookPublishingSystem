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
        const str = String(val).trim();
        if (!str || str.toUpperCase() === 'N/A' || str === '0') return '';

        // Direct 4-digit year match (e.g., 2024 or 1998)
        const yearMatch = str.match(/\b(19\d{2}|20\d{2})\b/);
        if (yearMatch) return yearMatch[1];

        const parsed = new Date(str);
        if (!Number.isNaN(parsed.getTime())) {
            const yr = parsed.getFullYear();
            if (yr >= 1900 && yr <= 2100) return String(yr);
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

    React.useEffect(() => {
        if (!book || typeof book !== 'object') return;
        const targetId = getCleanString(book.id || book.Id || book.bookId || book.raw?.id || book.raw?.Id);
        if (!targetId) return;

        let cancelled = false;
        const fetchBookMetaFallback = async () => {
            const endpoints = [
                `/api/single-book/book-preview/${encodeURIComponent(targetId)}`,
                `/api/author/book/${encodeURIComponent(targetId)}`
            ];

            for (const url of endpoints) {
                try {
                    const res = await fetch(url);
                    if (res.ok) {
                        const data = typeof window.safeJsonParse === 'function'
                            ? await window.safeJsonParse(res)
                            : await res.json();
                        const nested = (data && typeof data.book === 'object') ? data.book : data;
                        if (!cancelled && nested && typeof nested === 'object') {
                            setExtraMeta(nested);
                            break;
                        }
                    }
                } catch (_) { }
            }
        };

        fetchBookMetaFallback();
        return () => { cancelled = true; };
    }, [book]);

    if (!book) return null;

    const mergedBook = {
        ...(book.raw && typeof book.raw === 'object' ? book.raw : {}),
        ...book,
        ...(extraMeta && typeof extraMeta === 'object' ? extraMeta : {})
    };

    const bookId = getCleanString(mergedBook.id || mergedBook.Id || mergedBook.bookId);
    const coverSrc = getCleanString(mergedBook.image || mergedBook.Image || mergedBook.coverImage || mergedBook.coverUrl) || '/images/default-cover.png';
    const title = getCleanString(mergedBook.itemName || mergedBook.ItemName || mergedBook.name || mergedBook.title) || 'Untitled Edition';
    const author = typeof getBookAuthorName === 'function'
        ? getBookAuthorName(mergedBook)
        : (getCleanString(mergedBook.authorName || mergedBook.AuthorName || mergedBook.author) || 'Author');
    const category = typeof getBookCategoryName === 'function'
        ? getBookCategoryName(mergedBook)
        : (getCleanString(mergedBook.categoryName || mergedBook.CategoryName) || 'Homeopathy');
    const price = mergedBook.price !== undefined && mergedBook.price !== null ? mergedBook.price : (mergedBook.Price ?? 0);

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
        mergedBook.yearOfPublication,
        mergedBook.YearOfPublication,
        mergedBook.publishedYear,
        mergedBook.PublishedYear,
        mergedBook.year,
        mergedBook.Year,
        mergedBook.publishedDate,
        mergedBook.PublishedDate,
        mergedBook.publicationDate,
        mergedBook.PublicationDate,
        mergedBook.createdAt,
        mergedBook.CreatedAt
    ];
    const pubYear = yearCandidates.map(extractYearFromValue).find(Boolean) || 'N/A';

    const pages = getCleanString(mergedBook.noOfPages || mergedBook.NoOfPages || mergedBook.pages || mergedBook.Pages) || 'N/A';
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
        mergedBook?.isFree === true ||
        Number(price) === 0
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
        <section id="book-detail-page" className="bg-[#F7F8FA] m-0 p-0 pb-4 border-b border-slate-200">
            <div className="w-full px-3 sm:px-6 lg:px-8 pt-0">

                {/* TOP BREADCRUMB & BACK BAR FLUSH WITH NAVBAR */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 py-2 border-b border-slate-200 text-xs">
                    <button
                        type="button"
                        onClick={() => {
                            if (typeof onBackToCatalog === 'function') onBackToCatalog();
                            else if (typeof changeNavState === 'function') changeNavState({ activeTab: 'store' });
                        }}
                        className="inline-flex items-center gap-1.5 font-medium text-emeraldPrimary hover:underline cursor-pointer">
                        <i className="fa-solid fa-arrow-left text-[11px]"></i>
                        <span>Back to Catalog</span>
                    </button>
                    <div className="text-slate-500 truncate">
                        <span>Home</span> <span className="mx-1">/</span>
                        <span>{category}</span> <span className="mx-1">/</span>
                        <span className="text-slate-700 font-medium">{title}</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

                    {/* LEFT SIDEBAR: CATEGORIES, TESTIMONIALS & NEWSLETTERS */}
                    <aside className="lg:col-span-3 space-y-3">
                        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-2xs">
                            <div className="bg-navyDark text-white px-3.5 py-2 text-xs font-semibold tracking-wide">
                                Categories
                            </div>
                            <div className="p-1.5 max-h-[300px] overflow-y-auto divide-y divide-slate-100 text-xs">
                                {(Array.isArray(categoriesList) && categoriesList.length > 0
                                    ? categoriesList.map(c => c.categoryName || c.name).filter(Boolean)
                                    : ['Materia Medica', 'Repertory', 'Organon', 'Clinical', 'Pharmacy']
                                ).map(catName => (
                                    <button
                                        key={catName}
                                        type="button"
                                        onClick={() => {
                                            setSelectedCategoryFilter && setSelectedCategoryFilter(catName);
                                            changeNavState && changeNavState({ activeTab: 'store' });
                                        }}
                                        className={`w-full text-left px-2.5 py-1.5 flex items-center gap-2 transition cursor-pointer rounded ${String(catName).toLowerCase() === String(category).toLowerCase()
                                            ? 'bg-emeraldLight text-emeraldPrimary font-semibold'
                                            : 'text-slate-700 hover:bg-slate-50'}`}>
                                        <span className="w-1.5 h-1.5 rounded-full bg-emeraldPrimary shrink-0"></span>
                                        <span className="truncate">{catName}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="p-2 bg-slate-50 border-t border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedCategoryFilter && setSelectedCategoryFilter('All');
                                        changeNavState && changeNavState({ activeTab: 'store' });
                                    }}
                                    className="w-full bg-navyDark hover:bg-emeraldPrimary text-white text-[11px] font-medium py-1.5 rounded-md transition cursor-pointer">
                                    All Categories
                                </button>
                            </div>
                        </div>

                        {/* TESTIMONIALS */}
                        <div className="bg-white rounded-lg border border-slate-200 p-3.5 shadow-2xs space-y-2">
                            <h3 className="text-xs font-semibold text-navyDark border-b border-slate-100 pb-1.5">
                                Testimonials
                            </h3>
                            <p className="text-xs text-slate-600 italic leading-snug">
                                "Structured reference editions and clear indexing make case review and study fast and reliable."
                            </p>
                            <div>
                                <div className="text-xs font-semibold text-navyDark">Dr. R. K. Verma</div>
                                <div className="text-[11px] text-slate-500">Clinical Practitioner</div>
                            </div>
                        </div>

                        {/* NEWSLETTERS */}
                        <div className="bg-white rounded-lg border border-slate-200 p-3.5 shadow-2xs space-y-2">
                            <h3 className="text-xs font-semibold text-navyDark border-b border-slate-100 pb-1.5">
                                Newsletters
                            </h3>
                            <p className="text-xs text-slate-500 leading-snug">
                                Subscribe for new releases, editions, and library updates.
                            </p>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    if (!newsletterEmail.trim()) return;
                                    triggerToast && triggerToast('Subscribed to newsletter updates.');
                                    setNewsletterEmail('');
                                }}
                                className="space-y-1.5">
                                <input
                                    type="email"
                                    required
                                    value={newsletterEmail}
                                    onChange={(e) => setNewsletterEmail(e.target.value)}
                                    placeholder="Your Email"
                                    className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-xs outline-none focus:border-emeraldPrimary"
                                />
                                <button
                                    type="submit"
                                    className="w-full bg-emeraldPrimary hover:bg-emeraldHover text-white text-xs font-medium py-1.5 rounded-md transition cursor-pointer">
                                    Subscribe
                                </button>
                            </form>
                        </div>
                    </aside>

                    {/* RIGHT MAIN CONTENT */}
                    <div className="lg:col-span-9 space-y-4">

                        {/* TOP BOOK SUMMARY CARD */}
                        <div className="bg-white rounded-lg border border-slate-200 p-3.5 sm:p-4 shadow-2xs">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">

                                {/* COVER + SHARE */}
                                <div className="md:col-span-4 space-y-2">
                                    <div className="aspect-[3/4] bg-creamBg border border-slate-200 rounded-md p-2.5 flex items-center justify-center">
                                        <img
                                            src={coverSrc}
                                            alt={title}
                                            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/default-cover.png'; }}
                                            className="max-h-full max-w-full w-auto h-auto object-contain rounded shadow-2xs"
                                        />
                                    </div>

                                    <div className="flex items-center justify-around pt-1.5 border-t border-slate-100 text-[11px] font-medium text-slate-600">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (navigator.clipboard) navigator.clipboard.writeText(window.location.href);
                                                triggerToast && triggerToast('Book link copied to share.');
                                            }}
                                            className="hover:text-emeraldPrimary flex items-center gap-1 cursor-pointer py-0.5">
                                            <i className="fa-solid fa-share-nodes text-xs"></i>
                                            <span>Refer</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => triggerToast && triggerToast('Recommendation noted.')}
                                            className="hover:text-emeraldPrimary flex items-center gap-1 cursor-pointer py-0.5">
                                            <i className="fa-solid fa-building-columns text-xs"></i>
                                            <span>Recommend</span>
                                        </button>
                                    </div>
                                </div>

                                {/* TITLE, DESCRIPTION, SECTION DROPDOWN & BUTTONS */}
                                <div className="md:col-span-8 space-y-2.5">
                                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2">
                                        <div>
                                            <h1 className="text-lg sm:text-xl font-bold text-navyDark leading-snug">
                                                {title}
                                            </h1>
                                            <p className="text-xs text-slate-500 mt-0.5">
                                                by <span className="font-medium text-slate-700">{author}</span>
                                            </p>
                                        </div>
                                        <div className="text-base sm:text-lg font-bold text-navyDark">
                                            ₹{Number(price).toLocaleString('en-IN')}
                                        </div>
                                    </div>

                                    <p className="text-xs text-slate-600 leading-normal">
                                        {description}
                                    </p>

                                    <div className="space-y-1">
                                        <select
                                            aria-label="Select Section"
                                            value={selectedSection}
                                            onChange={(e) => setSelectedSection(e.target.value)}
                                            className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-emeraldPrimary">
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

                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        <button
                                            type="button"
                                            onClick={handleBuyClick}
                                            className="bg-emeraldPrimary hover:bg-emeraldHover text-white font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer transition">
                                            {isCurrentBookUnlocked ? 'Buy Extra Copy' : 'Unlock / Buy Plan'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleReadClick}
                                            className="bg-navyDark hover:bg-navyDeep text-white font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer transition">
                                            {isCurrentBookUnlocked ? 'Read Book' : '🔒 Read Book (Plans)'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsFavourite(prev => !prev);
                                                triggerToast && triggerToast('Favourites list updated.');
                                            }}
                                            className={`text-xs font-medium px-3 py-2 rounded-lg border transition cursor-pointer ${isFavourite
                                                ? 'bg-goldLight text-navyDark border-goldAccent'
                                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`}>
                                            {isFavourite ? 'In Favourites' : 'Add to Favourites'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* TABS: BOOK DETAIL | CHAPTERS */}
                        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-2xs">
                            <div className="flex border-b border-slate-200 bg-slate-50/80 px-3 pt-1.5 gap-1.5 text-xs font-medium">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('details')}
                                    className={`px-3 py-1.5 rounded-t-md border-t border-x transition cursor-pointer ${activeTab === 'details'
                                        ? 'bg-white text-navyDark font-semibold border-slate-200 -mb-px'
                                        : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'}`}>
                                    Book Detail
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('chapters')}
                                    className={`px-3 py-1.5 rounded-t-md border-t border-x transition cursor-pointer ${activeTab === 'chapters'
                                        ? 'bg-white text-navyDark font-semibold border-slate-200 -mb-px'
                                        : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'}`}>
                                    Chapters
                                </button>
                            </div>

                            {activeTab === 'details' ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <tbody className="divide-y divide-slate-200">
                                            <tr>
                                                <th className="py-2 px-3 font-medium text-slate-600 w-40 bg-slate-50/50 align-top">Author</th>
                                                <td className="py-2 px-3 text-slate-800">{author}</td>
                                            </tr>
                                            <tr>
                                                <th className="py-2 px-3 font-medium text-slate-600 bg-slate-50/50 align-top">Affiliation / Publisher</th>
                                                <td className="py-2 px-3 text-slate-600">{affiliation}</td>
                                            </tr>
                                            <tr>
                                                <th className="py-2 px-3 font-medium text-slate-600 bg-slate-50/50">ISBN</th>
                                                <td className="py-2 px-3 text-slate-700 font-mono">{isbn}</td>
                                            </tr>
                                            <tr>
                                                <th className="py-2 px-3 font-medium text-slate-600 bg-slate-50/50">Category</th>
                                                <td className="py-2 px-3 text-slate-700">{category}</td>
                                            </tr>
                                            <tr>
                                                <th className="py-2 px-3 font-medium text-slate-600 bg-slate-50/50">Edition</th>
                                                <td className="py-2 px-3 text-slate-700">{edition}</td>
                                            </tr>
                                            <tr>
                                                <th className="py-2 px-3 font-medium text-slate-600 bg-slate-50/50">Publishing Year</th>
                                                <td className="py-2 px-3 text-slate-700">{pubYear}</td>
                                            </tr>
                                            <tr>
                                                <th className="py-2 px-3 font-medium text-slate-600 bg-slate-50/50">Pages</th>
                                                <td className="py-2 px-3 text-slate-700">{pages}</td>
                                            </tr>
                                            <tr>
                                                <th className="py-2 px-3 font-medium text-slate-600 bg-slate-50/50">Book Type</th>
                                                <td className="py-2 px-3 text-slate-700">{bookType}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="p-3 space-y-1.5 text-xs">
                                    {chaptersList.map((ch, idx) => (
                                        <div
                                            key={ch.id || idx}
                                            className="flex items-center justify-between px-3 py-2 rounded-md bg-creamBg border border-slate-200/80">
                                            <span className="font-medium text-navyDark">{ch.title}</span>
                                            <button
                                                type="button"
                                                onClick={handleReadClick}
                                                className="text-emeraldPrimary font-medium hover:underline cursor-pointer">
                                                Open Reader →
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* RELATED BOOKS */}
                        {visibleRelated.length > 0 && (
                            <div className="bg-white rounded-lg border border-slate-200 p-3.5 sm:p-4 shadow-2xs space-y-3">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                    <h2 className="text-sm font-semibold text-navyDark">
                                        Related Books
                                    </h2>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setRelatedOffset(prev => Math.max(0, prev - 1))}
                                            disabled={relatedOffset === 0}
                                            className="w-6 h-6 rounded-full bg-emeraldPrimary disabled:bg-slate-300 text-white flex items-center justify-center text-[11px] cursor-pointer">
                                            <i className="fa-solid fa-chevron-left"></i>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setRelatedOffset(prev => (prev + 4 < relatedPool.length ? prev + 1 : 0))}
                                            className="w-6 h-6 rounded-full bg-emeraldPrimary text-white flex items-center justify-center text-[11px] cursor-pointer">
                                            <i className="fa-solid fa-chevron-right"></i>
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                                                className="border border-slate-200/90 hover:border-emeraldPrimary rounded-lg p-2.5 bg-creamBg/40 flex flex-col justify-between cursor-pointer transition">
                                                <div>
                                                    <div className="aspect-[3/4] bg-white rounded-md p-2 flex items-center justify-center border border-slate-100 mb-2">
                                                        <img
                                                            src={relCover}
                                                            alt={relTitle}
                                                            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/default-cover.png'; }}
                                                            className="max-h-full max-w-full w-auto h-auto object-contain"
                                                        />
                                                    </div>
                                                    <h3 className="text-xs font-semibold text-navyDark line-clamp-2 leading-snug">
                                                        {relTitle}
                                                    </h3>
                                                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{relAuthor}</p>
                                                </div>
                                                <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-emeraldPrimary">
                                                    <span>₹{Number(rel.price ?? rel.Price ?? 0).toLocaleString('en-IN')}</span>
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