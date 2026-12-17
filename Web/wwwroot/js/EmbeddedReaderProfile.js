(() => {
    const ReaderAutoScrollRow = ({
        items,
        renderItem,
        stepPx = 196,
        intervalMs = 2800,
        emptyState = null
    }) => {
        const trackRef = React.useRef(null);
        const [isPaused, setIsPaused] = React.useState(false);

        const scrollStep = React.useCallback((direction = 'next') => {
            const el = trackRef.current;
            if (!el) return;

            if (direction === 'prev') {
                if (el.scrollLeft <= 2) {
                    el.scrollTo({ left: Math.max(0, el.scrollWidth - el.clientWidth), behavior: 'smooth' });
                } else {
                    el.scrollBy({ left: -stepPx, behavior: 'smooth' });
                }
                return;
            }

            const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
            if (maxScroll <= 2) return;

            if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) {
                el.scrollTo({ left: 0, behavior: 'smooth' });
            } else {
                el.scrollBy({ left: stepPx, behavior: 'smooth' });
            }
        }, [stepPx]);

        React.useEffect(() => {
            if (isPaused || !Array.isArray(items) || items.length <= 1) return;
            const timer = setInterval(() => {
                scrollStep('next');
            }, intervalMs);
            return () => clearInterval(timer);
        }, [isPaused, items, intervalMs, scrollStep]);

        if (!Array.isArray(items) || items.length === 0) {
            return emptyState;
        }

        return (
            <div
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                className="relative w-full"
            >
                <div className="flex items-center justify-end gap-1.5 mb-2">
                    <button
                        type="button"
                        onClick={() => scrollStep('prev')}
                        aria-label="Previous"
                        className="w-6 h-6 rounded-full bg-slate-800 hover:bg-[#0b5d3b] text-white flex items-center justify-center text-[10px] transition cursor-pointer"
                    >
                        ◀
                    </button>
                    <button
                        type="button"
                        onClick={() => scrollStep('next')}
                        aria-label="Next"
                        className="w-6 h-6 rounded-full bg-slate-800 hover:bg-[#0b5d3b] text-white flex items-center justify-center text-[10px] transition cursor-pointer"
                    >
                        ▶
                    </button>
                </div>

                <div
                    ref={trackRef}
                    className="flex flex-nowrap items-stretch gap-3 overflow-x-hidden scroll-smooth"
                >
                    {items.map((item, idx) => renderItem(item, idx))}
                </div>
            </div>
        );
    };
    const EmbeddedReaderProfile = ({
        user,
        initialSection = 'overview',
        profileSection = null,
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
        const [hasActiveSubscription, setHasActiveSubscription] = React.useState(false);
        const [selectedBookDetail, setSelectedBookDetail] = React.useState(null);
        const [selectedCategoryFilter, setSelectedCategoryFilter] = React.useState('ALL');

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
                if (!detail.fromLockedBookAction && !detail.userInitiated) return;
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
        React.useEffect(() => {
            if (profileSection) {
                setIsEditingProfile(false);
                setMobileNavOpen(false);
                setActiveSection(resolveInitialSection(profileSection));
            }
        }, [profileSection]);
        React.useEffect(() => {
            const handleForceSubscriptionOpen = (event) => {
                const detail = event?.detail || {};
                if (detail.pendingBook) {
                    window.__BJAIN_PENDING_PLAN_BOOK__ = detail.pendingBook;
                }
                setShowSubMgmt(false);
                setCheckoutPlan(null);
                setIsEditingProfile(false);
                setMobileNavOpen(false);
                setActiveSection('subscription');
                window.scrollTo({ top: 0, behavior: 'auto' });
            };

            window.addEventListener('bjain:open-subscription-plans', handleForceSubscriptionOpen);
            return () => {
                window.removeEventListener('bjain:open-subscription-plans', handleForceSubscriptionOpen);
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

        const [activeBannerIdx, setActiveBannerIdx] = React.useState(0);
        const [isBannerPaused, setIsBannerPaused] = React.useState(false);

        const READER_BANNERS_STORAGE_KEY = 'bjain_reader_profile_banners_v1';

        const DEFAULT_HOMEOPATHY_BANNERS = [
            {
                id: 'banner-01',
                image: '/images/HomePageBanner/Anatomy_and_Physiology_Learning_Banner.png',
                alt: 'Anatomy and Physiology Learning Banner'
            },
            {
                id: 'banner-02',
                image: '/images/HomePageBanner/BJAIN_Rx_Pharmacy_Manual_Banner.png',
                alt: 'BJAIN Rx Pharmacy Manual Banner'
            },
            {
                id: 'banner-03',
                image: '/images/HomePageBanner/Enhance_Clinical_Practice_with_Materia_Medica.png',
                alt: 'Enhance Clinical Practice with Materia Medica'
            },
            {
                id: 'banner-04',
                image: '/images/HomePageBanner/Foundations_of_Homeopathic_Philosophy__1_.png',
                alt: 'Foundations of Homeopathic Philosophy'
            },
            {
                id: 'banner-05',
                image: '/images/HomePageBanner/How_to_Succeed_in_Homoeopathic_Practice.png',
                alt: 'How to Succeed in Homoeopathic Practice'
            },
            {
                id: 'banner-06',
                image: '/images/HomePageBanner/Learn_from_Lesser_Writings.png',
                alt: 'Learn from Lesser Writings'
            },
            {
                id: 'banner-07',
                image: '/images/HomePageBanner/MATERIA_MEDICA.png',
                alt: 'Materia Medica Banner'
            },
            {
                id: 'banner-08',
                image: '/images/HomePageBanner/MATERIA_MEDICA__2_.png',
                alt: 'Materia Medica Edition 2 Banner'
            },
            {
                id: 'banner-09',
                image: '/images/HomePageBanner/Organon_Study_Collection_on_Display.png',
                alt: 'Organon Study Collection on Display'
            },
            {
                id: 'banner-10',
                image: '/images/HomePageBanner/Therapeutics_Books_on_a_Wooden_Table.png',
                alt: 'Therapeutics Books on a Wooden Table'
            }
        ];

        const [homeopathyBanners, setHomeopathyBanners] = React.useState(() => {
            try {
                const saved = localStorage.getItem(READER_BANNERS_STORAGE_KEY);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed)) return parsed;
                }
            } catch (_) { }
            return DEFAULT_HOMEOPATHY_BANNERS;
        });

        const [showBannerManager, setShowBannerManager] = React.useState(false);
        const [editingBannerId, setEditingBannerId] = React.useState(null);
        const [bannerDraft, setBannerDraft] = React.useState({ image: '', alt: '' });

        const persistHomeopathyBanners = (nextList) => {
            setHomeopathyBanners(nextList);
            try {
                localStorage.setItem(READER_BANNERS_STORAGE_KEY, JSON.stringify(nextList));
            } catch (_) { }
            setActiveBannerIdx((prev) => {
                if (!nextList.length) return 0;
                return Math.min(prev, nextList.length - 1);
            });
        };

        const compressBannerImageFile = (file, maxWidth = 1920, maxBytes = 8 * 1024 * 1024) =>
            new Promise((resolve, reject) => {
                if (!file || !file.type || !file.type.startsWith('image/')) {
                    reject(new Error('Please select a valid image file (PNG, JPG, WEBP).'));
                    return;
                }
                if (file.size > maxBytes) {
                    reject(new Error('Image size must be 8 MB or less.'));
                    return;
                }

                const reader = new FileReader();
                reader.onerror = () => reject(new Error('Failed to read image file.'));
                reader.onload = () => {
                    const img = new Image();
                    img.onerror = () => reject(new Error('Unable to load selected image.'));
                    img.onload = () => {
                        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
                        const targetW = Math.max(1, Math.round(img.width * scale));
                        const targetH = Math.max(1, Math.round(img.height * scale));

                        const canvas = document.createElement('canvas');
                        canvas.width = targetW;
                        canvas.height = targetH;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) {
                            resolve(String(reader.result || ''));
                            return;
                        }
                        ctx.drawImage(img, 0, 0, targetW, targetH);

                        const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
                        const quality = mimeType === 'image/jpeg' ? 0.84 : undefined;
                        const dataUrl = quality ? canvas.toDataURL(mimeType, quality) : canvas.toDataURL(mimeType);
                        resolve(dataUrl);
                    };
                    img.src = String(reader.result || '');
                };
                reader.readAsDataURL(file);
            });

        const handleBannerFileChange = async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;

            try {
                const compressedDataUrl = await compressBannerImageFile(file);
                setBannerDraft((prev) => ({
                    ...prev,
                    image: compressedDataUrl,
                    alt: prev.alt || file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ')
                }));
                if (typeof triggerToast === 'function') {
                    triggerToast(`Uploaded "${file.name}". Click ${editingBannerId ? 'Update' : 'Add'} to save.`);
                }
            } catch (err) {
                if (typeof triggerToast === 'function') {
                    triggerToast(err?.message || 'Image upload failed.', 'error');
                }
            } finally {
                e.target.value = '';
            }
        };

        const handleSaveBannerItem = (e) => {
            if (e && e.preventDefault) e.preventDefault();
            const cleanImg = (bannerDraft.image || '').trim();
            const cleanAlt = (bannerDraft.alt || '').trim() || 'Homeopathy Banner';
            if (!cleanImg) {
                if (typeof triggerToast === 'function') triggerToast('Please enter an image URL or upload a banner image.', 'error');
                return;
            }

            if (editingBannerId) {
                const updated = homeopathyBanners.map((b) =>
                    b.id === editingBannerId ? { ...b, image: cleanImg, alt: cleanAlt } : b
                );
                persistHomeopathyBanners(updated);
                if (typeof triggerToast === 'function') triggerToast('Banner updated.');
            } else {
                const newBanner = {
                    id: `banner-${Date.now()}`,
                    image: cleanImg,
                    alt: cleanAlt
                };
                persistHomeopathyBanners([...homeopathyBanners, newBanner]);
                if (typeof triggerToast === 'function') triggerToast('New banner added.');
            }

            setEditingBannerId(null);
            setBannerDraft({ image: '', alt: '' });
        };

        const handleDeleteBannerItem = (bannerId) => {
            const filtered = homeopathyBanners.filter((b) => b.id !== bannerId);
            persistHomeopathyBanners(filtered);
            if (editingBannerId === bannerId) {
                setEditingBannerId(null);
                setBannerDraft({ image: '', alt: '' });
            }
            if (typeof triggerToast === 'function') triggerToast('Banner deleted.');
        };

        React.useEffect(() => {
            if (isBannerPaused || homeopathyBanners.length <= 1) return;
            const timer = setInterval(() => {
                setActiveBannerIdx((prev) => (prev + 1) % homeopathyBanners.length);
            }, 4000);
            return () => clearInterval(timer);
        }, [isBannerPaused, homeopathyBanners.length]);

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
        React.useEffect(() => {
            const freeRow = (planRowsWithBooks || []).find((r) => r && r.kind === 'free');
            const sourceBooks = Array.isArray(freeRow?.books) && freeRow.books.length > 0
                ? freeRow.books
                : (Array.isArray(freeBooks) ? freeBooks : []);

            if (!sourceBooks || sourceBooks.length === 0) return;

            setMyShelfBooks((prev) => {
                const prevList = Array.isArray(prev) ? prev : [];
                const existingKeys = new Set();

                prevList.forEach((item) => {
                    const k = String(item?.id || item?.Id || item?.bookId || item?.BookId || '').trim().toLowerCase();
                    const tk = String(item?.itemName || item?.ItemName || item?.title || item?.Title || item?.name || '')
                        .trim()
                        .toLowerCase()
                        .replace(/\s+/g, ' ');
                    if (k) existingKeys.add(`id:${k}`);
                    if (tk) existingKeys.add(`title:${tk}`);
                });

                const additions = [];
                sourceBooks.forEach((bk, idx) => {
                    if (!bk) return;
                    const isObj = typeof bk === 'object';
                    const raw = isObj ? (bk.raw || bk) : null;
                    const idVal = isObj
                        ? String(raw?.id || raw?.Id || raw?.bookId || raw?.BookId || raw?.itemNo || raw?.ItemNo || bk.id || '').trim()
                        : String(bk).trim();
                    const titleVal = isObj
                        ? (raw?.itemName || raw?.ItemName || raw?.title || raw?.Title || raw?.name || bk.itemName || bk.title || `Free Book ${idx + 1}`)
                        : String(bk);

                    const k = idVal.toLowerCase();
                    const tk = String(titleVal).trim().toLowerCase().replace(/\s+/g, ' ');

                    if ((k && existingKeys.has(`id:${k}`)) || (tk && existingKeys.has(`title:${tk}`))) {
                        return;
                    }

                    if (k) existingKeys.add(`id:${k}`);
                    if (tk) existingKeys.add(`title:${tk}`);

                    additions.push({
                        ...(isObj ? bk : {}),
                        id: idVal || `free-book-${idx + 1}`,
                        bookId: idVal || `free-book-${idx + 1}`,
                        itemName: titleVal,
                        title: titleVal,
                        authorName: raw?.authorName || raw?.AuthorName || raw?.author || bk?.authorName || 'B. Jain Publishers',
                        image: raw?.image || raw?.Image || raw?.coverImage || raw?.coverImagePath || bk?.image || '/images/default-cover.png',
                        price: Number(raw?.price ?? raw?.Price ?? bk?.price ?? 0) || 0,
                        sourcePlan: freeRow?.planName || 'Free Starter Plan',
                        isUnlocked: true,
                        hasAccess: true
                    });
                });

                return additions.length > 0 ? [...additions, ...prevList] : prevList;
            });
        }, [planRowsWithBooks, freeBooks]);

        const selectedPlanRow = React.useMemo(() => {
            if (!selectedPlanFilterKey) return null;
            return planRowsWithBooks.find((r) => r.rowKey === selectedPlanFilterKey) || null;
        }, [selectedPlanFilterKey, planRowsWithBooks]);

        const displayedShelfBooks = React.useMemo(() => {
            if (selectedPlanRow && Array.isArray(selectedPlanRow.books) && selectedPlanRow.books.length > 0) {
                return selectedPlanRow.books;
            }
            if (Array.isArray(myShelfBooks) && myShelfBooks.length > 0) {
                return myShelfBooks;
            }
            const freeRow = (planRowsWithBooks || []).find((r) => r && r.kind === 'free');
            if (Array.isArray(freeRow?.books) && freeRow.books.length > 0) {
                return freeRow.books;
            }
            return Array.isArray(freeBooks) ? freeBooks : [];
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

        const isBookUnlocked = (bk, options = {}) => {
            if (!bk) return false;
            if (isAdminUser) return true;
            if (options.forceUnlocked === true) return true;

            const candidateIds = [
                bk.id,
                bk.Id,
                bk.bookId,
                bk.BookId,
                bk.itemNo,
                bk.ItemNo,
                bk.slug
            ]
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
                let next;
                if (exists) {
                    if (typeof triggerToast === 'function') {
                        triggerToast(`Removed "${getBookTitle(bk)}" from bookmarks.`);
                    }
                    next = prev.filter((item) => getBookId(item).toLowerCase() !== id.toLowerCase());
                } else {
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
                    next = [entry, ...prev];
                }
                try {
                    localStorage.setItem(bookmarksKey, JSON.stringify(next));
                } catch (_) { }
                return next;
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
                const nextMap = {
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
                try {
                    localStorage.setItem(progressKey, JSON.stringify(nextMap));
                } catch (_) { }
                return nextMap;
            });

            setActivityStats((prev) => {
                const nextStats = {
                    pagesByDate: {
                        ...(prev.pagesByDate || {}),
                        [todayKey]: (Number(prev.pagesByDate?.[todayKey]) || 0) + pagesIncrement
                    },
                    minutesByDate: {
                        ...(prev.minutesByDate || {}),
                        [todayKey]: (Number(prev.minutesByDate?.[todayKey]) || 0) + minutesIncrement
                    },
                    sessionsCount: (Number(prev.sessionsCount) || 0) + 1
                };
                try {
                    localStorage.setItem(activityKey, JSON.stringify(nextStats));
                } catch (_) { }
                return nextStats;
            });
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
        const openSubscriptionPlansForLockedBook = (bk) => {
            if (!bk) return;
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
                price: getBookPrice(bk),
                isUnlocked: false,
                hasAccess: false
            };

            if (typeof triggerToast === 'function') {
                triggerToast('This book is locked. Please choose a Subscription Plan to unlock.', 'error');
            }

            try {
                window.__BJAIN_PENDING_PLAN_BOOK__ = bookPayload;
                if (typeof window.setPendingBookForPlan === 'function') {
                    window.setPendingBookForPlan(bookPayload);
                }
            } catch (_) { }

            setShowSubMgmt(false);
            setCheckoutPlan(null);
            setActiveSection('subscription');
            window.scrollTo({ top: 0, behavior: 'auto' });
        };

        const handleOpenBookDetails = (bk, options = {}) => {
            if (!bk) return;
            const id = getBookId(bk);
            const unlockedNow = Boolean(isBookUnlocked(bk, options));
            const detailPayload = {
                ...bk,
                id,
                bookId: id,
                title: getBookTitle(bk),
                itemName: getBookTitle(bk),
                authorName: getBookAuthor(bk),
                image: getBookCover(bk),
                coverImage: getBookCover(bk),
                price: getBookPrice(bk),
                isUnlocked: unlockedNow,
                hasAccess: unlockedNow,
                isDigitalShelfBook: Boolean(options.fromDigitalShelf && unlockedNow)
            };

            if (typeof window.onOpenBookDetailsPage === 'function') {
                window.onOpenBookDetailsPage(detailPayload);
                return;
            }
            if (typeof window.handleOpenBookDetails === 'function') {
                window.handleOpenBookDetails(detailPayload);
                return;
            }

            setSelectedBookDetail(detailPayload);
            setActiveSection('book-details');
            setMobileNavOpen(false);
        };
        const handleReadBook = async (bk) => {
            const id = getBookId(bk);
            if (!id && !bk?.streamUrl) return;

            setCheckingBookId(id || 'book');
            try {
                const alreadyUnlocked = isBookUnlocked(bk);
                const allowed = alreadyUnlocked ? true : await verifyItemAccess(bk);

                if (!allowed) {
                    if (user?.isLoggedIn) {
                        openSubscriptionPlansForLockedBook(bk);
                    }
                    return;
                }

                recordBookProgress(bk);
                const resumePage = readingProgressMap[String(id || '').toLowerCase()]?.currentPage || bk.initialPage || 1;
                if (typeof onOpenBook === 'function') {
                    onOpenBook({
                        ...bk,
                        id,
                        bookId: id,
                        isUnlocked: true,
                        hasAccess: true,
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
            openSubscriptionPlansForLockedBook(bk);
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

                        const matchedFreePlan = plansData.find((p) => {
                            const nm = String(p?.planName || p?.PlanName || '').toLowerCase();
                            const pr = Number(p?.priceIncludingTax ?? p?.PriceIncludingTax ?? p?.price ?? 0);
                            return nm.includes('free') || pr <= 0;
                        });

                        if (matchedFreePlan) {
                            const resolvedFree = resolveBooksFromPlanRaw(matchedFreePlan);
                            if (resolvedFree.length > 0) {
                                setFreeBooks((prevFree) => (prevFree && prevFree.length > 0 ? prevFree : resolvedFree));
                                setMyShelfBooks((prevShelf) => {
                                    const existing = new Set();
                                    prevShelf.forEach((item) => {
                                        const k = getBookId(item).toLowerCase();
                                        const tk = normalizeTitleKey(getBookTitle(item));
                                        if (k) existing.add(k);
                                        if (tk) existing.add(`t:${tk}`);
                                    });

                                    const additions = [];
                                    resolvedFree.forEach((bk) => {
                                        const k = getBookId(bk).toLowerCase();
                                        const tk = normalizeTitleKey(getBookTitle(bk));
                                        if ((!k || !existing.has(k)) && (!tk || !existing.has(`t:${tk}`))) {
                                            if (k) existing.add(k);
                                            if (tk) existing.add(`t:${tk}`);
                                            additions.push({
                                                ...bk,
                                                sourcePlan: matchedFreePlan.planName || matchedFreePlan.PlanName || 'Free Starter Plan'
                                            });
                                        }
                                    });

                                    return additions.length > 0 ? [...additions, ...prevShelf] : prevShelf;
                                });
                            }
                        }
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
                        setHasActiveSubscription(Boolean(subData.hasActivePlan));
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
                        if (Array.isArray(data.freeBooks) && data.freeBooks.length > 0) {
                            setMyShelfBooks((prev) => {
                                const existing = new Set();
                                prev.forEach((item) => {
                                    const k = getBookId(item).toLowerCase();
                                    const tk = normalizeTitleKey(getBookTitle(item));
                                    if (k) existing.add(k);
                                    if (tk) existing.add(`t:${tk}`);
                                });

                                const additions = [];
                                data.freeBooks.forEach((bk) => {
                                    const k = getBookId(bk).toLowerCase();
                                    const tk = normalizeTitleKey(getBookTitle(bk));
                                    if ((!k || !existing.has(k)) && (!tk || !existing.has(`t:${tk}`))) {
                                        if (k) existing.add(k);
                                        if (tk) existing.add(`t:${tk}`);
                                        additions.push({
                                            ...bk,
                                            sourcePlan: data.planName || 'Free Starter Plan'
                                        });
                                    }
                                });

                                return additions.length > 0 ? [...additions, ...prev] : prev;
                            });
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
        React.useEffect(() => {
            if (!Array.isArray(allPlans) || allPlans.length === 0) return;

            const freePlan = allPlans.find((p) => {
                const nm = String(p?.planName || p?.PlanName || '').toLowerCase();
                const pr = Number(p?.priceIncludingTax ?? p?.PriceIncludingTax ?? p?.price ?? 0);
                return nm.includes('free') || pr <= 0;
            });

            const activeIsFree =
                !activePlanInfo?.hasActivePlan ||
                String(activePlanInfo?.planName || '').toLowerCase().includes('free') ||
                Number(activePlanInfo?.priceIncludingTax ?? activePlanInfo?.price ?? 0) <= 0;

            if (!activeIsFree || !freePlan) return;

            const planBooks = resolveBooksFromPlanRaw(freePlan);
            const sourceBooks = planBooks.length > 0 ? planBooks : (Array.isArray(freeBooks) ? freeBooks : []);
            if (sourceBooks.length === 0) return;

            setMyShelfBooks((prev) => {
                const existing = new Set();
                prev.forEach((item) => {
                    const k = getBookId(item).toLowerCase();
                    const tk = normalizeTitleKey(getBookTitle(item));
                    if (k) existing.add(k);
                    if (tk) existing.add(`t:${tk}`);
                });

                const additions = [];
                sourceBooks.forEach((bk) => {
                    const k = getBookId(bk).toLowerCase();
                    const tk = normalizeTitleKey(getBookTitle(bk));
                    if ((!k || !existing.has(k)) && (!tk || !existing.has(`t:${tk}`))) {
                        if (k) existing.add(k);
                        if (tk) existing.add(`t:${tk}`);
                        additions.push({
                            ...bk,
                            sourcePlan: freePlan.planName || freePlan.PlanName || 'Free Starter Plan'
                        });
                    }
                });

                return additions.length > 0 ? [...additions, ...prev] : prev;
            });
        }, [allPlans, activePlanInfo, freeBooks, resolveBooksFromPlanRaw]);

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
            setSelectedBookDetail(null);
            setSelectedPlanFilterKey(null);
            setSelectedCategoryFilter('ALL');
            setShowSubMgmt(false);
            setCheckoutPlan(null);

            try {
                if (typeof window.__BJAIN_GO_HOME__ === 'function') {
                    window.__BJAIN_GO_HOME__();
                }
            } catch (_) { }

            try {
                if (typeof onGoHome === 'function') {
                    onGoHome();
                }
            } catch (_) { }

            try {
                if (typeof window.changeNavState === 'function') {
                    window.changeNavState({ activeTab: 'store', view: 'store', profileOpen: false });
                }
            } catch (_) { }

            try {
                if (typeof window.setActiveTab === 'function') {
                    window.setActiveTab('store');
                }
            } catch (_) { }

            try {
                window.dispatchEvent(new CustomEvent('bjain:go-home', {
                    detail: { target: 'store', closeProfile: true }
                }));
            } catch (_) { }

            setActiveSection('overview');
            window.scrollTo({ top: 0, behavior: 'smooth' });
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

        const categoryOptions = React.useMemo(() => {
            const set = new Set();
            Object.values(categoriesMap || {}).forEach((name) => {
                if (name) set.add(String(name).toUpperCase());
            });
            (catalogBooks || []).forEach((bk) => {
                const c = getBookCategory(bk);
                if (c) set.add(c);
            });
            if (journalItems.length > 0) set.add('JOURNAL');
            return Array.from(set);
        }, [categoriesMap, catalogBooks, journalItems]);

        const matchesCategory = React.useCallback((bk) => {
            if (!selectedCategoryFilter || selectedCategoryFilter === 'ALL') return true;
            return getBookCategory(bk) === String(selectedCategoryFilter).toUpperCase();
        }, [selectedCategoryFilter]);

        const filteredCatalogBooks = React.useMemo(
            () => (Array.isArray(catalogBooks) ? catalogBooks.filter(matchesCategory) : []),
            [catalogBooks, matchesCategory]
        );

        const newReleaseBooks = React.useMemo(() => {
            const list = [...filteredCatalogBooks].reverse();
            return list.slice(0, 10);
        }, [filteredCatalogBooks]);

        const mostReadBooks = React.useMemo(() => {
            const list = [...filteredCatalogBooks].sort((a, b) => {
                const idA = getBookId(a).toLowerCase();
                const idB = getBookId(b).toLowerCase();
                const progA = Number(readingProgressMap[idA]?.currentPage || 0);
                const progB = Number(readingProgressMap[idB]?.currentPage || 0);
                if (progB !== progA) return progB - progA;
                return getBookPages(b) - getBookPages(a);
            });
            return list.slice(0, 10);
        }, [filteredCatalogBooks, readingProgressMap]);

        const filteredJournals = React.useMemo(
            () => (Array.isArray(journalItems) ? journalItems.filter(matchesCategory) : []),
            [journalItems, matchesCategory]
        );

        const renderHomeStyleBookCard = (bk, idx, options = {}) => {
            const { showProgress = false, progressData = null, forceJournalBadge = false } = options;
            const id = getBookId(bk);
            const unlocked = isBookUnlocked(bk);
            const bookmarked = isBookmarked(bk);
            const title = getBookTitle(bk);
            const author = getBookAuthor(bk);
            const cover = getBookCover(bk);
            const cat = forceJournalBadge ? 'JOURNAL' : getBookCategory(bk);
            const lang = getBookLanguage(bk);
            const pages = getBookPages(bk);
            const pct = progressData?.percent ?? 0;
            const curPage = progressData?.currentPage ?? 0;
            const totPages = progressData?.totalPages ?? pages;

            return (
                <div
                    key={id || idx}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenBookDetails(bk)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenBookDetails(bk);
                        }
                    }}
                    className="w-32 sm:w-36 shrink-0 bg-white border border-slate-200/90 rounded-lg overflow-hidden flex flex-col justify-between transition hover:border-emerald-300 cursor-pointer"
                >
                    <div>
                        <div className="relative h-36 sm:h-40 w-full bg-slate-50 flex items-center justify-center p-1.5 border-b border-slate-100">
                            <span
                                title={cat}
                                className="absolute top-1 left-1 px-1 py-0.5 rounded bg-slate-800/85 text-white text-[7px] font-semibold tracking-wide uppercase truncate max-w-[60%]"
                            >
                                {cat}
                            </span>

                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleBookmark(bk);
                                }}
                                title={bookmarked ? 'Saved Bookmark' : 'Save Bookmark'}
                                className={`absolute top-1 right-1 px-1.5 py-0.5 rounded text-[8px] font-semibold border cursor-pointer leading-none whitespace-nowrap ${bookmarked
                                    ? 'bg-[#0b5d3b] text-white border-[#0b5d3b]'
                                    : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-slate-50'
                                    }`}
                            >
                                {bookmarked ? '★ Saved' : '☆ Save'}
                            </button>

                            <img
                                src={cover}
                                alt={title}
                                loading="lazy"
                                onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                className="max-h-full max-w-full object-contain rounded"
                            />
                        </div>

                        <div className="p-2 text-center space-y-1">
                            <div className="flex items-center justify-center gap-1 text-[8px] font-medium flex-wrap leading-none">
                                <span className="px-1 py-0.5 rounded bg-slate-100 text-slate-600 whitespace-nowrap">{lang}</span>
                                <span className="px-1 py-0.5 rounded bg-emerald-50 text-[#0b5d3b] whitespace-nowrap">{pages}p</span>
                                <span
                                    className={`px-1 py-0.5 rounded whitespace-nowrap ${unlocked
                                        ? 'bg-emerald-50 text-[#0b5d3b] border border-emerald-200/70'
                                        : 'bg-amber-50 text-amber-800 border border-amber-200/70'
                                        }`}
                                >
                                    {unlocked ? 'Unlocked' : 'Locked'}
                                </span>
                            </div>

                            <div className="flex items-center justify-center gap-0.5 text-amber-400 text-[11px] leading-none pt-0.5" aria-label="5 out of 5 stars">
                                <span>★</span>
                                <span>★</span>
                                <span>★</span>
                                <span>★</span>
                                <span>★</span>
                            </div>

                            <div className="text-[11px] font-semibold text-slate-900 leading-tight line-clamp-2 min-h-[1.6rem]" title={title}>
                                {title}
                            </div>

                            <div className="text-[10px] text-slate-500 leading-tight truncate" title={author}>
                                {author}
                            </div>

                            {showProgress && (
                                <div className="pt-1 space-y-0.5 text-left">
                                    <div className="flex items-center justify-between text-[9px] text-slate-600 leading-tight">
                                        <span>Page {curPage}/{totPages}</span>
                                        <span className="font-semibold text-[#0b5d3b]">{pct}%</span>
                                    </div>
                                    <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#0b5d3b]"
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            );
        };

        const renderBookDetailsFullPage = () => {
            if (!selectedBookDetail) {
                return (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">Book Details</h2>
                            <button
                                type="button"
                                onClick={() => setActiveSection('overview')}
                                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer leading-none"
                            >
                                ← Back to Catalog
                            </button>
                        </div>
                        <p className="text-xs text-slate-500">
                            No book selected. Click any book card or &ldquo;Details →&rdquo; to open its full details page.
                        </p>
                    </div>
                );
            }

            if (typeof window.BookDetailPage === 'function') {
                const DetailComp = window.BookDetailPage;
                const categoriesArray = Object.entries(categoriesMap || {}).map(([code, name]) => ({
                    categoryCode: code,
                    categoryName: name,
                    name
                }));

                return (
                    <div className="space-y-2">
                        <DetailComp
                            book={selectedBookDetail}
                            storeBooks={Array.isArray(catalogBooks) ? catalogBooks : []}
                            categoriesList={categoriesArray}
                            user={user}
                            hasEverPurchasedPlan={hasActiveSubscription}
                            checkUserPlanHistory={async () => Boolean(hasActiveSubscription || activePlanInfo?.hasActivePlan)}
                            setPendingBookForPlan={(pendingBk) => {
                                if (pendingBk) {
                                    setSelectedBookDetail(pendingBk);
                                }
                            }}
                            openAuthModal={() => {
                                if (typeof triggerToast === 'function') {
                                    triggerToast('Please sign in first to purchase or access books.', 'error');
                                }
                            }}
                            changeNavState={(navState) => {
                                const nextTab = String(navState?.activeTab || '').toLowerCase();
                                if (nextTab === 'user-plans' || nextTab === 'subscription') {
                                    setActiveSection('subscription');
                                } else if (nextTab === 'store' || nextTab === 'overview') {
                                    setActiveSection('overview');
                                }
                            }}
                            onReadBook={async (bkToRead) => {
                                await handleReadBook(bkToRead || selectedBookDetail);
                            }}
                            onOpenBook={async (bkToOpen) => {
                                await handleReadBook(bkToOpen || selectedBookDetail);
                            }}
                            triggerToast={triggerToast}
                            handleReadAccess={async (bkToRead) => {
                                const targetBook = bkToRead || selectedBookDetail;
                                const unlockedNow = Boolean(
                                    isBookUnlocked(targetBook) ||
                                    targetBook?.isUnlocked ||
                                    targetBook?.hasAccess
                                );
                                if (!unlockedNow) {
                                    openSubscriptionPlansForLockedBook(targetBook);
                                    return;
                                }
                                await handleReadBook({
                                    ...targetBook,
                                    isUnlocked: true,
                                    hasAccess: true
                                });
                            }}
                            handleOpenSingleBookCheckoutWithSuggestion={async (bkToBuy) => {
                                const targetBook = bkToBuy || selectedBookDetail;
                                const unlockedNow = Boolean(
                                    isBookUnlocked(targetBook) ||
                                    targetBook?.isUnlocked ||
                                    targetBook?.hasAccess
                                );
                                if (!unlockedNow) {
                                    openSubscriptionPlansForLockedBook(targetBook);
                                    return;
                                }
                                await handleReadBook({
                                    ...targetBook,
                                    isUnlocked: true,
                                    hasAccess: true
                                });
                            }}
                            getBookAuthorName={(bkItem) => getBookAuthor(bkItem)}
                            getBookCategoryName={(bkItem) => getBookCategory(bkItem)}
                            setSelectedCategoryFilter={(catVal) => {
                                if (!catVal || String(catVal).toLowerCase() === 'all') {
                                    setSelectedCategoryFilter('ALL');
                                } else {
                                    setSelectedCategoryFilter(String(catVal).toUpperCase());
                                }
                            }}
                            onSelectRelatedBook={(relBk) => {
                                if (relBk) {
                                    setSelectedBookDetail(relBk);
                                    setActiveSection('book-details');
                                }
                            }}
                            onBackToCatalog={() => setActiveSection('overview')}
                        />
                    </div>
                );
            }

            const bk = selectedBookDetail;
            const id = getBookId(bk);
            const unlocked = isBookUnlocked(bk);
            const bookmarked = isBookmarked(bk);
            const title = getBookTitle(bk);
            const author = getBookAuthor(bk);
            const cover = getBookCover(bk);
            const price = getBookPrice(bk);
            const cat = getBookCategory(bk);
            const lang = getBookLanguage(bk);
            const pages = getBookPages(bk);
            const isChecking = checkingBookId === id;
            const prog = readingProgressMap[id.toLowerCase()] || readingProgressMap[id] || null;
            const description =
                bk?.description ||
                bk?.Description ||
                bk?.summary ||
                bk?.Summary ||
                `${title} by ${author} — Homoeopathic digital edition published under ${cat} (${lang}, ${pages} pages).`;

            const relatedCategoryBooks = (Array.isArray(catalogBooks) ? catalogBooks : [])
                .filter((item) => getBookId(item).toLowerCase() !== id.toLowerCase() && getBookCategory(item) === cat)
                .slice(0, 7);

            return (
                <div className="space-y-4">
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#f5f8f6] border-b border-slate-200">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#0b5d3b] text-[10px] font-semibold uppercase shrink-0">
                                    Book Details Page
                                </span>
                                <span className="text-xs font-semibold text-slate-700 truncate">
                                    {title}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleGoHomeAction}
                                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer leading-none"
                                >
                                    ⌂ Home
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveSection('overview')}
                                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold cursor-pointer leading-none"
                                >
                                    ← Back
                                </button>
                            </div>
                        </div>

                        <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5">
                            <div className="md:col-span-4 flex items-center justify-center bg-slate-50 border border-slate-200/80 rounded-xl p-4">
                                <img
                                    src={cover}
                                    alt={title}
                                    onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                    className="max-h-72 w-auto object-contain rounded"
                                />
                            </div>

                            <div className="md:col-span-8 flex flex-col justify-between gap-4">
                                <div className="space-y-2.5">
                                    <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-semibold">
                                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">{cat}</span>
                                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">{lang}</span>
                                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#0b5d3b]">{pages} Pages</span>
                                        <span
                                            className={`px-2 py-0.5 rounded ${unlocked
                                                ? 'bg-emerald-50 text-[#0b5d3b] border border-emerald-200'
                                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                                                }`}
                                        >
                                            {unlocked ? 'Unlocked in Library' : 'Locked Edition'}
                                        </span>
                                    </div>

                                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                                        {title}
                                    </h2>

                                    <p className="text-xs text-slate-600 leading-tight">
                                        Author / Publisher: <span className="font-semibold text-slate-800">{author}</span>
                                    </p>

                                    <div className="text-base font-bold text-[#0b5d3b]">
                                        {price <= 0 ? 'Free Edition' : `₹${price.toLocaleString('en-IN')}`}
                                    </div>

                                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
                                        {description}
                                    </p>

                                    {prog && (
                                        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                                            <div className="flex items-center justify-between text-xs text-slate-700">
                                                <span>Reading Progress: Page {prog.currentPage}/{prog.totalPages}</span>
                                                <span className="font-semibold text-[#0b5d3b]">{prog.percent}%</span>
                                            </div>
                                            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                                <div className="h-full bg-[#0b5d3b]" style={{ width: `${prog.percent}%` }} />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2.5 flex-wrap">
                                    <button
                                        type="button"
                                        onClick={() => toggleBookmark(bk)}
                                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer leading-none ${bookmarked
                                            ? 'bg-emerald-50 text-[#0b5d3b] border-emerald-200'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                            }`}
                                    >
                                        {bookmarked ? '★ Saved Bookmark' : '☆ Save Bookmark'}
                                    </button>

                                    <div className="flex items-center gap-2">
                                        {!unlocked && (
                                            <button
                                                type="button"
                                                disabled={isChecking}
                                                onClick={() => handleBuyBookAction(bk)}
                                                className="px-4 py-2 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer leading-none"
                                            >
                                                Buy Edition
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            disabled={isChecking}
                                            onClick={() => handleReadBook(bk)}
                                            className={`px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer leading-none ${unlocked
                                                ? 'bg-slate-800 hover:bg-slate-700 text-white'
                                                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                                                }`}
                                        >
                                            {isChecking ? 'Checking...' : (unlocked ? 'Open in Reader' : 'Unlock / Read')}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {relatedCategoryBooks.length > 0 && (
                        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 leading-tight">
                                <div>
                                    <div className="text-[10px] font-semibold tracking-wide uppercase text-emerald-700">
                                        More In {cat}
                                    </div>
                                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">Related Editions</h3>
                                </div>
                                <span className="text-[11px] font-semibold text-slate-600">
                                    ({relatedCategoryBooks.length})
                                </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-2.5">
                                {relatedCategoryBooks.map((relBk, rIdx) => renderHomeStyleBookCard(relBk, rIdx))}
                            </div>
                        </div>
                    )}
                </div>
            );
        };

        const renderDynamicActivityWidget = () => (
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <h3 className="text-xs sm:text-sm font-semibold text-slate-900 leading-tight">Reading Activity</h3>
                        <p className="text-[10px] text-slate-500 leading-tight">Live progress, streak &amp; weekly pages</p>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0b5d3b]">
                        Live
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5">
                        <div className="text-[10px] text-slate-500 leading-tight">Pages Read</div>
                        <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 leading-tight">
                            {dynamicActivity.totalPagesRead}
                        </div>
                        <div className="text-[9px] text-slate-400 leading-tight">
                            ~{dynamicActivity.totalMinutes} mins read
                        </div>
                    </div>

                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5">
                        <div className="text-[10px] text-slate-500 leading-tight">Study Streak</div>
                        <div className="text-base sm:text-lg font-bold text-[#0b5d3b] mt-0.5 leading-tight">
                            {dynamicActivity.streakDays} {dynamicActivity.streakDays === 1 ? 'Day' : 'Days'}
                        </div>
                        <div className="text-[9px] text-slate-400 leading-tight">
                            {dynamicActivity.sessionsCount} session{dynamicActivity.sessionsCount === 1 ? '' : 's'}
                        </div>
                    </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1.5 leading-tight">
                        <span>Last 7 Days Pages</span>
                        <span className="font-medium text-slate-700">
                            {dynamicActivity.last7Days.reduce((a, b) => a + b.pages, 0)} pages
                        </span>
                    </div>
                    <div className="grid grid-cols-7 gap-1 items-end h-12">
                        {dynamicActivity.last7Days.map((day) => {
                            const barPct = day.pages > 0
                                ? Math.max(18, Math.min(100, Math.round((day.pages / dynamicActivity.maxDayPages) * 100)))
                                : 8;
                            return (
                                <div key={day.key} className="flex flex-col items-center justify-end h-full gap-0.5">
                                    <div
                                        title={`${day.label}: ${day.pages} pages`}
                                        className={`w-full rounded-t ${day.pages > 0 ? 'bg-[#0b5d3b]' : 'bg-slate-200'
                                            }`}
                                        style={{ height: `${barPct}%` }}
                                    />
                                    <span className="text-[9px] text-slate-500 leading-none">{day.label}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] leading-tight">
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
                const uKey = (userObj?.email || 'guest').toLowerCase();
                const rawHist = localStorage.getItem(`bjain_subscription_history_${uKey}`);
                const rawActive = localStorage.getItem(`bjain_active_subscription_${uKey}`);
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
                <div className="w-full max-w-none min-h-screen bg-slate-50 px-3 sm:px-6 lg:px-8 py-4 space-y-3.5">
                    <div className="w-full rounded-xl bg-gradient-to-r from-[#eef5f2] via-[#f4f8f6] to-[#e9f3ee] border border-emerald-200/80 text-slate-900 p-4 sm:p-5">
                        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
                            <div className="space-y-1">
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100/90 text-[#0b5d3b] text-[10px] font-semibold uppercase tracking-wide">
                                    <span>STEP 1 OF 2</span>
                                    <span>•</span>
                                    <span>UNLOCK READING ACCESS</span>
                                </div>
                                <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug flex items-center gap-2">
                                    <span>👑</span>
                                    <span>Choose Your Subscription Plan</span>
                                </h2>
                                <p className="text-xs text-slate-600 leading-snug max-w-3xl">
                                    Free plan auto-assigned on login/register (if eligible); select any paid plan below to purchase &amp; unlock.
                                </p>
                            </div>

                            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                                <div className="rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs leading-tight">
                                    <div className="text-slate-500 font-semibold text-[10px] uppercase">
                                        Current Plan Timing
                                    </div>
                                    <div className="font-semibold text-[#0b5d3b] mt-0.5">
                                        {getPlanTimingSummary.timingText}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveSection('overview')}
                                    className="px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold transition cursor-pointer leading-none"
                                >
                                    ← Back to Profile
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="w-full bg-white border border-slate-200 rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {[
                                { key: 'all', label: `All Plans (${normalizedPlanCards.length})` },
                                { key: 'free', label: 'Free Starter' },
                                { key: 'paid', label: 'Paid Plans' }
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setPlanTierFilter(tab.key)}
                                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer leading-tight ${planTierFilter === tab.key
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
                            className="w-full sm:w-72 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                        />
                    </div>

                    {visiblePlans.length > 0 ? (
                        <div className="w-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3.5 items-stretch">
                            {visiblePlans.map((pl) => {
                                const alreadyOwned = isPlanPurchased(pl, purchasedSet);
                                const isExpanded = expandedPlanCardId === pl.id;
                                const booksToShow = isExpanded
                                    ? pl.filteredBooks
                                    : pl.filteredBooks.slice(0, 5);

                                return (
                                    <div
                                        key={pl.id}
                                        className={`rounded-xl bg-white border p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition ${pl.isPopular
                                            ? 'border-[#0b5d3b] ring-1 ring-[#0b5d3b]/20'
                                            : 'border-slate-200 hover:border-emerald-300'
                                            }`}
                                    >
                                        <div className="space-y-2.5">
                                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                                <div className="flex items-center gap-1 flex-wrap">
                                                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9px] font-semibold uppercase">
                                                        {pl.validityBadge}
                                                    </span>
                                                    {pl.isFreeTier && (
                                                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#0b5d3b] text-[9px] font-semibold uppercase border border-emerald-200/70">
                                                            FREE STARTER
                                                        </span>
                                                    )}
                                                </div>
                                                {(pl.isCurrent || alreadyOwned) && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                                                        Active
                                                    </span>
                                                )}
                                            </div>

                                            <div className="space-y-0.5">
                                                <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                                                    {pl.planName}
                                                </h3>
                                                <p className="text-[11px] text-slate-500 leading-snug">
                                                    {pl.description}
                                                </p>
                                            </div>

                                            <div className="flex items-baseline gap-1.5 leading-tight">
                                                <span className="text-lg sm:text-xl font-bold text-slate-900">
                                                    {pl.isFreeTier ? 'FREE (₹0)' : formatPlanCurrency(pl.price)}
                                                </span>
                                                {!pl.isFreeTier && (
                                                    <span className="text-[10px] text-slate-500">Incl. Tax</span>
                                                )}
                                            </div>

                                            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5 space-y-1 text-[11px] leading-snug">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-600">Included Books:</span>
                                                    <span className="font-semibold text-indigo-700">{pl.totalIncluded} Books</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-600">Basic Books Limit:</span>
                                                    <span className="font-semibold text-[#0b5d3b]">{pl.basicLimit} Books</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-600">Royalty Books Limit:</span>
                                                    <span className="font-semibold text-indigo-700">{pl.royaltyLimit} Books</span>
                                                </div>
                                            </div>

                                            <div className="space-y-1.5">
                                                <div className="flex items-center justify-between text-[11px] leading-tight">
                                                    <span className="font-semibold text-slate-800">
                                                        Included Books ({pl.filteredBooks.length}):
                                                    </span>
                                                    <span className="font-semibold text-[#0b5d3b]">
                                                        In This Plan
                                                    </span>
                                                </div>

                                                {booksToShow.length > 0 ? (
                                                    <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                                                        {booksToShow.map((bk) => (
                                                            <div
                                                                key={bk.id}
                                                                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/50 px-2 py-1.5"
                                                            >
                                                                <div className="flex items-center gap-2 min-w-0">
                                                                    <img
                                                                        src={bk.cover}
                                                                        alt={bk.title}
                                                                        onError={(e) => {
                                                                            e.currentTarget.src = '/images/default-cover.png';
                                                                        }}
                                                                        className="w-7 h-9 object-contain rounded border border-slate-200 bg-white shrink-0"
                                                                    />
                                                                    <div className="min-w-0 leading-tight">
                                                                        <div
                                                                            className="text-[11px] font-semibold text-slate-900 truncate"
                                                                            title={bk.title}
                                                                        >
                                                                            {bk.title}
                                                                        </div>
                                                                        <div className="text-[10px] text-slate-500 truncate">
                                                                            by {bk.author}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <span className="text-[11px] font-semibold text-slate-800 shrink-0">
                                                                    {formatPlanCurrency(bk.price)}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center text-[11px] text-slate-400">
                                                        No books found for this filter.
                                                    </div>
                                                )}

                                                {pl.filteredBooks.length > 5 && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExpandedPlanCardId(isExpanded ? null : pl.id)
                                                        }
                                                        className="w-full text-center text-[11px] font-semibold text-[#0b5d3b] hover:underline pt-0.5 cursor-pointer"
                                                    >
                                                        {isExpanded
                                                            ? 'Show Less'
                                                            : `Show All ${pl.filteredBooks.length} Books`}
                                                    </button>
                                                )}
                                            </div>

                                            <div className="pt-1.5 border-t border-slate-100 flex items-center gap-2 leading-tight">
                                                <span className="w-4 h-4 rounded-full bg-emerald-100 text-[#0b5d3b] flex items-center justify-center text-[10px] font-bold shrink-0">
                                                    ✓
                                                </span>
                                                <div>
                                                    <div className="text-[11px] font-semibold text-slate-800">
                                                        Standard E-Book Reading Mode
                                                    </div>
                                                    <div className="text-[9px] text-slate-500">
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
                                                className="w-full py-2 px-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer leading-none"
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
                                                className="w-full py-2 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-900 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer leading-none"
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
                        <div className="rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-500 text-center">
                            No subscription plans available right now.
                        </div>
                    )}
                </div>
            );
        };
        window.SubscriptionPlansPageView = renderSubscriptionFullScreenView;
        if (isEditingProfile) {
            return (
                <div className="w-full min-h-[calc(100vh-120px)] bg-slate-50 px-3 sm:px-6 lg:px-8 py-4">
                    <div className="w-full max-w-none bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <div className="bg-[#eef5f2] border-b border-emerald-200/80 text-slate-900 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-0.5">
                                <div className="text-[10px] font-semibold tracking-wide uppercase text-[#0b5d3b]">
                                    Edit Profile
                                </div>
                                <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                                    Welcome, {profileForm.fullName || user?.fullName || 'Reader'}
                                </h2>
                                <p className="text-xs text-slate-600 leading-snug">
                                    Update your profile details to save changes to your Digital Library account.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsEditingProfile(false)}
                                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold shrink-0 cursor-pointer leading-none"
                            >
                                ← Back to Profile
                            </button>
                        </div>

                        <form onSubmit={handleSaveProfile} className="p-5 sm:p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                                        Full Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={profileForm.fullName}
                                        onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                                        Mobile Number <span className="font-normal text-slate-500">(Optional)</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.mobileNumber}
                                        onChange={(e) => setProfileForm({ ...profileForm, mobileNumber: e.target.value })}
                                        placeholder="e.g. +91 9876543210"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                                        Country *
                                    </label>
                                    <select
                                        value={profileForm.country}
                                        onChange={(e) => setProfileForm({ ...profileForm, country: e.target.value })}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white focus:outline-none focus:border-[#0b5d3b]"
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
                                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                                        I am a...
                                    </label>
                                    <select
                                        value={profileForm.userCategory}
                                        onChange={(e) => setProfileForm({ ...profileForm, userCategory: e.target.value })}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white focus:outline-none focus:border-[#0b5d3b]"
                                    >
                                        <option value="Homeopathy Student">Homeopathy Student</option>
                                        <option value="Practitioner / Doctor">Practitioner / Doctor</option>
                                        <option value="Researcher / Academic">Researcher / Academic</option>
                                        <option value="General Reader">General Reader</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                                        Qualification <span className="font-normal text-slate-500">(Optional)</span>
                                    </label>
                                    <select
                                        value={profileForm.qualification}
                                        onChange={(e) => setProfileForm({ ...profileForm, qualification: e.target.value })}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white focus:outline-none focus:border-[#0b5d3b]"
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
                                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                                        College / University / Institution <span className="font-normal text-slate-500">(Optional)</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={profileForm.institutionName}
                                        onChange={(e) => setProfileForm({ ...profileForm, institutionName: e.target.value })}
                                        placeholder="Institution name"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                                    Areas of Interest <span className="font-normal text-slate-500">(Optional)</span>
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                    {interestsList.map((item) => {
                                        const active = profileForm.areasOfInterest.includes(item);
                                        return (
                                            <button
                                                key={item}
                                                type="button"
                                                onClick={() => toggleInterest(item)}
                                                className={`px-3 py-1 rounded-lg text-xs border transition cursor-pointer leading-tight ${active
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

                            <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={handleSkip}
                                    className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer leading-none"
                                >
                                    Cancel / Skip
                                </button>

                                <button
                                    type="submit"
                                    disabled={savingProfile}
                                    className="px-5 py-2 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer leading-none"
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
                        if (typeof loadMembershipAndPlan === 'function') {
                            await loadMembershipAndPlan({ current: true });
                        }
                    }}
                />
            );
        }

        if (activeSection === 'subscription') {
            return renderSubscriptionFullScreenView();
        }

        return (
            <div className="w-full max-w-none min-h-[calc(100vh-110px)] bg-slate-50 px-3 sm:px-5 lg:px-6 py-3.5 sm:py-4">
                <div className="w-full max-w-none bg-white rounded-xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[620px]">
                    <div className="lg:hidden flex items-center justify-between px-3.5 py-2.5 bg-[#f5f8f6] border-b border-slate-200">
                        <span className="text-[11px] font-semibold tracking-wide uppercase text-[#0b5d3b]">
                            Digital Library Menu
                        </span>
                        <button
                            type="button"
                            onClick={() => setMobileNavOpen((v) => !v)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 cursor-pointer leading-none"
                        >
                            {mobileNavOpen ? '✕ Close' : '☰ Menu'}
                        </button>
                    </div>

                    <aside
                        className={`${mobileNavOpen ? 'block' : 'hidden'
                            } lg:flex lg:col-span-3 xl:col-span-2 bg-[#f5f8f6] border-r border-slate-200 p-3 flex-col justify-between lg:sticky lg:top-0 lg:self-start lg:min-h-[620px]`}
                    >
                        <div className="space-y-3.5">
                            <div>
                                <div className="text-[10px] font-semibold tracking-wide uppercase text-slate-400 px-2.5 mb-1">
                                    Digital Library
                                </div>
                                <div className="text-[10px] font-semibold tracking-wide uppercase text-slate-500 px-2.5 mb-1">
                                    Reading Activity
                                </div>
                                <nav className="space-y-0.5">
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('overview')}
                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer leading-tight ${activeSection === 'overview'
                                            ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                            : 'text-slate-700 hover:bg-white/80'
                                            }`}
                                    >
                                        <span>⌂</span>
                                        <span>Overview</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('continue-reading')}
                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer leading-tight ${activeSection === 'continue-reading'
                                            ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                            : 'text-slate-700 hover:bg-white/80'
                                            }`}
                                    >
                                        <span>📖</span>
                                        <span>Continue Reading</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('bookmarks')}
                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer leading-tight ${activeSection === 'bookmarks'
                                            ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                            : 'text-slate-700 hover:bg-white/80'
                                            }`}
                                    >
                                        <span className="flex items-center gap-2">
                                            <span>🔖</span>
                                            <span>Saved Bookmarks</span>
                                        </span>
                                        <span className="text-[11px] text-slate-500">{bookmarkedBooks.length}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('journals')}
                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer leading-tight ${activeSection === 'journals'
                                            ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                            : 'text-slate-700 hover:bg-white/80'
                                            }`}
                                    >
                                        <span className="flex items-center gap-2">
                                            <span>🏛️</span>
                                            <span>Journals &amp; Heritage</span>
                                        </span>
                                        <span className="text-[11px] text-slate-500">{journalItems.length}</span>
                                    </button>
                                </nav>
                            </div>

                            <div className="pt-2 border-t border-slate-200/80">
                                <div className="flex items-center justify-between px-2.5 mb-1.5">
                                    <span className="text-[10px] font-semibold tracking-wide uppercase text-slate-500">
                                        Categories
                                    </span>
                                    {selectedCategoryFilter !== 'ALL' && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedCategoryFilter('ALL')}
                                            className="text-[10px] font-semibold text-[#0b5d3b] hover:underline cursor-pointer leading-none"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                                <div className="space-y-0.5 max-h-48 overflow-y-auto pr-0.5">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedCategoryFilter('ALL')}
                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer leading-tight ${selectedCategoryFilter === 'ALL'
                                            ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                            : 'text-slate-700 hover:bg-white/80'
                                            }`}
                                    >
                                        <span>All Categories</span>
                                        <span className="text-[10px] text-slate-500">{catalogBooks.length}</span>
                                    </button>
                                    {categoryOptions.map((catName) => {
                                        const isCatActive = selectedCategoryFilter === catName;
                                        const catCount = catName === 'JOURNAL'
                                            ? journalItems.length
                                            : (catalogBooks || []).filter((b) => getBookCategory(b) === catName).length;
                                        return (
                                            <button
                                                key={catName}
                                                type="button"
                                                onClick={() => setSelectedCategoryFilter(isCatActive ? 'ALL' : catName)}
                                                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer leading-tight ${isCatActive
                                                    ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                                    : 'text-slate-700 hover:bg-white/80'
                                                    }`}
                                            >
                                                <span className="truncate">{catName}</span>
                                                <span className="text-[10px] text-slate-500 shrink-0">{catCount}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="p-2.5 rounded-lg bg-white border border-slate-200/80 space-y-1.5">
                                <div className="flex items-center justify-between leading-tight">
                                    <span className="text-[9px] font-semibold tracking-wide uppercase text-slate-500">
                                        Live Activity
                                    </span>
                                    <span className="text-[10px] font-semibold text-[#0b5d3b]">
                                        {dynamicActivity.streakDays}d Streak
                                    </span>
                                </div>
                                <div className="flex items-baseline justify-between text-[11px] leading-tight">
                                    <span className="text-slate-500">Pages Read</span>
                                    <span className="font-bold text-slate-900">{dynamicActivity.totalPagesRead}</span>
                                </div>
                                <div className="pt-1 border-t border-slate-100 leading-tight">
                                    <div className="text-[9px] text-slate-400">Plan Timing</div>
                                    <div className="text-[10px] font-semibold text-[#0b5d3b] mt-0.5">
                                        {getPlanTimingSummary.timingText}
                                    </div>
                                </div>
                            </div>

                            <div>
                                <div className="text-[10px] font-semibold tracking-wide uppercase text-slate-500 px-2.5 mb-1">
                                    Membership
                                </div>
                                <nav className="space-y-0.5">
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('subscription')}
                                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-white/80 flex items-center gap-2 cursor-pointer leading-tight"
                                    >
                                        <span>💳</span>
                                        <span>Subscription Plan</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectNavSection('profile-details')}
                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer leading-tight ${activeSection === 'profile-details'
                                            ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                            : 'text-slate-700 hover:bg-white/80'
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
                                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-white/80 flex items-center gap-2 cursor-pointer leading-tight"
                                    >
                                        <span>✎</span>
                                        <span>Edit Profile</span>
                                    </button>
                                    {isAdminUser && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMobileNavOpen(false);
                                                setActiveSection('overview');
                                                setShowBannerManager((prev) => !prev);
                                            }}
                                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer leading-tight ${showBannerManager
                                                ? 'bg-[#e3efe8] text-[#0b5d3b] font-semibold'
                                                : 'text-slate-700 hover:bg-white/80'
                                                }`}
                                        >
                                            <span className="flex items-center gap-2">
                                                <span>🖼️</span>
                                                <span>Manage Banners</span>
                                            </span>
                                            <span className="text-[10px] font-semibold text-[#0b5d3b]">{homeopathyBanners.length}</span>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleGoHomeAction();
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-white/80 flex items-center gap-2 cursor-pointer leading-tight"
                                    >
                                        <span>⌂</span>
                                        <span>Home Page</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleLogoutAction}
                                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-white/80 flex items-center gap-2 cursor-pointer leading-tight"
                                    >
                                        <span>↪</span>
                                        <span>Sign Out</span>
                                    </button>
                                </nav>
                            </div>
                        </div>

                        <div className="pt-3 mt-4 border-t border-slate-200">
                            <div className="text-[10px] text-slate-500 mb-1.5 px-1 leading-tight">Preview Subscription Tier:</div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => setPreviewTier('paid')}
                                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer leading-none ${previewTier === 'paid'
                                        ? 'bg-[#0b5d3b] text-white'
                                        : 'bg-white text-slate-700 border border-slate-200'
                                        }`}
                                >
                                    Paid ₹1,999
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewTier('free')}
                                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer leading-none ${previewTier === 'free'
                                        ? 'bg-[#0b5d3b] text-white'
                                        : 'bg-white text-slate-700 border border-slate-200'
                                        }`}
                                >
                                    Unlocked ({myShelfBooks.length || freeBooks.length || 0} Books)
                                </button>
                            </div>
                        </div>
                    </aside>

                    <main className="lg:col-span-9 xl:col-span-10 w-full max-w-none p-3.5 sm:p-5 space-y-4">
                        {(() => {
                            const totalSlides = Array.isArray(homeopathyBanners) ? homeopathyBanners.length : 0;
                            const safeIdx = totalSlides > 0 ? (((Number(activeBannerIdx) || 0) % totalSlides) + totalSlides) % totalSlides : 0;

                            return (
                                <div className="w-full space-y-2.5">
                                    {totalSlides > 0 ? (
                                        <div
                                            onMouseEnter={() => {
                                                if (typeof setIsBannerPaused === 'function') setIsBannerPaused(true);
                                            }}
                                            onMouseLeave={() => {
                                                if (typeof setIsBannerPaused === 'function') setIsBannerPaused(false);
                                            }}
                                            className="w-full relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                                        
                                            <div
                                                className="flex w-full transition-transform duration-700 ease-in-out"
                                                style={{ transform: `translateX(-${safeIdx * 100}%)` }}>
                                            
                                                {homeopathyBanners.map((bn, idx) => (
                                                    <div
                                                        key={bn?.id || `home-banner-${idx}`}
                                                        className="w-full shrink-0 flex items-center justify-center bg-slate-900">
                                                    
                                                        <img
                                                            src={bn?.image || '/images/default-cover.png'}
                                                            alt={bn?.alt || `Banner ${idx + 1}`}
                                                            onError={(e) => {
                                                                e.currentTarget.onerror = null;
                                                                e.currentTarget.src = '/images/default-cover.png';
                                                            }}
                                                            className="w-full h-auto max-h-[240px] sm:max-h-[340px] lg:max-h-[400px] object-contain mx-auto block select-none"
                                                        />
                                                    </div>
                                                ))}
                                            </div>

                                            {isAdminUser && (
                                                <button
                                                    type="button"
                                                    onClick={() => setShowBannerManager((prev) => !prev)}
                                                    className="absolute top-2.5 right-2.5 z-10 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-[#0b5d3b] text-white text-[11px] font-semibold border border-white/20 cursor-pointer leading-none">
                                                
                                                    {showBannerManager ? '✕ Close Banners' : `✎ Manage Banners (${totalSlides})`}
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        isAdminUser && (
                                            <div className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 flex items-center justify-between gap-2">
                                                <span className="text-xs text-slate-600">No banners active on user page.</span>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowBannerManager(true)}
                                                    className="px-3 py-1.5 rounded-lg bg-[#0b5d3b] text-white text-xs font-semibold cursor-pointer leading-none">
                                                
                                                    + Add Banner
                                                </button>
                                            </div>
                                        )
                                    )}

                                    {isAdminUser && showBannerManager && (
                                        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                                <div>
                                                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                                                        Admin Banner Manager ({homeopathyBanners.length})
                                                    </h3>
                                                    <p className="text-[11px] text-slate-500">
                                                        Add new banners, update existing ones, or delete any banner.
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => persistHomeopathyBanners(DEFAULT_HOMEOPATHY_BANNERS)}
                                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer leading-none"
                                                >
                                                    Reset Default 10
                                                </button>
                                            </div>

                                            <form onSubmit={handleSaveBannerItem} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                                                <label className="md:col-span-5 flex items-center justify-between gap-2 rounded-lg border border-dashed border-slate-300 hover:border-[#0b5d3b] bg-slate-50 hover:bg-emerald-50/40 px-3 py-2 text-xs text-slate-700 cursor-pointer transition">
                                                    <span className="truncate font-medium">
                                                        {bannerDraft.image ? '✓ Banner Image Ready (Click to Change)' : '📤 Click to Upload Banner Image'}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-[#0b5d3b] shrink-0">
                                                        Choose File
                                                    </span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={handleBannerFileChange}
                                                        className="hidden"
                                                    />
                                                </label>

                                                <input
                                                    type="text"
                                                    value={bannerDraft.alt}
                                                    onChange={(e) => setBannerDraft((prev) => ({ ...prev, alt: e.target.value }))}
                                                    placeholder="Banner title / alt text"
                                                    className="md:col-span-4 rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                                                />

                                                <div className="md:col-span-3 flex items-center gap-1.5">
                                                    {bannerDraft.image && (
                                                        <img
                                                            src={bannerDraft.image}
                                                            alt="Preview"
                                                            className="w-10 h-8 object-cover rounded border border-slate-200 bg-slate-900 shrink-0"
                                                        />
                                                    )}
                                                    <button
                                                        type="submit"
                                                        className="flex-1 py-2 px-3 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer leading-none"
                                                    >
                                                        {editingBannerId ? 'Update' : 'Add'}
                                                    </button>
                                                    {editingBannerId && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingBannerId(null);
                                                                setBannerDraft({ image: '', alt: '' });
                                                            }}
                                                            className="py-2 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs cursor-pointer leading-none"
                                                            title="Cancel Edit"
                                                        >
                                                            ✕
                                                        </button>
                                                    )}
                                                </div>
                                            </form>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 max-h-64 overflow-y-auto pr-1">
                                                {homeopathyBanners.map((bn, idx) => (
                                                    <div
                                                        key={bn.id || idx}
                                                        className="border border-slate-200 rounded-lg p-2 bg-slate-50/60 flex flex-col justify-between gap-2"
                                                    >
                                                        <div className="space-y-1.5">
                                                            <img
                                                                src={bn.image || '/images/default-cover.png'}
                                                                alt={bn.alt || `Banner ${idx + 1}`}
                                                                onError={(e) => {
                                                                    e.currentTarget.onerror = null;
                                                                    e.currentTarget.src = '/images/default-cover.png';
                                                                }}
                                                                className="w-full h-16 object-cover rounded bg-slate-900"
                                                            />
                                                            <div className="text-[11px] font-semibold text-slate-800 truncate" title={bn.alt}>
                                                                {idx + 1}. {bn.alt || `Banner ${idx + 1}`}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setEditingBannerId(bn.id);
                                                                    setBannerDraft({ image: bn.image || '', alt: bn.alt || '' });
                                                                }}
                                                                className="flex-1 py-1 px-2 rounded bg-white hover:bg-emerald-50 border border-slate-200 text-[#0b5d3b] text-[10px] font-semibold cursor-pointer leading-none"
                                                            >
                                                                Update
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteBannerItem(bn.id)}
                                                                className="py-1 px-2 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[10px] font-semibold cursor-pointer leading-none"
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })()}

                        {activeSection === 'book-details' && renderBookDetailsFullPage()}

                        {activeSection === 'profile-details' && (
                            <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                                    <div className="space-y-0.5">
                                        <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">Profile Details</h2>
                                        <p className="text-[11px] text-slate-500 leading-snug">Your saved account and reader profile information</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditingProfile(true)}
                                        className="px-3 py-1.5 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer leading-none"
                                    >
                                        Edit Profile
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                                    <div className="bg-white p-3 rounded-lg border border-slate-200/90 leading-tight">
                                        <div className="text-slate-500 text-[10px]">Full Name</div>
                                        <div className="font-semibold text-slate-900 mt-0.5">{profileForm.fullName || '—'}</div>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg border border-slate-200/90 leading-tight">
                                        <div className="text-slate-500 text-[10px]">Email</div>
                                        <div className="font-semibold text-slate-900 mt-0.5">{user?.email || '—'}</div>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg border border-slate-200/90 leading-tight">
                                        <div className="text-slate-500 text-[10px]">Mobile Number</div>
                                        <div className="font-semibold text-slate-900 mt-0.5">{profileForm.mobileNumber || '—'}</div>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg border border-slate-200/90 leading-tight">
                                        <div className="text-slate-500 text-[10px]">Country</div>
                                        <div className="font-semibold text-slate-900 mt-0.5">{profileForm.country || 'India'}</div>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg border border-slate-200/90 leading-tight">
                                        <div className="text-slate-500 text-[10px]">Category</div>
                                        <div className="font-semibold text-slate-900 mt-0.5">{profileForm.userCategory || '—'}</div>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg border border-slate-200/90 leading-tight">
                                        <div className="text-slate-500 text-[10px]">Qualification / Institution</div>
                                        <div className="font-semibold text-slate-900 mt-0.5">
                                            {profileForm.qualification || '—'}
                                        </div>
                                        <div className="text-[11px] text-slate-600 mt-0.5">
                                            {profileForm.institutionName || '—'}
                                        </div>
                                    </div>
                                </div>

                                {Array.isArray(profileForm.areasOfInterest) && profileForm.areasOfInterest.length > 0 && (
                                    <div className="bg-white p-3 rounded-lg border border-slate-200/90">
                                        <div className="text-slate-500 text-[10px] mb-1.5 leading-tight">Areas of Interest</div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {profileForm.areasOfInterest.map((tag) => (
                                                <span
                                                    key={tag}
                                                    className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-[#0b5d3b] border border-emerald-200/80"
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
                            <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="space-y-0.5">
                                        <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">Continue Reading</h2>
                                        <p className="text-[11px] text-slate-500 leading-snug">Books you have started reading and your progress</p>
                                    </div>
                                    <span className="text-[11px] font-semibold text-[#0b5d3b]">
                                        {progressItems.length} Book{progressItems.length === 1 ? '' : 's'} in Progress
                                    </span>
                                </div>

                                {progressItems.length > 0 ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-2.5">
                                        {progressItems.map((item, idx) =>
                                            renderHomeStyleBookCard(item, idx, {
                                                showProgress: true,
                                                progressData: item
                                            })
                                        )}
                                    </div>
                                ) : (
                                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5 text-xs text-slate-500">
                                        You haven&apos;t read any book yet. Click any unlocked book card to open details and read.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeSection === 'bookmarks' && (
                            <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-3.5">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="space-y-0.5">
                                        <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">Saved Bookmarks</h2>
                                        <p className="text-[11px] text-slate-500 leading-snug">Bookmark any book from Home or Library; once purchased/unlocked, you can read it here.</p>
                                    </div>
                                    <span className="text-[11px] font-semibold text-[#0b5d3b]">
                                        {bookmarkedBooks.length} Bookmarked
                                    </span>
                                </div>

                                {bookmarkedBooks.length > 0 ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-2.5">
                                        {bookmarkedBooks.map((bk, idx) =>
                                            renderHomeStyleBookCard(bk, idx)
                                        )}
                                    </div>
                                ) : (
                                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500">
                                        No bookmarks saved yet. Click <strong>☆ Save</strong> on any book below to save it.
                                    </div>
                                )}

                                {catalogBooks.length > 0 && (
                                    <div className="pt-3 border-t border-slate-200 space-y-2.5">
                                        <div className="text-xs font-bold text-slate-900 leading-tight">
                                            Bookmark Books From Catalog ({catalogBooks.length})
                                        </div>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-2.5">
                                            {catalogBooks.map((bk, idx) => renderHomeStyleBookCard(bk, idx))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeSection === 'journals' && (
                            <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="space-y-0.5">
                                        <div className="text-[10px] font-semibold tracking-wide uppercase text-emerald-700 leading-tight">
                                            Verified Digital Editions
                                        </div>
                                        <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">Journals &amp; Heritage</h2>
                                        <p className="text-[11px] text-slate-500 leading-snug">Homeopathic journals and heritage publications</p>
                                    </div>
                                    <span className="text-[11px] font-semibold text-[#0b5d3b]">
                                        {filteredJournals.length} {filteredJournals.length === 1 ? 'Item' : 'Items'}
                                    </span>
                                </div>

                                {filteredJournals.length > 0 ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-2.5">
                                        {filteredJournals.map((bk, idx) =>
                                            renderHomeStyleBookCard(bk, idx, { forceJournalBadge: true })
                                        )}
                                    </div>
                                ) : (
                                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5 text-xs text-slate-500">
                                        No journals or heritage items available right now.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeSection === 'overview' && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                                    <div className="xl:col-span-8 space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <h2 className="text-sm font-bold text-slate-900 leading-tight">Continue Reading</h2>
                                            <button
                                                type="button"
                                                onClick={() => setActiveSection('continue-reading')}
                                                className="text-xs font-semibold text-[#0b5d3b] hover:underline cursor-pointer leading-none"
                                            >
                                                View Progress ({progressItems.length})
                                            </button>
                                        </div>

                                        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="leading-tight">
                                                    <div className="text-xs sm:text-sm font-bold text-slate-900">Your B. Jain Digital Shelf</div>
                                                    {selectedPlanRow && (
                                                        <div className="text-[10px] font-semibold text-[#0b5d3b] mt-0.5">
                                                            Showing books from &ldquo;{selectedPlanRow.planName}&rdquo; ({selectedPlanRow.bookCount} Books)
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {selectedPlanRow && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedPlanFilterKey(null)}
                                                            className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer leading-none"
                                                        >
                                                            Show All Shelf ({myShelfBooks.length})
                                                        </button>
                                                    )}
                                                    {displayedShelfBooks.length > 0 && (
                                                        <span className="text-[11px] font-semibold text-[#0b5d3b]">
                                                            {displayedShelfBooks.length} Book{displayedShelfBooks.length > 1 ? 's' : ''} Unlocked
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {displayedShelfBooks.length > 0 ? (
                                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
                                                    {displayedShelfBooks.filter(matchesCategory).map((bk, idx) =>
                                                        renderHomeStyleBookCard(bk, idx, { fromDigitalShelf: true })
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5 text-xs text-slate-500">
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

                                    <div className="xl:col-span-4 space-y-3">
                                        {renderDynamicActivityWidget()}

                                        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1">
                                            <div className="flex items-center justify-between leading-tight">
                                                <h3 className="text-xs sm:text-sm font-semibold text-slate-900">Saved Bookmarks</h3>
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveSection('bookmarks')}
                                                    className="text-[11px] font-semibold text-[#0b5d3b] hover:underline cursor-pointer"
                                                >
                                                    View All ({bookmarkedBooks.length})
                                                </button>
                                            </div>
                                            {bookmarkedBooks.length > 0 ? (
                                                <p className="text-[11px] text-slate-600 leading-snug">
                                                    {bookmarkedBooks.length} book{bookmarkedBooks.length > 1 ? 's' : ''} saved for later.
                                                </p>
                                            ) : (
                                                <p className="text-[11px] text-slate-500 leading-snug">No bookmarks saved yet.</p>
                                            )}
                                        </div>

                                        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2">
                                            <div className="flex items-center justify-between gap-2 leading-tight">
                                                <div>
                                                    <h3 className="text-xs sm:text-sm font-semibold text-slate-900">Free &amp; Purchased Plans</h3>
                                                    <p className="text-[10px] text-slate-500">Click a plan row to view its books in Digital Shelf</p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveSection('subscription')}
                                                    className="text-[11px] font-semibold text-[#0b5d3b] hover:underline cursor-pointer shrink-0"
                                                >
                                                    Manage ({planRowsWithBooks.length})
                                                </button>
                                            </div>

                                            <div className="space-y-1.5">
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
                                                            className={`rounded-lg border p-2.5 transition cursor-pointer ${isSelectedRow
                                                                ? 'border-[#0b5d3b] bg-emerald-50 ring-1 ring-[#0b5d3b]'
                                                                : 'border-emerald-200/80 bg-emerald-50/35 hover:bg-emerald-50/75'
                                                                }`}
                                                        >
                                                            <div className="flex items-start justify-between gap-2 leading-tight">
                                                                <div className="min-w-0">
                                                                    <div className="text-xs font-semibold text-slate-900 truncate">
                                                                        {pl.planName}
                                                                    </div>
                                                                    <div className="text-[10px] font-medium text-[#0b5d3b] mt-0.5">
                                                                        {pl.bookCount} Book{pl.bookCount === 1 ? '' : 's'} included • Click to load in Shelf
                                                                    </div>
                                                                    {pl.validityText && (
                                                                        <div className="text-[9px] text-slate-600 mt-0.5">
                                                                            {pl.validityText}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div className="text-right shrink-0 leading-tight">
                                                                    {pl.price !== null && pl.price !== undefined && (
                                                                        <div className="text-xs font-bold text-[#0b5d3b]">
                                                                            {Number(pl.price) <= 0 ? 'FREE' : `₹${Number(pl.price)}`}
                                                                        </div>
                                                                    )}
                                                                    <span className="inline-block text-[9px] font-medium text-slate-600 mt-0.5">
                                                                        {isSelectedRow ? 'Active in Shelf' : pl.status}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {pl.books.length > 0 && (
                                                                <div className="mt-1.5 pt-1.5 border-t border-emerald-200/60 flex flex-wrap gap-1">
                                                                    {pl.books.slice(0, 4).map((bk, bIdx) => (
                                                                        <span
                                                                            key={getBookId(bk) || bIdx}
                                                                            className="text-[9px] bg-white border border-slate-200 text-slate-700 px-1.5 py-0.5 rounded truncate max-w-[130px] leading-none"
                                                                            title={getBookTitle(bk)}
                                                                        >
                                                                            {getBookTitle(bk)}
                                                                        </span>
                                                                    ))}
                                                                    {pl.books.length > 4 && (
                                                                        <span className="text-[9px] font-semibold text-[#0b5d3b] px-1 py-0.5 leading-none">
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

                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                                    <div className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between">
                                        <div>
                                            <div className="bg-slate-900 text-white px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-between">
                                                <span>Categories</span>
                                                <span className="px-2 py-0.5 rounded bg-slate-700 text-[10px]">{categoryOptions.length}</span>
                                            </div>
                                            <div className="divide-y divide-slate-100 text-xs">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedCategoryFilter('ALL')}
                                                    className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between cursor-pointer ${selectedCategoryFilter === 'ALL'
                                                        ? 'bg-emerald-50 text-[#0b5d3b] font-semibold'
                                                        : 'text-slate-700 hover:bg-slate-50'
                                                        }`}
                                                >
                                                    <span>All Categories</span>
                                                    <span className="text-[11px] font-semibold text-slate-500">({catalogBooks.length})</span>
                                                </button>
                                                {categoryOptions.map((catName) => {
                                                    const activeCat = selectedCategoryFilter === catName;
                                                    const catCount = catName === 'JOURNAL'
                                                        ? journalItems.length
                                                        : (catalogBooks || []).filter((b) => getBookCategory(b) === catName).length;
                                                    return (
                                                        <button
                                                            key={catName}
                                                            type="button"
                                                            onClick={() => setSelectedCategoryFilter(activeCat ? 'ALL' : catName)}
                                                            className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between cursor-pointer ${activeCat
                                                                ? 'bg-emerald-50 text-[#0b5d3b] font-semibold'
                                                                : 'text-slate-700 hover:bg-slate-50'
                                                                }`}
                                                        >
                                                            <span className="truncate">{catName}</span>
                                                            <span className="text-[11px] text-slate-500 shrink-0">({catCount})</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="p-3 bg-slate-50 border-t border-slate-200">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedCategoryFilter('ALL')}
                                                className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-[#0b5d3b] text-white text-[11px] font-bold uppercase tracking-wider transition cursor-pointer"
                                            >
                                                Reset / All Categories
                                            </button>
                                        </div>
                                    </div>

                                    <div className="lg:col-span-8 xl:col-span-9 bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 min-w-0">
                                        <div className="flex flex-wrap items-start sm:items-center justify-between gap-2 leading-tight">
                                            <div>
                                                <div className="text-[10px] font-semibold tracking-wide uppercase text-emerald-700">
                                                    Latest Additions
                                                </div>
                                                <div className="flex items-center gap-2 flex-wrap mt-0.5">
                                                    <h3 className="text-sm font-bold text-slate-900">New Release Books</h3>
                                                    <select
                                                        aria-label="Filter by Category"
                                                        value={selectedCategoryFilter}
                                                        onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                                                        className="lg:hidden rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-800 focus:outline-none focus:border-[#0b5d3b]"
                                                    >
                                                        <option value="ALL">All ({catalogBooks.length})</option>
                                                        {categoryOptions.map((catName) => (
                                                            <option key={catName} value={catName}>
                                                                {catName}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <p className="text-[11px] text-slate-500 mt-0.5">
                                                    Click any book card to view complete book details.
                                                </p>
                                            </div>
                                            <span className="text-[11px] font-semibold text-slate-600">
                                                New ({newReleaseBooks.length})
                                            </span>
                                        </div>

                                        <ReaderAutoScrollRow
                                            items={newReleaseBooks}
                                            stepPx={188}
                                            intervalMs={2800}
                                            emptyState={
                                                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500">
                                                    No new release books available right now.
                                                </div>
                                            }
                                            renderItem={(bk, idx) => renderHomeStyleBookCard(bk, idx)}
                                        />
                                    </div>
                                </div>

                                <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 min-w-0">
                                    <div className="flex flex-wrap items-center justify-between gap-2 leading-tight">
                                        <div>
                                            <div className="text-[10px] font-semibold tracking-wide uppercase text-emerald-700">
                                                Popular With Readers
                                            </div>
                                            <h3 className="text-sm font-bold text-slate-900 mt-0.5">Most Read Books</h3>
                                            <p className="text-[11px] text-slate-500">
                                                Frequently opened and high-page homoeopathic reference titles.
                                            </p>
                                        </div>
                                        <span className="text-[11px] font-semibold text-slate-600">
                                            Top ({mostReadBooks.length})
                                        </span>
                                    </div>

                                    <ReaderAutoScrollRow
                                        items={mostReadBooks}
                                        stepPx={188}
                                        intervalMs={2800}
                                        emptyState={
                                            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500">
                                                No most read books available right now.
                                            </div>
                                        }
                                        renderItem={(bk, idx) => renderHomeStyleBookCard(bk, idx)}
                                    />
                                </div>

                                <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 min-w-0">
                                    <div className="flex flex-wrap items-center justify-between gap-2 leading-tight">
                                        <div>
                                            <div className="text-[10px] font-semibold tracking-wide uppercase text-emerald-700">
                                                Verified Digital Editions
                                            </div>
                                            <h3 className="text-sm font-bold text-slate-900 mt-0.5">Journals</h3>
                                            <p className="text-[11px] text-slate-500">
                                                Homoeopathic journals and clinical heritage publications.
                                            </p>
                                        </div>
                                        <span className="text-[11px] font-semibold text-slate-600">
                                            Journals ({filteredJournals.length})
                                        </span>
                                    </div>

                                    <ReaderAutoScrollRow
                                        items={filteredJournals}
                                        stepPx={188}
                                        intervalMs={2800}
                                        emptyState={
                                            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500">
                                                No journals available right now.
                                            </div>
                                        }
                                        renderItem={(bk, idx) =>
                                            renderHomeStyleBookCard(bk, idx, { forceJournalBadge: true })
                                        }
                                    />
                                </div>

                                <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 min-w-0">
                                    <div className="flex flex-wrap items-center justify-between gap-2 leading-tight">
                                        <div>
                                            <div className="text-[10px] font-semibold tracking-wide uppercase text-emerald-700">
                                                Complete Catalog
                                            </div>
                                            <h3 className="text-sm font-bold text-slate-900 mt-0.5">All Books</h3>
                                            <p className="text-[11px] text-slate-500">
                                                Click any book card to open the book details view.
                                            </p>
                                        </div>
                                        <span className="text-[11px] font-semibold text-slate-600">
                                            All ({filteredCatalogBooks.length})
                                        </span>
                                    </div>

                                    <ReaderAutoScrollRow
                                        items={filteredCatalogBooks}
                                        stepPx={188}
                                        intervalMs={2800}
                                        emptyState={
                                            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5 text-xs text-slate-500">
                                                Catalog books are loading or unavailable.
                                            </div>
                                        }
                                        renderItem={(bk, idx) => renderHomeStyleBookCard(bk, idx)}
                                    />
                                

                                  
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
