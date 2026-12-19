function UserPlansPage({ user, pendingBook, triggerToast, onCompleteAccess, onBackToProfile, onOpenCheckout }) {
    const [plans, setPlans] = React.useState([]);
    const [catalogBooks, setCatalogBooks] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [purchasingId, setPurchasingId] = React.useState(null);
    const [activePlanInfo, setActivePlanInfo] = React.useState(null);
    const [step, setStep] = React.useState('plans');
    const [purchasedPlanName, setPurchasedPlanName] = React.useState('');
    const [isSavingProfile, setIsSavingProfile] = React.useState(false);

    const [tierFilter, setTierFilter] = React.useState('all'); // all | free | paid
    const [searchQuery, setSearchQuery] = React.useState('');

    const [profile, setProfile] = React.useState({
        custName: user?.fullName || '',
        mobileNo: '',
        address1: '',
        address2: '',
        country: 'India',
        state: '',
        postalCode: '',
        landmark: ''
    });

    const getAuthHeaders = () => {
        const token = localStorage.getItem('sessionToken');
        return token ? { Authorization: `Bearer ${token}` } : {};
    };

    const extractIdKey = (entry) => {
        if (!entry) return '';
        if (typeof entry === 'string' || typeof entry === 'number') {
            return String(entry).trim().toLowerCase();
        }
        const raw = entry.raw || entry;
        const val =
            raw.id ??
            raw.Id ??
            raw.bookId ??
            raw.BookId ??
            raw.itemNo ??
            raw.ItemNo ??
            entry.id ??
            entry.Id ??
            entry.bookId ??
            entry.BookId;
        return val ? String(val).trim().toLowerCase() : '';
    };

    const resolvePlanBooks = React.useCallback((plan, booksPool = []) => {
        const directList =
            plan?.includedBooks ||
            plan?.IncludedBooks ||
            plan?.books ||
            plan?.Books ||
            plan?.planBooks ||
            plan?.PlanBooks ||
            [];

        const idList =
            plan?.bookIds ||
            plan?.BookIds ||
            plan?.selectedBookIds ||
            plan?.SelectedBookIds ||
            [];

        const poolMap = new Map();
        (booksPool || []).forEach((item) => {
            const b = item?.raw || item;
            const keys = [
                extractIdKey(item),
                b?.id,
                b?.Id,
                b?.bookId,
                b?.BookId,
                b?.itemNo,
                b?.ItemNo
            ]
                .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
                .map((v) => String(v).trim().toLowerCase());
            keys.forEach((k) => poolMap.set(k, b));
        });

        const resolved = [];
        const seen = new Set();

        const appendEntry = (entry) => {
            if (!entry) return;
            const isObj = typeof entry === 'object';
            const raw = isObj ? (entry.raw || entry) : null;
            const idKey = extractIdKey(entry);
            const matched = idKey ? poolMap.get(idKey) : null;

            const bookItem = {
                ...(matched || {}),
                ...(raw || {}),
                id: (raw?.id ?? raw?.Id ?? matched?.id ?? matched?.Id ?? idKey) || '',
                title:
                    raw?.itemName ||
                    raw?.ItemName ||
                    raw?.title ||
                    raw?.Title ||
                    raw?.name ||
                    matched?.itemName ||
                    matched?.ItemName ||
                    matched?.title ||
                    (typeof entry === 'string' ? entry : 'Untitled Book'),
                author:
                    raw?.authorName ||
                    raw?.AuthorName ||
                    raw?.author ||
                    matched?.authorName ||
                    matched?.AuthorName ||
                    'B. Jain Author',
                cover:
                    raw?.coverImage ||
                    raw?.CoverImage ||
                    raw?.image ||
                    raw?.Image ||
                    raw?.coverImagePath ||
                    raw?.CoverImagePath ||
                    matched?.coverImage ||
                    matched?.CoverImage ||
                    matched?.image ||
                    matched?.Image ||
                    matched?.coverImagePath ||
                    '/images/default-cover.png'
            };

            const dedupKey = String(bookItem.id || bookItem.title).trim().toLowerCase();
            if (!dedupKey || seen.has(dedupKey)) return;
            seen.add(dedupKey);
            resolved.push(bookItem);
        };

        if (Array.isArray(directList)) directList.forEach(appendEntry);
        if (Array.isArray(idList)) idList.forEach(appendEntry);

        return resolved;
    }, []);

    React.useEffect(() => {
        Promise.all([
            fetch('/api/plan/get-all').then(res => res.ok ? res.json() : []).catch(() => []),
            fetch('/api/reader/catalog/all-books', { headers: getAuthHeaders() })
                .then(res => res.ok ? res.json() : [])
                .catch(() => []),
            fetch('/api/journal/all', { headers: getAuthHeaders() })
                .then(res => res.ok ? res.json() : [])
                .catch(() => [])
        ])
            .then(([plansData, booksData, journalsData]) => {
                const activePlans = (plansData || []).filter(p => (p.isActive ?? p.IsActive) !== false);
                setPlans(activePlans);

                const mappedJournals = (Array.isArray(journalsData) ? journalsData : [])
                    .filter(j => j && j.isActive !== false)
                    .map(j => ({
                        id: j.id,
                        itemName: j.name ? `[Journal] ${j.name}` : 'Untitled Journal',
                        authorName: j.publisherName || 'B. Jain Publishers',
                        image: j.coverImagePath || '/images/default-cover.png'
                    }));

                setCatalogBooks([
                    ...(Array.isArray(booksData) ? booksData : []),
                    ...mappedJournals
                ]);
            })
            .catch(err => console.error('Error loading plans:', err))
            .finally(() => setLoading(false));

        fetch('/api/plan/my-subscription-status', { headers: getAuthHeaders() })
            .then(res => res.ok ? res.json() : null)
            .then(data => {
                if (!data) return;
                setActivePlanInfo(data);
                if (data.profile) {
                    setProfile(prev => ({
                        ...prev,
                        custName: data.profile.custName || user?.fullName || '',
                        mobileNo: data.profile.mobileNo && data.profile.mobileNo !== 'N/A' ? data.profile.mobileNo : '',
                        address1: data.profile.address1 && data.profile.address1 !== 'Pending Profile Update' ? data.profile.address1 : '',
                        address2: data.profile.address2 || '',
                        country: data.profile.country || 'India',
                        state: data.profile.state && data.profile.state !== 'N/A' ? data.profile.state : '',
                        postalCode: data.profile.postalCode && data.profile.postalCode !== '000000' ? data.profile.postalCode : '',
                        landmark: data.profile.landmark || ''
                    }));
                }
            })
            .catch(() => { });
    }, [user]);

    const handleSubscribeNow = async (plan) => {
        if (!plan) return;

        if (typeof onOpenCheckout === 'function') {
            onOpenCheckout(plan);
            return;
        }

        const pId = plan.id || plan.Id;
        const planDisplayName = plan.planName || plan.PlanName || plan.name || 'Subscription Plan';

        setPurchasingId(pId);
        try {
            const res = await fetch('/api/plan/subscribe-direct', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                },
                body: JSON.stringify({
                    planId: pId,
                    userEmail: user?.email || ''
                })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setPurchasedPlanName(planDisplayName);
                setActivePlanInfo(prev => ({ ...(prev || {}), hasActivePlan: true, planName: planDisplayName }));
                if (triggerToast) triggerToast(data.message || `${planDisplayName} Activated!`);

                const statusRes = await fetch('/api/plan/my-subscription-status', { headers: getAuthHeaders() });
                const statusData = statusRes.ok ? await statusRes.json() : null;

                if (statusData && statusData.hasProfile) {
                    if (onCompleteAccess) onCompleteAccess(pendingBook);
                } else {
                    setStep('profile');
                }
            } else {
                alert(data.message || 'Plan activation failed.');
            }
        } catch (err) {
            alert('Connection error: ' + err.message);
        } finally {
            setPurchasingId(null);
        }
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setIsSavingProfile(true);
        try {
            const res = await fetch('/api/reader/upsert-profile', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                },
                body: JSON.stringify(profile)
            });

            const data = await res.json();
            if (res.ok) {
                if (triggerToast) triggerToast('Profile saved! Opening your book...');
                if (onCompleteAccess) onCompleteAccess(pendingBook);
            } else {
                alert(data.message || 'Failed to save profile.');
            }
        } catch (err) {
            alert('Connection error: ' + err.message);
        } finally {
            setIsSavingProfile(false);
        }
    };

    const handleBackAction = () => {
        if (typeof onBackToProfile === 'function') {
            onBackToProfile();
            return;
        }
        window.dispatchEvent(new CustomEvent('bjain:open-profile-section', {
            detail: { section: 'overview', userInitiated: true }
        }));
    };

    if (step === 'profile') {
        return (
            <div className="w-full max-w-3xl mx-auto py-4">
                <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
                    <div className="bg-gradient-to-r from-[#07261a] to-[#0e4730] p-6 text-white">
                        <span className="bg-[#fbbf24] text-[#07192d] text-[10px] font-extrabold uppercase px-3 py-1 rounded-full">
                            Step 2 of 2 • Plan "{purchasedPlanName}" Active
                        </span>
                        <h2 className="text-xl font-black mt-2 flex items-center gap-2">
                            <i className="fa-solid fa-id-card text-[#fbbf24]"></i> Complete Your Reader Profile
                        </h2>
                        <p className="text-xs text-emerald-100 mt-1">
                            Apni profile details save karein aur turant apni book padhna shuru karein.
                        </p>
                    </div>

                    <form onSubmit={handleSaveProfile} className="p-6 md:p-8 space-y-5 text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={profile.custName}
                                    onChange={e => setProfile({ ...profile, custName: e.target.value })}
                                    placeholder="Enter Full Name"
                                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 font-bold outline-none focus:border-[#0b5d3b]"
                                />
                            </div>
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Mobile Number *</label>
                                <input
                                    type="text"
                                    required
                                    value={profile.mobileNo}
                                    onChange={e => setProfile({ ...profile, mobileNo: e.target.value })}
                                    placeholder="Enter 10-digit Mobile No."
                                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 font-bold outline-none focus:border-[#0b5d3b]"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="font-bold text-slate-700 block mb-1">Address Line 1 *</label>
                            <input
                                type="text"
                                required
                                value={profile.address1}
                                onChange={e => setProfile({ ...profile, address1: e.target.value })}
                                placeholder="House / Flat No., Building, Street"
                                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 outline-none focus:border-[#0b5d3b]"
                            />
                        </div>

                        <div>
                            <label className="font-bold text-slate-700 block mb-1">Address Line 2 (Optional)</label>
                            <input
                                type="text"
                                value={profile.address2 || ''}
                                onChange={e => setProfile({ ...profile, address2: e.target.value })}
                                placeholder="Area, Locality, Sector"
                                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 outline-none focus:border-[#0b5d3b]"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Country *</label>
                                <input
                                    type="text"
                                    required
                                    value={profile.country}
                                    onChange={e => setProfile({ ...profile, country: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 font-bold outline-none bg-gray-50"
                                />
                            </div>
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">State *</label>
                                <input
                                    type="text"
                                    required
                                    value={profile.state}
                                    onChange={e => setProfile({ ...profile, state: e.target.value })}
                                    placeholder="State"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-[#0b5d3b]"
                                />
                            </div>
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Postal Code *</label>
                                <input
                                    type="text"
                                    required
                                    value={profile.postalCode}
                                    onChange={e => setProfile({ ...profile, postalCode: e.target.value })}
                                    placeholder="Pincode"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 font-mono outline-none focus:border-[#0b5d3b]"
                                />
                            </div>
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Landmark (Optional)</label>
                                <input
                                    type="text"
                                    value={profile.landmark || ''}
                                    onChange={e => setProfile({ ...profile, landmark: e.target.value })}
                                    placeholder="Nearby Landmark"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-[#0b5d3b]"
                                />
                            </div>
                        </div>

                        <div className="pt-4 border-t flex justify-end">
                            <button
                                type="submit"
                                disabled={isSavingProfile}
                                className="bg-[#0b5d3b] hover:bg-[#094a2f] text-white font-extrabold px-8 py-3 rounded-xl text-xs shadow-lg transition cursor-pointer flex items-center gap-2">
                                <i className="fa-solid fa-book-open"></i>
                                {isSavingProfile ? 'Saving Profile...' : 'Save Profile & Open Book'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    const q = searchQuery.trim().toLowerCase();

    const normalizedPlans = (plans || []).map((plan, idx) => {
        const pId = plan.id || plan.Id || `plan-${idx}`;
        const pName = plan.planName || plan.PlanName || plan.name || `Plan ${idx + 1}`;
        const pDesc = plan.description || plan.Description || '';
        const pPrice = Number(plan.priceIncludingTax ?? plan.PriceIncludingTax ?? 0);
        const isFree = pPrice <= 0 || pName.toLowerCase().includes('free');
        const pPeriod = plan.billingPeriod || plan.BillingPeriod || 'Yearly';
        const pDays = plan.validityInDays || plan.ValidityInDays || 365;
        const books = resolvePlanBooks(plan, catalogBooks);

        const filteredBooks = q
            ? books.filter(b =>
                String(b.title || '').toLowerCase().includes(q) ||
                String(b.author || '').toLowerCase().includes(q)
            )
            : books;

        const isActivePlan = Boolean(
            isFree ||
            (activePlanInfo?.hasActivePlan &&
                String(activePlanInfo?.planName || '').toLowerCase() === pName.toLowerCase())
        );

        return {
            raw: plan,
            id: pId,
            name: pName,
            description: pDesc,
            price: pPrice,
            isFree,
            period: pPeriod,
            days: pDays,
            books,
            filteredBooks,
            isActivePlan
        };
    });

    const freePlan = normalizedPlans.find(p => p.isFree);
    const paidPlans = normalizedPlans.filter(p => !p.isFree);

    const showFree = tierFilter === 'all' || tierFilter === 'free';
    const showPaid = tierFilter === 'all' || tierFilter === 'paid';

    const statusText = activePlanInfo?.hasActivePlan
        ? `${activePlanInfo.planName || 'Active Plan'} • Active`
        : '365 Days • Active';

    return (
        <div className="w-full min-h-screen bg-[#f6f8f7] text-slate-900 px-3 sm:px-6 lg:px-8 py-5 space-y-4">
            {/* Top Header */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wide border border-slate-200">
                        <span>👑</span>
                        <span>HOMEOPATHY DIGITAL MEMBERSHIP</span>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                        Unlock Your Digital Library
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600">
                        {pendingBook
                            ? `"${pendingBook.itemName || pendingBook.ItemName}" ke liye Free Starter auto-active hai; full access ke liye Paid Plan lein.`
                            : 'Free Starter activates automatically on login. Upgrade to the Paid Plan to unlock the complete library.'}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs leading-tight">
                        <span className="text-[10px] font-semibold text-slate-500 block">Current Plan Status:</span>
                        <span className="font-bold text-[#0b5d3b]">{statusText}</span>
                    </div>
                    <button
                        type="button"
                        onClick={handleBackAction}
                        className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold cursor-pointer transition"
                    >
                        ← Back to Profile
                    </button>
                </div>
            </div>

            {/* Filter Pills & Search */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                        { key: 'all', label: `All Plans (${normalizedPlans.length})` },
                        { key: 'free', label: 'Free Starter' },
                        { key: 'paid', label: 'Paid Plans' }
                    ].map(tab => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setTierFilter(tab.key)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${tierFilter === tab.key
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
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search book or author in plans..."
                    className="w-full sm:w-80 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0b5d3b]"
                />
            </div>

            {loading ? (
                <div className="rounded-2xl bg-white border border-slate-200 py-12 text-center text-sm font-bold text-slate-500">
                    Loading Subscription Plans...
                </div>
            ) : (
                <>
                    {/* Compact Free Starter Strip */}
                    {showFree && freePlan && (
                        <div className="rounded-2xl bg-white border border-slate-200/90 px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#0b5d3b] text-[11px] font-extrabold border border-emerald-200 shrink-0">
                                    FREE STARTER • ₹0
                                </span>
                                <div className="min-w-0">
                                    <div className="text-sm font-bold text-slate-900 truncate">{freePlan.name}</div>
                                    <div className="text-xs text-slate-500 truncate">
                                        {freePlan.description || `Complimentary starter plan with ${freePlan.books.length} books included`}
                                    </div>
                                </div>
                            </div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-[#0b5d3b] border border-emerald-200 text-xs font-bold shrink-0">
                                ✓ Active on Account
                            </span>
                        </div>
                    )}

                    {/* Paid Plans Hero Cards (All Books Visible, No Price on Books, No Limit Cards) */}
                    {showPaid && paidPlans.length > 0 && (
                        <div className="space-y-4">
                            {paidPlans.map(pl => {
                                const booksToRender = pl.filteredBooks;
                                return (
                                    <section
                                        key={pl.id}
                                        className="rounded-2xl bg-white border-2 border-[#0b5d3b]/80 overflow-hidden"
                                    >
                                        <div className="p-5 sm:p-6 bg-gradient-to-r from-[#07261a] to-[#0e4730] text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="px-2.5 py-0.5 rounded-md bg-white/15 text-[10px] font-bold uppercase tracking-wide">
                                                        {pl.period}
                                                    </span>
                                                    <span className="px-2.5 py-0.5 rounded-md bg-[#fbbf24] text-[#07192d] text-[10px] font-extrabold uppercase">
                                                        ★ Recommended Premium Plan
                                                    </span>
                                                </div>
                                                <h2 className="text-xl sm:text-2xl font-extrabold">{pl.name}</h2>
                                                <p className="text-xs sm:text-sm text-emerald-100/90">
                                                    {pl.description || 'Digital library access plan with curated homeopathy editions'}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-4 shrink-0">
                                                <div className="text-left lg:text-right leading-tight">
                                                    <div className="text-2xl sm:text-3xl font-extrabold text-[#fbbf24]">
                                                        ₹{pl.price}
                                                    </div>
                                                    <div className="text-[10px] text-emerald-100/80">Incl. Tax</div>
                                                </div>

                                                {pl.isActivePlan ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => triggerToast && triggerToast(`${pl.name} is active on your account.`)}
                                                        className="px-4 py-2.5 rounded-xl bg-emerald-100 text-[#07261a] text-xs sm:text-sm font-extrabold cursor-pointer"
                                                    >
                                                        ✓ Active Plan
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={purchasingId === pl.id}
                                                        onClick={() => handleSubscribeNow(pl.raw)}
                                                        className="px-5 py-2.5 rounded-xl bg-[#fbbf24] hover:bg-[#f59e0b] disabled:opacity-50 text-[#07192d] text-xs sm:text-sm font-extrabold cursor-pointer transition"
                                                    >
                                                        {purchasingId === pl.id ? 'Activating...' : `⚡ Subscribe Now • ₹${pl.price}`}
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        <div className="p-5 sm:p-6 space-y-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <h3 className="text-sm font-extrabold text-slate-900">
                                                    Included Books ({booksToRender.length})
                                                </h3>
                                                <span className="text-xs font-semibold text-[#0b5d3b]">
                                                    Standard E-Book Reading Mode Included
                                                </span>
                                            </div>

                                            {booksToRender.length === 0 ? (
                                                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                                                    No matching books found.
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-2.5">
                                                    {booksToRender.map((bk, bIdx) => (
                                                        <div
                                                            key={bk.id || bIdx}
                                                            className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white hover:border-[#0b5d3b]/50 p-2.5 transition"
                                                        >
                                                            <img
                                                                src={bk.cover}
                                                                alt={bk.title}
                                                                onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                                                className="w-9 h-12 object-cover rounded border border-slate-200 bg-slate-50 shrink-0"
                                                            />
                                                            <div className="min-w-0 leading-tight">
                                                                <div className="text-[11px] font-bold text-slate-900 line-clamp-2" title={bk.title}>
                                                                    {bk.title}
                                                                </div>
                                                                <div className="text-[10px] text-slate-500 truncate mt-0.5" title={bk.author}>
                                                                    by {bk.author}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
                                                <span className="text-[#0b5d3b]">●</span>
                                                <span>Standard E-Book Reading Mode Included</span>
                                            </div>
                                        </div>
                                    </section>
                                );
                            })}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

window.UserPlansPage = UserPlansPage;