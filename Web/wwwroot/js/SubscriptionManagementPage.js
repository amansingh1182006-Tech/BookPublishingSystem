(() => {
    const { useState, useEffect } = React;

    const formatINR = (num) => {
        const val = Number(num) || 0;
        return `₹${val.toLocaleString('en-IN', {
            minimumFractionDigits: Number.isInteger(val) ? 0 : 2,
            maximumFractionDigits: 2
        })}`;
    };

    const formatDateIN = (val) => {
        if (!val) return '—';
        const d = new Date(val);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    function SubscriptionManagementPage({
        user = {},
        triggerToast,
        onChangeOrUpgradePlan,
        onBackToStore
    }) {
        const userKey = (user?.email || 'guest').toLowerCase();
        const historyKey = `bjain_subscription_history_${userKey}`;
        const activeSubKey = `bjain_active_subscription_${userKey}`;

        const [activeSub, setActiveSub] = useState(null);
        const [paymentHistory, setPaymentHistory] = useState([]);

        const loadLocalSubState = () => {
            try {
                const rawActive = localStorage.getItem(activeSubKey);
                const rawHist = localStorage.getItem(historyKey);
                setActiveSub(rawActive ? JSON.parse(rawActive) : null);
                setPaymentHistory(rawHist ? JSON.parse(rawHist) : []);
            } catch (_) {
                setActiveSub(null);
                setPaymentHistory([]);
            }
        };

        useEffect(() => {
            loadLocalSubState();
        }, [userKey]);

        const handleCancelAutoRenewal = async () => {
            if (!activeSub) return;

            const updated = {
                ...activeSub,
                autoDebitEnabled: false,
                mandateStatus: 'CANCELLED BY USER'
            };

            try {
                const token = localStorage.getItem('sessionToken') || localStorage.getItem('token') || '';
                const headers = { 'Content-Type': 'application/json' };
                if (token) headers.Authorization = `Bearer ${token}`;

                await fetch('/api/subscription/cancel-auto-renewal', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({ transactionId: activeSub.transactionId })
                }).catch(() => null);
            } catch (_) { }

            try {
                localStorage.setItem(activeSubKey, JSON.stringify(updated));
                const nextHist = paymentHistory.map((item) =>
                    item.transactionId === activeSub.transactionId ? updated : item
                );
                localStorage.setItem(historyKey, JSON.stringify(nextHist));
                setActiveSub(updated);
                setPaymentHistory(nextHist);
            } catch (_) { }

            if (typeof triggerToast === 'function') {
                triggerToast('Automatic renewal has been cancelled. Your current period remains active.');
            }
        };

        return (
            <div className="w-full min-h-[calc(100vh-110px)] bg-[#F8FAF9] py-6 px-3 sm:px-6 lg:px-10">
                <div className="max-w-7xl mx-auto space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#00A884]">
                                Membership &amp; Billing Center
                            </span>
                            <h1 className="text-2xl sm:text-3xl font-black text-[#0B1325] mt-1">
                                Subscription Management
                            </h1>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {typeof onChangeOrUpgradePlan === 'function' && (
                                <button
                                    type="button"
                                    onClick={onChangeOrUpgradePlan}
                                    className="px-4 py-2.5 rounded-xl bg-[#00A884] hover:bg-[#008F70] text-white text-xs font-extrabold cursor-pointer"
                                >
                                    Change / Upgrade Plan
                                </button>
                            )}
                            {typeof onBackToStore === 'function' && (
                                <button
                                    type="button"
                                    onClick={onBackToStore}
                                    className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                                >
                                    ← Back
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <h2 className="text-base font-extrabold text-[#0B1325]">Current Subscription Plan</h2>
                            {activeSub && (
                                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
                                    {activeSub.subscriptionStatus || 'ACTIVE'}
                                </span>
                            )}
                        </div>

                        {activeSub ? (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-slate-500">Current Plan</div>
                                        <div className="font-black text-slate-900 text-sm mt-1">
                                            {activeSub.planName}
                                        </div>
                                        <div className="text-[11px] text-slate-500 mt-0.5">
                                            {activeSub.billingFrequency} • {formatINR(activeSub.totalPaid)}
                                        </div>
                                    </div>

                                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-slate-500">Subscription Start Date</div>
                                        <div className="font-black text-slate-900 text-sm mt-1">
                                            {formatDateIN(activeSub.startDate)}
                                        </div>
                                    </div>

                                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-slate-500">Next Renewal Date</div>
                                        <div className="font-black text-slate-900 text-sm mt-1">
                                            {activeSub.autoDebitEnabled
                                                ? formatDateIN(activeSub.nextRenewalDate)
                                                : 'Auto-Renewal Cancelled'}
                                        </div>
                                    </div>

                                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-slate-500">Auto-Renewal Status</div>
                                        <div
                                            className={`font-black text-sm mt-1 ${activeSub.autoDebitEnabled ? 'text-[#00A884]' : 'text-amber-700'
                                                }`}
                                        >
                                            {activeSub.autoDebitEnabled ? 'ENABLED' : 'CANCELLED / OFF'}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                                    <div className="text-xs text-slate-500">
                                        Saved Payment Method:{' '}
                                        <strong className="text-slate-800">
                                            {activeSub.savedPaymentMethod
                                                ? activeSub.paymentMethodSummary
                                                : 'Not Saved'}
                                        </strong>
                                    </div>

                                    {activeSub.autoDebitEnabled && (
                                        <button
                                            type="button"
                                            onClick={handleCancelAutoRenewal}
                                            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
                                        >
                                            Cancel Auto-Renewal
                                        </button>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
                                <span>No active recurring subscription found yet.</span>
                                {typeof onChangeOrUpgradePlan === 'function' && (
                                    <button
                                        type="button"
                                        onClick={onChangeOrUpgradePlan}
                                        className="px-4 py-2 rounded-xl bg-[#00A884] text-white font-extrabold cursor-pointer"
                                    >
                                        Select Plan
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                        <h2 className="text-base font-extrabold text-[#0B1325]">Payment History</h2>

                        {paymentHistory.length > 0 ? (
                            <div className="overflow-x-auto border border-slate-200 rounded-xl">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead className="bg-slate-100 text-slate-700 uppercase font-extrabold">
                                        <tr>
                                            <th className="p-3">Txn ID</th>
                                            <th className="p-3">Plan</th>
                                            <th className="p-3">Billing</th>
                                            <th className="p-3">Amount Paid</th>
                                            <th className="p-3">Payment Status</th>
                                            <th className="p-3">Mandate</th>
                                            <th className="p-3">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {paymentHistory.map((row, idx) => (
                                            <tr key={row.transactionId || idx} className="bg-white">
                                                <td className="p-3 font-mono font-bold text-indigo-700">
                                                    {row.transactionId}
                                                </td>
                                                <td className="p-3 font-bold text-slate-900">{row.planName}</td>
                                                <td className="p-3">{row.billingFrequency}</td>
                                                <td className="p-3 font-black text-slate-900">
                                                    {formatINR(row.totalPaid)}
                                                </td>
                                                <td className="p-3 font-bold">{row.paymentStatus}</td>
                                                <td className="p-3 text-slate-600">{row.mandateStatus}</td>
                                                <td className="p-3 text-slate-500">{formatDateIN(row.createdAt)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-500">No subscription transactions recorded yet.</p>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    window.SubscriptionManagementPage = SubscriptionManagementPage;
})();