(() => {
    const EmbeddedReaderProfile = ({
        user,
        initialSection = 'overview',
        forceProfileOnboarding = false,
        onOnboardingDone,
        triggerToast,
        onOpenBook,
        onOpenBookCheckout,
        onGoHome,
        onLogout
    }) => {
        const [checkoutPlan, setCheckoutPlan] = React.useState(null);
        const [showSubMgmt, setShowSubMgmt] = React.useState(false);
        const resolveInitialSection = (sec) => {
            const val = String(sec || 'overview').toLowerCase();
            if (val === 'subscriptions' || val === 'plan' || val === 'plans') return 'subscription';
            return val || 'overview';
        };

        const [activeSection, setActiveSection] = React.useState(() => resolveInitialSection(initialSection));
        const [isEditingProfile, setIsEditingProfile] = React.useState(false);
        const [savingProfile, setSavingProfile] = React.useState(false);
        const [previewTier, setPreviewTier] = React.useState('free');
        const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

        const [catalogBooks, setCatalogBooks] = React.useState([]);
        const [journalItems, setJournalItems] = React.useState([]);
        const [categoriesMap, setCategoriesMap] = React.useState({});
        const [freeBooks, setFreeBooks] = React.useState([]);
        const [activePlanInfo, setActivePlanInfo] = React.useState(null);
        const [purchasedPlansList, setPurchasedPlansList] = React.useState([]);
        const [myShelfBooks, setMyShelfBooks] = React.useState([]);
        const [allPlans, setAllPlans] = React.useState([]);
        const [selectedPlanFilterKey, setSelectedPlanFilterKey] = React.useState(null);
        const [subscribingPlanId, setSubscribingPlanId] = React.useState(null);
        const [planTierFilter, setPlanTierFilter] = React.useState('all');
        const [planBookSearch, setPlanBookSearch] = React.useState('');
        const [expandedPlanCardId, setExpandedPlanCardId] = React.useState(null);
        const [checkingBookId, setCheckingBookId] = React.useState(null);

        React.useEffect(() => {
            if (initialSection) {
                setActiveSection(resolveInitialSection(initialSection));
            }
        }, [initialSection]);

        React.useEffect(() => {
            const handleSectionEvent = (event) => {
                const detail = event?.detail || {};
                const nextSec = detail.section || detail.tab || detail.view || 'subscription';
                setIsEditingProfile(false);
                setMobileNavOpen(false);
                setActiveSection(resolveInitialSection(nextSec));
            };

            window.addEventListener('bjain:open-profile-section', handleSectionEvent);
            window.addEventListener('bjain:open-subscription-plans', handleSectionEvent);
            return () => {
                window.removeEventListener('bjain:open-profile-section', handleSectionEvent);
                window.removeEventListener('bjain:open-subscription-plans', handleSectionEvent);
            };
        }, []);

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

        const catalogLookupMap = React.useMemo(() => {
            const map = new Map();
            const allPool = [
                ...(Array.isArray(catalogBooks) ? catalogBooks : []),
                ...(Array.isArray(journalItems) ? journalItems : []),
                ...(Array.isArray(freeBooks) ? freeBooks : [])
            ];

            allPool.forEach((item) => {
                if (!item || typeof item !== 'object') return;
                const b = item.raw || item;
                const keys = [
                    b.id,
                    b.Id,
                    b.bookId,
                    b.BookId,
                    b.itemNo,
                    b.ItemNo,
                    item.id,
                    item.Id,
                    item.bookId,
                    item.BookId
                ]
                    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
                    .map((v) => String(v).trim().toLowerCase());

                keys.forEach((k) => map.set(k, b));

                const tKey = normalizeTitleKey(
                    b.itemName || b.ItemName || b.title || b.Title || b.name || b.Name
                );
                if (tKey && !map.has(`title:${tKey}`)) {
                    map.set(`title:${tKey}`, b);
                }
            });

            return map;
        }, [catalogBooks, journalItems, freeBooks]);

        const resolveBooksFromPlanRaw = React.useCallback((rawPlan) => {
            if (!rawPlan || typeof rawPlan !== 'object') return [];
            const rawDirect =
                rawPlan.books ||
                rawPlan.Books ||
                rawPlan.includedBooks ||
                rawPlan.IncludedBooks ||
                rawPlan.planBooks ||
                rawPlan.PlanBooks ||
                [];

            const rawIds =
                rawPlan.bookIds ||
                rawPlan.BookIds ||
                rawPlan.selectedBookIds ||
                rawPlan.SelectedBookIds ||
                [];

            const result = [];
            const seen = new Set();

            const pushEntry = (entry) => {
                if (!entry) return;
                const isObj = typeof entry === 'object';
                const rawObj = isObj ? (entry.raw || entry) : null;

                const idVal = isObj
                    ? String(
                        rawObj?.id ??
                        rawObj?.Id ??
                        rawObj?.bookId ??
                        rawObj?.BookId ??
                        rawObj?.itemNo ??
                        rawObj?.ItemNo ??
                        entry.id ??
                        entry.Id ??
                        ''
                    ).trim()
                    : String(entry).trim();

                const idKey = idVal.toLowerCase();
                const rawTitle = isObj
                    ? (rawObj?.itemName || rawObj?.ItemName || rawObj?.title || rawObj?.Title || rawObj?.name || '')
                    : String(entry);

                const matched =
                    (idKey && catalogLookupMap.get(idKey)) ||
                    (rawTitle && catalogLookupMap.get(`title:${normalizeTitleKey(rawTitle)}`)) ||
                    null;

                const mergedBook = {
                    ...(matched || {}),
                    ...(rawObj || {}),
                    id: idVal || matched?.id || matched?.Id || `book-${result.length + 1}`,
                    bookId: idVal || matched?.bookId || matched?.id || `book-${result.length + 1}`,
                    itemName:
                        rawObj?.itemName ||
                        rawObj?.ItemName ||
                        rawObj?.title ||
                        rawObj?.Title ||
                        rawObj?.name ||
                        matched?.itemName ||
                        matched?.ItemName ||
                        matched?.title ||
                        rawTitle ||
                        'Untitled Edition',
                    authorName:
                        rawObj?.authorName ||
                        rawObj?.AuthorName ||
                        rawObj?.author ||
                        matched?.authorName ||
                        matched?.AuthorName ||
                        'B. Jain Publishers',
                    image:
                        rawObj?.image ||
                        rawObj?.Image ||
                        rawObj?.coverImage ||
                        rawObj?.coverImagePath ||
                        rawObj?.CoverImagePath ||
                        matched?.image ||
                        matched?.Image ||
                        matched?.coverImage ||
                        matched?.coverImagePath ||
                        '/images/default-cover.png',
                    price: extractNumericPrice(rawObj) ?? extractNumericPrice(matched) ?? 0
                };

                const dedupKey = idKey || `title:${normalizeTitleKey(mergedBook.itemName)}`;
                if (!dedupKey || seen.has(dedupKey)) return;
                seen.add(dedupKey);
                result.push(mergedBook);
            };

            if (Array.isArray(rawDirect)) rawDirect.forEach(pushEntry);
            if (Array.isArray(rawIds)) rawIds.forEach(pushEntry);

            return result;
        }, [catalogLookupMap]);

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

        const planRowsWithBooks = React.useMemo(() => {
            const rows = [];
            const seenRowKeys = new Set();

            const pushPlanRow = (pl, kind = 'purchased') => {
                if (!pl || typeof pl !== 'object') return;
                const pName = pl.planName || pl.PlanName || pl.name || pl.Name || '';
                const pId = String(pl.id || pl.Id || pl.planId || pl.PlanId || '').trim();
                const rowKey = `${pId.toLowerCase()}|${String(pName).trim().toLowerCase()}`;
                if (!pName || seenRowKeys.has(rowKey)) return;
                seenRowKeys.add(rowKey);

                const resolvedBooks = resolveBooksFromPlanRaw(pl);
                const fallbackBooks =
                    resolvedBooks.length > 0
                        ? resolvedBooks
                        : (kind === 'free' && Array.isArray(freeBooks) && freeBooks.length > 0
                            ? freeBooks
                            : (Array.isArray(myShelfBooks) ? myShelfBooks : []));

                const priceVal =
                    pl.priceIncludingTax ??
                    pl.PriceIncludingTax ??
                    pl.price ??
                    pl.amount ??
                    (kind === 'free' ? 0 : null);

                const expiryVal =
                    pl.expiresAt ||
                    pl.expiryDate ||
                    pl.validTill ||
                    pl.endDate ||
                    pl.subscriptionEndDate ||
                    null;

                const daysVal =
                    pl.durationDays ??
                    pl.validityDays ??
                    pl.validityInDays ??
                    null;

                const periodVal = pl.billingPeriod || pl.BillingPeriod || '';

                let formattedExpiry = '';
                if (expiryVal) {
                    const dt = new Date(expiryVal);
                    if (!Number.isNaN(dt.getTime())) {
                        formattedExpiry = dt.toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                        });
                    }
                }

                rows.push({
                    rowKey,
                    id: pId || rowKey,
                    planName: pName,
                    kind,
                    price: priceVal,
                    validityText: formattedExpiry
                        ? `${daysVal ? `${daysVal} Days • ` : ''}Valid till ${formattedExpiry}`
                        : (daysVal ? `${daysVal} Days` : periodVal),
                    status: pl.isActive === false ? 'Expired' : (kind === 'free' ? 'Free Plan' : 'Purchased / Active'),
                    books: fallbackBooks,
                    bookCount: fallbackBooks.length
                });
            };

            const freePlanFromCatalog = (allPlans || []).find((p) => {
                const nm = String(p.planName || p.PlanName || '').toLowerCase();
                const pr = Number(p.priceIncludingTax ?? p.PriceIncludingTax ?? p.price ?? 0);
                return nm.includes('free') || pr <= 0;
            });

            if (freePlanFromCatalog) {
                pushPlanRow(freePlanFromCatalog, 'free');
            } else {
                pushPlanRow(
                    {
                        id: 'free-starter-plan',
                        planName: 'Free Starter Plan',
                        priceIncludingTax: 0,
                        books: freeBooks
                    },
                    'free'
                );
            }

            (purchasedPlansList || []).forEach((pl) => pushPlanRow(pl, 'purchased'));

            return rows;
        }, [allPlans, purchasedPlansList, freeBooks, myShelfBooks, resolveBooksFromPlanRaw]);

        const selectedPlanRow = React.useMemo(() => {
            if (!selectedPlanFilterKey) return null;
            return planRowsWithBooks.find((r) => r.rowKey === selectedPlanFilterKey) || null;
        }, [selectedPlanFilterKey, planRowsWithBooks]);

        const displayedShelfBooks = React.useMemo(() => {
            if (selectedPlanRow && Array.isArray(selectedPlanRow.books) && selectedPlanRow.books.length > 0) {
                return selectedPlanRow.books;
            }
            return myShelfBooks;
        }, [selectedPlanRow, myShelfBooks]);

        const unlockedBookIdSet = React.useMemo(() => {
            const set = new Set();
            const addBookKeys = (b) => {
                if (!b || typeof b !== 'object') return;
                const keys = [b.id, b.Id, b.bookId, b.BookId, b.itemNo, b.ItemNo]
                    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
                    .map((v) => String(v).trim().toLowerCase());
                keys.forEach((k) => set.add(k));
                const titleKey = normalizeTitleKey(b.itemName || b.ItemName || b.name || b.Name || b.title || b.Title);
                if (titleKey) set.add(`title:${titleKey}`);
            };

            myShelfBooks.forEach(addBookKeys);
            freeBooks.forEach(addBookKeys);
            planRowsWithBooks.forEach((r) => {
                (r.books || []).forEach(addBookKeys);
            });
            return set;
        }, [myShelfBooks, freeBooks, planRowsWithBooks]);

        const handleSelectPlanRowToShelf = (planRow) => {
            if (!planRow) return;
            const isSame = selectedPlanFilterKey === planRow.rowKey;
            if (isSame) {
                setSelectedPlanFilterKey(null);
                if (typeof triggerToast === 'function') {
                    triggerToast('Showing all books in Your B. Jain Digital Shelf.');
                }
                return;
            }

            setSelectedPlanFilterKey(planRow.rowKey);
            setActiveSection('overview');

            if (Array.isArray(planRow.books) && planRow.books.length > 0) {
                setMyShelfBooks((prev) => {
                    const existingKeys = new Set();
                    prev.forEach((item) => {
                        const k = getBookId(item).toLowerCase();
                        const tk = normalizeTitleKey(getBookTitle(item));
                        if (k) existingKeys.add(k);
                        if (tk) existingKeys.add(`t:${tk}`);
                    });

                    const additions = [];
                    planRow.books.forEach((bk) => {
                        const k = getBookId(bk).toLowerCase();
                        const tk = normalizeTitleKey(getBookTitle(bk));
                        if ((!k || !existingKeys.has(k)) && (!tk || !existingKeys.has(`t:${tk}`))) {
                            if (k) existingKeys.add(k);
                            if (tk) existingKeys.add(`t:${tk}`);
                            additions.push({
                                ...bk,
                                sourcePlan: planRow.planName
                            });
                        }
                    });

                    return additions.length > 0 ? [...additions, ...prev] : prev;
                });
            }

            if (typeof triggerToast === 'function') {
                triggerToast(`${planRow.planName}: ${planRow.bookCount} book(s) loaded into Your B. Jain Digital Shelf.`);
            }
        };

        const isBookUnlocked = (bk) => {
            if (!bk) return false;
            if (isAdminUser) return true;

            const candidateIds = [bk.id, bk.Id, bk.bookId, bk.BookId, bk.itemNo, bk.ItemNo]
                .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
                .map((v) => String(v).trim().toLowerCase());

            if (candidateIds.some((id) => unlockedBookIdSet.has(id))) {
                return true;
            }

            const titleKey = normalizeTitleKey(getBookTitle(bk));
            if (titleKey && unlockedBookIdSet.has(`title:${titleKey}`)) {
                return true;
            }

            return false;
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

        const openLockedBookDetailsPage = (bk) => {
            const id = getBookId(bk);
            const bookPayload = {
                ...bk,
                id,
                bookId: id,
                title: getBookTitle(bk),
                itemName: getBookTitle(bk),
                authorName: getBookAuthor(bk),
                image: getBookCover(bk),
                coverImage: getBookCover(bk),
                price: getBookPrice(bk)
            };

            if (typeof triggerToast === 'function') {
                triggerToast("You don't have this book in your bundle and Subscription plane .", 'error');
            }

            if (typeof onOpenBookCheckout === 'function') {
                onOpenBookCheckout(bookPayload);
            } else if (typeof window.handleOpenSingleBookCheckoutWithSuggestion === 'function') {
                window.handleOpenSingleBookCheckoutWithSuggestion(bookPayload);
            } else {
                setActiveSection('subscription');
            }
        };

        const handleReadBook = async (bk) => {
            const id = getBookId(bk);
            if (!id) return;

            setCheckingBookId(id);
            try {
                const allowed = await verifyItemAccess(bk);
                if (!allowed) {
                    if (user?.isLoggedIn) {
                        openLockedBookDetailsPage(bk);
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
                await handleReadBook(bk);
                return;
            }
            if (!user?.isLoggedIn) return;
            openLockedBookDetailsPage(bk);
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

                const memData = memRes && memRes.ok ? await memRes.json().catch(() => null) : null;
                if (!isMountedRef.current) return;

                const collectedPlans = [];
                const seenPlanKeys = new Set();

                const pushPlanEntry = (rawPlan, fallbackStatus = 'Active Plan') => {
                    if (!rawPlan || typeof rawPlan !== 'object') return;
                    const pName =
                        rawPlan.planName ||
                        rawPlan.PlanName ||
                        rawPlan.name ||
                        rawPlan.Name ||
                        '';
                    const pId = String(rawPlan.id || rawPlan.Id || rawPlan.planId || rawPlan.PlanId || '').trim();
                    const key = `${pId.toLowerCase()}|${String(pName).trim().toLowerCase()}`;
                    if (!pName || seenPlanKeys.has(key)) return;
                    seenPlanKeys.add(key);

                    const priceVal =
                        rawPlan.priceIncludingTax ??
                        rawPlan.PriceIncludingTax ??
                        rawPlan.price ??
                        rawPlan.amount ??
                        null;

                    const expiryVal =
                        rawPlan.expiresAt ||
                        rawPlan.expiryDate ||
                        rawPlan.validTill ||
                        rawPlan.endDate ||
                        rawPlan.subscriptionEndDate ||
                        null;

                    const daysVal =
                        rawPlan.durationDays ??
                        rawPlan.validityDays ??
                        rawPlan.validityInDays ??
                        null;

                    const periodVal =
                        rawPlan.billingPeriod ||
                        rawPlan.BillingPeriod ||
                        '';

                    let formattedExpiry = '';
                    if (expiryVal) {
                        const dt = new Date(expiryVal);
                        if (!Number.isNaN(dt.getTime())) {
                            formattedExpiry = dt.toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                            });
                        }
                    }

                    collectedPlans.push({
                        ...rawPlan,
                        id: pId || key,
                        planName: pName,
                        price: priceVal,
                        validityText: formattedExpiry
                            ? `${daysVal ? `${daysVal} Days • ` : ''}Valid till ${formattedExpiry}`
                            : (daysVal ? `${daysVal} Days` : periodVal),
                        status: rawPlan.isActive === false ? 'Expired' : fallbackStatus
                    });
                };

                if (memData) {
                    (memData?.plans || []).forEach((pl) => pushPlanEntry(pl, 'Purchased / Active'));
                    (memData?.subscriptions || memData?.userPlans || []).forEach((pl) => pushPlanEntry(pl, 'Purchased / Active'));
                }

                if (subData?.hasActivePlan && subData?.planName) {
                    pushPlanEntry(
                        {
                            ...subData,
                            id: subData.planId || subData.id,
                            planName: subData.planName,
                            priceIncludingTax: subData.priceIncludingTax ?? subData.price,
                            durationDays: subData.durationDays ?? subData.validityDays ?? subData.validityInDays,
                            billingPeriod: subData.billingPeriod,
                            expiresAt: subData.expiresAt || subData.expiryDate || subData.validTill || subData.endDate
                        },
                        'Active Plan'
                    );
                }

                setPurchasedPlansList(collectedPlans);

                if (memData) {
                    const collectedBooks = [];
                    const seenIds = new Set();

                    const addCollected = (bk, sourceLabel) => {
                        const rawId = getBookId(bk);
                        const bKey = rawId.toLowerCase();
                        const titleKey = normalizeTitleKey(getBookTitle(bk));
                        if ((!bKey || seenIds.has(bKey)) && (!titleKey || seenIds.has(`t:${titleKey}`))) {
                            return;
                        }
                        if (bKey) seenIds.add(bKey);
                        if (titleKey) seenIds.add(`t:${titleKey}`);
                        collectedBooks.push({
                            ...bk,
                            id: rawId || bk.id || bk.bookId,
                            bookId: rawId || bk.bookId || bk.id,
                            sourcePlan: sourceLabel
                        });
                    };

                    (memData?.plans || []).forEach((pl) => {
                        if (pl.isActive === false) return;
                        (pl.books || []).forEach((bk) => addCollected(bk, pl.planName || 'Active Plan'));
                    });

                    (memData?.bundles || []).forEach((bnd) => {
                        (bnd.books || []).forEach((bk) => addCollected(bk, bnd.bundleName || 'Bundle'));
                    });

                    (memData?.purchasedBooks || memData?.books || memData?.singleBooks || []).forEach((bk) => {
                        addCollected(bk, 'Purchased Edition');
                    });

                    setMyShelfBooks(collectedBooks);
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
        const getPurchasedPlanSet = (userObj = {}, extraPlans = []) => {
            const set = new Set();
            const addPlanRef = (p) => {
                if (!p) return;
                const raw = p.raw || p;
                const id = String(raw.id || raw.planId || raw.PlanId || p.id || p.planId || '').trim().toLowerCase();
                const name = String(raw.planName || raw.PlanName || p.planName || p.name || '').trim().toLowerCase();
                if (id) set.add(id);
                if (name) set.add(name);
            };

            try {
                const userKey = (userObj?.email || 'guest').toLowerCase();
                const rawHist = localStorage.getItem(`bjain_subscription_history_${userKey}`);
                const rawActive = localStorage.getItem(`bjain_active_subscription_${userKey}`);
                if (rawActive) {
                    const act = JSON.parse(rawActive);
                    if (!act.paymentStatus || act.paymentStatus === 'SUCCESS') addPlanRef(act);
                }
                if (rawHist) {
                    const hist = JSON.parse(rawHist) || [];
                    hist.forEach((item) => {
                        if (!item.paymentStatus || item.paymentStatus === 'SUCCESS') addPlanRef(item);
                    });
                }
            } catch (_) { }

            if (Array.isArray(extraPlans)) {
                extraPlans.forEach(addPlanRef);
            }
            return set;
        };

        const isPlanPurchased = (plan, purchasedSet) => {
            if (!plan || !purchasedSet) return false;
            const raw = plan.raw || plan;
            const id = String(raw.id || raw.planId || raw.PlanId || plan.id || '').trim().toLowerCase();
            const name = String(raw.planName || raw.PlanName || plan.planName || plan.name || '').trim().toLowerCase();
            return Boolean((id && purchasedSet.has(id)) || (name && purchasedSet.has(name)));
        };
        const renderSubscriptionFullScreenView = () => {
            const extraOwnedPlans = [
                ...(Array.isArray(purchasedPlansList) ? purchasedPlansList : []),
                ...(Array.isArray(planRowsWithBooks) ? planRowsWithBooks : []),
                ...(activePlanInfo?.hasActivePlan && activePlanInfo?.planName ? [activePlanInfo] : [])
            ];
            const purchasedSet = getPurchasedPlanSet(user, extraOwnedPlans);
            const formatPlanCurrency = (val) => {
                const num = Number(val);
                if (!Number.isFinite(num) || num <= 0) return '₹0';
                return `₹${num.toLocaleString('en-IN')}`;
            };

            const normalizedPlanCards = (Array.isArray(allPlans) ? allPlans : []).map((pl, idx) => {
                const alreadyOwned = isPlanPurchased(pl, purchasedSet);
                const pId = String(pl.id || pl.Id || `plan-${idx}`);
                const pName = pl.planName || pl.PlanName || `Plan ${idx + 1}`;
                const pPrice = Number(
                    pl.priceIncludingTax ??
                    pl.PriceIncludingTax ??
                    pl.price ??
                    pl.Price ??
                    0
                );
                const pDays = Number(
                    pl.durationDays ??
                    pl.validityDays ??
                    pl.validityInDays ??
                    365
                );
                const pPeriod = pl.billingPeriod || pl.BillingPeriod || '';
                const validityBadge =
                    pPeriod ||
                    (pDays >= 1000
                        ? `${pDays} DAYS VALIDITY • 3 YEARS`
                        : pDays >= 700
                            ? `${pDays} DAYS VALIDITY • 2 YEARS`
                            : `${pDays} DAYS VALIDITY • YEARLY`);

                const isFreeTier =
                    pPrice <= 0 || String(pName).toLowerCase().includes('free');

                const resolvedBooks = resolveBooksFromPlanRaw(pl).map((bk, bIdx) => ({
                    id: getBookId(bk) || `${pId}-bk-${bIdx}`,
                    title: getBookTitle(bk),
                    author: getBookAuthor(bk),
                    cover: getBookCover(bk),
                    price: getBookPrice(bk)
                }));

                const totalIncluded = Number(
                    pl.includedBooksCount ?? resolvedBooks.length
                );
                const basicLimit = Number(
                    pl.basicBooksLimit ??
                    pl.BasicBooksLimit ??
                    Math.max(0, totalIncluded - (pl.royaltyBooksLimit ?? 0))
                );
                const royaltyLimit = Number(
                    pl.royaltyBooksLimit ??
                    pl.RoyaltyBooksLimit ??
                    resolvedBooks.filter((b) => b.price >= 2000).length
                );

                const isCurrent = Boolean(
                    activePlanInfo?.planName &&
                    pName.toLowerCase() === String(activePlanInfo.planName).toLowerCase()
                );
                const isPopular =
                    Boolean(pl.isPopular) || String(pName).toLowerCase() === 'basic';

                return {
                    raw: pl,
                    id: pId,
                    planName: pName,
                    price: pPrice,
                    isFreeTier,
                    validityBadge,
                    description:
                        pl.description ||
                        pl.Description ||
                        (isFreeTier
                            ? 'Complimentary starter plan with selected free books.'
                            : 'Digital library access plan with curated editions.'),
                    totalIncluded,
                    basicLimit,
                    royaltyLimit,
                    books: resolvedBooks,
                    isCurrent,
                    isPopular
                };
            });

            const queryText = planBookSearch.trim().toLowerCase();
            const visiblePlans = normalizedPlanCards
                .filter((p) => {
                    if (planTierFilter === 'free') return p.isFreeTier;
                    if (planTierFilter === 'paid') return !p.isFreeTier;
                    return true;
                })
                .map((p) => {
                    if (!queryText) return { ...p, filteredBooks: p.books };
                    const matches = p.books.filter(
                        (b) =>
                            b.title.toLowerCase().includes(queryText) ||
                            b.author.toLowerCase().includes(queryText)
                    );
                    return { ...p, filteredBooks: matches };
                })
                .filter((p) => {
                    if (!queryText) return true;
                    return (
                        p.planName.toLowerCase().includes(queryText) ||
                        p.description.toLowerCase().includes(queryText) ||
                        p.filteredBooks.length > 0
                    );
                });

            return (
                <div className="w-full max-w-none min-h-screen bg-slate-50 px-3 sm:px-6 lg:px-10 py-5 sm:py-7 space-y-6">
                    <div className="w-full rounded-2xl bg-gradient-to-r from-[#072138] via-[#0a2f47] to-[#0b5d3b] text-white p-5 sm:p-7 lg:p-8 shadow-md">
                        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                            <div className="space-y-2">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[10px] sm:text-xs font-extrabold tracking-wider uppercase">
                                    <span>STEP 1 OF 2</span>
                                    <span>•</span>
                                    <span>UNLOCK READING ACCESS</span>
                                </div>
                                <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
                                    <span className="text-amber-300">👑</span>
                                    <span>Choose Your Subscription Plan</span>
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-200 max-w-4xl">
                                    Free plan auto-assigned on login/register (if eligible); select any paid plan below to purchase &amp; unlock.
                                </p>
                            </div>

                            <div className="flex items-center gap-3 flex-wrap shrink-0">
                                <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-xs">
                                    <div className="text-emerald-200 font-semibold text-[10px] uppercase tracking-wide">
                                        Current Plan Timing
                                    </div>
                                    <div className="font-bold text-white mt-0.5">
                                        {getPlanTimingSummary.timingText}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveSection('overview')}
                                    className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold transition cursor-pointer"
                                >
                                    ← Back to Profile
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="w-full bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-2 flex-wrap">
                            {[
                                { key: 'all', label: `All Plans (${normalizedPlanCards.length})` },
                                { key: 'free', label: 'Free Starter' },
                                { key: 'paid', label: 'Paid Plans' }
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setPlanTierFilter(tab.key)}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${planTierFilter === tab.key
                                            ? 'bg-[#0b5d3b] text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <input
                            type="text"
                            value={planBookSearch}
                            onChange={(e) => setPlanBookSearch(e.target.value)}
                            placeholder="Search book or author in plans..."
                            className="w-full sm:w-80 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                        />
                    </div>

                    {visiblePlans.length > 0 ? (
                        <div className="w-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 items-stretch">
                            {visiblePlans.map((pl) => {
                                const alreadyOwned = isPlanPurchased(pl, purchasedSet);
                                const isExpanded = expandedPlanCardId === pl.id;
                                const booksToShow = isExpanded
                                    ? pl.filteredBooks
                                    : pl.filteredBooks.slice(0, 5);

                                return (
                                    <div
                                        key={pl.id}
                                        className={`rounded-2xl bg-white border p-5 sm:p-6 flex flex-col justify-between gap-5 transition ${pl.isPopular
                                            ? 'border-[#0b5d3b] ring-2 ring-[#0b5d3b]/15 shadow-md'
                                            : 'border-slate-200 hover:border-emerald-300 shadow-sm'
                                            }`}
                                    >
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wide">
                                                        {pl.validityBadge}
                                                    </span>
                                                    {pl.isFreeTier && (
                                                        <span className="px-2.5 py-1 rounded-md bg-emerald-100 text-[#0b5d3b] text-[10px] font-extrabold uppercase">
                                                            FREE STARTER
                                                        </span>
                                                    )}
                                                </div>
                                                {(pl.isCurrent || alreadyOwned) && (
                                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                                                        Active
                                                    </span>
                                                )}
                                            </div>

                                            <div>
                                                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                                                    {pl.planName}
                                                </h3>
                                                <p className="text-xs text-slate-500 mt-1">
                                                    {pl.description}
                                                </p>
                                            </div>

                                            <div className="flex items-baseline gap-2">
                                                <span className="text-2xl sm:text-3xl font-black text-slate-950">
                                                    {pl.isFreeTier ? 'FREE (₹0)' : formatPlanCurrency(pl.price)}
                                                </span>
                                                {!pl.isFreeTier && (
                                                    <span className="text-xs text-slate-500">Incl. Tax</span>
                                                )}
                                            </div>

                                            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5 text-xs">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-600">Included Books:</span>
                                                    <span className="font-bold text-indigo-700">{pl.totalIncluded} Books</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-600">Basic Books Limit:</span>
                                                    <span className="font-bold text-[#0b5d3b]">{pl.basicLimit} Books</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-600">Royalty Books Limit:</span>
                                                    <span className="font-bold text-indigo-700">{pl.royaltyLimit} Books</span>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-bold text-slate-800">
                                                        Included Books ({pl.filteredBooks.length}):
                                                    </span>
                                                    <span className="font-semibold text-[#0b5d3b]">
                                                        In This Plan
                                                    </span>
                                                </div>

                                                {booksToShow.length > 0 ? (
                                                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                                                        {booksToShow.map((bk) => (
                                                            <div
                                                                key={bk.id}
                                                                className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2"
                                                            >
                                                                <div className="flex items-center gap-2.5 min-w-0">
                                                                    <img
                                                                        src={bk.cover}
                                                                        alt={bk.title}
                                                                        onError={(e) => {
                                                                            e.currentTarget.src = '/images/default-cover.png';
                                                                        }}
                                                                        className="w-8 h-11 object-cover rounded border border-slate-200 shrink-0"
                                                                    />
                                                                    <div className="min-w-0">
                                                                        <div
                                                                            className="text-xs font-bold text-slate-900 truncate"
                                                                            title={bk.title}
                                                                        >
                                                                            {bk.title}
                                                                        </div>
                                                                        <div className="text-[11px] text-slate-500 truncate">
                                                                            by {bk.author}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <span className="text-xs font-extrabold text-slate-900 shrink-0">
                                                                    {formatPlanCurrency(bk.price)}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-400">
                                                        No books found for this filter.
                                                    </div>
                                                )}

                                                {pl.filteredBooks.length > 5 && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExpandedPlanCardId(isExpanded ? null : pl.id)
                                                        }
                                                        className="w-full text-center text-xs font-bold text-[#0b5d3b] hover:underline pt-1 cursor-pointer"
                                                    >
                                                        {isExpanded
                                                            ? 'Show Less'
                                                            : `Show All ${pl.filteredBooks.length} Books`}
                                                    </button>
                                                )}
                                            </div>
                                            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                                                <span className="w-5 h-5 rounded-full bg-emerald-100 text-[#0b5d3b] flex items-center justify-center text-xs font-bold shrink-0">
                                                    ✓
                                                </span>
                                                <div>
                                                    <div className="text-xs font-bold text-slate-900">
                                                        Standard E-Book Reading Mode
                                                    </div>
                                                    <div className="text-[10px] text-slate-500">
                                                        Included
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {alreadyOwned ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (typeof triggerToast === 'function') {
                                                        triggerToast(`${pl.planName || 'Plan'} is already Active on your account.`);
                                                    }
                                                }}
                                                className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                                            >
                                                <span>✓ Active Plan</span>
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={subscribingPlanId === pl.id}
                                                onClick={() => {
                                                    setShowSubMgmt(false);
                                                    setCheckoutPlan(pl.raw || pl);
                                                }}
                                                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                                            >
                                                <span>
                                                    {subscribingPlanId === pl.id
                                                        ? 'Activating...'
                                                        : pl.isFreeTier
                                                            ? '⚡ Activate Free Plan'
                                                            : `⚡ Subscribe Now • ${formatPlanCurrency(pl.price)}`}
                                                </span>
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-8 text-sm text-slate-500 text-center">
                            No subscription plans available right now.
                        </div>
                    )}
                </div>
            );
        };

        if (isEditingProfile) {
            return (
                <div className="w-full min-h-[calc(100vh-120px)] bg-slate-50 px-3 sm:px-6 lg:px-10 py-5">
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
        if (showSubMgmt && typeof window.SubscriptionManagementPage === 'function') {
            const SubMgmtComp = window.SubscriptionManagementPage;
            return (
                <SubMgmtComp
                    user={user}
                    triggerToast={triggerToast}
                    onChangeOrUpgradePlan={() => {
                        setShowSubMgmt(false);
                        setCheckoutPlan(checkoutPlan || true);
                    }}
                    onBackToStore={() => {
                        setShowSubMgmt(false);
                        setCheckoutPlan(null);
                        setActiveSection('overview');
                    }}
                />
            );
        }

        if (checkoutPlan && typeof window.SubscriptionCheckoutPage === 'function') {
            const CheckoutComp = window.SubscriptionCheckoutPage;
            const selectedPlanObj = typeof checkoutPlan === 'object' ? checkoutPlan : null;
            return (
                <CheckoutComp
                    user={user}
                    selectedPlanInput={selectedPlanObj}
                    availablePlans={selectedPlanObj ? [selectedPlanObj] : []}
                    triggerToast={triggerToast}
                    onBackToStore={() => {
                        setCheckoutPlan(null);
                        setActiveSection('subscription');
                    }}
                    onOpenManageSubscription={() => {
                        setCheckoutPlan(null);
                        setShowSubMgmt(true);
                    }}
                    onSubscriptionActivated={async () => {
                        setHasActiveSubscription(true);
                        if (typeof fetchPlansAndSubscription === 'function') {
                            await fetchPlansAndSubscription();
                        }
                    }}
                />
            );
        }

        if (activeSection === 'subscription') {
            return renderSubscriptionFullScreenView();
        }

        return (
            <div className="w-full max-w-none min-h-[calc(100vh-110px)] bg-slate-50 px-3 sm:px-5 lg:px-8 py-4 sm:py-6">
                <div className="w-full max-w-none bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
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
                            } lg:flex lg:col-span-3 xl:col-span-2 bg-[#f3f7f5] border-r border-slate-200 p-4 flex-col justify-between lg:sticky lg:top-0 lg:self-start lg:min-h-[680px]`}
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
                                        className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-white/70 flex items-center gap-2.5 cursor-pointer"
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
                                    Unlocked ({myShelfBooks.length || freeBooks.length || 0} Books)
                                </button>
                            </div>
                        </div>
                    </aside>

                    <main className="lg:col-span-9 xl:col-span-10 w-full max-w-none p-4 sm:p-6 lg:p-8 space-y-6">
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

                                        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <div className="text-sm font-bold text-slate-900">Your B. Jain Digital Shelf</div>
                                                    {selectedPlanRow && (
                                                        <div className="text-[11px] font-semibold text-[#0b5d3b] mt-0.5">
                                                            Showing books from &ldquo;{selectedPlanRow.planName}&rdquo; ({selectedPlanRow.bookCount} Books)
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {selectedPlanRow && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedPlanFilterKey(null)}
                                                            className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                                                        >
                                                            Show All Shelf ({myShelfBooks.length})
                                                        </button>
                                                    )}
                                                    {displayedShelfBooks.length > 0 && (
                                                        <span className="text-xs font-semibold text-[#0b5d3b]">
                                                            {displayedShelfBooks.length} Book{displayedShelfBooks.length > 1 ? 's' : ''} Unlocked
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {displayedShelfBooks.length > 0 ? (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                    {displayedShelfBooks.map((bk, idx) =>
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

                                        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <div>
                                                    <h3 className="text-sm font-bold text-slate-900">Free &amp; Purchased Plans</h3>
                                                    <p className="text-[11px] text-slate-500">Click a plan row to view its books in Digital Shelf</p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveSection('subscription')}
                                                    className="text-xs font-semibold text-[#0b5d3b] hover:underline cursor-pointer"
                                                >
                                                    Manage ({planRowsWithBooks.length})
                                                </button>
                                            </div>

                                            <div className="space-y-2">
                                                {planRowsWithBooks.map((pl, pIdx) => {
                                                    const isSelectedRow = selectedPlanFilterKey === pl.rowKey;
                                                    return (
                                                        <div
                                                            key={pl.id || pIdx}
                                                            role="button"
                                                            tabIndex={0}
                                                            onClick={() => handleSelectPlanRowToShelf(pl)}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter' || e.key === ' ') {
                                                                    e.preventDefault();
                                                                    handleSelectPlanRowToShelf(pl);
                                                                }
                                                            }}
                                                            className={`rounded-xl border p-3 transition cursor-pointer ${isSelectedRow
                                                                ? 'border-[#0b5d3b] bg-emerald-50 ring-1 ring-[#0b5d3b]'
                                                                : 'border-emerald-200/80 bg-emerald-50/40 hover:bg-emerald-50/80'
                                                                }`}
                                                        >
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div className="min-w-0">
                                                                    <div className="text-xs font-bold text-slate-900 truncate">
                                                                        {pl.planName}
                                                                    </div>
                                                                    <div className="text-[11px] font-semibold text-[#0b5d3b] mt-0.5">
                                                                        {pl.bookCount} Book{pl.bookCount === 1 ? '' : 's'} included • Click to load in Shelf
                                                                    </div>
                                                                    {pl.validityText && (
                                                                        <div className="text-[10px] text-slate-600 mt-0.5">
                                                                            {pl.validityText}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div className="text-right shrink-0">
                                                                    {pl.price !== null && pl.price !== undefined && (
                                                                        <div className="text-xs font-bold text-[#0b5d3b]">
                                                                            {Number(pl.price) <= 0 ? 'FREE' : `₹${Number(pl.price)}`}
                                                                        </div>
                                                                    )}
                                                                    <span className="inline-block text-[10px] font-semibold text-slate-600 mt-0.5">
                                                                        {isSelectedRow ? 'Active in Shelf' : pl.status}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {pl.books.length > 0 && (
                                                                <div className="mt-2 pt-2 border-t border-emerald-200/70 flex flex-wrap gap-1">
                                                                    {pl.books.slice(0, 4).map((bk, bIdx) => (
                                                                        <span
                                                                            key={getBookId(bk) || bIdx}
                                                                            className="text-[10px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded truncate max-w-[140px]"
                                                                            title={getBookTitle(bk)}
                                                                        >
                                                                            {getBookTitle(bk)}
                                                                        </span>
                                                                    ))}
                                                                    {pl.books.length > 4 && (
                                                                        <span className="text-[10px] font-semibold text-[#0b5d3b] px-1.5 py-0.5">
                                                                            +{pl.books.length - 4} more
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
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
                                                Unlocked books open directly in Reader; locked books show Buy &amp; lock until purchased.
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