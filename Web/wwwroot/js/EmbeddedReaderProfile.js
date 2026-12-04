(() => {
    const EmbeddedReaderProfile = ({
        user,
        forceProfileOnboarding = false,
        onOnboardingDone,
        triggerToast,
        onOpenBook,
        onGoHome,
        onLogout
    }) => {
        const [activeSection, setActiveSection] = React.useState('overview');
        const [isEditingProfile, setIsEditingProfile] = React.useState(false);
        const [savingProfile, setSavingProfile] = React.useState(false);
        const [previewTier, setPreviewTier] = React.useState('free');
        const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

        const [catalogBooks, setCatalogBooks] = React.useState([]);
        const [journalItems, setJournalItems] = React.useState([]);
        const [categoriesMap, setCategoriesMap] = React.useState({});
        const [freeBooks, setFreeBooks] = React.useState([]);
        const [activePlanInfo, setActivePlanInfo] = React.useState(null);
        const [myShelfBooks, setMyShelfBooks] = React.useState([]);
        const [allPlans, setAllPlans] = React.useState([]);
        const [subscribingPlanId, setSubscribingPlanId] = React.useState(null);
        const [checkingBookId, setCheckingBookId] = React.useState(null);

        const userKey = (user?.email || user?.id || 'guest').toLowerCase();
        const doneFlagKey = `bjain_reader_profile_done_${userKey}`;
        const cacheDataKey = `bjain_reader_profile_cache_${userKey}`;
        const bookmarksKey = `bjain_reader_bookmarks_${userKey}`;
        const progressKey = `bjain_reader_progress_${userKey}`;
        const activityKey = `bjain_reader_activity_${userKey}`;

        const isAdminUser = Boolean(
            user?.isLoggedIn &&
            ((user?.role && String(user.role).toLowerCase() === 'admin') ||
                String(user?.email || '').toLowerCase() === 'admin@booksystem.com')
        );

        const toDateKey = (dateInput = new Date()) => {
            const d = new Date(dateInput);
            if (Number.isNaN(d.getTime())) return '';
            const yr = d.getFullYear();
            const mo = String(d.getMonth() + 1).padStart(2, '0');
            const da = String(d.getDate()).padStart(2, '0');
            return `${yr}-${mo}-${da}`;
        };

        const [bookmarkedBooks, setBookmarkedBooks] = React.useState(() => {
            try {
                const raw = localStorage.getItem(bookmarksKey);
                return raw ? JSON.parse(raw) : [];
            } catch (_) {
                return [];
            }
        });

        const [readingProgressMap, setReadingProgressMap] = React.useState(() => {
            try {
                const raw = localStorage.getItem(progressKey);
                return raw ? JSON.parse(raw) : {};
            } catch (_) {
                return {};
            }
        });

        const [activityStats, setActivityStats] = React.useState(() => {
            try {
                const raw = localStorage.getItem(activityKey);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        return {
                            pagesByDate: parsed.pagesByDate || {},
                            minutesByDate: parsed.minutesByDate || {},
                            sessionsCount: Number(parsed.sessionsCount || 0)
                        };
                    }
                }
            } catch (_) { }
            return {
                pagesByDate: {},
                minutesByDate: {},
                sessionsCount: 0
            };
        });

        const getAuthHeaders = () => {
            const token = localStorage.getItem('sessionToken');
            const headers = { 'Content-Type': 'application/json' };
            if (token) headers.Authorization = `Bearer ${token}`;
            return headers;
        };

        const readCachedProfile = () => {
            try {
                const raw = localStorage.getItem(cacheDataKey);
                return raw ? JSON.parse(raw) : null;
            } catch (_) {
                return null;
            }
        };

        const cached = readCachedProfile();

        const [profileForm, setProfileForm] = React.useState({
            fullName: cached?.fullName || user?.fullName || '',
            mobileNumber: cached?.mobileNumber || user?.mobileNumber || user?.phoneNumber || '',
            country: cached?.country || user?.country || 'India',
            userCategory: cached?.userCategory || user?.userCategory || 'Homeopathy Student',
            qualification: cached?.qualification || '',
            institutionName: cached?.institutionName || '',
            address1: cached?.address1 || '',
            state: cached?.state || '',
            postalCode: cached?.postalCode || '',
            areasOfInterest: Array.isArray(cached?.areasOfInterest) ? cached.areasOfInterest : []
        });

        const interestsList = [
            'Materia Medica',
            'Repertory',
            'Organon',
            'Therapeutics',
            'Clinical Books',
            'Other'
        ];

        const normalizeTitleKey = (val) =>
            String(val || '')
                .trim()
                .toLowerCase()
                .replace(/\s+/g, ' ');

        const extractNumericPrice = (obj) => {
            if (!obj || typeof obj !== 'object') return null;
            const candidates = [
                obj.price,
                obj.Price,
                obj.sellingPrice,
                obj.SellingPrice,
                obj.offerPrice,
                obj.OfferPrice,
                obj.finalPrice,
                obj.FinalPrice,
                obj.unitPrice,
                obj.UnitPrice,
                obj.bookPrice,
                obj.BookPrice,
                obj.mrp,
                obj.MRP
            ];
            for (const c of candidates) {
                if (c === null || c === undefined || c === '') continue;
                const parsed = typeof c === 'string' ? Number(c.replace(/[^0-9.]/g, '')) : Number(c);
                if (Number.isFinite(parsed) && parsed >= 0) {
                    return parsed;
                }
            }
            return null;
        };

        const getBookId = (bk) => String(bk?.id || bk?.Id || bk?.bookId || bk?.BookId || bk?.itemNo || bk?.ItemNo || bk?.itemName || bk?.name || bk?.title || '').trim();
        const getBookTitle = (bk) => bk?.itemName || bk?.ItemName || bk?.name || bk?.Name || bk?.title || bk?.Title || 'Untitled Edition';
        const getBookAuthor = (bk) => bk?.authorName || bk?.AuthorName || bk?.author || bk?.Author || bk?.publisherName || bk?.PublisherName || 'Dr. Gita Singh';
        const getBookCover = (bk) => bk?.image || bk?.Image || bk?.coverImage || bk?.CoverImagePath || bk?.coverImagePath || bk?.coverImage || '/images/default-cover.png';
        const getBookCategory = (bk) => {
            const direct = bk?.categoryName || bk?.CategoryName;
            if (direct) return String(direct).toUpperCase();
            const code = bk?.categoryCode || bk?.CategoryCode || bk?.category || bk?.Category;
            if (code && categoriesMap[String(code).toLowerCase()]) {
                return String(categoriesMap[String(code).toLowerCase()]).toUpperCase();
            }
            return String(code || (bk?.itemType === 'Journal' ? 'JOURNAL' : 'MATERIA MEDICA')).toUpperCase();
        };
        const getBookLanguage = (bk) => bk?.language || bk?.Language || 'English';
        const getBookPages = (bk) => {
            const raw = bk?.noOfPages ?? bk?.NoOfPages ?? bk?.pages ?? bk?.totalPages ?? 50;
            const num = Number(raw);
            return Number.isFinite(num) && num > 0 ? num : 50;
        };

        // Home page catalog is the single source of truth for book prices
        const catalogPriceMap = React.useMemo(() => {
            const byKey = new Map();
            const byTitle = new Map();

            const registerSourceItem = (item) => {
                if (!item || typeof item !== 'object') return;
                const p = extractNumericPrice(item);
                if (p === null) return;

                const possibleIds = [
                    item.id,
                    item.Id,
                    item.bookId,
                    item.BookId,
                    item.itemNo,
                    item.ItemNo
                ];
                possibleIds.forEach((rawId) => {
                    if (rawId !== null && rawId !== undefined && String(rawId).trim() !== '') {
                        byKey.set(String(rawId).trim().toLowerCase(), p);
                    }
                });

                const tKey = normalizeTitleKey(
                    item.itemName || item.ItemName || item.name || item.Name || item.title || item.Title
                );
                if (tKey) {
                    byTitle.set(tKey, p);
                }
            };

            (catalogBooks || []).forEach(registerSourceItem);
            (journalItems || []).forEach(registerSourceItem);

            return { byKey, byTitle };
        }, [catalogBooks, journalItems]);

        const getBookPrice = (bk) => {
            if (!bk) return 0;

            const idCandidates = [
                bk.id,
                bk.Id,
                bk.bookId,
                bk.BookId,
                bk.itemNo,
                bk.ItemNo
            ];
            for (const rawId of idCandidates) {
                if (rawId !== null && rawId !== undefined && String(rawId).trim() !== '') {
                    const hit = catalogPriceMap.byKey.get(String(rawId).trim().toLowerCase());
                    if (hit !== undefined) return hit;
                }
            }

            const tKey = normalizeTitleKey(getBookTitle(bk));
            if (tKey) {
                const titleHit = catalogPriceMap.byTitle.get(tKey);
                if (titleHit !== undefined) return titleHit;
            }

            const directPrice = extractNumericPrice(bk);
            if (directPrice !== null) return directPrice;

            return 0;
        };

        const isRoyaltyBook = (bk) => Boolean(bk?.isRoyaltyApplicable || bk?.IsRoyaltyApplicable || bk?.isRoyalty || bk?.IsRoyalty);

        const getPlanTimingSummary = React.useMemo(() => {
            const info = activePlanInfo || {};
            const matchedPlan = allPlans.find((p) => {
                const pn = String(p.planName || p.PlanName || '').toLowerCase();
                const curName = String(info.planName || '').toLowerCase();
                return curName && pn.includes(curName);
            });

            const rawExpiry =
                info.expiresAt ||
                info.expiryDate ||
                info.validTill ||
                info.endDate ||
                info.subscriptionEndDate ||
                matchedPlan?.expiresAt ||
                matchedPlan?.expiryDate ||
                null;

            const rawStart =
                info.startedAt ||
                info.startDate ||
                info.createdAt ||
                matchedPlan?.startDate ||
                null;

            const durationDaysRaw =
                info.durationDays ??
                info.validityDays ??
                info.validityInDays ??
                matchedPlan?.durationDays ??
                matchedPlan?.validityDays ??
                matchedPlan?.validityInDays ??
                null;

            const billingPeriod =
                info.billingPeriod ||
                matchedPlan?.billingPeriod ||
                matchedPlan?.BillingPeriod ||
                '';

            let expiryDateObj = rawExpiry ? new Date(rawExpiry) : null;
            if (expiryDateObj && Number.isNaN(expiryDateObj.getTime())) {
                expiryDateObj = null;
            }

            if (!expiryDateObj && durationDaysRaw && Number(durationDaysRaw) > 0) {
                const base = rawStart && !Number.isNaN(new Date(rawStart).getTime())
                    ? new Date(rawStart)
                    : new Date();
                expiryDateObj = new Date(base.getTime() + Number(durationDaysRaw) * 86400000);
            }

            let daysLeft = null;
            if (expiryDateObj) {
                const diffMs = expiryDateObj.getTime() - Date.now();
                daysLeft = Math.max(0, Math.ceil(diffMs / 86400000));
            }

            const formattedExpiry = expiryDateObj
                ? expiryDateObj.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                })
                : null;

            const durationLabel = durationDaysRaw
                ? `${durationDaysRaw} Days`
                : (billingPeriod || 'Standard Access');

            let timingText = durationLabel;
            if (formattedExpiry && daysLeft !== null) {
                timingText = `${durationLabel} • Expires ${formattedExpiry} (${daysLeft}d left)`;
            } else if (formattedExpiry) {
                timingText = `${durationLabel} • Valid till ${formattedExpiry}`;
            }

            return {
                durationLabel,
                formattedExpiry,
                daysLeft,
                timingText
            };
        }, [activePlanInfo, allPlans]);

        const dynamicActivity = React.useMemo(() => {
            const pagesByDate = activityStats.pagesByDate || {};
            const minutesByDate = activityStats.minutesByDate || {};

            const recordedPages = Object.values(pagesByDate).reduce(
                (acc, v) => acc + (Number(v) || 0),
                0
            );
            const recordedMinutes = Object.values(minutesByDate).reduce(
                (acc, v) => acc + (Number(v) || 0),
                0
            );
            const progressPages = Object.values(readingProgressMap).reduce(
                (acc, item) => acc + (Number(item?.currentPage) || 0),
                0
            );

            const totalPagesRead = Math.max(recordedPages, progressPages);

            const activeDateSet = new Set(
                Object.entries(pagesByDate)
                    .filter(([, p]) => Number(p) > 0)
                    .map(([k]) => k)
            );
            Object.values(readingProgressMap).forEach((item) => {
                if (item?.lastReadAt) {
                    const dk = toDateKey(item.lastReadAt);
                    if (dk) activeDateSet.add(dk);
                }
            });

            let streakDays = 0;
            let checkDate = new Date();
            if (!activeDateSet.has(toDateKey(checkDate))) {
                const yesterday = new Date(checkDate.getTime() - 86400000);
                if (activeDateSet.has(toDateKey(yesterday))) {
                    checkDate = yesterday;
                }
            }

            while (activeDateSet.has(toDateKey(checkDate))) {
                streakDays += 1;
                checkDate = new Date(checkDate.getTime() - 86400000);
            }

            const last7Days = [];
            for (let i = 6; i >= 0; i -= 1) {
                const d = new Date(Date.now() - i * 86400000);
                const key = toDateKey(d);
                const label = d.toLocaleDateString('en-US', { weekday: 'short' });
                const pages = Number(pagesByDate[key] || 0);
                last7Days.push({ key, label, pages });
            }
            const maxDayPages = Math.max(10, ...last7Days.map((x) => x.pages));

            return {
                totalPagesRead,
                streakDays,
                totalMinutes: Math.max(recordedMinutes, totalPagesRead * 2),
                sessionsCount: activityStats.sessionsCount || Object.keys(readingProgressMap).length,
                last7Days,
                maxDayPages
            };
        }, [activityStats, readingProgressMap]);

        const unlockedBookIdSet = React.useMemo(() => {
            const set = new Set();
            myShelfBooks.forEach((b) => {
                const id = getBookId(b).toLowerCase();
                if (id) set.add(id);
            });
            freeBooks.forEach((b) => {
                const id = getBookId(b).toLowerCase();
                if (id) set.add(id);
            });
            return set;
        }, [myShelfBooks, freeBooks]);

        const isBookUnlocked = (bk) => {
            if (!bk) return false;
            if (isAdminUser) return true;
            if (bk.isUnlocked === true || bk.unlocked === true || bk.hasAccess === true) return true;
            const id = getBookId(bk).toLowerCase();
            return id ? unlockedBookIdSet.has(id) : false;
        };

        const isBookmarked = (bk) => {
            const id = getBookId(bk).toLowerCase();
            return bookmarkedBooks.some((item) => getBookId(item).toLowerCase() === id);
        };

        const toggleBookmark = (bk) => {
            const id = getBookId(bk);
            if (!id) return;

            setBookmarkedBooks((prev) => {
                const exists = prev.some((item) => getBookId(item).toLowerCase() === id.toLowerCase());
                if (exists) {
                    if (typeof triggerToast === 'function') {
                        triggerToast(`Removed "${getBookTitle(bk)}" from bookmarks.`);
                    }
                    return prev.filter((item) => getBookId(item).toLowerCase() !== id.toLowerCase());
                }

                const entry = {
                    ...bk,
                    id,
                    bookId: id,
                    itemName: getBookTitle(bk),
                    authorName: getBookAuthor(bk),
                    image: getBookCover(bk),
                    coverImage: getBookCover(bk),
                    price: getBookPrice(bk),
                    noOfPages: getBookPages(bk),
                    language: getBookLanguage(bk),
                    categoryCode: getBookCategory(bk),
                    isRoyalty: isRoyaltyBook(bk),
                    savedAt: new Date().toISOString()
                };

                if (typeof triggerToast === 'function') {
                    triggerToast(`Bookmarked "${entry.itemName}"! Purchase anytime to read.`);
                }
                return [entry, ...prev];
            });
        };

        const recordBookProgress = (bk) => {
            const id = getBookId(bk);
            if (!id) return;
            const totalPages = getBookPages(bk);
            const todayKey = toDateKey(new Date());
            const pagesIncrement = 5;
            const minutesIncrement = 10;

            setReadingProgressMap((prev) => {
                const current = prev[id] || {
                    ...bk,
                    id,
                    itemName: getBookTitle(bk),
                    authorName: getBookAuthor(bk),
                    image: getBookCover(bk),
                    coverImage: getBookCover(bk),
                    categoryCode: getBookCategory(bk),
                    language: getBookLanguage(bk),
                    price: getBookPrice(bk),
                    currentPage: 1,
                    totalPages,
                    percent: Math.min(100, Math.max(5, Math.round((1 / totalPages) * 100))),
                    lastReadAt: new Date().toISOString()
                };
                const nextPage = Math.min(totalPages, (current.currentPage || 1) + pagesIncrement);
                const nextPercent = Math.min(100, Math.round((nextPage / totalPages) * 100));
                return {
                    ...prev,
                    [id]: {
                        ...current,
                        itemName: getBookTitle(bk),
                        authorName: getBookAuthor(bk),
                        image: getBookCover(bk),
                        coverImage: getBookCover(bk),
                        categoryCode: getBookCategory(bk),
                        language: getBookLanguage(bk),
                        price: getBookPrice(bk),
                        currentPage: nextPage,
                        totalPages,
                        percent: nextPercent,
                        lastReadAt: new Date().toISOString()
                    }
                };
            });

            setActivityStats((prev) => ({
                pagesByDate: {
                    ...(prev.pagesByDate || {}),
                    [todayKey]: (Number(prev.pagesByDate?.[todayKey]) || 0) + pagesIncrement
                },
                minutesByDate: {
                    ...(prev.minutesByDate || {}),
                    [todayKey]: (Number(prev.minutesByDate?.[todayKey]) || 0) + minutesIncrement
                },
                sessionsCount: (Number(prev.sessionsCount) || 0) + 1
            }));
        };

        const verifyItemAccess = async (bk) => {
            if (!user?.isLoggedIn) {
                if (typeof triggerToast === 'function') {
                    triggerToast('Please sign in first to read secured digital editions.', 'error');
                }
                return false;
            }
            if (isAdminUser) return true;
            if (isBookUnlocked(bk)) return true;

            const targetId = getBookId(bk);
            if (!targetId) return false;

            try {
                const res = await fetch(`/api/single-book/check-access/${encodeURIComponent(targetId)}`, {
                    headers: getAuthHeaders()
                });
                if (res.ok) {
                    const data = await res.json().catch(() => ({}));
                    if (data?.hasAccess === true) {
                        setMyShelfBooks((prev) => {
                            const exists = prev.some((x) => getBookId(x).toLowerCase() === targetId.toLowerCase());
                            return exists ? prev : [...prev, { ...bk, isUnlocked: true, hasAccess: true }];
                        });
                        return true;
                    }
                }
            } catch (_) { }

            return false;
        };

        const handleReadBook = async (bk) => {
            const id = getBookId(bk);
            if (!id) return;

            setCheckingBookId(id);
            try {
                const allowed = await verifyItemAccess(bk);
                if (!allowed) {
                    if (user?.isLoggedIn && typeof triggerToast === 'function') {
                        triggerToast(`"${getBookTitle(bk)}" is locked. Please purchase a plan or book to read.`, 'error');
                    }
                    if (user?.isLoggedIn) {
                        setActiveSection('subscription');
                    }
                    return;
                }

                recordBookProgress(bk);
                const resumePage = readingProgressMap[id]?.currentPage || bk.initialPage || 1;
                if (typeof onOpenBook === 'function') {
                    onOpenBook({
                        ...bk,
                        id,
                        bookId: id,
                        title: getBookTitle(bk),
                        itemName: getBookTitle(bk),
                        authorName: getBookAuthor(bk),
                        image: getBookCover(bk),
                        coverImage: getBookCover(bk),
                        price: getBookPrice(bk),
                        initialPage: resumePage
                    });
                }
            } finally {
                setCheckingBookId(null);
            }
        };

        const handleBuyBookAction = async (bk) => {
            const allowed = await verifyItemAccess(bk);
            if (allowed) {
                handleReadBook(bk);
                return;
            }
            if (!user?.isLoggedIn) return;
            if (typeof triggerToast === 'function') {
                triggerToast(`Select a plan or checkout to unlock "${getBookTitle(bk)}" (₹${getBookPrice(bk)}).`);
            }
            setActiveSection('subscription');
        };

        const loadStoreCatalogAndJournals = React.useCallback(async (isMountedRef = { current: true }) => {
            try {
                const headers = getAuthHeaders();

                const [booksRes, journalsRes, categoriesRes, plansRes] = await Promise.all([
                    fetch('/api/reader/catalog/all-books', { headers }).catch(() => null),
                    fetch('/api/journal/all', { headers }).catch(() => null),
                    fetch('/api/category/all', { headers }).catch(() => null),
                    fetch('/api/plan/get-all', { headers }).catch(() => null)
                ]);

                if (categoriesRes && categoriesRes.ok) {
                    const catsData = await categoriesRes.json().catch(() => []);
                    if (isMountedRef.current && Array.isArray(catsData)) {
                        const nextMap = {};
                        catsData.forEach((c) => {
                            const code = c.categoryCode || c.CategoryCode || c.id || c.Id;
                            const name = c.categoryName || c.CategoryName || c.name;
                            if (code && name) nextMap[String(code).toLowerCase()] = name;
                            if (name) nextMap[String(name).toLowerCase()] = name;
                        });
                        setCategoriesMap(nextMap);
                    }
                }

                if (booksRes && booksRes.ok) {
                    const booksData = await booksRes.json().catch(() => []);
                    if (isMountedRef.current && Array.isArray(booksData)) {
                        setCatalogBooks(booksData);
                    }
                }

                if (journalsRes && journalsRes.ok) {
                    const journalsData = await journalsRes.json().catch(() => []);
                    if (isMountedRef.current && Array.isArray(journalsData)) {
                        const activeJournals = journalsData
                            .filter((j) => j && j.isActive !== false)
                            .map((j) => ({
                                ...j,
                                itemName: j.name || j.itemName || 'Untitled Journal',
                                authorName: j.publisherName || j.authorName || 'B. Jain Publishers',
                                image: j.coverImagePath || j.image || '/images/default-cover.png',
                                itemType: 'Journal',
                                streamUrl: j.id ? `/api/journal/view-pdf/${j.id}` : undefined
                            }));
                        setJournalItems(activeJournals);
                    }
                }

                if (plansRes && plansRes.ok) {
                    const plansData = await plansRes.json().catch(() => []);
                    if (isMountedRef.current && Array.isArray(plansData)) {
                        setAllPlans(plansData);
                    }
                }
            } catch (err) {
                console.error('Store catalog & journals fetch error:', err);
            }
        }, []);

        const loadMembershipAndPlan = React.useCallback(async (isMountedRef = { current: true }) => {
            try {
                const headers = getAuthHeaders();
                const [subRes, memRes] = await Promise.all([
                    fetch('/api/plan/my-subscription-status', { headers }).catch(() => null),
                    fetch('/api/plan/my-profile-membership', { headers }).catch(() => null)
                ]);

                let subData = null;
                if (subRes && subRes.ok) {
                    subData = await subRes.json().catch(() => null);
                    if (isMountedRef.current && subData) {
                        setActivePlanInfo(subData);
                        const pNameLower = (subData.planName || '').toLowerCase();
                        if (pNameLower.includes('free') || pNameLower.includes('starter')) {
                            setPreviewTier('free');
                        } else if (subData.hasActivePlan) {
                            setPreviewTier('paid');
                        }
                    }
                }

                if (memRes && memRes.ok) {
                    const memData = await memRes.json().catch(() => null);
                    if (!isMountedRef.current || !memData) return;

                    const collectedBooks = [];
                    const seenIds = new Set();

                    (memData?.plans || []).forEach((pl) => {
                        if (pl.isActive === false) return;
                        (pl.books || []).forEach((bk) => {
                            const bKey = getBookId(bk).toLowerCase();
                            if (bKey && !seenIds.has(bKey)) {
                                seenIds.add(bKey);
                                collectedBooks.push({
                                    ...bk,
                                    isUnlocked: true,
                                    hasAccess: true,
                                    sourcePlan: pl.planName || 'Active Plan'
                                });
                            }
                        });
                    });

                    (memData?.bundles || []).forEach((bnd) => {
                        (bnd.books || []).forEach((bk) => {
                            const bKey = getBookId(bk).toLowerCase();
                            if (bKey && !seenIds.has(bKey)) {
                                seenIds.add(bKey);
                                collectedBooks.push({
                                    ...bk,
                                    isUnlocked: true,
                                    hasAccess: true,
                                    sourcePlan: bnd.bundleName || 'Bundle'
                                });
                            }
                        });
                    });

                    if (collectedBooks.length === 0) {
                        const allPlansRes = await fetch('/api/plan/get-all', { headers }).catch(() => null);
                        if (allPlansRes && allPlansRes.ok) {
                            const allPlansData = await allPlansRes.json().catch(() => null);
                            if (isMountedRef.current && Array.isArray(allPlansData)) {
                                setAllPlans(allPlansData);
                            }
                            const activeName = (subData?.planName || 'Free Starter Plan').toLowerCase();
                            const matchedPlanObj = (Array.isArray(allPlansData) ? allPlansData : []).find((p) => {
                                const pn = String(p.planName || p.PlanName || '').toLowerCase();
                                const price = Number(p.priceIncludingTax ?? p.PriceIncludingTax ?? -1);
                                return (activeName && pn.includes(activeName)) || price === 0 || pn.includes('free starter');
                            });

                            const fallbackBooks = matchedPlanObj?.includedBooks || matchedPlanObj?.IncludedBooks || [];
                            fallbackBooks.forEach((bk, i) => {
                                const rawId = String(bk.bookId || bk.id || bk.itemName || i).trim();
                                const bKey = rawId.toLowerCase();
                                if (bKey && !seenIds.has(bKey)) {
                                    seenIds.add(bKey);
                                    collectedBooks.push({
                                        id: rawId,
                                        bookId: rawId,
                                        itemName: bk.itemName || bk.ItemName || 'Book',
                                        authorName: bk.authorName || bk.AuthorName || 'Dr. Gita Singh',
                                        coverImage: bk.coverImage || bk.CoverImage || '/images/default-cover.png',
                                        isUnlocked: true,
                                        hasAccess: true,
                                        sourcePlan: matchedPlanObj?.planName || 'Free Starter Plan'
                                    });
                                }
                            });
                        }
                    }

                    if (isMountedRef.current) {
                        setMyShelfBooks(collectedBooks);
                    }
                }
            } catch (err) {
                console.error('Membership load error:', err);
            }
        }, []);

        React.useEffect(() => {
            const isMountedRef = { current: true };
            const localDone = localStorage.getItem(doneFlagKey) === 'true';
            const localCache = readCachedProfile();

            if (localCache && isMountedRef.current) {
                setProfileForm((prev) => ({
                    ...prev,
                    ...localCache,
                    fullName: localCache.fullName || user?.fullName || prev.fullName,
                    mobileNumber: localCache.mobileNumber || user?.mobileNumber || user?.phoneNumber || prev.mobileNumber
                }));
            }

            const loadStatus = async () => {
                try {
                    const headers = getAuthHeaders();
                    const res = await fetch('/api/reader/profile-status', { headers }).catch(() => null);

                    if (res && res.ok) {
                        const data = await res.json().catch(() => null);
                        if (!isMountedRef.current || !data) return;

                        const prof = data.profile || {};
                        const resolvedMobile =
                            data.mobileNumber ||
                            data.mobileNo ||
                            prof.mobileNo ||
                            prof.mobileNumber ||
                            user?.mobileNumber ||
                            user?.phoneNumber ||
                            localCache?.mobileNumber ||
                            '';

                        const resolvedQualification =
                            data.qualification ||
                            prof.qualification ||
                            prof.Qualification ||
                            localCache?.qualification ||
                            '';

                        const resolvedInstitution =
                            data.institutionName ||
                            prof.institutionName ||
                            prof.InstitutionName ||
                            localCache?.institutionName ||
                            '';

                        const resolvedInterests =
                            Array.isArray(data.areasOfInterest) && data.areasOfInterest.length > 0
                                ? data.areasOfInterest
                                : (Array.isArray(prof.areasOfInterest) && prof.areasOfInterest.length > 0
                                    ? prof.areasOfInterest
                                    : (Array.isArray(localCache?.areasOfInterest) ? localCache.areasOfInterest : []));

                        const mergedForm = {
                            fullName: data.fullName || prof.custName || prof.fullName || user?.fullName || localCache?.fullName || '',
                            mobileNumber: resolvedMobile,
                            country: prof.country || data.country || localCache?.country || 'India',
                            userCategory: data.userCategory || prof.userCategory || localCache?.userCategory || 'Homeopathy Student',
                            qualification: resolvedQualification,
                            institutionName: resolvedInstitution,
                            address1: prof.address1 || localCache?.address1 || '',
                            state: prof.state || localCache?.state || '',
                            postalCode: prof.postalCode || localCache?.postalCode || '',
                            areasOfInterest: resolvedInterests
                        };

                        setProfileForm(mergedForm);
                        localStorage.setItem(cacheDataKey, JSON.stringify(mergedForm));

                        if (Array.isArray(data.freeBooks)) {
                            setFreeBooks(data.freeBooks);
                        }

                        const hasServerProfile = Boolean(data.hasProfile || data.requiresProfileForm === false);
                        if (hasServerProfile) {
                            localStorage.setItem(doneFlagKey, 'true');
                            setIsEditingProfile(false);
                            if (typeof onOnboardingDone === 'function') onOnboardingDone();
                            return;
                        }
                    }
                } catch (_) { }

                if (!isMountedRef.current) return;
                if (forceProfileOnboarding && !localDone) {
                    setIsEditingProfile(true);
                } else {
                    setIsEditingProfile(false);
                    if (typeof onOnboardingDone === 'function') onOnboardingDone();
                }
            };

            loadStatus();
            loadMembershipAndPlan(isMountedRef);
            loadStoreCatalogAndJournals(isMountedRef);

            return () => {
                isMountedRef.current = false;
            };
        }, [userKey, forceProfileOnboarding, loadMembershipAndPlan, loadStoreCatalogAndJournals]);

        React.useEffect(() => {
            const isMountedRef = { current: true };
            loadMembershipAndPlan(isMountedRef);
            loadStoreCatalogAndJournals(isMountedRef);
            return () => {
                isMountedRef.current = false;
            };
        }, [activeSection, loadMembershipAndPlan, loadStoreCatalogAndJournals]);

        const handleSubscribePlan = async (plan) => {
            const planId = plan?.id || plan?.Id;
            if (!planId) return;

            setSubscribingPlanId(String(planId));
            try {
                const res = await fetch('/api/plan/subscribe-direct', {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify({
                        planId,
                        userEmail: user?.email || ''
                    })
                });
                const data = await res.json().catch(() => ({}));
                if (res.ok && data?.success !== false) {
                    if (typeof triggerToast === 'function') {
                        triggerToast(data?.message || `${plan.planName || plan.PlanName} activated!`);
                    }
                    await loadMembershipAndPlan({ current: true });
                    setActiveSection('overview');
                } else if (typeof triggerToast === 'function') {
                    triggerToast(data?.message || 'Could not activate plan.', 'error');
                }
            } catch (err) {
                if (typeof triggerToast === 'function') {
                    triggerToast('Error subscribing to plan: ' + err.message, 'error');
                }
            } finally {
                setSubscribingPlanId(null);
            }
        };

        const toggleInterest = (item) => {
            setProfileForm((prev) => {
                const exists = prev.areasOfInterest.includes(item);
                return {
                    ...prev,
                    areasOfInterest: exists
                        ? prev.areasOfInterest.filter((x) => x !== item)
                        : [...prev.areasOfInterest, item]
                };
            });
        };

        const handleSaveProfile = async (e) => {
            if (e && e.preventDefault) e.preventDefault();
            setSavingProfile(true);

            const cleanMobile = (profileForm.mobileNumber || '').trim();
            const cleanName = (profileForm.fullName || user?.fullName || '').trim();
            const cleanQualification = (profileForm.qualification || '').trim();
            const cleanInstitution = (profileForm.institutionName || '').trim();

            const updatedForm = {
                ...profileForm,
                fullName: cleanName,
                mobileNumber: cleanMobile,
                qualification: cleanQualification,
                institutionName: cleanInstitution
            };

            const payload = {
                custName: cleanName,
                mobileNo: cleanMobile,
                mobileNumber: cleanMobile,
                phoneNumber: cleanMobile,
                emailId: user?.email || '',
                country: updatedForm.country || 'India',
                userCategory: updatedForm.userCategory || 'Homeopathy Student',
                qualification: cleanQualification,
                institutionName: cleanInstitution,
                address1: updatedForm.address1 || '',
                state: updatedForm.state || '',
                postalCode: updatedForm.postalCode || '',
                areasOfInterest: updatedForm.areasOfInterest || []
            };

            try {
                const res = await fetch('/api/reader/upsert-profile', {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(payload)
                }).catch(() => null);

                if (res && res.ok) {
                    const respData = await res.json().catch(() => ({}));
                    const finalState = {
                        ...updatedForm,
                        qualification: respData.qualification ?? cleanQualification,
                        institutionName: respData.institutionName ?? cleanInstitution,
                        areasOfInterest: Array.isArray(respData.areasOfInterest)
                            ? respData.areasOfInterest
                            : updatedForm.areasOfInterest
                    };
                    setProfileForm(finalState);
                    localStorage.setItem(cacheDataKey, JSON.stringify(finalState));
                } else {
                    localStorage.setItem(cacheDataKey, JSON.stringify(updatedForm));
                }
            } catch (_) {
                localStorage.setItem(cacheDataKey, JSON.stringify(updatedForm));
            } finally {
                localStorage.setItem(doneFlagKey, 'true');
                setSavingProfile(false);
                setIsEditingProfile(false);
                setActiveSection('overview');
                loadMembershipAndPlan({ current: true });
                if (typeof onOnboardingDone === 'function') onOnboardingDone();
                if (typeof triggerToast === 'function') {
                    triggerToast('Profile details saved successfully!');
                }
            }
        };

        const handleSkip = () => {
            localStorage.setItem(doneFlagKey, 'true');
            setIsEditingProfile(false);
            setActiveSection('overview');
            if (typeof onOnboardingDone === 'function') onOnboardingDone();
        };

        const handleGoHomeAction = () => {
            setIsEditingProfile(false);
            setMobileNavOpen(false);
            if (typeof onGoHome === 'function') {
                onGoHome();
            } else {
                window.location.hash = '#store';
            }
        };

        const handleLogoutAction = () => {
            setIsEditingProfile(false);
            setMobileNavOpen(false);
            if (typeof onLogout === 'function') {
                onLogout();
            } else {
                localStorage.removeItem('sessionToken');
                window.location.reload();
            }
        };

        const selectNavSection = (sec) => {
            setActiveSection(sec);
            setMobileNavOpen(false);
        };

        const badgeLabel = activePlanInfo?.hasActivePlan
            ? `${activePlanInfo.planName} • ${getPlanTimingSummary.timingText}`
            : (previewTier === 'free'
                ? `Free Starter Plan (${myShelfBooks.length || freeBooks.length || 0} Books) • ${getPlanTimingSummary.timingText}`
                : 'No Active Plan');

        const progressItems = Object.values(readingProgressMap);

        const renderHomeStyleBookCard = (bk, idx, options = {}) => {
            const { showProgress = false, progressData = null, forceJournalBadge = false } = options;
            const id = getBookId(bk);
            const unlocked = isBookUnlocked(bk);
            const bookmarked = isBookmarked(bk);
            const title = getBookTitle(bk);
            const author = getBookAuthor(bk);
            const cover = getBookCover(bk);
            const price = getBookPrice(bk);
            const cat = forceJournalBadge ? 'JOURNAL / HERITAGE' : getBookCategory(bk);
            const lang = getBookLanguage(bk);
            const pages = getBookPages(bk);
            const royalty = isRoyaltyBook(bk);
            const pct = progressData?.percent ?? 0;
            const curPage = progressData?.currentPage ?? 0;
            const totPages = progressData?.totalPages ?? pages;
            const isChecking = checkingBookId === id;

            return (
                <div
                    key={id || idx}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition hover:border-emerald-300"
                >
                    <div>
                        <div className="relative h-44 sm:h-48 bg-slate-100 flex items-center justify-center p-3">
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-slate-900/85 text-white text-[10px] font-bold tracking-wide uppercase">
                                {cat}
                            </span>

                            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                                {royalty && (
                                    <span className="px-2 py-0.5 rounded bg-amber-300 text-slate-900 text-[10px] font-bold">
                                        ★ Royalty
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={() => toggleBookmark(bk)}
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${bookmarked
                                            ? 'bg-[#0b5d3b] text-white border-[#0b5d3b]'
                                            : 'bg-white/95 text-slate-800 border-slate-300 hover:bg-slate-100'
                                        }`}
                                >
                                    {bookmarked ? '★ Saved' : '☆ Bookmark'}
                                </button>
                            </div>

                            <img
                                src={cover}
                                alt={title}
                                onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                className="max-h-full max-w-full object-contain rounded"
                            />
                        </div>

                        <div className="p-3.5 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold flex-wrap">
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">{lang}</span>
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#0b5d3b]">{pages} Pages</span>
                                <span
                                    className={`px-2 py-0.5 rounded ${unlocked
                                            ? 'bg-emerald-100 text-[#0b5d3b]'
                                            : 'bg-amber-100 text-amber-800'
                                        }`}
                                >
                                    {unlocked ? 'Unlocked' : 'Locked'}
                                </span>
                            </div>

                            <div className="text-sm font-bold text-slate-900 truncate" title={title}>
                                {title}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                                by {author}
                            </div>

                            {showProgress && (
                                <div className="pt-1">
                                    <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                                        <span>Page {curPage} / {totPages}</span>
                                        <span className="font-semibold text-[#0b5d3b]">{pct}% Read</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#0b5d3b]"
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="text-sm font-bold text-slate-900">
                            {price <= 0 ? 'Free' : `₹${price.toLocaleString('en-IN')}`}
                        </div>

                        <div className="flex items-center gap-1.5">
                            {!unlocked && (
                                <button
                                    type="button"
                                    disabled={isChecking}
                                    onClick={() => handleBuyBookAction(bk)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                                >
                                    🛒 Buy
                                </button>
                            )}
                            <button
                                type="button"
                                disabled={isChecking}
                                onClick={() => handleReadBook(bk)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer ${unlocked
                                        ? 'bg-slate-900 hover:bg-slate-800 text-white'
                                        : 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                                    }`}
                            >
                                {isChecking ? 'Checking...' : (unlocked ? (showProgress ? 'Continue' : 'Read') : '🔒 Read')}
                            </button>
                        </div>
                    </div>
                </div>
            );
        };

        const renderDynamicActivityWidget = () => (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <h3 className="text-sm font-bold text-slate-900">Reading Activity</h3>
                        <p className="text-[11px] text-slate-500">Live progress, streak & weekly pages</p>
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0b5d3b]">
                        Live
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                        <div className="text-[11px] text-slate-500">Pages Read</div>
                        <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                            {dynamicActivity.totalPagesRead}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                            ~{dynamicActivity.totalMinutes} mins read
                        </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                        <div className="text-[11px] text-slate-500">Study Streak</div>
                        <div className="text-xl sm:text-2xl font-bold text-[#0b5d3b] mt-1">
                            {dynamicActivity.streakDays} {dynamicActivity.streakDays === 1 ? 'Day' : 'Days'}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                            {dynamicActivity.sessionsCount} session{dynamicActivity.sessionsCount === 1 ? '' : 's'}
                        </div>
                    </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                        <span>Last 7 Days Pages</span>
                        <span className="font-medium text-slate-700">
                            {dynamicActivity.last7Days.reduce((a, b) => a + b.pages, 0)} pages
                        </span>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 items-end h-16">
                        {dynamicActivity.last7Days.map((day) => {
                            const barPct = day.pages > 0
                                ? Math.max(18, Math.min(100, Math.round((day.pages / dynamicActivity.maxDayPages) * 100)))
                                : 8;
                            return (
                                <div key={day.key} className="flex flex-col items-center justify-end h-full gap-1">
                                    <div
                                        title={`${day.label}: ${day.pages} pages`}
                                        className={`w-full rounded-t ${day.pages > 0 ? 'bg-[#0b5d3b]' : 'bg-slate-200'
                                            }`}
                                        style={{ height: `${barPct}%` }}
                                    />
                                    <span className="text-[10px] text-slate-500">{day.label}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Plan Timing</span>
                    <span className="font-semibold text-[#0b5d3b] text-right">
                        {getPlanTimingSummary.timingText}
                    </span>
                </div>
            </div>
        );

        if (isEditingProfile) {
            return (
                <div className="w-full min-h-[calc(100vh-140px)] bg-slate-50 px-4 sm:px-8 lg:px-12 py-6">
                    <div className="w-full max-w-none bg-white rounded-2xl border border-slate-200 overflow-hidden">
                        <div className="bg-[#0b5d3b] text-white px-6 sm:px-10 py-6 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <div className="text-xs font-semibold tracking-wider uppercase text-emerald-200">
                                    Edit Profile
                                </div>
                                <h2 className="text-2xl sm:text-3xl font-bold mt-1">
                                    Welcome, {profileForm.fullName || user?.fullName || 'Reader'}
                                </h2>
                                <p className="text-sm text-emerald-100 mt-1">
                                    Update your profile details to save changes to your Digital Library account.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsEditingProfile(false)}
                                className="px-4 py-2 rounded-lg bg-[#16734d] hover:bg-[#125e3f] text-white text-sm font-medium shrink-0 cursor-pointer"
                            >
                                ← Back to Profile
                            </button>
                        </div>

                        <form onSubmit={handleSaveProfile} className="p-6 sm:p-10 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-800 mb-2">
                                        Full Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={profileForm.fullName}
                                        onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                                        className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-800 mb-2">
                                        Mobile Number <span className="font-normal text-slate-500">(Optional • International Code Supported)</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.mobileNumber}
                                        onChange={(e) => setProfileForm({ ...profileForm, mobileNumber: e.target.value })}
                                        placeholder="e.g. +91 9876543210 or +1 4155550199"
                                        className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-800 mb-2">
                                        Country *
                                    </label>
                                    <select
                                        value={profileForm.country}
                                        onChange={(e) => setProfileForm({ ...profileForm, country: e.target.value })}
                                        className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 bg-white focus:outline-none focus:border-[#0b5d3b]"
                                    >
                                        <option value="India">India</option>
                                        <option value="United States">United States</option>
                                        <option value="United Kingdom">United Kingdom</option>
                                        <option value="Canada">Canada</option>
                                        <option value="Australia">Australia</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-800 mb-2">
                                        I am a...
                                    </label>
                                    <select
                                        value={profileForm.userCategory}
                                        onChange={(e) => setProfileForm({ ...profileForm, userCategory: e.target.value })}
                                        className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 bg-white focus:outline-none focus:border-[#0b5d3b]"
                                    >
                                        <option value="Homeopathy Student">Homeopathy Student</option>
                                        <option value="Practitioner / Doctor">Practitioner / Doctor</option>
                                        <option value="Researcher / Academic">Researcher / Academic</option>
                                        <option value="General Reader">General Reader</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-800 mb-2">
                                        Qualification <span className="font-normal text-slate-500">(Optional)</span>
                                    </label>
                                    <select
                                        value={profileForm.qualification}
                                        onChange={(e) => setProfileForm({ ...profileForm, qualification: e.target.value })}
                                        className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 bg-white focus:outline-none focus:border-[#0b5d3b]"
                                    >
                                        <option value="">Select Qualification (Optional)</option>
                                        <option value="BHMS">BHMS</option>
                                        <option value="MD (Hom)">MD (Hom)</option>
                                        <option value="DHMS">DHMS</option>
                                        <option value="PhD">PhD</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-800 mb-2">
                                        College / University / Institution <span className="font-normal text-slate-500">(Optional)</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.institutionName}
                                        onChange={(e) => setProfileForm({ ...profileForm, institutionName: e.target.value })}
                                        placeholder="Institution name"
                                        className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-800 mb-2">
                                    Areas of Interest <span className="font-normal text-slate-500">(Optional)</span>
                                </label>
                                <div className="flex flex-wrap gap-2.5">
                                    {interestsList.map((item) => {
                                        const active = profileForm.areasOfInterest.includes(item);
                                        return (
                                            <button
                                                key={item}
                                                type="button"
                                                onClick={() => toggleInterest(item)}
                                                className={`px-4 py-1.5 rounded-lg text-sm border transition cursor-pointer ${active
                                                        ? 'bg-[#0b5d3b] text-white border-[#0b5d3b]'
                                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                                    }`}
                                            >
                                                {item}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={handleSkip}
                                    className="px-5 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium cursor-pointer"
                                >
                                    Cancel / Skip
                                </button>

                                <button
                                    type="submit"
                                    disabled={savingProfile}
                                    className="px-6 py-2.5 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                                >
                                    {savingProfile ? 'Saving...' : '✓ Save & Open Profile'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            );
        }

        return (
            <div className="w-full min-h-[calc(100vh-140px)] bg-slate-50 px-3 sm:px-6 lg:px-10 py-4 sm:py-6">
                <div className="w-full max-w-none bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
                    <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#f3f7f5] border-b border-slate-200">
                        <span className="text-xs font-bold tracking-wider uppercase text-[#0b5d3b]">
                            Digital Library Menu
                        </span>
                        <button
                            type="button"
                            onClick={() => setMobileNavOpen((v) => !v)}
                            className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                            {mobileNavOpen ? '✕ Close' : '☰ Menu'}
                        </button>
                    </div>

                    <aside
                        className={`${mobileNavOpen ? 'block' : 'hidden'
                            } lg:flex lg:col-span-3 xl:col-span-2 bg-[#f3f7f5] border-r border-slate-200 p-4 flex-col justify-between lg:sticky lg:top-0 lg:self-start lg:min-h-[640px]`}
                    >
                        <div className="space-y-5">
                            <div>
                                <div className="text-[11px] font-bold tracking-wider uppercase text-slate-400 px-3 mb-2">
                                    Digital Library
                                </div>
                                <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-500 px-3 mb-1.5">
                                    Reading Activity
                                </div>
                                <nav className="space-y-1">
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('overview')}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2.5 cursor-pointer ${activeSection === 'overview'
                                                ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                                : 'text-slate-700 hover:bg-white/70'
                                            }`}
                                    >
                                        <span>⌂</span>
                                        <span>Overview</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('continue-reading')}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2.5 cursor-pointer ${activeSection === 'continue-reading'
                                                ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                                : 'text-slate-700 hover:bg-white/70'
                                            }`}
                                    >
                                        <span>📖</span>
                                        <span>Continue Reading</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('bookmarks')}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-between cursor-pointer ${activeSection === 'bookmarks'
                                                ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                                : 'text-slate-700 hover:bg-white/70'
                                            }`}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <span>🔖</span>
                                            <span>Saved Bookmarks</span>
                                        </span>
                                        <span className="text-xs text-slate-500">{bookmarkedBooks.length}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('journals')}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-between cursor-pointer ${activeSection === 'journals'
                                                ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                                : 'text-slate-700 hover:bg-white/70'
                                            }`}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <span>🏛️</span>
                                            <span>Journals & Heritage</span>
                                        </span>
                                        <span className="text-xs text-slate-500">{journalItems.length}</span>
                                    </button>
                                </nav>
                            </div>

                            <div className="mx-1 p-3 rounded-xl bg-white/90 border border-slate-200/80 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold tracking-wider uppercase text-slate-500">
                                        Live Activity
                                    </span>
                                    <span className="text-[10px] font-bold text-[#0b5d3b]">
                                        {dynamicActivity.streakDays}d Streak
                                    </span>
                                </div>
                                <div className="flex items-baseline justify-between text-xs">
                                    <span className="text-slate-500">Pages Read</span>
                                    <span className="font-bold text-slate-900">{dynamicActivity.totalPagesRead}</span>
                                </div>
                                <div className="pt-1.5 border-t border-slate-100">
                                    <div className="text-[10px] text-slate-400">Plan Timing</div>
                                    <div className="text-[11px] font-semibold text-[#0b5d3b] mt-0.5">
                                        {getPlanTimingSummary.timingText}
                                    </div>
                                </div>
                            </div>

                            <div>
                                <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-500 px-3 mb-1.5">
                                    Membership
                                </div>
                                <nav className="space-y-1">
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('subscription')}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2.5 cursor-pointer ${activeSection === 'subscription'
                                                ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                                : 'text-slate-700 hover:bg-white/70'
                                            }`}
                                    >
                                        <span>💳</span>
                                        <span>Subscription Plan</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('profile-details')}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2.5 cursor-pointer ${activeSection === 'profile-details'
                                                ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                                : 'text-slate-700 hover:bg-white/70'
                                            }`}
                                    >
                                        <span>🪪</span>
                                        <span>Profile Details</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMobileNavOpen(false);
                                            setIsEditingProfile(true);
                                        }}
                                        className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-white/70 flex items-center gap-2.5 cursor-pointer"
                                    >
                                        <span>✎</span>
                                        <span>Edit Profile</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleGoHomeAction}
                                        className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-white/70 flex items-center gap-2.5 cursor-pointer"
                                    >
                                        <span>⌂</span>
                                        <span>Home Page</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleLogoutAction}
                                        className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-white/70 flex items-center gap-2.5 cursor-pointer"
                                    >
                                        <span>↪</span>
                                        <span>Sign Out</span>
                                    </button>
                                </nav>
                            </div>
                        </div>

                        <div className="pt-4 mt-6 border-t border-slate-200">
                            <div className="text-xs text-slate-500 mb-2 px-1">Preview Subscription Tier:</div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => setPreviewTier('paid')}
                                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${previewTier === 'paid'
                                            ? 'bg-[#0b5d3b] text-white'
                                            : 'bg-white text-slate-700 border border-slate-300'
                                        }`}
                                >
                                    Paid ₹1,999
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewTier('free')}
                                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${previewTier === 'free'
                                            ? 'bg-[#0b5d3b] text-white'
                                            : 'bg-white text-slate-700 border border-slate-300'
                                        }`}
                                >
                                    Unlocked ({myShelfBooks.length || freeBooks.length || 2} Books)
                                </button>
                            </div>
                        </div>
                    </aside>

                    <main className="lg:col-span-9 xl:col-span-10 p-4 sm:p-6 lg:p-8 space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900">
                                    Welcome back , {profileForm.fullName || user?.fullName || 'Reader'}
                                </h1>
                                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                    Pick up where you left off and revisit recently opened books.
                                </p>
                            </div>

                            <div className="flex items-center gap-2.5 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => setActiveSection('profile-details')}
                                    className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-medium cursor-pointer"
                                >
                                    Profile Details
                                </button>
                                <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0b5d3b] text-xs font-semibold">
                                    ● {badgeLabel}
                                </span>
                            </div>
                        </div>

                        {activeSection === 'profile-details' && (
                            <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-900">Profile Details</h2>
                                        <p className="text-xs text-slate-500">Your saved account and reader profile information</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditingProfile(true)}
                                        className="px-4 py-2 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-sm font-semibold cursor-pointer"
                                    >
                                        Edit Profile
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                                        <div className="text-slate-500 text-xs">Full Name</div>
                                        <div className="font-semibold text-slate-900 mt-1">{profileForm.fullName || '—'}</div>
                                    </div>
                                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                                        <div className="text-slate-500 text-xs">Email</div>
                                        <div className="font-semibold text-slate-900 mt-1">{user?.email || '—'}</div>
                                    </div>
                                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                                        <div className="text-slate-500 text-xs">Mobile Number</div>
                                        <div className="font-semibold text-slate-900 mt-1">{profileForm.mobileNumber || '—'}</div>
                                    </div>
                                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                                        <div className="text-slate-500 text-xs">Country</div>
                                        <div className="font-semibold text-slate-900 mt-1">{profileForm.country || 'India'}</div>
                                    </div>
                                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                                        <div className="text-slate-500 text-xs">Category</div>
                                        <div className="font-semibold text-slate-900 mt-1">{profileForm.userCategory || '—'}</div>
                                    </div>
                                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                                        <div className="text-slate-500 text-xs">Qualification / Institution</div>
                                        <div className="font-semibold text-slate-900 mt-1">
                                            {profileForm.qualification || '—'}
                                        </div>
                                        <div className="text-xs text-slate-600 mt-0.5">
                                            {profileForm.institutionName || '—'}
                                        </div>
                                    </div>
                                </div>

                                {Array.isArray(profileForm.areasOfInterest) && profileForm.areasOfInterest.length > 0 && (
                                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                                        <div className="text-slate-500 text-xs mb-2">Areas of Interest</div>
                                        <div className="flex flex-wrap gap-2">
                                            {profileForm.areasOfInterest.map((tag) => (
                                                <span
                                                    key={tag}
                                                    className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-[#0b5d3b] border border-emerald-200"
                                                >
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeSection === 'continue-reading' && (
                            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-900">Continue Reading</h2>
                                        <p className="text-xs text-slate-500">Books you have started reading and your progress</p>
                                    </div>
                                    <span className="text-xs font-semibold text-[#0b5d3b]">
                                        {progressItems.length} Book{progressItems.length === 1 ? '' : 's'} in Progress
                                    </span>
                                </div>

                                {progressItems.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {progressItems.map((item, idx) =>
                                            renderHomeStyleBookCard(item, idx, {
                                                showProgress: true,
                                                progressData: item
                                            })
                                        )}
                                    </div>
                                ) : (
                                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-8 text-sm text-slate-500">
                                        You haven&apos;t read any book yet. Click <strong>Read</strong> on any unlocked book to start and track progress.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeSection === 'bookmarks' && (
                            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-900">Saved Bookmarks</h2>
                                        <p className="text-xs text-slate-500">Bookmark any book from Home or Library; once purchased/unlocked, you can read it here.</p>
                                    </div>
                                    <span className="text-xs font-semibold text-[#0b5d3b]">
                                        {bookmarkedBooks.length} Bookmarked
                                    </span>
                                </div>

                                {bookmarkedBooks.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {bookmarkedBooks.map((bk, idx) =>
                                            renderHomeStyleBookCard(bk, idx)
                                        )}
                                    </div>
                                ) : (
                                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-6 text-sm text-slate-500">
                                        No bookmarks saved yet. Click <strong>☆ Bookmark</strong> on any book below to save it.
                                    </div>
                                )}

                                {catalogBooks.length > 0 && (
                                    <div className="pt-4 border-t border-slate-200 space-y-3">
                                        <div className="text-sm font-bold text-slate-900">
                                            Bookmark Books From Catalog ({catalogBooks.length})
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                            {catalogBooks.map((bk, idx) => renderHomeStyleBookCard(bk, idx))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeSection === 'journals' && (
                            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-[11px] font-bold tracking-wider uppercase text-emerald-700">
                                            Verified Digital Editions
                                        </div>
                                        <h2 className="text-lg font-bold text-slate-900">Journals & Heritage</h2>
                                        <p className="text-xs text-slate-500">Homeopathic journals and heritage publications</p>
                                    </div>
                                    <span className="text-xs font-semibold text-[#0b5d3b]">
                                        {journalItems.length} {journalItems.length === 1 ? 'Item' : 'Items'}
                                    </span>
                                </div>

                                {journalItems.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {journalItems.map((bk, idx) =>
                                            renderHomeStyleBookCard(bk, idx, { forceJournalBadge: true })
                                        )}
                                    </div>
                                ) : (
                                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-8 text-sm text-slate-500">
                                        No journals or heritage items available right now.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeSection === 'subscription' && (
                            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">Subscription Plans & Timing</h2>
                                    <p className="text-xs text-slate-500">
                                        Current Plan Timing: <strong className="text-[#0b5d3b]">{getPlanTimingSummary.timingText}</strong>
                                    </p>
                                </div>

                                {allPlans.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {allPlans.map((pl, idx) => {
                                            const pId = pl.id || pl.Id || idx;
                                            const pName = pl.planName || pl.PlanName || 'Plan';
                                            const pPrice = Number(pl.priceIncludingTax ?? pl.PriceIncludingTax ?? 0);
                                            const pPeriod = pl.billingPeriod || pl.BillingPeriod || 'Monthly';
                                            const pDays = pl.durationDays ?? pl.validityDays ?? pl.validityInDays ?? null;
                                            const pDesc = pl.description || pl.Description || 'Digital library access plan.';
                                            const pBooks = pl.includedBooks || pl.IncludedBooks || [];
                                            const isCurrent = activePlanInfo?.planName &&
                                                pName.toLowerCase() === String(activePlanInfo.planName).toLowerCase();

                                            return (
                                                <div
                                                    key={pId}
                                                    className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 flex flex-col justify-between gap-4"
                                                >
                                                    <div className="space-y-2">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="text-sm font-bold text-slate-900">{pName}</span>
                                                            {isCurrent && (
                                                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-[#0b5d3b]">
                                                                    Active
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-xl font-bold text-[#0b5d3b]">
                                                            {pPrice <= 0 ? 'Free (₹0)' : `₹${pPrice}`}
                                                            <span className="text-xs font-normal text-slate-500">
                                                                {' '}• {pDays ? `${pDays} Days` : pPeriod}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-slate-600">{pDesc}</p>
                                                        <div className="text-[11px] font-medium text-slate-700">
                                                            Includes {pBooks.length} book{pBooks.length === 1 ? '' : 's'}
                                                        </div>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        disabled={subscribingPlanId === String(pId)}
                                                        onClick={() => handleSubscribePlan(pl)}
                                                        className="w-full py-2 px-4 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                                                    >
                                                        {subscribingPlanId === String(pId)
                                                            ? 'Activating...'
                                                            : (isCurrent ? 'Active Plan' : (pPrice <= 0 ? 'Activate Free Plan' : 'Subscribe / Purchase'))}
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-8 text-sm text-slate-500">
                                        No subscription plans available right now.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeSection === 'overview' && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                                    <div className="xl:col-span-8 space-y-5">
                                        <div className="flex items-center justify-between">
                                            <h2 className="text-base font-bold text-slate-900">Continue Reading</h2>
                                            <button
                                                type="button"
                                                onClick={() => setActiveSection('continue-reading')}
                                                className="text-sm font-semibold text-[#0b5d3b] hover:underline cursor-pointer"
                                            >
                                                View Progress ({progressItems.length})
                                            </button>
                                        </div>

                                        <div className="bg-white border border-slate-200 rounded-xl p-5">
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="text-sm font-bold text-slate-900">Your B. Jain Digital Shelf</div>
                                                {myShelfBooks.length > 0 && (
                                                    <span className="text-xs font-semibold text-[#0b5d3b]">
                                                        {myShelfBooks.length} Book{myShelfBooks.length > 1 ? 's' : ''} Unlocked
                                                    </span>
                                                )}
                                            </div>

                                            {myShelfBooks.length > 0 ? (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                    {myShelfBooks.map((bk, idx) =>
                                                        renderHomeStyleBookCard(bk, idx)
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-8 text-sm text-slate-500">
                                                    No books in your digital shelf yet. Click{' '}
                                                    <button
                                                        type="button"
                                                        onClick={handleGoHomeAction}
                                                        className="font-semibold text-slate-800 underline cursor-pointer"
                                                    >
                                                        Home Page
                                                    </button>{' '}
                                                    to explore catalog.
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="xl:col-span-4 space-y-5">
                                        {renderDynamicActivityWidget()}

                                        <div className="bg-white border border-slate-200 rounded-xl p-5">
                                            <div className="flex items-center justify-between mb-2">
                                                <h3 className="text-sm font-bold text-slate-900">Saved Bookmarks</h3>
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveSection('bookmarks')}
                                                    className="text-xs font-semibold text-[#0b5d3b] hover:underline cursor-pointer"
                                                >
                                                    View All ({bookmarkedBooks.length})
                                                </button>
                                            </div>
                                            {bookmarkedBooks.length > 0 ? (
                                                <p className="text-xs text-slate-600">
                                                    {bookmarkedBooks.length} book{bookmarkedBooks.length > 1 ? 's' : ''} saved for later.
                                                </p>
                                            ) : (
                                                <p className="text-xs text-slate-500">No bookmarks saved yet.</p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <div className="text-[11px] font-bold tracking-wider uppercase text-emerald-700">
                                                Verified Digital Editions
                                            </div>
                                            <h3 className="text-base font-bold text-slate-900">Catalog Publications</h3>
                                            <p className="text-xs text-slate-500">
                                                Unlocked books open directly in Reader; locked books show Buy & lock until purchased.
                                            </p>
                                        </div>
                                        <span className="text-xs font-semibold text-slate-600">
                                            All ({catalogBooks.length})
                                        </span>
                                    </div>

                                    {catalogBooks.length > 0 ? (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                            {catalogBooks.map((bk, idx) => renderHomeStyleBookCard(bk, idx))}
                                        </div>
                                    ) : (
                                        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-6 text-sm text-slate-500">
                                            Catalog books are loading or unavailable.
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </main>
                </div>
            </div>
        );
    };

    window.EmbeddedReaderProfile = EmbeddedReaderProfile;
})();