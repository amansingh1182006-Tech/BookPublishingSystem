(function () {
    const { useState } = React;

    function ContactUsPage({
        user,
        isAdmin = false,
        triggerToast,
        onRefreshMessages,
        onBackHome
    }) {
        const [contactForm, setContactForm] = useState({
            senderName: user?.fullName || '',
            emailAddress: user?.email || '',
            inquiryCategory: 'Reader Subscription Assistance',
            messageText: ''
        });
        const [sendingContact, setSendingContact] = useState(false);
        const [submittedSuccess, setSubmittedSuccess] = useState(false);

        const notify = (msg, type = 'success') => {
            if (typeof triggerToast === 'function') {
                triggerToast(msg, type);
            } else if (typeof window.__bjainrxTriggerToast === 'function') {
                window.__bjainrxTriggerToast(msg, type);
            }
        };

        const handleSubmit = async (e) => {
            e.preventDefault();

            if (
                !contactForm.senderName.trim() ||
                !contactForm.emailAddress.trim() ||
                !contactForm.messageText.trim()
            ) {
                notify('Please fill all required fields.', 'error');
                return;
            }

            setSendingContact(true);
            setSubmittedSuccess(false);

            try {
                const res = await fetch('/api/contactmessages', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        senderName: contactForm.senderName.trim(),
                        emailAddress: contactForm.emailAddress.trim(),
                        inquiryCategory: contactForm.inquiryCategory,
                        messageText: contactForm.messageText.trim()
                    })
                });

                const data = typeof window.safeJsonParse === 'function'
                    ? await window.safeJsonParse(res)
                    : await res.json();

                if (res.ok) {
                    setSubmittedSuccess(true);
                    notify(data.message || 'Message sent! Our support team will respond shortly.');
                    setContactForm(prev => ({
                        ...prev,
                        messageText: ''
                    }));
                    if (isAdmin && typeof onRefreshMessages === 'function') {
                        onRefreshMessages();
                    }
                } else {
                    notify(data.message || 'Failed to send message.', 'error');
                }
            } catch (err) {
                notify('Network error: ' + err.message, 'error');
            } finally {
                setSendingContact(false);
            }
        };

        return (
            <section className="w-full py-6 sm:py-10">
                <div className="max-w-6xl mx-auto space-y-6">
                    {/* Page Header */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-emeraldPrimary">
                                Support Desk
                            </span>
                            <h1 className="text-xl sm:text-2xl font-extrabold text-navyDark mt-0.5">
                                Contact Customer &amp; Reader Support
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                Subscription plans, book licenses, institutional access ya general help ke liye message bhejein.
                            </p>
                        </div>

                        {typeof onBackHome === 'function' && (
                            <button
                                type="button"
                                onClick={onBackHome}
                                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-2 cursor-pointer transition shrink-0 self-start sm:self-auto"
                            >
                                <i className="fa-solid fa-arrow-left"></i>
                                <span>Back to Home</span>
                            </button>
                        )}
                    </div>

                    {/* Content Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left Contact Info */}
                        <div className="lg:col-span-5 space-y-3">
                            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-start gap-3">
                                <div className="w-10 h-10 bg-emeraldLight text-emeraldPrimary rounded-xl flex items-center justify-center text-sm shrink-0">
                                    <i className="fa-solid fa-location-dot"></i>
                                </div>
                                <div className="text-xs leading-relaxed">
                                    <span className="font-bold text-navyDark block">Headquarters</span>
                                    <span className="text-slate-600">
                                        B. Jain Publishers (P) Ltd., D-157, Sector 63, Noida, U.P., India
                                    </span>
                                </div>
                            </div>

                            <a
                                href="mailto:support@bjainrx.com"
                                className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-emeraldPrimary transition flex items-start gap-3"
                            >
                                <div className="w-10 h-10 bg-emeraldLight text-emeraldPrimary rounded-xl flex items-center justify-center text-sm shrink-0">
                                    <i className="fa-solid fa-envelope"></i>
                                </div>
                                <div className="text-xs leading-relaxed">
                                    <span className="font-bold text-navyDark block">Email Support</span>
                                    <span className="text-slate-600">support@bjainrx.com | publisher@bjainrx.com</span>
                                </div>
                            </a>

                            <a
                                href="tel:+911204933333"
                                className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-emeraldPrimary transition flex items-start gap-3"
                            >
                                <div className="w-10 h-10 bg-emeraldLight text-emeraldPrimary rounded-xl flex items-center justify-center text-sm shrink-0">
                                    <i className="fa-solid fa-phone"></i>
                                </div>
                                <div className="text-xs leading-relaxed">
                                    <span className="font-bold text-navyDark block">Direct Helpline</span>
                                    <span className="text-slate-600">+91 120 493 3333 | Toll Free: 1800 11 1414</span>
                                </div>
                            </a>
                        </div>

                        {/* Right Form */}
                        <div className="lg:col-span-7 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
                            {submittedSuccess && (
                                <div className="mb-4 p-3.5 rounded-xl bg-emeraldLight border border-emeraldPrimary/30 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                                    <i className="fa-solid fa-circle-check text-emeraldPrimary"></i>
                                    <span>Aapka message submit ho gaya hai. Hamari team jald hi sampark karegi.</span>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="border-b border-slate-100 pb-3">
                                    <h2 className="font-bold text-navyDark text-base">Send us a Direct Message</h2>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Our support team typically responds within 24 working hours.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Your Name *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Dr. Sharma"
                                            value={contactForm.senderName}
                                            onChange={e => setContactForm({ ...contactForm, senderName: e.target.value })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emeraldPrimary transition"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Email Address *
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            placeholder="doctor@clinic.com"
                                            value={contactForm.emailAddress}
                                            onChange={e => setContactForm({ ...contactForm, emailAddress: e.target.value })}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emeraldPrimary transition"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Inquiry Category
                                    </label>
                                    <select
                                        value={contactForm.inquiryCategory}
                                        onChange={e => setContactForm({ ...contactForm, inquiryCategory: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emeraldPrimary transition"
                                    >
                                        <option value="Reader Subscription Assistance">Reader Subscription Assistance</option>
                                        <option value="Institutional & College Access">Institutional &amp; College Access</option>
                                        <option value="General Support">General Support</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Your Message *
                                    </label>
                                    <textarea
                                        rows="4"
                                        required
                                        placeholder="Describe how we can help you..."
                                        value={contactForm.messageText}
                                        onChange={e => setContactForm({ ...contactForm, messageText: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emeraldPrimary transition"
                                    ></textarea>
                                </div>

                                <button
                                    type="submit"
                                    disabled={sendingContact}
                                    className="w-full bg-emeraldPrimary hover:bg-emeraldHover text-white font-bold py-3 rounded-xl text-xs transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    <i className="fa-solid fa-paper-plane"></i>
                                    <span>{sendingContact ? 'Sending Message...' : 'Send Message'}</span>
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    window.ContactUsPage = ContactUsPage;
})();