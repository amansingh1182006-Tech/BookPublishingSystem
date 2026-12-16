(() => {
    const { useState, useEffect, useMemo, useRef } = React;

    const GST_RATE = 0.18;

    const isGuidLike = (val) =>
        typeof val === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());

    const loadRazorpaySdk = () =>
        new Promise((resolve) => {
            if (window.Razorpay) return resolve(true);
            const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
            if (existing) {
                existing.addEventListener('load', () => resolve(true), { once: true });
                existing.addEventListener('error', () => resolve(false), { once: true });
                return;
            }
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.async = true;
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });

    const pickValidPrice = (...candidates) => {
        for (const c of candidates) {
            if (c === null || c === undefined || c === '') continue;
            const cleaned = typeof c === 'string' ? Number(c.replace(/[^0-9.-]/g, '')) : Number(c);
            if (!Number.isNaN(cleaned) && Number.isFinite(cleaned) && cleaned > 0) {
                return cleaned;
            }
        }
        return 0;
    };

    const normalizePlanItem = (plan, idx = 0) => {
        const raw = plan?.raw || plan || {};
        const id =
            raw.bundleId ||
            raw.BundleId ||
            raw.bookId ||
            raw.BookId ||
            raw.id ||
            raw.planId ||
            raw.PlanId ||
            plan?.id ||
            `plan-${idx}`;

        const rawTitle =
            plan?.planName ||
            plan?.name ||
            raw.bundleName ||
            raw.BundleName ||
            raw.itemName ||
            raw.ItemName ||
            raw.title ||
            raw.Title ||
            raw.planName ||
            raw.PlanName ||
            `Subscription Plan ${idx + 1}`;

        const name = String(rawTitle).trim() || `Subscription Plan ${idx + 1}`;

        const resolvedPrice = pickValidPrice(
            plan?.price,
            plan?.Price,
            plan?.amount,
            plan?.Amount,
            raw.bundlePrice,
            raw.BundlePrice,
            raw.finalPrice,
            raw.FinalPrice,
            raw.offerPrice,
            raw.OfferPrice,
            raw.priceIncludingTax,
            raw.PriceIncludingTax,
            raw.price,
            raw.Price,
            raw.amount,
            raw.Amount
        );

        const baseAmount = Math.max(0, Math.round(resolvedPrice));
        const gstAmount = Math.round(baseAmount * GST_RATE);
        const totalPayable = baseAmount + gstAmount;

        const durationDays = pickValidPrice(
            plan?.validityInDays,
            plan?.validityDays,
            raw.validityInDays,
            raw.ValidityInDays,
            raw.validityDays,
            raw.ValidityDays,
            raw.durationDays,
            raw.DurationDays
        ) || 365;

        const billingFrequency =
            plan?.billingPeriod ||
            plan?.billingFrequency ||
            raw.billingPeriod ||
            raw.BillingPeriod ||
            (durationDays >= 365 ? 'Annually' : durationDays >= 25 ? 'Monthly' : `${durationDays} Days`);

        const durationLabel =
            durationDays >= 365
                ? `${Math.round(durationDays / 365)} Year${Math.round(durationDays / 365) > 1 ? 's' : ''} (${durationDays} Days)`
                : `${durationDays} Days`;

        return {
            id,
            name,
            baseAmount,
            gstAmount,
            totalPayable,
            durationDays,
            durationLabel,
            billingFrequency,
            raw
        };
    };

    const formatINR = (num) => {
        const val = Number(num) || 0;
        return `₹${val.toLocaleString('en-IN', {
            minimumFractionDigits: Number.isInteger(val) ? 0 : 2,
            maximumFractionDigits: 2
        })}`;
    };

    const formatDateIN = (dateObj) => {
        const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    function SubscriptionCheckoutPage({
        user = {},
        selectedPlanInput = null,
        availablePlans = [],
        initialBillingCycle = 'monthly',
        triggerToast,
        onBackToStore,
        onOpenManageSubscription,
        onSubscriptionActivated
    }) {
        const isMountedRef = useRef(true);
        useEffect(() => {
            isMountedRef.current = true;
            return () => {
                isMountedRef.current = false;
            };
        }, []);

        const [step, setStep] = useState('checkout');

        const dynamicPlansList = useMemo(() => {
            const list = Array.isArray(availablePlans) && availablePlans.length > 0
                ? availablePlans
                : (selectedPlanInput ? [selectedPlanInput] : []);
            return list.map((p, i) => normalizePlanItem(p, i));
        }, [availablePlans, selectedPlanInput]);

        const [activePlanId, setActivePlanId] = useState(() => {
            if (selectedPlanInput) return normalizePlanItem(selectedPlanInput).id;
            return dynamicPlansList[0]?.id || '';
        });

        useEffect(() => {
            if (selectedPlanInput) {
                setActivePlanId(normalizePlanItem(selectedPlanInput).id);
            } else if (dynamicPlansList.length > 0 && !dynamicPlansList.some((p) => p.id === activePlanId)) {
                setActivePlanId(dynamicPlansList[0].id);
            }
        }, [selectedPlanInput, dynamicPlansList, activePlanId]);

        const selectedPlan = useMemo(() => {
            if (selectedPlanInput) {
                const normalizedInput = normalizePlanItem(selectedPlanInput);
                const matched = dynamicPlansList.find((p) => p.id === activePlanId);
                if (matched && matched.id === normalizedInput.id) {
                    return {
                        ...matched,
                        name: normalizedInput.name || matched.name,
                        baseAmount: normalizedInput.baseAmount > 0 ? normalizedInput.baseAmount : matched.baseAmount,
                        gstAmount: normalizedInput.baseAmount > 0 ? normalizedInput.gstAmount : matched.gstAmount,
                        totalPayable: normalizedInput.baseAmount > 0 ? normalizedInput.totalPayable : matched.totalPayable,
                        durationDays: normalizedInput.durationDays || matched.durationDays,
                        durationLabel: normalizedInput.durationLabel || matched.durationLabel,
                        billingFrequency: normalizedInput.billingFrequency || matched.billingFrequency,
                        raw: normalizedInput.raw || matched.raw
                    };
                }
                return normalizedInput;
            }
            if (dynamicPlansList.length > 0) {
                return dynamicPlansList.find((p) => p.id === activePlanId) || dynamicPlansList[0];
            }
            return normalizePlanItem({ planName: 'Selected Plan', price: 0, validityInDays: 30 });
        }, [dynamicPlansList, activePlanId, selectedPlanInput]);

        const [customer, setCustomer] = useState({
            fullName: user?.fullName || '',
            email: user?.email || '',
            mobile: user?.mobileNumber || user?.phoneNumber || ''
        });

        const [paymentMethod, setPaymentMethod] = useState('card');
        const [cardLast4, setCardLast4] = useState('4242');
        const [cardBrand, setCardBrand] = useState('Visa');
        const [upiId, setUpiId] = useState('');
        const [bankName, setBankName] = useState('HDFC Bank');

        const [savePaymentMethod, setSavePaymentMethod] = useState(true);
        const [enableAutoDebit, setEnableAutoDebit] = useState(true);
        const [recurringConsent, setRecurringConsent] = useState(true);
        const [acceptTerms, setAcceptTerms] = useState(false);

        const [formError, setFormError] = useState('');
        const [isProcessing, setIsProcessing] = useState(false);
        const [paymentResult, setPaymentResult] = useState(null);

        useEffect(() => {
            const emailKey = (user?.email || '').toLowerCase();
            let cached = null;
            if (emailKey) {
                try {
                    const raw = localStorage.getItem(`bjain_reader_profile_cache_${emailKey}`);
                    if (raw) cached = JSON.parse(raw);
                } catch (_) { }
            }

            setCustomer((prev) => ({
                fullName: user?.fullName || cached?.fullName || prev.fullName || '',
                email: user?.email || prev.email || '',
                mobile:
                    user?.mobileNumber ||
                    user?.phoneNumber ||
                    cached?.mobileNumber ||
                    prev.mobile ||
                    ''
            }));
        }, [user]);

        const pricing = useMemo(() => {
            const base = selectedPlan.baseAmount;
            const gstAmount = selectedPlan.gstAmount;
            const totalPayable = selectedPlan.totalPayable;
            const startDate = new Date();
            const nextRenewalDate = new Date(
                startDate.getTime() + selectedPlan.durationDays * 24 * 60 * 60 * 1000
            );
            return {
                baseAmount: base,
                gstAmount,
                totalPayable,
                startDate,
                nextRenewalDate
            };
        }, [selectedPlan]);

        const handleProceedToReview = (e) => {
            e.preventDefault();
            setFormError('');

            if (!customer.fullName.trim()) {
                setFormError('Please enter your Full Name.');
                return;
            }
            if (!customer.email.trim() || !customer.email.includes('@')) {
                setFormError('Please provide a valid Registered Email Address.');
                return;
            }
            if (!customer.mobile.trim() || customer.mobile.trim().length < 10) {
                setFormError('Please enter a valid Mobile Number.');
                return;
            }
            if (paymentMethod === 'upi' && !upiId.trim()) {
                setFormError('Please enter your UPI ID (e.g. name@okaxis).');
                return;
            }
            if (enableAutoDebit && !recurringConsent) {
                setFormError('Please explicitly authorize automatic recurring payments to enable Auto-Debit.');
                return;
            }

            setStep('review');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        const resolveCheckoutUserEmail = (userObj, customerObj) => {
            const email = String(
                customerObj?.email ||
                customerObj?.Email ||
                userObj?.email ||
                userObj?.Email ||
                userObj?.emailId ||
                localStorage.getItem('userEmail') ||
                localStorage.getItem('email') ||
                ''
            ).trim();

            if (email) {
                try {
                    localStorage.setItem('userEmail', email);
                } catch (_) { }
            }
            return email;
        };

        const persistSubscriptionRecord = (outcomeData) => {
            const userKey = (customer.email || user?.email || 'guest').toLowerCase();
            const historyKey = `bjain_subscription_history_${userKey}`;
            const activeSubKey = `bjain_active_subscription_${userKey}`;

            let existingHistory = [];
            try {
                const raw = localStorage.getItem(historyKey);
                if (raw) existingHistory = JSON.parse(raw) || [];
            } catch (_) { }

            const record = {
                transactionId: outcomeData.transactionId,
                planId: selectedPlan.id,
                planName: selectedPlan.name,
                billingCycle: selectedPlan.billingFrequency.toUpperCase(),
                billingFrequency: selectedPlan.billingFrequency,
                durationLabel: selectedPlan.durationLabel,
                baseAmount: pricing.baseAmount,
                gstAmount: pricing.gstAmount,
                totalPaid: pricing.totalPayable,
                paymentMethod,
                paymentMethodSummary:
                    paymentMethod === 'card'
                        ? `${cardBrand} •••• ${cardLast4 || '4242'}`
                        : paymentMethod === 'upi'
                            ? upiId.trim()
                            : bankName,
                savedPaymentMethod: Boolean(savePaymentMethod),
                autoDebitEnabled: outcomeData.paymentStatus === 'SUCCESS' ? Boolean(enableAutoDebit) : false,
                mandateStatus:
                    outcomeData.paymentStatus === 'SUCCESS'
                        ? (enableAutoDebit ? 'ACTIVE (e-Mandate Authorized)' : 'NOT ENABLED')
                        : 'FAILED / CANCELLED',
                subscriptionStatus: outcomeData.subscriptionStatus,
                paymentStatus: outcomeData.paymentStatus,
                startDate: pricing.startDate.toISOString(),
                nextRenewalDate: pricing.nextRenewalDate.toISOString(),
                createdAt: new Date().toISOString()
            };

            const nextHistory = [record, ...existingHistory];
            try {
                localStorage.setItem(historyKey, JSON.stringify(nextHistory));
                if (outcomeData.paymentStatus === 'SUCCESS') {
                    localStorage.setItem(activeSubKey, JSON.stringify(record));
                }
            } catch (_) { }

            return record;
        };

        const safeSetOutcome = (outcomeObj) => {
            const savedRecord = persistSubscriptionRecord(outcomeObj);
            if (!isMountedRef.current) return savedRecord;
            setPaymentResult({ ...outcomeObj, record: savedRecord });
            return savedRecord;
        };

        const executePaymentAndSubscription = async (simulateFailure = false) => {
            if (!acceptTerms) {
                setFormError('Please accept the Subscription Terms & Conditions before proceeding.');
                return;
            }

            const resolvedEmail = resolveCheckoutUserEmail(user, customer);
            if (!resolvedEmail && !simulateFailure) {
                setFormError('User email is missing. Please sign in again or enter a valid email.');
                if (typeof triggerToast === 'function') {
                    triggerToast('User email is required to activate subscription.', 'error');
                }
                return;
            }

            if (!simulateFailure && (!pricing.totalPayable || pricing.totalPayable <= 0)) {
                setFormError('Invalid payable amount for selected plan.');
                return;
            }

            setFormError('');
            setIsProcessing(true);

            const txnId = `BJRX-${Date.now().toString().slice(-8)}`;
            const pendingState = {
                transactionId: txnId,
                paymentStatus: 'PENDING',
                subscriptionStatus: 'PENDING_ACTIVATION',
                mandateStatus: enableAutoDebit ? 'SETTING_UP_MANDATE' : 'NOT_APPLICABLE',
                timestamp: new Date().toISOString()
            };

            setPaymentResult(pendingState);
            setStep('status');
            window.scrollTo({ top: 0, behavior: 'smooth' });

            if (simulateFailure) {
                const failedData = {
                    ...pendingState,
                    paymentStatus: 'FAILED',
                    subscriptionStatus: 'NOT_ACTIVATED',
                    mandateStatus: 'MANDATE_FAILED',
                    failureReason: 'Payment authorization was declined by issuer or cancelled.'
                };
                safeSetOutcome(failedData);
                if (isMountedRef.current) setIsProcessing(false);
                if (typeof triggerToast === 'function') {
                    triggerToast('Payment failed. Your plan was not activated.', 'error');
                }
                return;
            }

            let settled = false;

            try {
                const sdkLoaded = await loadRazorpaySdk();
                if (!sdkLoaded || !window.Razorpay) {
                    throw new Error('Razorpay checkout SDK could not load.');
                }

                const token =
                    localStorage.getItem('sessionToken') ||
                    localStorage.getItem('token') ||
                    '';
                const headers = { 'Content-Type': 'application/json' };
                if (token) headers.Authorization = `Bearer ${token}`;

                const rawItem = selectedPlan?.raw || selectedPlanInput?.raw || selectedPlanInput || {};
                const candidatePlanId =
                    rawItem?.id || rawItem?.Id || rawItem?.planId || rawItem?.PlanId || selectedPlan.id;
                const validPlanGuid = isGuidLike(String(candidatePlanId || '')) ? String(candidatePlanId).trim() : null;

                const maskedIdentifier =
                    paymentMethod === 'card'
                        ? `${cardBrand} •••• ${cardLast4 || '4242'}`
                        : paymentMethod === 'upi'
                            ? upiId.trim()
                            : bankName;

                let orderReferenceId = txnId;

                if (validPlanGuid) {
                    const reviewRes = await fetch('/api/subscription/review-order', {
                        method: 'POST',
                        headers,
                        body: JSON.stringify({
                            planId: validPlanGuid,
                            fullName: (customer.fullName || user?.fullName || '').trim(),
                            email: resolvedEmail,
                            mobileNumber: (customer.mobile || '').trim(),
                            paymentMethod: paymentMethod === 'card' ? 'Card' : paymentMethod === 'upi' ? 'UPI' : 'NetBanking',
                            paymentProvider: paymentMethod === 'card' ? cardBrand : paymentMethod === 'upi' ? 'UPI' : bankName,
                            last4Digits: paymentMethod === 'card' ? (cardLast4 || '4242') : null,
                            maskedIdentifier,
                            savePaymentMethod: Boolean(savePaymentMethod),
                            enableAutoRenewal: Boolean(enableAutoDebit),
                            recurringConsentAccepted: Boolean(enableAutoDebit && recurringConsent),
                            termsAccepted: Boolean(acceptTerms)
                        })
                    });
                    const reviewData = await reviewRes.json().catch(() => ({}));
                    if (!reviewRes.ok || reviewData?.success === false || !reviewData?.orderReferenceId) {
                        throw new Error(reviewData?.message || 'Could not prepare order.');
                    }
                    orderReferenceId = reviewData.orderReferenceId;
                }

                const rzpOrderRes = await fetch('/api/subscription/create-razorpay-order', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        orderReferenceId,
                        planId: validPlanGuid,
                        planName: selectedPlan.name,
                        amount: pricing.totalPayable,
                        userEmail: resolvedEmail
                    })
                });
                const rzpOrderData = await rzpOrderRes.json().catch(() => ({}));
                if (!rzpOrderRes.ok || rzpOrderData?.success === false || !rzpOrderData?.orderId || !rzpOrderData?.keyId) {
                    throw new Error(rzpOrderData?.message || 'Could not create Razorpay order.');
                }

                const options = {
                    key: rzpOrderData.keyId,
                    amount: rzpOrderData.amountInPaise || Math.round(pricing.totalPayable * 100),
                    currency: rzpOrderData.currency || 'INR',
                    order_id: rzpOrderData.orderId,
                    name: 'B.JainRx',
                    description: `${selectedPlan.name} (${selectedPlan.durationLabel})`,
                    prefill: {
                        name: (customer.fullName || user?.fullName || '').trim(),
                        email: resolvedEmail,
                        contact: (customer.mobile || '').replace(/\D/g, '').slice(-10)
                    },
                    notes: {
                        orderReferenceId,
                        planName: selectedPlan.name
                    },
                    theme: {
                        color: '#00A884'
                    },
                    handler: async function (rzpResponse) {
                        if (settled) return;
                        settled = true;
                        try {
                            const verifyRes = await fetch('/api/subscription/verify-razorpay-payment', {
                                method: 'POST',
                                headers,
                                body: JSON.stringify({
                                    orderReferenceId,
                                    planId: validPlanGuid,
                                    planName: selectedPlan.name,
                                    amount: pricing.totalPayable,
                                    userEmail: resolvedEmail,
                                    autoDebitEnabled: Boolean(enableAutoDebit),
                                    paymentMethod,
                                    razorpayOrderId: rzpResponse.razorpay_order_id,
                                    razorpayPaymentId: rzpResponse.razorpay_payment_id,
                                    razorpaySignature: rzpResponse.razorpay_signature
                                })
                            });
                            const verifyData = await verifyRes.json().catch(() => ({}));
                            if (!verifyRes.ok || verifyData?.success === false) {
                                throw new Error(verifyData?.message || 'Payment verification failed.');
                            }

                            const finalTxnId = verifyData?.transactionId || rzpResponse.razorpay_payment_id || txnId;
                            const successData = {
                                transactionId: finalTxnId,
                                paymentStatus: 'SUCCESS',
                                subscriptionStatus: 'ACTIVE',
                                mandateStatus: enableAutoDebit
                                    ? (verifyData?.mandateSetupStatus || 'ACTIVE (Auto-Debit Enabled)')
                                    : 'DISABLED (Manual Renewal)',
                                message: verifyData?.message || `${selectedPlan.name} activated successfully!`
                            };

                            const savedRecord = safeSetOutcome(successData);
                            if (typeof triggerToast === 'function') triggerToast(successData.message);
                            if (typeof onSubscriptionActivated === 'function') {
                                onSubscriptionActivated(savedRecord, selectedPlan.raw);
                            }
                        } catch (verifyErr) {
                            const failVerify = {
                                ...pendingState,
                                transactionId: rzpResponse?.razorpay_payment_id || txnId,
                                paymentStatus: 'FAILED',
                                subscriptionStatus: 'NOT_ACTIVATED',
                                mandateStatus: 'MANDATE_FAILED',
                                failureReason: verifyErr?.message || 'Payment verification failed.'
                            };
                            safeSetOutcome(failVerify);
                            if (typeof triggerToast === 'function') {
                                triggerToast(failVerify.failureReason, 'error');
                            }
                        } finally {
                            if (isMountedRef.current) setIsProcessing(false);
                        }
                    },
                    modal: {
                        ondismiss: function () {
                            if (settled) return;
                            settled = true;
                            const cancelledData = {
                                ...pendingState,
                                paymentStatus: 'FAILED',
                                subscriptionStatus: 'NOT_ACTIVATED',
                                mandateStatus: 'CANCELLED',
                                failureReason: 'Payment checkout was closed before completing payment.'
                            };
                            safeSetOutcome(cancelledData);
                            if (isMountedRef.current) setIsProcessing(false);
                            if (typeof triggerToast === 'function') {
                                triggerToast('Payment cancelled.', 'error');
                            }
                        }
                    }
                };

                const rzp = new window.Razorpay(options);
                rzp.on('payment.failed', function (errResp) {
                    if (settled) return;
                    settled = true;
                    const failData = {
                        ...pendingState,
                        paymentStatus: 'FAILED',
                        subscriptionStatus: 'NOT_ACTIVATED',
                        mandateStatus: 'MANDATE_FAILED',
                        failureReason: errResp?.error?.description || 'Razorpay payment failed.'
                    };
                    safeSetOutcome(failData);
                    if (isMountedRef.current) setIsProcessing(false);
                    if (typeof triggerToast === 'function') {
                        triggerToast(failData.failureReason, 'error');
                    }
                });
                rzp.open();
            } catch (err) {
                if (settled) return;
                settled = true;
                const errData = {
                    ...pendingState,
                    paymentStatus: 'FAILED',
                    subscriptionStatus: 'NOT_ACTIVATED',
                    mandateStatus: 'MANDATE_FAILED',
                    failureReason: err?.message || 'Could not complete payment. Please try again.'
                };
                safeSetOutcome(errData);
                if (isMountedRef.current) setIsProcessing(false);
                if (typeof triggerToast === 'function') {
                    triggerToast(err?.message || 'Could not complete payment. Please try again.', 'error');
                }
            }
        };

        const renderDynamicPlansSection = () => {
            return (
                <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 border border-slate-800 shadow-lg">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
                                <span>1. Selected Subscription Plan</span>
                                <span>•</span>
                                <span>{selectedPlan.billingFrequency}</span>
                            </div>
                            <h2 className="text-lg sm:text-xl font-extrabold mt-1">
                                {selectedPlan.name}
                            </h2>
                            <div className="text-[11px] font-bold text-emerald-400 mt-0.5">
                                Item: {selectedPlan.name} ({selectedPlan.billingFrequency})
                            </div>
                            <p className="text-xs text-slate-300 mt-0.5">
                                Validity: {selectedPlan.durationLabel} • Amount: {formatINR(selectedPlan.baseAmount)} + 18% GST
                            </p>
                        </div>

                        {dynamicPlansList.length > 1 && (
                            <div className="flex flex-wrap items-center gap-2">
                                {dynamicPlansList.map((pl) => {
                                    const active = pl.id === selectedPlan.id;
                                    return (
                                        <button
                                            key={pl.id}
                                            type="button"
                                            onClick={() => setActivePlanId(pl.id)}
                                            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${active
                                                ? 'bg-[#00A884] text-white shadow-md'
                                                : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700'
                                                }`}
                                        >
                                            {pl.name} ({formatINR(pl.baseAmount)})
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
                        {dynamicPlansList.map((pl) => {
                            const isSelected = pl.id === selectedPlan.id;
                            return (
                                <div
                                    key={pl.id}
                                    onClick={() => setActivePlanId(pl.id)}
                                    className={`rounded-xl p-4 border transition cursor-pointer ${isSelected
                                        ? 'bg-emerald-950/50 border-[#00A884] ring-2 ring-[#00A884]/30'
                                        : 'bg-slate-800/60 border-slate-700 hover:border-slate-500'
                                        }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
                                            {pl.name}
                                        </span>
                                        {isSelected && (
                                            <span className="text-[10px] font-black bg-[#00A884] text-white px-2.5 py-0.5 rounded-full">
                                                SELECTED
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-2xl font-black text-white mt-2">
                                        {formatINR(pl.baseAmount)}{' '}
                                        <span className="text-xs font-semibold text-slate-300">/ {pl.durationLabel}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-300 mt-1">
                                        Billing: {pl.billingFrequency} • Total Payable: {formatINR(pl.totalPayable)} (incl. GST)
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            );
        };

        return (
            <div className="w-full min-h-[calc(100vh-110px)] bg-[#F8FAF9] py-6 px-3 sm:px-6 lg:px-10">
                <div className="max-w-7xl mx-auto space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div>
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#00A884]">
                                BJainRx Digital eBook Subscription
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black text-[#0B1325] mt-1">
                                {step === 'checkout' && 'Subscription Checkout'}
                                {step === 'review' && 'Order Review & Recurring Authorization'}
                                {step === 'status' && 'Payment & Subscription Status'}
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                Instant digital access with transparent GST, saved payment method option, and auto-renewal control.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {['checkout', 'review', 'status'].map((s) => {
                                const labels = {
                                    checkout: '1. Checkout',
                                    review: '2. Order Review',
                                    status: '3. Status'
                                };
                                const active = step === s;
                                return (
                                    <span
                                        key={s}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border ${active
                                            ? 'bg-[#0B1325] text-white border-[#0B1325]'
                                            : 'bg-slate-50 text-slate-500 border-slate-200'
                                            }`}
                                    >
                                        {labels[s]}
                                    </span>
                                );
                            })}

                            <button
                                type="button"
                                onClick={() => {
                                    if (typeof onBackToStore === 'function') {
                                        onBackToStore();
                                    } else if (window.history.length > 1) {
                                        window.history.back();
                                    }
                                }}
                                className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                                ← Back
                            </button>
                        </div>
                    </div>

                    {formError && (
                        <div className="bg-red-50 border border-red-300 text-red-800 rounded-xl px-4 py-3 text-xs font-bold flex items-center gap-2">
                            <i className="fa-solid fa-circle-exclamation text-red-600"></i>
                            <span>{formError}</span>
                        </div>
                    )}

                    {step === 'checkout' && (
                        <form onSubmit={handleProceedToReview} className="space-y-6">
                            {renderDynamicPlansSection()}

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                <div className="lg:col-span-7 space-y-6">
                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                            <div>
                                                <h3 className="text-base font-extrabold text-[#0B1325]">
                                                    2. Subscriber Details
                                                </h3>
                                                <p className="text-xs text-slate-500">
                                                    Auto-filled from your account profile
                                                </p>
                                            </div>
                                            <span className="text-[11px] font-bold bg-emerald-50 text-[#00A884] px-2.5 py-1 rounded-full">
                                                Profile Synced
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                            <div>
                                                <label className="block font-bold text-slate-700 mb-1.5">
                                                    Full Name *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={customer.fullName}
                                                    onChange={(e) =>
                                                        setCustomer({ ...customer, fullName: e.target.value })
                                                    }
                                                    placeholder="Enter full name"
                                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:border-[#00A884]"
                                                />
                                            </div>

                                            <div>
                                                <label className="block font-bold text-slate-700 mb-1.5">
                                                    Mobile Number *
                                                </label>
                                                <input
                                                    type="tel"
                                                    required
                                                    value={customer.mobile}
                                                    onChange={(e) =>
                                                        setCustomer({ ...customer, mobile: e.target.value })
                                                    }
                                                    placeholder="+91 98765 43210"
                                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:border-[#00A884]"
                                                />
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label className="block font-bold text-slate-700 mb-1.5">
                                                    Registered Email Address *
                                                </label>
                                                <input
                                                    type="email"
                                                    required
                                                    value={customer.email}
                                                    onChange={(e) =>
                                                        setCustomer({ ...customer, email: e.target.value })
                                                    }
                                                    placeholder="doctor@example.com"
                                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:border-[#00A884]"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                                        <div>
                                            <h3 className="text-base font-extrabold text-[#0B1325]">
                                                Payment Method Selection
                                            </h3>
                                            <p className="text-xs text-slate-500">
                                                Raw card numbers or CVV are never stored on our servers.
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                            {[
                                                { id: 'card', label: 'Credit / Debit Card', icon: 'fa-credit-card' },
                                                { id: 'upi', label: 'UPI / AutoPay', icon: 'fa-mobile-screen-button' },
                                                { id: 'netbanking', label: 'Net Banking', icon: 'fa-building-columns' }
                                            ].map((m) => (
                                                <button
                                                    key={m.id}
                                                    type="button"
                                                    onClick={() => setPaymentMethod(m.id)}
                                                    className={`p-3.5 rounded-xl border text-left font-bold flex items-center gap-2.5 transition cursor-pointer ${paymentMethod === m.id
                                                        ? 'border-[#00A884] bg-emerald-50/70 text-[#0B1325]'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                        }`}
                                                >
                                                    <i className={`fa-solid ${m.icon} text-[#00A884]`}></i>
                                                    <span>{m.label}</span>
                                                </button>
                                            ))}
                                        </div>

                                        {paymentMethod === 'card' && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                                                <div>
                                                    <label className="block font-bold text-slate-700 mb-1">Card Network</label>
                                                    <select
                                                        value={cardBrand}
                                                        onChange={(e) => setCardBrand(e.target.value)}
                                                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 bg-white font-semibold"
                                                    >
                                                        <option value="Visa">Visa</option>
                                                        <option value="Mastercard">Mastercard</option>
                                                        <option value="RuPay">RuPay</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block font-bold text-slate-700 mb-1">Last 4 Digits (Tokenized Ref)</label>
                                                    <input
                                                        type="text"
                                                        maxLength="4"
                                                        value={cardLast4}
                                                        onChange={(e) =>
                                                            setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))
                                                        }
                                                        placeholder="4242"
                                                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono font-bold"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {paymentMethod === 'upi' && (
                                            <div className="pt-2 text-xs">
                                                <label className="block font-bold text-slate-700 mb-1">UPI ID *</label>
                                                <input
                                                    type="text"
                                                    value={upiId}
                                                    onChange={(e) => setUpiId(e.target.value)}
                                                    placeholder="yourname@okaxis"
                                                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-semibold"
                                                />
                                            </div>
                                        )}

                                        {paymentMethod === 'netbanking' && (
                                            <div className="pt-2 text-xs">
                                                <label className="block font-bold text-slate-700 mb-1">Select Bank</label>
                                                <select
                                                    value={bankName}
                                                    onChange={(e) => setBankName(e.target.value)}
                                                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 bg-white font-semibold"
                                                >
                                                    <option value="HDFC Bank">HDFC Bank</option>
                                                    <option value="ICICI Bank">ICICI Bank</option>
                                                    <option value="State Bank of India">State Bank of India</option>
                                                    <option value="Axis Bank">Axis Bank</option>
                                                </select>
                                            </div>
                                        )}
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                                        <div>
                                            <h3 className="text-base font-extrabold text-[#0B1325]">
                                                3. Save Payment Method &amp; Auto-Debit
                                            </h3>
                                            <p className="text-xs text-slate-500">
                                                Seamless recurring billing — cancel anytime from your subscription account.
                                            </p>
                                        </div>

                                        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer text-xs">
                                            <input
                                                type="checkbox"
                                                checked={savePaymentMethod}
                                                onChange={(e) => setSavePaymentMethod(e.target.checked)}
                                                className="mt-0.5 w-4 h-4 accent-[#00A884] cursor-pointer"
                                            />
                                            <div>
                                                <span className="font-extrabold text-slate-900 block">
                                                    Save my payment method for future payments.
                                                </span>
                                                <span className="text-slate-500">
                                                    Tokenized reference will be saved securely for faster future renewals.
                                                </span>
                                            </div>
                                        </label>

                                        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 cursor-pointer text-xs">
                                            <input
                                                type="checkbox"
                                                checked={enableAutoDebit}
                                                onChange={(e) => setEnableAutoDebit(e.target.checked)}
                                                className="mt-0.5 w-4 h-4 accent-[#00A884] cursor-pointer"
                                            />
                                            <div>
                                                <span className="font-extrabold text-[#0B1325] block">
                                                    Enable Automatic Renewal / Auto-Debit ({selectedPlan.billingFrequency})
                                                </span>
                                                <span className="text-slate-600">
                                                    You will be charged automatically on your renewal date unless cancelled.
                                                </span>
                                            </div>
                                        </label>

                                        {enableAutoDebit && (
                                            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer text-xs">
                                                <input
                                                    type="checkbox"
                                                    checked={recurringConsent}
                                                    onChange={(e) => setRecurringConsent(e.target.checked)}
                                                    className="mt-0.5 w-4 h-4 accent-[#0B1325] cursor-pointer"
                                                />
                                                <span className="text-slate-800 font-semibold">
                                                    I explicitly authorize BJainRx and its authorized payment gateway to charge my selected payment method automatically until I cancel auto-renewal.
                                                </span>
                                            </label>
                                        )}
                                    </div>
                                </div>

                                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4 lg:sticky lg:top-24">
                                    <h3 className="text-base font-extrabold text-[#0B1325] border-b border-slate-100 pb-3">
                                        Price Summary
                                    </h3>

                                    <div className="space-y-2.5 text-xs">
                                        <div className="flex justify-between text-slate-600">
                                            <span>Selected Plan</span>
                                            <span className="font-bold text-slate-900">{selectedPlan.name}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-600">
                                            <span>Validity</span>
                                            <span className="font-bold text-slate-900">{selectedPlan.durationLabel}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-600">
                                            <span>Subscription Amount</span>
                                            <span className="font-bold text-slate-900">{formatINR(pricing.baseAmount)}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-600">
                                            <span>Applicable GST (18%)</span>
                                            <span className="font-bold text-slate-900">{formatINR(pricing.gstAmount)}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-600">
                                            <span>Auto-Debit / Mandate</span>
                                            <span className="font-bold text-[#00A884]">
                                                {enableAutoDebit ? `Enabled (${selectedPlan.billingFrequency})` : 'Off'}
                                            </span>
                                        </div>

                                        <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
                                            <span className="text-sm font-extrabold text-[#0B1325]">Final Payable Amount</span>
                                            <span className="text-2xl font-black text-[#00A884]">
                                                {formatINR(pricing.totalPayable)}
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        className="w-full py-3.5 px-5 rounded-xl bg-[#00A884] hover:bg-[#008F70] text-white font-extrabold text-sm shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
                                    >
                                        <span>Continue to Order Review</span>
                                        <i className="fa-solid fa-arrow-right"></i>
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}

                    {step === 'review' && (
                        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-xs space-y-6">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                                <div>
                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#00A884]">
                                        Step 2 • Final Confirmation Before Payment
                                    </span>
                                    <h2 className="text-xl font-black text-[#0B1325] mt-0.5">
                                        Review Your Subscription Order
                                    </h2>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setStep('checkout')}
                                    className="px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-extrabold cursor-pointer"
                                >
                                    ← Change Plan / Edit Details
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                                    <div className="text-[11px] font-extrabold uppercase text-slate-400">
                                        Plan &amp; Schedule
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">Selected Subscription Plan</span>
                                        <span className="font-extrabold text-slate-900">{selectedPlan.name}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">Subscription Duration</span>
                                        <span className="font-bold text-slate-900">{selectedPlan.durationLabel}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">Billing Frequency</span>
                                        <span className="font-bold text-slate-900">{selectedPlan.billingFrequency}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">Auto-Renewal Status</span>
                                        <span className="font-bold text-[#00A884]">
                                            {enableAutoDebit ? 'Enabled (Auto-Debit)' : 'Disabled'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">Next Renewal Date</span>
                                        <span className="font-bold text-slate-900">
                                            {enableAutoDebit ? formatDateIN(pricing.nextRenewalDate) : 'No Auto-Renewal'}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                                    <div className="text-[11px] font-extrabold uppercase text-slate-400">
                                        Subscriber &amp; Amount
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">Subscriber</span>
                                        <span className="font-bold text-slate-900">{customer.fullName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">Email / Mobile</span>
                                        <span className="font-semibold text-slate-800">
                                            {customer.email} • {customer.mobile}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">Subscription Amount</span>
                                        <span className="font-bold text-slate-900">{formatINR(pricing.baseAmount)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-600">Applicable GST (18%)</span>
                                        <span className="font-bold text-slate-900">{formatINR(pricing.gstAmount)}</span>
                                    </div>
                                    <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                                        <span className="text-sm font-extrabold text-[#0B1325]">Final Payable Amount</span>
                                        <span className="text-xl font-black text-[#00A884]">
                                            {formatINR(pricing.totalPayable)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2.5 text-xs">
                                <div className="font-extrabold text-slate-900">Terms &amp; Conditions</div>
                                <p className="text-slate-600 leading-relaxed">
                                    Digital eBooks under BJainRx are DRM-protected for personal academic/clinical use. If Auto-Debit is enabled, your subscription renews automatically unless cancelled prior to the renewal date.
                                </p>
                                <label className="flex items-center gap-2.5 pt-1 cursor-pointer font-bold text-slate-900">
                                    <input
                                        type="checkbox"
                                        checked={acceptTerms}
                                        onChange={(e) => setAcceptTerms(e.target.checked)}
                                        className="w-4 h-4 accent-[#00A884] cursor-pointer"
                                    />
                                    <span>I agree to the Subscription Terms &amp; Conditions and Recurring Billing policy.</span>
                                </label>
                            </div>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setStep('checkout')}
                                    className="px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-extrabold cursor-pointer"
                                >
                                    ← Back to Change Plan
                                </button>

                                <div className="flex flex-col sm:flex-row gap-3">
                                    <button
                                        type="button"
                                        disabled={isProcessing}
                                        onClick={() => executePaymentAndSubscription(true)}
                                        className="px-4 py-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                                    >
                                        Simulate Failed Payment
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isProcessing}
                                        onClick={() => executePaymentAndSubscription(false)}
                                        className="px-6 py-3 rounded-xl bg-[#00A884] hover:bg-[#008F70] text-white text-sm font-extrabold shadow-lg cursor-pointer disabled:opacity-50"
                                    >
                                        {isProcessing ? 'Processing...' : `Pay & Activate (${formatINR(pricing.totalPayable)})`}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 'status' && paymentResult && (
                        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                                <div>
                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                        Transaction ID: {paymentResult.transactionId}
                                    </span>
                                    <h2 className="text-2xl font-black text-[#0B1325] mt-1">
                                        {paymentResult.paymentStatus === 'PENDING' && 'Payment Pending'}
                                        {paymentResult.paymentStatus === 'SUCCESS' && `Payment Successful • ${selectedPlan.name} Activated`}
                                        {paymentResult.paymentStatus === 'FAILED' && 'Payment Failed'}
                                    </h2>
                                </div>

                                <span
                                    className={`px-4 py-1.5 rounded-full text-xs font-black uppercase ${paymentResult.paymentStatus === 'SUCCESS'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : paymentResult.paymentStatus === 'PENDING'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-rose-100 text-rose-800'
                                        }`}
                                >
                                    {paymentResult.paymentStatus}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-slate-500 font-semibold">Payment Status</div>
                                    <div className="text-base font-black text-slate-900 mt-1">
                                        {paymentResult.paymentStatus}
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-slate-500 font-semibold">Subscription Status</div>
                                    <div className="text-base font-black text-[#00A884] mt-1">
                                        {paymentResult.subscriptionStatus}
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-slate-500 font-semibold">Auto-Renewal / Mandate Setup</div>
                                    <div className="text-sm font-extrabold text-slate-900 mt-1">
                                        {paymentResult.mandateStatus}
                                    </div>
                                </div>
                            </div>

                            {paymentResult.failureReason && (
                                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                                    {paymentResult.failureReason}
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-3 pt-2">
                                {paymentResult.paymentStatus === 'SUCCESS' ? (
                                    <>
                                        {typeof onOpenManageSubscription === 'function' && (
                                            <button
                                                type="button"
                                                onClick={onOpenManageSubscription}
                                                className="px-5 py-3 rounded-xl bg-[#00A884] hover:bg-[#008F70] text-white text-xs font-extrabold cursor-pointer"
                                            >
                                                Manage Subscription &amp; Auto-Debit →
                                            </button>
                                        )}
                                        {typeof onBackToStore === 'function' && (
                                            <button
                                                type="button"
                                                onClick={onBackToStore}
                                                className="px-5 py-3 rounded-xl bg-[#0B1325] hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
                                            >
                                                Go to Library / Dashboard
                                            </button>
                                        )}
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setStep('review')}
                                        className="px-5 py-3 rounded-xl bg-[#00A884] hover:bg-[#008F70] text-white text-xs font-extrabold cursor-pointer"
                                    >
                                        Retry Payment
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    window.SubscriptionCheckoutPage = SubscriptionCheckoutPage;
})();