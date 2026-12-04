const { useState, useEffect } = React;

const GLOBAL_COUNTRIES = [
    "India", "United States", "United Kingdom", "Canada", "Australia", "Germany",
    "Switzerland", "Brazil", "Argentina", "Mexico", "South Africa", "Nigeria",
    "Kenya", "Ghana", "Uganda", "Sri Lanka", "Nepal", "Bangladesh", "Pakistan",
    "United Arab Emirates", "Saudi Arabia", "Qatar", "Oman", "Kuwait", "Bahrain",
    "Singapore", "Malaysia", "Indonesia", "Thailand", "Philippines", "Japan",
    "China", "South Korea", "France", "Italy", "Spain", "Netherlands", "Belgium",
    "Sweden", "Norway", "Denmark", "Ireland", "Portugal", "Poland", "Russia",
    "Ukraine", "Turkey", "Egypt", "Morocco", "New Zealand", "Other"
];

const QUALIFICATION_OPTIONS = [
    "BHMS",
    "DHMS",
    "MD (Hom)",
    "Pursuing",
    "Other"
];

const AREA_OF_INTEREST_OPTIONS = [
    "Materia Medica",
    "Repertory",
    "Organon",
    "Therapeutics",
    "Clinical Books",
    "Other"
];

const USER_CATEGORY_OPTIONS = [
    "Homeopathy Student",
    "Homeopathic Practitioner",
    "Faculty / Teacher",
    "Researcher",
    "Author / Publisher",
    "Other"
];

