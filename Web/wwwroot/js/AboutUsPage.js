(() => {
    if (!window.React) {
        console.error('BJainRxAboutPage: React is not loaded.');
        return;
    }

    const { useState } = window.React;

    const FALLBACK_IMAGE = '/images/default-cover.png';
    const BANNER_BOOK_IMAGE = '/images/PHARMACEUTICALS.jpg';

    const SEGMENTS = [
        {
            id: 'homeopathy',
            title: 'Homeopathy Segment',
            summary:
                'Dr PN Jain started preparing notes of Homeopathic Literature for students as an extra income in early 1960s. He found his passion in Homeopathic Books and so founded B. Jain Publishers in 1966 with an aim to be the leading publisher of Homeopathic books in the world. The company later started its own Journal which was read by almost all the homeopaths.',
            details:
                'The family soon diversified in the printing business to meet the growing demand for books. Due to the low pricing model, students and distributors from various countries started importing BJAIN Homeopathic books to service customers in their countries. BJAIN became a household name in Homeopathy and further ventured into digital products with collaboration on Homeopathic software, online learning courses, and clinical education.',
            image: '/images/PHARMACEUTICALS.jpg',
            imageAlt: 'Homeopathy Segment'
        },
        {
            id: 'children',
            title: 'Children Segment',
            summary:
                'With specialisation in homeopathy books, BJAIN created a name in the publishing industry and a lot of new opportunities opened in the publishing world. BJAIN published books in various genres, however received great success in Children Books, publishing titles across multiple languages and wide global markets alongside games and puzzles.',
            details:
                'The group expanded children publishing and activity lines to offer engaging educational books, games, and learning kits for young readers and families.',
            image: '/images/TOYS-_-GAMES.jpg',
            imageAlt: 'Children Segment'
        },
        {
            id: 'handicrafts',
            title: 'Handicrafts Segment',
            summary:
                'The exposure BJAIN got in Europe because of homeopathy also created various opportunities to promote works of India. BJAIN works with wholesalers and stores across international markets to serve needs of handicrafts and wellness-inspired offerings.',
            details:
                'Built around artisan craftsmanship and curated products, connecting traditional Indian makers with global retail and wellness partners.',
            image: '/images/HANDICRAFTS.jpg',
            imageAlt: 'Handicrafts Segment'
        }
    ];

    const MILESTONES = [
        {
            year: '1966',
            title: 'B. Jain Publisher founded by Dr Prem Nath Jain to publish homeopathic books',
            image: '/images/1966.jpg',
            isPortrait: true
        },
        {
            year: '1980',
            title: 'Homeopathic Heritage — homeopathic journal launched',
            image: '/images/1980.jpg'
        },
        {
            year: '1984',
            title: 'Started publishing operations in Mexico',
            image: '/images/1984.jpg'
        },
        {
            year: '1991',
            title: 'Forged partnership for distribution of homeopathic software',
            image: '/images/1991.jpg'
        },
        {
            year: '1996',
            title: 'Started Handicraft Division with export of traditional crafts',
            image: '/images/1996.jpg'
        },
        {
            year: '2000',
            title: 'Started a charitable homeopathic hospital under BJAIN Trust',
            image: '/images/2000.jpg',
            isPortrait: true
        },
        {
            year: '2008',
            title: 'Children Books Division launched with a wide range of titles',
            image: '/images/2008.jpg'
        },
        {
            year: '2010',
            title: 'Started manufacturing of homeopathic quality medicines and cosmetics',
            image: '/images/2010.jpg'
        },
        {
            year: '2016',
            title: 'Homeopathy 360 digital knowledge portal launched',
            image: '/images/2016.jpg'
        },
        {
            year: '2018',
            title: 'Started The Homeopathic Academy with the aim to offer quality education online',
            image: '/images/2018.jpg'
        },
        {
            year: '2019',
            title: 'Created a dedicated IT & digital division — BJAIN Tech',
            image: '/images/2019.jpg'
        },
        {
            year: '2020',
            title: 'Expanded games and puzzles range at international exhibitions',
            image: '/images/2020.jpg'
        }
    ];

    const LEADERS = [
        {
            id: 'dr-pn-jain',
            name: 'Dr PN Jain',
            role: 'FOUNDER',
            image: '/images/Dr.-Prem-Nath-Jain.jpg',
            shortBio:
                'Dr Prem Nath Jain was a self made man, a visionary, a karma yogi, a leader and a driving force behind B. Jain Group. B. Jain has become a global brand in Homeopathy & Publishing due to his determination and hard work.',
            fullBio: [
                'Dr Prem Nath Jain was a self made man, a visionary, a karma yogi, a leader and a driving force behind B. Jain Group. B. Jain has become a global brand in Homeopathy & Publishing due to his determination and hard work.',
                'In his early years of career he worked in New Delhi and took up notes and lecture sheets for homeopathic students, which soon became a full time mission working with doctors and professors to bring out their knowledge in the form of books. He collaborated with organisations for distribution, organised events to facilitate doctors, and was committed to bringing quality homeopathic literature at accessible prices alongside a printing facility in the 1990s.',
                'He believed in giving back to society and created a charitable hospital for treating the underprivileged, dedicating his later years to running the hospital.'
            ]
        },
        {
            id: 'mr-kuldeep-jain',
            name: 'Mr Kuldeep Jain',
            role: 'CHAIRMAN, B. JAIN GROUP',
            image: '/images/Kuldeep-Jain.jpg',
            shortBio:
                'Mr Kuldeep Jain is the chairman of B. Jain Group and it is under his tenure and with his farsighted vision the publishing company expanded into various industrial sectors including Pharmaceuticals, Handicrafts and Information Technology.',
            fullBio: [
                'Mr Kuldeep Jain is the chairman of B. Jain Group and it is under his tenure and with his farsighted vision the publishing company expanded into various industrial sectors including Pharmaceuticals, Handicrafts and Information Technology.',
                'Guided by long-term institutional building and operational discipline, his leadership helped strengthen international presence, modern infrastructure, and multi-vertical growth across the group.'
            ]
        },
        {
            id: 'mr-ashok-jain',
            name: 'Mr Ashok Jain',
            role: 'EXECUTIVE DIRECTOR',
            image: '/images/Ashok-Jain.jpg',
            shortBio:
                'Ashok Jain has a strong financial and legal grounding. A humble man at heart, he has been a pillar of the group in ensuring sound financial and legal governance so the company stays on the right path.',
            fullBio: [
                'Ashok Jain has a strong financial and legal grounding. A humble man at heart, he has been a pillar of the group in ensuring sound financial and legal governance so the company stays on the right path.',
                'His steady oversight supports sustainable expansion, compliance, and long-term stability across B. Jain enterprises.'
            ]
        },
        {
            id: 'mr-nishant-jain',
            name: 'Mr Nishant Jain',
            role: 'MANAGING DIRECTOR, B JAIN PHARMACEUTICALS',
            image: '/images/Nishant-Jain.jpg',
            shortBio:
                'Nishant Jain earned his Masters in Business Administration and joined the family business at a young age, leading pharmaceutical operations and quality growth.',
            fullBio: [
                'Nishant Jain earned his Masters in Business Administration and joined the family business at a young age, leading pharmaceutical operations and quality growth.',
                'He focuses on quality standards, distribution reach, and dependable healthcare formulations for practitioners and patients.'
            ]
        },
        {
            id: 'mr-manish-jain',
            name: 'Mr Manish Jain',
            role: 'DIRECTOR, BJAIN PUBLISHERS',
            image: '/images/Manish-jain.jpg',
            shortBio:
                'Manish Jain has been deeply involved in the growth of publishing homeopathic books, connecting with homeopathic stalwarts and bringing their work to readers.',
            fullBio: [
                'Manish Jain has been deeply involved in the growth of publishing homeopathic books, connecting with homeopathic stalwarts and bringing their work to readers.',
                'His work bridges classical homeopathic authors, academic editions, and modern readers across print and digital formats.'
            ]
        },
        {
            id: 'mr-nitin-jain',
            name: 'Mr Nitin Jain',
            role: 'EXECUTIVE DIRECTOR',
            image: '/images/Nitin-jain.jpg',
            shortBio:
                'Nitin Jain earned his masters in business administration and joined the family business early, diversifying publishing into broader genres and expanding distribution across international markets.',
            fullBio: [
                'Nitin Jain earned his masters in business administration and joined the family business early, diversifying publishing into broader genres and expanding distribution across international markets.',
                'He has played a key role in opening new global channels and introducing diverse subject categories alongside homeopathy.'
            ]
        }
    ];

    const BRAND_STRIP = [
        { name: 'BJAIN', styleClass: 'font-black tracking-tight text-base' },
        { name: 'Homeopathic Academy', styleClass: 'font-semibold italic text-xs' },
        { name: 'Homeopathy 360', styleClass: 'font-bold tracking-tight text-xs' },
        { name: 'RadarOpus', styleClass: 'font-semibold text-xs' },
        { name: 'PEGASUS', styleClass: 'font-extrabold tracking-widest text-xs uppercase' }
    ];

    const LIBRARY_PILLARS = [
        {
            icon: 'fa-book-open-reader',
            title: 'Digital Homeopathic Bookshelf',
            desc: 'Access curated homeopathic literature, academic titles, and reference editions seamlessly across devices.'
        },
        {
            icon: 'fa-layer-group',
            title: 'Flexible Plans & Bundles',
            desc: 'Choose subscription plans, bundles, or individual titles designed for students, researchers, and clinicians.'
        },
        {
            icon: 'fa-shield-halved',
            title: 'Protected Reader Experience',
            desc: 'Built for reliable digital reading with account-linked access, subscription controls, and clear billing.'
        }
    ];

    function BJainRxAboutPage({ onBackHome, onExploreLibrary }) {
        const [expandedSegments, setExpandedSegments] = useState({ homeopathy: true });
        const [selectedLeader, setSelectedLeader] = useState(null);
        const [activeTabSegment, setActiveTabSegment] = useState('all');

        const toggleSegment = (id) => {
            setExpandedSegments((prev) => ({
                ...prev,
                [id]: !prev[id]
            }));
        };

        const openLeaderDetail = (leader) => {
            setSelectedLeader(leader);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        const closeLeaderDetail = () => {
            setSelectedLeader(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        const handleBack = () => {
            if (selectedLeader) {
                closeLeaderDetail();
                return;
            }
            if (typeof onBackHome === 'function') {
                onBackHome();
            } else if (window.history.length > 1) {
                window.history.back();
            }
        };

        const visibleSegments =
            activeTabSegment === 'all'
                ? SEGMENTS
                : SEGMENTS.filter((s) => s.id === activeTabSegment);

        if (selectedLeader) {
            return (
                <div className="w-full min-h-[calc(100vh-110px)] bg-slate-50 py-8 px-4 sm:px-8 lg:px-14">
                    <div className="max-w-5xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs space-y-8">
                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                            <button
                                type="button"
                                onClick={closeLeaderDetail}
                                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
                            >
                                ← Back to About Us
                            </button>
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                                Leadership Profile
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                            <div className="md:col-span-7 space-y-3">
                                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                                    {selectedLeader.name}
                                </h1>
                                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                                    {selectedLeader.role}
                                </div>

                                <div className="pt-2 space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                                    {selectedLeader.fullBio.map((para, idx) => (
                                        <p key={idx}>{para}</p>
                                    ))}
                                </div>
                            </div>

                            <div className="md:col-span-5">
                                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                                    <img
                                        src={selectedLeader.image}
                                        alt={selectedLeader.name}
                                        onError={(e) => {
                                            e.currentTarget.onerror = null;
                                            e.currentTarget.src = FALLBACK_IMAGE;
                                        }}
                                        className="w-full h-72 sm:h-80 object-cover object-top block"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-around gap-6 text-slate-400 select-none">
                            {BRAND_STRIP.map((b) => (
                                <span key={b.name} className={b.styleClass}>
                                    {b.name}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div className="w-full min-h-[calc(100vh-110px)] bg-slate-50 text-slate-800 pb-12">
                {/* Editorial Book-Themed Banner */}
                <div className="bg-[#0B1325] text-white border-b border-slate-800">
                    <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        <div className="lg:col-span-7 space-y-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
                                    Since 1966 • B. Jain Group
                                </span>
                                <span className="px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 text-[11px] font-bold uppercase tracking-wider">
                                    BJainRx Digital Library
                                </span>
                            </div>

                            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                                Heritage in Homeopathic Publishing, Evolving into <span className="text-emerald-400">BJainRx Library</span>
                            </h1>

                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                                From foundational homeopathic literature in the 1960s to a modern digital reading platform, B. Jain connects classical scholarship with today&apos;s students, educators, and practitioners.
                            </p>

                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                {typeof onExploreLibrary === 'function' && (
                                    <button
                                        type="button"
                                        onClick={onExploreLibrary}
                                        className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold transition cursor-pointer"
                                    >
                                        Explore BJainRx Library →
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={handleBack}
                                    className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition cursor-pointer"
                                >
                                    ← Back
                                </button>
                            </div>
                        </div>

                        <div className="lg:col-span-5">
                            <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-slate-900 shadow-lg">
                                <img
                                    src={BANNER_BOOK_IMAGE}
                                    alt="Homeopathic Books and BJainRx Digital Library"
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = FALLBACK_IMAGE;
                                    }}
                                    className="w-full h-52 sm:h-64 object-cover block opacity-85"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1325] via-[#0B1325]/35 to-transparent flex items-end p-4 sm:p-5">
                                    <div>
                                        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                                            Digital Knowledge &amp; eBooks
                                        </div>
                                        <div className="text-sm sm:text-base font-bold text-white mt-0.5">
                                            Classical Homeopathy • Structured Digital Access
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 pt-8 space-y-12">
                    {/* Introduction */}
                    <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-3">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                            Our Story &amp; Vision
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Introduction</h2>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            B. Jain is an established publishing and healthcare knowledge group with diverse verticals across literature, education, digital tools, and wellness. Built on decades of experience, the organization serves students, practitioners, and readers with reliable homeopathic resources.
                        </p>
                    </section>

                    {/* BJainRx Library Section */}
                    <section className="bg-gradient-to-br from-emerald-50/90 via-white to-slate-50 rounded-2xl border border-emerald-200/80 p-6 sm:p-8 shadow-2xs space-y-6">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                            <div className="space-y-1.5 max-w-3xl">
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                                    Now Building • BJainRx Digital Library
                                </span>
                                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                                    BJainRx Library — Modern Digital Access for Homeopathic Literature
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                    BJainRx Library brings B. Jain&apos;s trusted homeopathic books and academic publications into a clean, responsive digital workspace—making study, quick clinical reference, and plan management simpler for readers everywhere.
                                </p>
                            </div>

                            {typeof onExploreLibrary === 'function' && (
                                <button
                                    type="button"
                                    onClick={onExploreLibrary}
                                    className="self-start md:self-center shrink-0 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                                >
                                    Open Library
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {LIBRARY_PILLARS.map((item) => (
                                <div
                                    key={item.title}
                                    className="bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 space-y-2"
                                >
                                    <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-sm">
                                        <i className={`fa-solid ${item.icon}`}></i>
                                    </div>
                                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                                    <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Segments with Filter Pills */}
                    <section className="space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Core Verticals
                                </div>
                                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                                    Business Segments
                                </h2>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {[
                                    { id: 'all', label: 'All Segments' },
                                    { id: 'homeopathy', label: 'Homeopathy' },
                                    { id: 'children', label: 'Children' },
                                    { id: 'handicrafts', label: 'Handicrafts' }
                                ].map((tab) => {
                                    const active = activeTabSegment === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setActiveTabSegment(tab.id)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${active
                                                    ? 'bg-slate-900 text-white'
                                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                                                }`}
                                        >
                                            {tab.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-6">
                            {visibleSegments.map((seg) => {
                                const isExpanded = Boolean(expandedSegments[seg.id]);

                                return (
                                    <div
                                        key={seg.id}
                                        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                                    >
                                        <div className="md:col-span-4">
                                            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-48 sm:h-52">
                                                <img
                                                    src={seg.image}
                                                    alt={seg.imageAlt}
                                                    onError={(e) => {
                                                        e.currentTarget.onerror = null;
                                                        e.currentTarget.src = FALLBACK_IMAGE;
                                                    }}
                                                    className="w-full h-full object-cover block"
                                                />
                                            </div>
                                        </div>

                                        <div className="md:col-span-8 space-y-2.5">
                                            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                                                {seg.title}
                                            </h3>
                                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                                {seg.summary}
                                            </p>
                                            {isExpanded && (
                                                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                                    {seg.details}
                                                </p>
                                            )}
                                            <div className="pt-1">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleSegment(seg.id)}
                                                    className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                                                >
                                                    {isExpanded ? 'Read Less ▲' : 'Read More ▼'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Milestone Cards Grid */}
                    <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-6">
                        <div className="text-center space-y-1">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                                Journey Through Decades
                            </div>
                            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                                Milestone
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                            {MILESTONES.map((m) => (
                                <div
                                    key={m.year}
                                    className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden flex flex-col"
                                >
                                    <div className="relative h-40 sm:h-44 bg-slate-200 overflow-hidden">
                                        <img
                                            src={m.image}
                                            alt={m.title}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = FALLBACK_IMAGE;
                                            }}
                                            className={`w-full h-full object-cover block ${m.isPortrait ? 'object-top' : 'object-center'
                                                }`}
                                        />
                                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-slate-900/90 text-emerald-300 text-[11px] font-extrabold">
                                            {m.year}
                                        </span>
                                    </div>
                                    <div className="p-3.5 flex-1 flex items-start">
                                        <p className="text-xs text-slate-700 leading-relaxed">
                                            {m.title}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Leadership Grid */}
                    <section className="space-y-6">
                        <div className="text-center space-y-1">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                Guiding The Organization
                            </div>
                            <h2 className="text-lg sm:text-2xl font-bold text-slate-900 uppercase tracking-wide">
                                LEADERSHIP
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {LEADERS.map((leader) => (
                                <div
                                    key={leader.id}
                                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between shadow-2xs"
                                >
                                    <div>
                                        <div className="relative h-60 bg-slate-200 overflow-hidden">
                                            <img
                                                src={leader.image}
                                                alt={leader.name}
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = FALLBACK_IMAGE;
                                                }}
                                                className="w-full h-full object-cover object-top block"
                                            />
                                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-3.5 text-white">
                                                <div className="text-sm font-bold leading-tight">
                                                    {leader.name}
                                                </div>
                                                <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-extrabold uppercase tracking-wider">
                                                    {leader.role}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="p-4">
                                            <p className="text-xs text-slate-600 leading-relaxed">
                                                {leader.shortBio}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="px-4 pb-4">
                                        <button
                                            type="button"
                                            onClick={() => openLeaderDetail(leader)}
                                            className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                                        >
                                            Read More
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Bottom Brand Strip */}
                    <div className="bg-white rounded-2xl border border-slate-200 px-6 py-5 flex flex-wrap items-center justify-around gap-6 text-slate-400 select-none">
                        {BRAND_STRIP.map((b) => (
                            <span key={b.name} className={b.styleClass}>
                                {b.name}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    window.BJainRxAboutPage = BJainRxAboutPage;
})();