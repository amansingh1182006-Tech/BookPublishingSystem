function AuthPortalPage({
    authMode,
    setAuthMode,
    emailInput,
    setEmailInput,
    passwordInput,
    setPasswordInput,
    fullNameInput,
    setFullNameInput,
    selectedRoleInput,
    setSelectedRoleInput,
    forgotEmailInput,
    setForgotEmailInput,
    newPasswordInput,
    setNewPasswordInput,
    confirmPasswordInput,
    setConfirmPasswordInput,
    authError,
    setAuthError,
    authSuccessMsg,
    setAuthSuccessMsg,
    authLoading,
    handleAuthSubmit,
    handleForgotPasswordSubmit,
    onBackToStore,
    isAuthenticated = false,
    forceOpen = false,
    autoShowIntervalMs = 4000
}) {
    const [showPassword, setShowPassword] = React.useState(false);
    const [showNewPassword, setShowNewPassword] = React.useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
    const [isVisible, setIsVisible] = React.useState(true);
    const [isUserInteracting, setIsUserInteracting] = React.useState(false);

    // Jab user "Sign In" / "Get Started" (activeTab === 'auth') par click kare, turant open karein
    React.useEffect(() => {
        if (!isAuthenticated && forceOpen) {
            setIsVisible(true);
        }
    }, [isAuthenticated, forceOpen]);

    const closeOverlay = React.useCallback(() => {
        setIsVisible(false);
        if (typeof onBackToStore === 'function') {
            onBackToStore();
        }
    }, [onBackToStore]);

    // Har 4 second (4000ms) baad automatic transparent login page dikhayein
    React.useEffect(() => {
        if (isAuthenticated) {
            setIsVisible(false);
            return;
        }

        const intervalId = window.setInterval(() => {
            if (!isUserInteracting) {
                setIsVisible(true);
            }
        }, autoShowIntervalMs);

        return () => window.clearInterval(intervalId);
    }, [isAuthenticated, isUserInteracting, autoShowIntervalMs]);

    // ESC key se temporarily hide karein (4s baad phir aayega)
    React.useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isVisible) {
                closeOverlay();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isVisible, closeOverlay]);

    const switchMode = (nextMode) => {
        if (typeof setAuthError === 'function') setAuthError('');
        if (typeof setAuthSuccessMsg === 'function') setAuthSuccessMsg('');
        setShowPassword(false);
        setShowNewPassword(false);
        setShowConfirmPassword(false);
        if (typeof setAuthMode === 'function') setAuthMode(nextMode);
    };

    const headerMeta = authMode === 'login'
        ? {
            badge: 'Member Sign In',
            title: 'Sign in to B. Jain Portal',
            subtitle: 'Enter your credentials to access your digital homeopathy library & account.',
            submitText: authLoading ? 'Verifying Credentials...' : 'Sign In',
            submitIcon: 'fa-right-to-bracket'
        }
        : authMode === 'register'
            ? {
                badge: 'New Account Registration',
                title: 'Register B. Jain Account',
                subtitle: 'Create your account first, then sign in with your credentials.',
                submitText: authLoading ? 'Creating Account...' : 'Create Account',
                submitIcon: 'fa-user-plus'
            }
            : {
                badge: 'Account Recovery',
                title: 'Reset Account Password',
                subtitle: 'Enter your registered email address and set a new password.',
                submitText: authLoading ? 'Updating Password...' : 'Reset Password',
                submitIcon: 'fa-key'
            };

    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) {
            closeOverlay();
        }
    };

    if (isAuthenticated || (!isVisible && !forceOpen)) {
        return null;
    }

    return (
        <div
            onClick={handleBackdropClick}
            className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/25 backdrop-blur-[2px] py-6 sm:py-10 px-3 sm:px-6 lg:px-10 flex items-center justify-center transition-all duration-300">
            <div
                onFocus={() => setIsUserInteracting(true)}
                onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) {
                        setIsUserInteracting(false);
                    }
                }}
                className="w-full max-w-6xl bg-white/70 backdrop-blur-xl rounded-3xl shadow-[0_25px_70px_-15px_rgba(11,19,37,0.45)] border border-white/75 overflow-hidden grid grid-cols-1 lg:grid-cols-12 my-auto">

                {/* Left Translucent Brand Panel */}
                <div className="lg:col-span-5 bg-gradient-to-br from-[#0B1325]/82 via-[#111C35]/78 to-[#0d233a]/82 backdrop-blur-md text-white p-6 sm:p-9 lg:p-10 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-white/15">
                    <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#00A884]/20 blur-3xl pointer-events-none"></div>
                    <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-[#D4AF37]/20 blur-3xl pointer-events-none"></div>

                    <div className="relative z-10 space-y-5 sm:space-y-6">
                        <div className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={closeOverlay}
                                className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-xl border border-white/15 backdrop-blur-sm transition cursor-pointer">
                                <i className="fa-solid fa-arrow-left text-[#00A884]"></i>
                                <span>Back to Home</span>
                            </button>

                            <span className="text-[10px] font-semibold text-emerald-200 bg-emerald-500/15 px-2.5 py-1 rounded-lg border border-emerald-400/25">
                                Auto-Prompt: 4s
                            </span>
                        </div>

                        <div className="space-y-2.5 pt-1">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#26e6bd] bg-[#00A884]/15 border border-[#00A884]/35 px-3 py-1 rounded-full">
                                <i className="fa-solid fa-shield-halved"></i>
                                <span>B.JainRx Digital Ecosystem</span>
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                                Precision Homeopathic Knowledge <span className="text-[#26e6bd]">Anytime, Anywhere.</span>
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                                Access verified Materia Medica, Repertories, Organon, Clinical editions, and peer-reviewed journals.
                            </p>
                        </div>
                    </div>

                    <div className="relative z-10 pt-6 mt-6 border-t border-white/15 flex items-center justify-between text-[11px] text-slate-300">
                        <span>Trusted by 60,000+ Doctors</span>
                        <span className="font-bold text-[#F3C64F]">Since 1966</span>
                    </div>
                </div>

                {/* Right Translucent Form Panel */}
                <div className="lg:col-span-7 bg-white/55 backdrop-blur-xl p-5 sm:p-8 lg:p-11 flex flex-col justify-center">
                    <div className="max-w-lg w-full mx-auto space-y-5 sm:space-y-6">

                        {/* Mode Switcher */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={closeOverlay}
                                className="lg:hidden inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-[#0B1325] bg-white/75 px-3 py-1.5 rounded-lg border border-slate-200/80 cursor-pointer">
                                <i className="fa-solid fa-arrow-left"></i>
                                <span>Home</span>
                            </button>

                            <div className="inline-flex flex-wrap bg-slate-900/5 backdrop-blur-sm p-1 rounded-xl border border-slate-300/60 text-xs font-bold">
                                <button
                                    type="button"
                                    onClick={() => switchMode('login')}
                                    className={`px-3 sm:px-3.5 py-1.5 rounded-lg transition cursor-pointer ${authMode === 'login' ? 'bg-[#0d233a] text-white shadow-sm' : 'text-slate-700 hover:text-[#0d233a]'}`}>
                                    Sign In
                                </button>
                                <button
                                    type="button"
                                    onClick={() => switchMode('register')}
                                    className={`px-3 sm:px-3.5 py-1.5 rounded-lg transition cursor-pointer ${authMode === 'register' ? 'bg-[#0d233a] text-white shadow-sm' : 'text-slate-700 hover:text-[#0d233a]'}`}>
                                    Register
                                </button>
                                <button
                                    type="button"
                                    onClick={() => switchMode('forgot')}
                                    className={`px-3 sm:px-3.5 py-1.5 rounded-lg transition cursor-pointer ${authMode === 'forgot' ? 'bg-[#be1e2d] text-white shadow-sm' : 'text-slate-700 hover:text-[#be1e2d]'}`}>
                                    Forgot Password
                                </button>
                            </div>
                        </div>

                        {/* Title */}
                        <div className="border-t-4 border-[#e31b23] pt-4 space-y-1">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#008f70]">
                                {headerMeta.badge}
                            </span>
                            <h1 className="text-2xl sm:text-3xl font-black text-[#0d233a] tracking-tight">
                                {headerMeta.title}
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-600">
                                {headerMeta.subtitle}
                            </p>
                        </div>

                        {/* Alerts */}
                        {authSuccessMsg && (
                            <div className="bg-emerald-50/90 backdrop-blur-sm border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2.5">
                                <i className="fa-solid fa-circle-check text-emerald-600 text-sm shrink-0"></i>
                                <span>{authSuccessMsg}</span>
                            </div>
                        )}
                        {authError && (
                            <div className="bg-red-50/90 backdrop-blur-sm border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2.5">
                                <i className="fa-solid fa-circle-exclamation text-red-600 text-sm shrink-0"></i>
                                <span>{authError}</span>
                            </div>
                        )}

                        {authMode === 'forgot' ? (
                            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4 text-xs sm:text-sm">
                                <div>
                                    <label className="font-bold text-slate-800 block mb-1.5 text-xs">Registered Email Address *</label>
                                    <input
                                        type="email"
                                        required
                                        value={forgotEmailInput || ''}
                                        onChange={e => setForgotEmailInput && setForgotEmailInput(e.target.value)}
                                        placeholder="admin@booksystem.com"
                                        className="w-full px-4 py-3 bg-white/75 border border-slate-300/80 rounded-xl text-xs sm:text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0d233a] focus:ring-2 focus:ring-[#0d233a]/15 transition"
                                    />
                                </div>

                                <div>
                                    <label className="font-bold text-slate-800 block mb-1.5 text-xs">New Password *</label>
                                    <div className="relative">
                                        <input
                                            type={showNewPassword ? 'text' : 'password'}
                                            required
                                            value={newPasswordInput || ''}
                                            onChange={e => setNewPasswordInput && setNewPasswordInput(e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full px-4 pr-10 py-3 bg-white/75 border border-slate-300/80 rounded-xl text-xs sm:text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0d233a] focus:ring-2 focus:ring-[#0d233a]/15 transition"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowNewPassword(p => !p)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer p-1">
                                            <i className={`fa-solid ${showNewPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="font-bold text-slate-800 block mb-1.5 text-xs">Confirm New Password *</label>
                                    <div className="relative">
                                        <input
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            required
                                            value={confirmPasswordInput || ''}
                                            onChange={e => setConfirmPasswordInput && setConfirmPasswordInput(e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full px-4 pr-10 py-3 bg-white/75 border border-slate-300/80 rounded-xl text-xs sm:text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0d233a] focus:ring-2 focus:ring-[#0d233a]/15 transition"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(p => !p)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer p-1">
                                            <i className={`fa-solid ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={authLoading}
                                    className="w-full bg-[#e31b23] hover:bg-red-700 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl text-xs sm:text-sm shadow-lg shadow-red-600/20 transition cursor-pointer flex items-center justify-center gap-2">
                                    <i className={`fa-solid ${headerMeta.submitIcon}`}></i>
                                    <span>{headerMeta.submitText}</span>
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleAuthSubmit} className="space-y-4 text-xs sm:text-sm">
                                {authMode === 'register' && (
                                    <div>
                                        <label className="font-bold text-slate-800 block mb-1.5 text-xs">Full Name *</label>
                                        <input
                                            type="text"
                                            required
                                            value={fullNameInput || ''}
                                            onChange={e => setFullNameInput && setFullNameInput(e.target.value)}
                                            placeholder="e.g. Dr. Samuel Hahnemann"
                                            className="w-full px-4 py-3 bg-white/75 border border-slate-300/80 rounded-xl text-xs sm:text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0d233a] focus:ring-2 focus:ring-[#0d233a]/15 transition"
                                        />
                                    </div>
                                )}

                                <div>
                                    <label className="font-bold text-slate-800 block mb-1.5 text-xs">Email Address *</label>
                                    <input
                                        type="email"
                                        required
                                        value={emailInput || ''}
                                        onChange={e => setEmailInput && setEmailInput(e.target.value)}
                                        placeholder="admin@booksystem.com"
                                        className="w-full px-4 py-3 bg-white/75 border border-slate-300/80 rounded-xl text-xs sm:text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0d233a] focus:ring-2 focus:ring-[#0d233a]/15 transition"
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="font-bold text-slate-800 text-xs">Password *</label>
                                        {authMode === 'login' && (
                                            <button
                                                type="button"
                                                onClick={() => switchMode('forgot')}
                                                className="text-xs font-bold text-amber-800 hover:text-[#e31b23] hover:underline cursor-pointer">
                                                Forgot Password?
                                            </button>
                                        )}
                                    </div>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            value={passwordInput || ''}
                                            onChange={e => setPasswordInput && setPasswordInput(e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full px-4 pr-10 py-3 bg-white/75 border border-slate-300/80 rounded-xl text-xs sm:text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0d233a] focus:ring-2 focus:ring-[#0d233a]/15 transition"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(p => !p)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer p-1">
                                            <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                                        </button>
                                    </div>
                                </div>

                                {authMode === 'register' && (
                                    <div>
                                        <label className="font-bold text-slate-800 block mb-1.5 text-xs">Select Account Role *</label>
                                        <select
                                            value={selectedRoleInput || 'Reader'}
                                            onChange={e => setSelectedRoleInput && setSelectedRoleInput(e.target.value)}
                                            className="w-full px-4 py-3 font-bold text-[#0d233a] bg-white/75 border border-slate-300/80 rounded-xl text-xs sm:text-sm outline-none focus:bg-white focus:border-[#0d233a] focus:ring-2 focus:ring-[#0d233a]/15 cursor-pointer transition">
                                            <option value="Author">Author</option>
                                            <option value="Publisher">Publisher</option>
                                            <option value="Reader">Reader</option>
                                        </select>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={authLoading}
                                    className="w-full bg-[#0d233a] hover:bg-[#163554] disabled:opacity-60 text-white font-bold py-3.5 rounded-xl text-xs sm:text-sm shadow-lg shadow-[#0d233a]/25 transition cursor-pointer flex items-center justify-center gap-2">
                                    <i className={`fa-solid ${headerMeta.submitIcon}`}></i>
                                    <span>{headerMeta.submitText}</span>
                                </button>
                            </form>
                        )}

                        {/* Footer Switch */}
                        <div className="pt-4 border-t border-slate-300/60 text-center text-xs text-slate-700">
                            {authMode === 'login' ? (
                                <div>
                                    Don't have an account?
                                    <button
                                        type="button"
                                        onClick={() => switchMode('register')}
                                        className="text-[#e31b23] font-extrabold hover:underline ml-1 cursor-pointer">
                                        Register Here
                                    </button>
                                </div>
                            ) : (
                                <div>
                                    Already have an account?
                                    <button
                                        type="button"
                                        onClick={() => switchMode('login')}
                                        className="text-[#0d233a] font-extrabold hover:underline ml-1 cursor-pointer">
                                        Sign In Here
                                    </button>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}

window.AuthPortalPage = AuthPortalPage;