function CustomerProfilePage({ initialProfile, onProfileSaved, onCancel }) {
    const normalizeInterests = (raw) => {
        if (Array.isArray(raw)) return raw;
        if (typeof raw === 'string' && raw.trim()) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed;
            } catch (_) { }
            return raw.split(',').map(s => s.trim()).filter(Boolean);
        }
        return [];
    };

    const [profile, setProfile] = useState({
        custName: initialProfile?.custName || initialProfile?.fullName || '',
        mobileNo: initialProfile?.mobileNo || initialProfile?.mobileNumber || '',
        country: initialProfile?.country || 'India',
        userCategory: initialProfile?.userCategory || 'Homeopathy Student',
        qualification: initialProfile?.qualification || '',
        institutionName: initialProfile?.institutionName || '',
        areasOfInterest: normalizeInterests(initialProfile?.areasOfInterest),
        address1: initialProfile?.address1 || '',
        address2: initialProfile?.address2 || '',
        state: initialProfile?.state || '',
        postalCode: initialProfile?.postalCode || '',
        landmark: initialProfile?.landmark || ''
    });

    const [isSaving, setIsSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    useEffect(() => {
        if (initialProfile) {
            setProfile(prev => ({
                ...prev,
                ...initialProfile,
                custName: initialProfile.custName || initialProfile.fullName || prev.custName,
                mobileNo: initialProfile.mobileNo || initialProfile.mobileNumber || prev.mobileNo,
                country: initialProfile.country || prev.country || 'India',
                userCategory: initialProfile.userCategory || prev.userCategory || 'Homeopathy Student',
                qualification: initialProfile.qualification !== undefined ? initialProfile.qualification : prev.qualification,
                institutionName: initialProfile.institutionName !== undefined ? initialProfile.institutionName : prev.institutionName,
                areasOfInterest: initialProfile.areasOfInterest !== undefined
                    ? normalizeInterests(initialProfile.areasOfInterest)
                    : prev.areasOfInterest
            }));
        }
    }, [initialProfile]);

    const toggleInterest = (item) => {
        setProfile(prev => {
            const exists = prev.areasOfInterest.includes(item);
            return {
                ...prev,
                areasOfInterest: exists
                    ? prev.areasOfInterest.filter(x => x !== item)
                    : [...prev.areasOfInterest, item]
            };
        });
    };

    const parseResponseSafe = async (res) => {
        const txt = await res.text();
        if (!txt || !txt.trim()) return {};
        try {
            return JSON.parse(txt);
        } catch (_) {
            return { message: `Server error (${res.status})` };
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setSuccessMsg('');

        if (!profile.custName.trim() || !profile.country.trim()) {
            setErrorMsg('Please enter your Full Name and select your Country.');
            return;
        }

        setIsSaving(true);
        try {
            const payload = {
                custName: profile.custName.trim(),
                mobileNo: (profile.mobileNo || '').trim(),
                country: profile.country.trim(),
                userCategory: profile.userCategory,
                qualification: profile.qualification || '',
                institutionName: (profile.institutionName || '').trim(),
                areasOfInterest: profile.areasOfInterest,
                address1: (profile.address1 || '').trim(),
                address2: (profile.address2 || '').trim(),
                state: (profile.state || '').trim(),
                postalCode: (profile.postalCode || '').trim(),
                landmark: (profile.landmark || '').trim()
            };

            const res = await fetch('/Reader/upsert-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await parseResponseSafe(res);
            if (res.ok && data.success !== false) {
                setSuccessMsg(data.message || 'Profile details saved successfully!');
                setTimeout(() => {
                    if (typeof onProfileSaved === 'function') onProfileSaved(data);
                    else window.location.href = '/';
                }, 800);
            } else {
                setErrorMsg(data.message || 'Unable to save profile details.');
            }
        } catch (err) {
            setErrorMsg('Network error: ' + err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleSkipForNow = () => {
        if (typeof onProfileSaved === 'function') onProfileSaved({ skipped: true });
        else if (typeof onCancel === 'function') onCancel();
    };

    return (
        <div className="w-full max-w-4xl mx-auto bg-[#F6FBF8] border border-[#D4E8DD] rounded-2xl p-6 md:p-8 shadow-sm text-[#102A22] my-6">
            <div className="border-b border-[#DCECE3] pb-4 mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-extrabold text-[#102A22] flex items-center gap-2">
                        <i className="fa-solid fa-user-graduate text-[#0F764A]"></i>
                        BJain Rx Digital — Reader Profile &amp; Interests
                    </h2>
                    <p className="text-xs text-[#5A786C] mt-1">
                        Qualification, institution, and areas of interest are optional and can be completed anytime.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleSkipForNow}
                        className="bg-white hover:bg-[#EAF5EF] text-[#143629] border border-[#CBE2D6] text-xs font-bold px-3.5 py-2 rounded-lg transition cursor-pointer">
                        Skip for Now
                    </button>
                    {typeof onCancel === 'function' && (
                        <button
                            type="button"
                            onClick={onCancel}
                            className="bg-white hover:bg-[#EAF5EF] text-[#143629] border border-[#CBE2D6] text-xs font-bold px-3.5 py-2 rounded-lg transition cursor-pointer">
                            Home
                        </button>
                    )}
                </div>
            </div>

            {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs font-bold mb-4">
                    {errorMsg}
                </div>
            )}

            {successMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-lg text-xs font-bold mb-4">
                    {successMsg}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                        <label className="font-bold text-[#244337] block mb-1.5">Full Name *</label>
                        <input
                            type="text"
                            required
                            value={profile.custName}
                            onChange={e => setProfile({ ...profile, custName: e.target.value })}
                            placeholder="e.g. Dr. Aarav Sharma"
                            className="w-full bg-white border border-[#C6DFD1] rounded-lg px-3.5 py-2.5 font-bold outline-none focus:border-[#0F764A] text-[#102A22]"
                        />
                    </div>

                    <div>
                        <label className="font-bold text-[#244337] block mb-1.5">
                            Mobile Number <span className="text-[#6E8B7F] font-normal">(Optional — International Code Supported)</span>
                        </label>
                        <input
                            type="text"
                            value={profile.mobileNo}
                            onChange={e => setProfile({ ...profile, mobileNo: e.target.value })}
                            placeholder="e.g. +91 9876543210 or +44 20 7946 0921"
                            className="w-full bg-white border border-[#C6DFD1] rounded-lg px-3.5 py-2.5 outline-none focus:border-[#0F764A] text-[#102A22]"
                        />
                    </div>

                    <div>
                        <label className="font-bold text-[#244337] block mb-1.5">Country *</label>
                        <select
                            required
                            value={profile.country}
                            onChange={e => setProfile({ ...profile, country: e.target.value })}
                            className="w-full bg-white border border-[#C6DFD1] rounded-lg px-3.5 py-2.5 font-bold outline-none focus:border-[#0F764A] text-[#102A22] cursor-pointer">
                            {GLOBAL_COUNTRIES.map(c => (
                                <option key={c} value={c}>{c}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="font-bold text-[#244337] block mb-1.5">I am a…</label>
                        <select
                            value={profile.userCategory}
                            onChange={e => setProfile({ ...profile, userCategory: e.target.value })}
                            className="w-full bg-white border border-[#C6DFD1] rounded-lg px-3.5 py-2.5 font-bold outline-none focus:border-[#0F764A] text-[#102A22] cursor-pointer">
                            {USER_CATEGORY_OPTIONS.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="bg-white border border-[#D7EAE0] rounded-xl p-5 space-y-5">
                    <div className="flex items-center justify-between border-b border-[#EBF5F0] pb-2.5">
                        <span className="font-extrabold text-[#0F764A] uppercase tracking-wider text-[11px]">
                            Optional Academic &amp; Clinical Profile
                        </span>
                        <span className="text-[11px] text-[#68867A]">Complete now or later</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="font-bold text-[#244337] block mb-1.5">Qualification (Optional)</label>
                            <select
                                value={profile.qualification}
                                onChange={e => setProfile({ ...profile, qualification: e.target.value })}
                                className="w-full bg-[#FAFDFB] border border-[#C6DFD1] rounded-lg px-3.5 py-2.5 outline-none focus:border-[#0F764A] text-[#102A22] cursor-pointer">
                                <option value="">Select Qualification (Optional)</option>
                                {QUALIFICATION_OPTIONS.map(q => (
                                    <option key={q} value={q}>{q}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="font-bold text-[#244337] block mb-1.5">College / University / Institution (Optional)</label>
                            <input
                                type="text"
                                value={profile.institutionName}
                                onChange={e => setProfile({ ...profile, institutionName: e.target.value })}
                                placeholder="e.g. National Homoeopathic Medical College"
                                className="w-full bg-[#FAFDFB] border border-[#C6DFD1] rounded-lg px-3.5 py-2.5 outline-none focus:border-[#0F764A] text-[#102A22]"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="font-bold text-[#244337] block mb-2">Areas of Interest (Optional)</label>
                        <div className="flex flex-wrap gap-2">
                            {AREA_OF_INTEREST_OPTIONS.map(topic => {
                                const selected = profile.areasOfInterest.includes(topic);
                                return (
                                    <button
                                        key={topic}
                                        type="button"
                                        onClick={() => toggleInterest(topic)}
                                        className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${selected
                                            ? 'bg-[#147A4E] text-white border-[#0F6E46]'
                                            : 'bg-[#F6FBF8] text-[#244337] border-[#C6DFD1] hover:bg-[#E7F4ED]'}`}>
                                        <i className={`fa-solid ${selected ? 'fa-check' : 'fa-plus'} text-[10px]`}></i>
                                        <span>{topic}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="pt-4 border-t border-[#DCECE3] flex flex-wrap items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={handleSkipForNow}
                        className="bg-white hover:bg-[#EAF5EF] text-[#143629] border border-[#CBE2D6] font-bold px-5 py-2.5 rounded-lg transition cursor-pointer text-xs">
                        Complete Later
                    </button>
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="bg-[#147A4E] hover:bg-[#0E5E3B] text-white font-bold px-7 py-2.5 rounded-lg transition cursor-pointer flex items-center gap-2 text-xs">
                        <i className="fa-solid fa-floppy-disk"></i>
                        <span>{isSaving ? 'Saving Profile...' : 'Save Profile & Continue'}</span>
                    </button>
                </div>
            </form>
        </div>
    );
}

window.CustomerProfilePage = CustomerProfilePage;